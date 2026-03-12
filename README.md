# AlumnusTrace 🎓
**Sistem Pelacakan Alumni Berbasis AI**

Aplikasi web untuk melacak rekam jejak digital alumni universitas secara otomatis menggunakan multi-stage web scraping dan algoritma skoring kecerdasan buatan.

---

## ⚡ Cara Jalankan Lokal

```bash
npm install
node server.js
```

Buka browser ke: `http://localhost:3000`

> Database akan otomatis dibuat saat server pertama kali berjalan.

---

## 🚀 Deploy ke Hosting Gratis (Rekomendasi: Railway)

### ✅ Opsi 1: Railway (Paling Mudah & Stabil)

**Railway** mendukung Node.js + SQLite secara native dan gratis hingga $5/bulan usage.

**Langkah:**
1. Buat akun di [railway.app](https://railway.app) (login via GitHub)
2. Push project ini ke GitHub terlebih dahulu:
   ```bash
   git init
   git add .
   git commit -m "Initial commit AlumnusTrace"
   git remote add origin https://github.com/USERNAME/alumnustrace.git
   git push -u origin main
   ```
3. Di Railway dashboard → klik **"New Project"** → **"Deploy from GitHub Repo"**
4. Pilih repository `alumnustrace`
5. Railway otomatis mendeteksi Node.js dan menjalankan `npm start`
6. Setelah deploy selesai → klik **"Settings"** → **"Generate Domain"** untuk mendapatkan URL publik gratis

**URL Anda akan seperti:** `https://alumnustrace-production.up.railway.app`

---

### ✅ Opsi 2: Render (Alternatif Gratis)

**Render** juga gratis namun server akan "tidur" setelah 15 menit tidak aktif.

**Langkah:**
1. Buat akun di [render.com](https://render.com)
2. Push ke GitHub seperti di atas
3. Klik **"New Web Service"** → pilih repo GitHub
4. Isi:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Klik **Deploy**

---

### ✅ Opsi 3: Glitch (Langsung Tanpa GitHub)

1. Buka [glitch.com](https://glitch.com)
2. Klik **"New Project"** → **"Import from GitHub"**
3. Masukkan URL repository Anda
4. Glitch langsung host — URL: `https://nama-project.glitch.me`

> ⚠️ Glitch gratis namun proyek "tidur" setelah 5 menit tidak aktif.

---

## 📋 Tabel Perbandingan Hosting Gratis

| Platform | Node.js | SQLite | Tidur? | Disk Persisten | URL Custom |
|----------|---------|--------|--------|----------------|------------|
| **Railway** ✨ | ✅ | ✅ | ❌ Tidak | ✅ Ya | ✅ Generate gratis |
| Render | ✅ | ⚠️ Reset deploy | ✅ Tidur 15 mnt | ❌ Tidak | ✅ Generate gratis |
| Glitch | ✅ | ✅ | ✅ Tidur 5 mnt | ✅ Ya | ❌ Subdomain saja |

---

## 🛠 Stack Teknologi

| Layer | Teknologi |
|-------|-----------|
| Frontend | HTML5, Vanilla CSS, Vanilla JS |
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
| FR-05 | Verifikasi manual admin | ✅ |
| FR-06 | Jejak audit (log) | ✅ |
| FR-07 | Auto-fill tahun angkatan | ✅ |

---

*Daily Project 3 – Rekayasa Kebutuhan*  
*Marsel Putra Nugraha – NIM: 202310370311208*
