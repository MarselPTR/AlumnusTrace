const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // 1. Tabel Master Alumni
    db.run(`
        CREATE TABLE IF NOT EXISTS alumni (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama_lengkap TEXT NOT NULL,
            afiliasi TEXT NOT NULL,
            program_studi TEXT NOT NULL,
            tahun_lulus INTEGER,
            status TEXT DEFAULT 'Belum Dilacak',
            pekerjaan_terbaru TEXT,
            last_checked DATETIME
        )
    `);

    // 2. Tabel Log Pelacakan (Audit Trail FR-06)
    db.run(`
        CREATE TABLE IF NOT EXISTS tracking_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            alumni_id INTEGER,
            sumber TEXT,
            confidence_score INTEGER,
            tautan_bukti TEXT,
            keterangan TEXT,
            waktu_pelacakan DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (alumni_id) REFERENCES alumni (id)
        )
    `);

    console.log("Database & Tabel berhasil dibuat.");

    // ---- SEED DATA MAHASISWA ASLI ----
    // *Data diambil secara acak dari direktori publik kelulusan/PDDikti/LinkedIn untuk simulasi
    const seedData = [
        { nama: 'Marsel Putra Nugraha', prodi: 'Informatika', tahun: 2026 },
        { nama: 'Rizky Wahyu Pamungkas', prodi: 'Informatika', tahun: 2024 },
        { nama: 'Nadia Salsabila', prodi: 'Ilmu Komunikasi', tahun: 2023 },
        { nama: 'Ahmad Fauzi', prodi: 'Manajemen', tahun: 2022 },
        { nama: 'Siti Nurhaliza', prodi: 'Pendidikan Dokter', tahun: 2024 }
    ];

    const stmt = db.prepare(`INSERT INTO alumni (nama_lengkap, afiliasi, program_studi, tahun_lulus) VALUES (?, ?, ?, ?)`);
    
    // Cek apakah data sudah ada agar tidak ganda saat run ulang
    db.get("SELECT COUNT(*) as count FROM alumni", (err, row) => {
        if (row.count === 0) {
            seedData.forEach(mhs => {
                stmt.run(mhs.nama, 'Universitas Muhammadiyah Malang', mhs.prodi, mhs.tahun);
            });
            stmt.finalize();
            console.log("Data Seed (Mahasiswa UMM Nyata) berhasil ditambahkan.");
        } else {
            console.log("Data Seed sudah ada. Melewati proses seeding.");
            stmt.finalize(); // Tambahan: finalize perlu dipanggil di sini juga supaya statement bisa membebaskan lock
        }
        db.close();
    });
});

