const axios = require('axios');
const cheerio = require('cheerio'); // Library baru untuk baca DOM HTML

// Fungsi Tarik Data dari Internet Asli (Menggunakan Yahoo Search HTML agar tidak terkena SSL Alert)
async function fetchDataDariInternet(queryDinamis) {
    console.log(`[Scraper Asli] Menyelami Internet untuk: "${queryDinamis}"`);
    let semuaHasil = [];
    
    // MENGAMBIL LEBIH BANYAK DATA: Looping 5 Halaman Yahoo (sekitar 50 hasil)
    for (let page = 0; page < 5; page++) {
        let bCode = (page * 10) + 1; // Halaman 1: b=1, Hal 2: b=11, Hal 3: b=21
        try {
            const urlPencarian = `https://search.yahoo.com/search?p=${encodeURIComponent(queryDinamis)}&b=${bCode}`;
            
            const response = await axios.get(urlPencarian, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });

            const $ = cheerio.load(response.data);
            let adaHasil = false;

            // Parsing Table result dari Yahoo
            $('.compTitle').each((i, el) => {
                const titleElement = $(el).find('a');
                const title = titleElement.text().trim();
                let urlAsli = titleElement.attr('href');
                
                // Mengambil Snippet teks di bawah Judul
                const snip = $(el).parent().find('.compText').text().trim() || $(el).parent().text().trim();
                
                // Dekode URL Redirect Yahoo (RU=...) jadi Tautan Web Asli (LinkedIn)
                if(urlAsli && urlAsli.includes('RU=')) {
                    try {
                        const match = urlAsli.match(/RU=([^/]+)/);
                        if(match) urlAsli = decodeURIComponent(match[1]);
                    } catch(err) {}
                }

                // Memastikan data valid dan BUKAN "Pencarian Terkait"
                if (title && !title.toLowerCase().includes('searches related')) {
                    semuaHasil.push({
                        // Menggabungkan Judul dan Snippet agar AI leluasa mencari kata kunci
                        sinyal_nama: title + " " + snip, 
                        sinyal_pekerjaan: snip, 
                        sinyal_afiliasi: snip, 
                        sinyal_tahun: snip,
                        sumber: title || "Yahoo Search Engine", // Menampilkan Judul web untuk referensi admin
                        link: urlAsli || "Link Disembunyikan"
                    });
                    adaHasil = true;
                }
            });

            // Jika tidak ada hasil lagi di halaman ini, stop paginasi
            if (!adaHasil) break;
            
            // Jeda 1 detik agar aman dari blokir
            await new Promise(res => setTimeout(res, 1000));

        } catch (error) {
            console.error("Gagal menarik halaman", page + 1, error.message);
            break;
        }
    }
    
    console.log(`[+] Ditemukan Total ${semuaHasil.length} jejak publik.`);
    return semuaHasil;
}


// IMPLEMENTASI ALGORITMA SKORING KANDIDAT (Tahap 7 FR-04 PDF)
function hitungBobotKecocokan(targetMaster, kandidatInternet) {
    let totalSkor = 0;
    let matchNama = 0;
    
    const namaMaster = targetMaster.nama_lengkap.toLowerCase();
    const namaPisah = namaMaster.split(" ");
    
    // Gabung semua sinyal (Judul, Snippet Url)
    const teksTerkumpul = (kandidatInternet.sinyal_nama + " " + kandidatInternet.sinyal_pekerjaan).toLowerCase();

    // +60 Skor Superior jika Nama Lengkap Ditemukan Persis (Utuh)
    if (teksTerkumpul.includes(namaMaster)) {
        matchNama = 60;
    } else {
        // Skor Parsial: Hitung berapa jumlah blok kata nama yang muncul
        let kataCocok = 0;
        namaPisah.forEach(kata => {
            if (kata.length > 2 && teksTerkumpul.includes(kata)) {
                kataCocok++;
            }
        });
        
        if (kataCocok > 0) {
            // Makin banyak kata namanya yang tembus, makin besar nilai (Max 40)
            matchNama = Math.floor((kataCocok / namaPisah.length) * 40);
        }
    }
    totalSkor += matchNama;
    
    // +40 Mutlak Jika Kampus/Afiliasi Tembus
    const namaKampus = targetMaster.afiliasi.toLowerCase();
    const regexKampus = new RegExp(`(${namaKampus}|umm|muhammadiyah malang|universitas muhammadiyah)`, "i");
    if (regexKampus.test(teksTerkumpul)) {
        totalSkor += 40;
    }
    
    // +20 Untuk Jurusan atau Bidang
    const regexProdi = new RegExp(targetMaster.program_studi.toLowerCase().split(" ")[0], "i");
    const regexUmum = new RegExp("(engineer|developer|software|analyst|dokter|dosen|guru|student|mahasiswa|lulusan|alumni)", "i");
    if (regexProdi.test(teksTerkumpul) || regexUmum.test(teksTerkumpul)) {
        totalSkor += 20;
    }

    return { totalSkor, matchNama };
}

// FUNGSI UTAMA: SIKLUS PELACAKAN (Tahap 1 hingga 9 PDF)
async function runScrapingCycle(db) {
    return new Promise((resolve, reject) => {
        // Tarik Target Alumni yang 'Belum Dilacak'
        db.all("SELECT * FROM alumni WHERE status = 'Belum Dilacak'", [], async (err, targets) => {
            if (err) return reject(err);
            if (targets.length === 0) {
                console.log("[Scraper] Tidak ada target yang perlu dilacak saat ini.");
                return resolve();
            }

            for (let i = 0; i < targets.length; i++) {
                const target = targets[i];
                console.log(`\nMenganalisis Target ID-${target.id}: ${target.nama_lengkap} (${target.program_studi})`);

                // TAHAP 1: UTAMAKAN NAMA ORANG KETAT + KAMPUS NATURAL
                let queryTahap1 = `"${target.nama_lengkap}" ${target.afiliasi}`;
                let hasilJejakInternet = await fetchDataDariInternet(queryTahap1);
                
                let kandidatTerbaik = null;
                let skorTertinggi = 0;
                let kandidatPotensial = [];

                for (const hasil of hasilJejakInternet) {
                    const { totalSkor: skorSkrg, matchNama } = hitungBobotKecocokan(target, hasil);
                    
                    // Threshold Tahap 1: Nama Parsial (20+) DAN Skor Total (40+)
                    if (matchNama >= 20 && skorSkrg >= 40) {
                        kandidatPotensial.push({ ...hasil, skorAsli: skorSkrg });
                    }
                    if (skorSkrg > skorTertinggi) {
                        skorTertinggi = skorSkrg;
                        kandidatTerbaik = hasil;
                    }
                }

                // TAHAP 2: Nama Natural + Kampus (Fallback jika Tahap 1 < 80)
                if (skorTertinggi < 80) {
                    console.log(`[Scraper] Tahap 2: Fallback pencarian natural untuk ${target.nama_lengkap}.`);
                    let queryTahap2 = `${target.nama_lengkap} ${target.afiliasi}`;
                    let hasilJejakLonggar = await fetchDataDariInternet(queryTahap2);
                    
                    for (const hasil of hasilJejakLonggar) {
                        const { totalSkor: skorSkrg, matchNama } = hitungBobotKecocokan(target, hasil);
                        
                        // Threshold Tahap 2: Sama — Nama Parsial (20+) DAN Skor Total (40+)
                        if (matchNama >= 20 && skorSkrg >= 40) {
                            kandidatPotensial.push({ ...hasil, skorAsli: skorSkrg });
                        }
                        if (skorSkrg > skorTertinggi) {
                            skorTertinggi = skorSkrg;
                            kandidatTerbaik = hasil;
                        }
                    }
                }

                // TAHAP 3: Nama Penuh + Program Studi (Menangkap artikel/berita spesifik)
                {
                    let queryTahap3 = `"${target.nama_lengkap}" ${target.program_studi}`;
                    console.log(`[Scraper] Tahap 3: Pencarian Berita/Artikel -> ${queryTahap3}`);
                    let hasilJejakArtikel = await fetchDataDariInternet(queryTahap3);
                    
                    for (const hasil of hasilJejakArtikel) {
                        const { totalSkor: skorSkrg, matchNama } = hitungBobotKecocokan(target, hasil);
                        
                        // Khusus Tahap 3: Nama Lengkap Eksak Mutlak (60 == persis cocok penuh)
                        if (matchNama >= 60) {
                            kandidatPotensial.push({ ...hasil, skorAsli: skorSkrg || 45 });
                        }
                        if (skorSkrg > skorTertinggi) {
                            skorTertinggi = skorSkrg;
                            kandidatTerbaik = hasil; 
                        }
                    }
                }

                // Filter duplikat di kandidat potensial berdasarkan Judul Link agar modal tidak kembar ganda
                const unikKandidatSet = new Set();
                const kandidatPotensialUnik = kandidatPotensial.filter(pot => {
                    if(!unikKandidatSet.has(pot.link)) {
                        unikKandidatSet.add(pot.link);
                        return true;
                    }
                    return false;
                }).sort((a, b) => b.skorAsli - a.skorAsli); // Urutkan dari skor tertinggi


                // =====================================================
                // TAHAP PENENTUAN STATUS (Algoritma Kecocokan 75%)
                // Prinsip: Alumni otomatis Teridentifikasi jika > 75%
                // dari kandidat yang ditemukan memiliki KECOCOKAN KUAT
                // (Nama Lengkap Persis + Universitas Terkonfirmasi)
                // =====================================================
                let statusAkhir = 'Belum Dilacak';

                if (kandidatTerbaik) {
                    let keteranganMaster = "";
                    let tahunDiperbarui = target.tahun_lulus;

                    // EKSTRAKSI TAHUN LULUS (Jika dari awal kosong / strip)
                    if (!tahunDiperbarui || tahunDiperbarui === "" || tahunDiperbarui === "-") {
                        const teksBukti = kandidatTerbaik.sinyal_nama + " " + kandidatTerbaik.sinyal_pekerjaan;
                        const matchTahun = teksBukti.match(/\b(19|20)\d{2}\b/);
                        if (matchTahun) {
                            tahunDiperbarui = matchTahun[0];
                        }
                    }

                    // HITUNG PERSENTASE KECOCOKAN (Nama + Universitas)
                    const namaKampus = target.afiliasi.toLowerCase();
                    const regexKampusCheck = new RegExp(`(${namaKampus}|umm|muhammadiyah malang|universitas muhammadiyah)`, "i");

                    let jumlahKokohNamaKampus = 0;
                    for (const pot of kandidatPotensialUnik) {
                        const teksPot = (pot.sinyal_nama + " " + pot.sinyal_pekerjaan).toLowerCase();
                        const namaUtuhCocok = teksPot.includes(target.nama_lengkap.toLowerCase());
                        const kampusCocok = regexKampusCheck.test(teksPot);
                        if (namaUtuhCocok && kampusCocok) {
                            jumlahKokohNamaKampus++;
                        }
                    }

                    const totalKandidat = kandidatPotensialUnik.length;
                    const persenKokoh = totalKandidat > 0 ? (jumlahKokohNamaKampus / totalKandidat) * 100 : 0;

                    console.log(`[Status] ${target.nama_lengkap}: ${jumlahKokohNamaKampus}/${totalKandidat} kandidat match Nama+Kampus (${persenKokoh.toFixed(1)}%)`);

                    // KEPUTUSAN BERDASARKAN PERSENTASE
                    if (persenKokoh > 70 && jumlahKokohNamaKampus >= 1) {
                        // > 70% kandidat cocok Nama + Universitas → Auto Teridentifikasi
                        statusAkhir = 'Teridentifikasi';
                        keteranganMaster = kandidatTerbaik.sinyal_pekerjaan;
                        db.run("UPDATE alumni SET pekerjaan_terbaru = ?, status = ?, tahun_lulus = ?, last_checked = CURRENT_TIMESTAMP WHERE id = ?", 
                               [keteranganMaster, statusAkhir, tahunDiperbarui, target.id]);
                        console.log(`[Auto] ${target.nama_lengkap} → TERIDENTIFIKASI (${persenKokoh.toFixed(1)}% match kuat)`);

                    } else if (persenKokoh > 0 || skorTertinggi >= 50) {
                        // Ada temuan tapi tidak cukup bukti kuat (< 75%) → Perlu Verifikasi Admin
                        statusAkhir = 'Perlu Verifikasi';
                        keteranganMaster = kandidatTerbaik.sinyal_pekerjaan;
                        db.run("UPDATE alumni SET status = ?, pekerjaan_terbaru = ?, tahun_lulus = ?, last_checked = CURRENT_TIMESTAMP WHERE id = ?", 
                               [statusAkhir, keteranganMaster, tahunDiperbarui, target.id]);
                        console.log(`[Manual] ${target.nama_lengkap} → PERLU VERIFIKASI (hanya ${persenKokoh.toFixed(1)}% match kuat)`);

                    } else {
                        // Tidak ada temuan yang bermakna
                        statusAkhir = 'Belum Dilacak';
                        db.run("UPDATE alumni SET last_checked = CURRENT_TIMESTAMP WHERE id = ?", [target.id]);
                        console.log(`[Miss] ${target.nama_lengkap} → Tidak ditemukan bukti yang cukup`);
                    }

                    // TAHAP 8: SIMPAN BUKTI AUDIT MULTIPLE (FR-06) - Permintaan User: Simpan Keduanya/Lebih
                    // Sehingga admin bisa melihat apakah dia lulusan UMSIDA atau UMM di modal layar
                    for (const pot of kandidatPotensialUnik) {
                        let ketLog = `Ditemukan dengan keyakinan ${pot.skorAsli}%. Teks Bukti: ${pot.sinyal_pekerjaan.substring(0, 100)}...`;
                        db.run(`INSERT INTO tracking_logs (alumni_id, sumber, confidence_score, tautan_bukti, keterangan) 
                                VALUES (?, ?, ?, ?, ?)`,
                                [target.id, pot.sumber, pot.skorAsli, pot.link, ketLog]);
                    }

                } else {
                     db.run("UPDATE alumni SET last_checked = CURRENT_TIMESTAMP WHERE id = ?", [target.id]);
                }
            } // end loop targets
            console.log("\n[Scraper] Siklus Selesai.\n");
            resolve();
        });
    });
}

module.exports = {
    runScrapingCycle
};
