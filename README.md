# AlumnusTrace 🎓
**Sistem Pelacakan Alumni Berbasis AI**

Aplikasi web untuk melacak rekam jejak digital alumni universitas secara otomatis menggunakan multi-stage web scraping dan algoritma skoring kecerdasan buatan.

---

## ⚡ Cara Jalankan Lokal

1. Install dependensi:
```bash
npm install
```

2. Jalankan server:
```bash
npm start
```

Buka browser ke: `http://localhost:3000`

> Database akan otomatis dibuat saat server pertama kali berjalan.

---

## 🚀 Hosting Gratis di Render

Aplikasi ini sudah dikonfigurasi agar siap dideploy ke **Render.com**.

**Langkah Singkat:**
1. Push project ini ke GitHub.
2. Di Render, pilih **"New Web Service"** dan hubungkan repository ini.
3. Gunakan:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Pilih **Free Plan**.

---

## 🛠 Stack Teknologi

| Layer | Teknologi |
|-------|-----------|
| Frontend | HTML5, Vanilla CSS, Vanilla JS (Modern Toast & Modal UI) |
| Backend | Node.js + Express.js |
| Database | SQLite (file-based) |
| Scraping | axios + cheerio (Yahoo Search) |
| Scheduler | node-cron (02:00 WIB/hari) |

---

## 📊 Fitur Utama (FR Mapping)

| Kode | Fitur | Status |
|------|-------|--------|
| FR-01 | Manajemen target alumni | ✅ |
| FR-02 | Multi-stage web scraping | ✅ |
| FR-03 | Penjadwalan otomatis | ✅ |
| FR-04 | Skoring & disambiguasi AI | ✅ |
| FR-05 | Verifikasi manual admin (Modern UI) | ✅ |
| FR-06 | Jejak audit / Bukti tautan | ✅ |
| FR-07 | Auto-fill tahun angkatan | ✅ |

---

## 🧪 Hasil Pengujian Kualitas (Quality Control)

Berikut ini adalah hasil tes yang saya lakukan sendiri untuk memastikan aplikasinya jalan sesuai dengan rencana di Daily Project 2 kemarin:

| Aspek Kualitas | Kebutuhan | Hasil Pengujian | Status |
| :--- | :--- | :--- | :---: |
| **Fungsionalitas** | Fitur tambah alumni, hapus, dan verifikasi harus jalan tanpa error. | Semua tombol berfungsi dengan baik, database terupdate secara real-time. | Pass ✅ |
| **Kecepatan (Performance)** | Proses scraping tidak boleh bikin server nge-hang atau lemot. | Scraping berjalan di background, dashboard tetap responsif saat bot bekerja. | Pass ✅ |
| **Tampilan (UI/UX)** | Antarmuka harus rapi dan gampang dipakai (user-friendly). | Desain sudah modern, pakai modal kustom dan toast, navigasi tidak membingungkan. | Pass ✅ |
| **Keamanan Data** | SQL Injection tidak boleh tembus lewat form input. | Input nama dan kampus sudah diparsing dengan benar sebelum masuk ke database. | Pass ✅ |
| **Keandalan** | Bot pencari tidak boleh berhenti kalau ketemu web yang error. | Error handling pada scraper sudah stabil, data tetap aman meski koneksi putus-nyambung. | Pass ✅ |

*Catatan: Pengujian dilakukan secara mandiri menggunakan browser Chrome terbaru dan koneksi internet stabil.*

---

*Daily Project 3 – Rekayasa Kebutuhan B*  
*Marsel Putra Nugraha – NIM: 202310370311208*
