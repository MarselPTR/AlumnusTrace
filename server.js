const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const cron = require('node-cron');
const path = require('path');
const { runScrapingCycle } = require('./scraperService'); 

const app = express();
const PORT = process.env.PORT || 3000;

// Konfigurasi Database
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// ==========================================
// AUTO-INIT DATABASE (Untuk deploy ke cloud)
// ==========================================
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS alumni (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama_lengkap TEXT NOT NULL,
            afiliasi TEXT NOT NULL,
            program_studi TEXT DEFAULT '-',
            tahun_lulus TEXT DEFAULT '-',
            status TEXT DEFAULT 'Belum Dilacak',
            pekerjaan_terbaru TEXT,
            last_checked DATETIME
        )
    `);
    db.run(`
        CREATE TABLE IF NOT EXISTS tracking_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            alumni_id INTEGER,
            sumber TEXT,
            confidence_score INTEGER,
            tautan_bukti TEXT,
            keterangan TEXT,
            waktu_pelacakan DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (alumni_id) REFERENCES alumni(id)
        )
    `);
    console.log('[DB] Tabel siap (auto-init).');
});

app.use(cors());
app.use(express.json());
// Ekspos folder public untuk File Statis Frontend
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// 1. ENDPOINTS UNTUK FRONTEND (DASHBOARD API)
// ==========================================

// Endpoint: Ambil semua data Master Alumni (Dashboard)
app.get('/api/alumni', (req, res) => {
    db.all("SELECT * FROM alumni", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Endpoint: Ambil statistik pelacakan (Dashboard Atas)
app.get('/api/stats', (req, res) => {
    db.get(`
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Teridentifikasi' THEN 1 ELSE 0 END) as teridentifikasi,
            SUM(CASE WHEN status = 'Perlu Verifikasi' THEN 1 ELSE 0 END) as perlu_verifikasi,
            SUM(CASE WHEN status = 'Belum Dilacak' THEN 1 ELSE 0 END) as belum_dilacak
        FROM alumni
    `, [], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row);
    });
});

// Endpoint TAMBAH TARGET (Ditambahkan sesuai permintaan)
app.post('/api/alumni/add', (req, res) => {
    const { nama_lengkap, afiliasi, program_studi, tahun_lulus } = req.body;
    
    if(!nama_lengkap || !afiliasi) return res.status(400).json({error: "Nama dan Afiliasi wajib diisi"});

    db.run(
        `INSERT INTO alumni (nama_lengkap, afiliasi, program_studi, tahun_lulus, status) VALUES (?, ?, ?, ?, 'Belum Dilacak')`,
        [nama_lengkap, afiliasi, program_studi || '-', tahun_lulus || '-'],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id: this.lastID, message: "Target Alumni Berhasil Ditambahkan" });
        }
    );
});

// Endpoint: Ambil detil log pencarian untuk 1 alumni (FR-06 Jejak Bukti)
app.get('/api/alumni/:id/logs', (req, res) => {
    const alumniId = req.params.id;
    db.all("SELECT * FROM tracking_logs WHERE alumni_id = ? ORDER BY waktu_pelacakan DESC", [alumniId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Endpoint: Admin melakukan Verifikasi Manual (FR-05) dengan Checkbox per Baris
app.post('/api/alumni/:id/verify', (req, res) => {
    const alumniId = req.params.id;
    const { validLogIds, status_baru } = req.body; 

    // Jika admin menolak total (Tolak Data)
    if (status_baru === 'Ditolak') {
        db.run("UPDATE alumni SET status = 'Belum Dilacak', pekerjaan_terbaru = 'Ditolak Admin' WHERE id = ?", [alumniId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            return res.json({ success: true, message: "Seluruh data kandidat ditolak." });
        });
        return;
    }

    // Jika admin mengonfirmasi sebagian data valid (Simpan Valid)
    if (!validLogIds || validLogIds.length === 0) {
        return res.status(400).json({ error: "Pilih minimal 1 jejak data yang valid!" });
    }

    // Ambil detail pekerjaan dari log yang divalidasi (ambil yang pertama kali divalidasi saja sebagai perwakilan)
    const logIdUtama = validLogIds[0];
    db.get("SELECT keterangan FROM tracking_logs WHERE id = ?", [logIdUtama], (err, rowLog) => {
        if (err || !rowLog) return res.status(500).json({ error: "Log tidak ditemukan." });

        let pekerjaanDisetujui = rowLog.keterangan.split("Teks Bukti: ")[1] || "Terverifikasi Manual";
        pekerjaanDisetujui = pekerjaanDisetujui.substring(0, 150); // potong agar tidak terlalu panjang

        // Update data master
        db.run("UPDATE alumni SET status = 'Teridentifikasi', pekerjaan_terbaru = ? WHERE id = ?", [pekerjaanDisetujui, alumniId], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: "Data Valid berhasil disimpan ke profil Alumni." });
        });
    });
});

// Endpoint: Menghapus Profil Alumni beserta jejak lognya dari database
app.delete('/api/alumni/:id', (req, res) => {
    const alumniId = req.params.id;

    // Supaya bersih, hapus log dulu baru orangnya
    db.run("DELETE FROM tracking_logs WHERE alumni_id = ?", [alumniId], (errLog) => {
        if (errLog) console.error("Gagal hapus log:", errLog);
        
        db.run("DELETE FROM alumni WHERE id = ?", [alumniId], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: "Target Alumni berhasil dihapus." });
        });
    });
});

// Endpoint: Hapus SATU log rekam jejak (dari modal detail profil)
app.delete('/api/logs/:id', (req, res) => {
    const logId = req.params.id;
    db.run("DELETE FROM tracking_logs WHERE id = ?", [logId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Log tidak ditemukan.' });
        res.json({ success: true, message: 'Rekam jejak berhasil dihapus.' });
    });
});

// Endpoint: Memicu proses pelacakan manual (Testing API)
app.post('/api/trigger-tracking', async (req, res) => {
    try {
        await runScrapingCycle(db);
        res.json({ success: true, message: "Siklus pelacakan manual berhasil dijalankan." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Gagal menjalankan pelacakan." });
    }
});

// ==========================================
// 2. BACKGROUND WORKER (SCHEDULER FR-03)
// ==========================================
// Pseudocode "Tahap 1: Fungsi Jalankan Pelacakan Berkala"
// Jadwal cron: berjalan setiap hari jam 02:00 pagi (Sesuai kebutuhan latar belakang yang tidak ganggu pengguna)
cron.schedule('0 2 * * *', async () => {
    console.log("[Scheduler] Menjalankan siklus pelacakan otomatis...");
    await runScrapingCycle(db);
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server Pelacakan Alumni berjalan di http://localhost:${PORT}`);
});
