let targetVerifyId = null;

// =============================================
// MODERNER UI HELPERS (Toast & Custom Confirm)
// =============================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Icon mapping
    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };

    toast.innerHTML = `
        <span style="font-weight:bold; font-size:1.1rem;">${icons[type] || '•'}</span>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function showConfirm(message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    const msgEl = document.getElementById('confirm-message');
    const okBtn = document.getElementById('confirm-ok');
    const cancelBtn = document.getElementById('confirm-cancel');
    
    msgEl.innerText = message;
    modal.classList.add('active');
    
    const close = () => {
        modal.classList.remove('active');
        okBtn.onclick = null;
        cancelBtn.onclick = null;
    };
    
    okBtn.onclick = () => {
        close();
        onConfirm();
    };
    
    cancelBtn.onclick = close;
}


// Saat Halaman dimuat, ambil data
document.addEventListener('DOMContentLoaded', () => {
    fetchStatistik();
    fetchAlumni();
});

// AMBIL STATISTIK
async function fetchStatistik() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        
        document.getElementById('stat-total').innerText = data.total || 0;
        document.getElementById('stat-teridentifikasi').innerText = data.teridentifikasi || 0;
        document.getElementById('stat-verifikasi').innerText = data.perlu_verifikasi || 0;
        document.getElementById('stat-belum').innerText = data.belum_dilacak || 0;
    } catch (error) {
        console.error("Gagal memuat statistik", error);
    }
}

// AMBIL DATA TABEL
async function fetchAlumni() {
    try {
        const response = await fetch('/api/alumni');
        const listAlumni = await response.json();
        
        const tbody = document.getElementById('alumni-table-body');
        tbody.innerHTML = '';

        if (listAlumni.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Tidak ada data alumni.</td></tr>`;
            return;
        }

        listAlumni.forEach(alumni => {
            const tr = document.createElement('tr');
            
            // Format Status Badge
            let statusBadge = `<span class="badge badge-gray">Idle</span>`;
            let aksiTombol = `<button class="btn btn-small btn-ghost" disabled style="opacity:0.5; cursor:default;">Menunggu...</button>`;

            if (alumni.status === 'Teridentifikasi') {
                statusBadge = `<span class="badge badge-success">✓ Teridentifikasi</span>`;
                aksiTombol = `<button class="btn btn-small btn-detail" onclick="openDetailModal(${alumni.id}, '${alumni.nama_lengkap}')">Detail Profil</button>`;
            } else if (alumni.status === 'Perlu Verifikasi') {
                statusBadge = `<span class="badge badge-warning">⚠ Perlu Verifikasi</span>`;
                aksiTombol = `<button class="btn btn-small btn-review" onclick="openVerifyModal(${alumni.id}, '${alumni.nama_lengkap}')">Review Manual</button>`;
            }

            tr.innerHTML = `
                <td>
                    <span class="td-title" style="display: block;">${alumni.nama_lengkap}</span>
                    <span class="td-sub" style="color: var(--primary); font-weight: 600;">${alumni.afiliasi}</span>
                    <span class="td-sub" style="font-size: 0.73rem;">Lacak terakhir: ${alumni.last_checked || '-'}</span>
                </td>
                <td>
                    <span style="font-weight: 600; font-size: 0.88rem;">${alumni.program_studi}</span>
                    <span class="td-sub">Angkatan ${alumni.tahun_lulus || '-'}</span>
                </td>
                <td style="max-width: 320px;">
                    <span style="font-size: 0.85rem; line-height: 1.5; color: var(--text-muted);">
                        ${alumni.pekerjaan_terbaru || '<span style="color:#94A3B8; font-style:italic;">Belum ada hasil temuan</span>'}
                    </span>
                </td>
                <td>${statusBadge}</td>
                <td>
                    <div class="action-group">
                        ${aksiTombol}
                        <button class="btn btn-small btn-delete" onclick="hapusAlumni(${alumni.id}, '${alumni.nama_lengkap}')">Hapus</button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

    } catch (error) {
        console.error("Gagal memuat tabel", error);
    }
}

// TRIGGER PELACAKAN MANUAL (DEMO)
async function triggerTracking() {
    const btnText = document.querySelector('.btn-text');
    const loader = document.getElementById('btnLoader');
    
    // Tampilan Loading
    btnText.style.display = 'none';
    loader.style.display = 'block';

    try {
        const res = await fetch('/api/trigger-tracking', { method: 'POST' });
        const result = await res.json();
        if(result.success) {
            // Refresh Data
            fetchStatistik();
            fetchAlumni();
            
            // Notification simpel
            showToast("Berhasil! Mesin pelacak telah selesai mengukur skor.");
        }
    } catch(err) {
        showToast("Gagal menjalankan! Error koneksi bot.", "error");
    } finally {
        btnText.style.display = 'block';
        loader.style.display = 'none';
    }
}

// LOGIKA FR-05 MODAL REVIEW MANUAL
async function openVerifyModal(alumniId, nama) {
    targetVerifyId = alumniId;
    const modalDetails = document.getElementById('modal-details');
    
    document.querySelector('.modal-header h2').innerText = `Verifikasi Manual: ${nama}`;
    document.getElementById('verifyModal').classList.add('active');
    
    // Ambil bukti (FR-06)
    modalDetails.innerHTML = '<p>Sedang Mengambil Jejak Audit...</p>';
    
    try {
        const res = await fetch(`/api/alumni/${alumniId}/logs`);
        const logs = await res.json();
        
        if (logs.length > 0) {
            const logHTML = logs.map(l => `
                <div class="jejak-item" style="display: flex; gap: 12px; align-items: flex-start;">
                    <input type="checkbox" class="log-checkbox" value="${l.id}" id="log_${l.id}" style="margin-top: 5px; transform: scale(1.2); cursor: pointer;">
                    <div>
                        <strong>Confidence Score (Sistem AI):</strong> ${l.confidence_score}% <br>
                        <strong>Keterangan:</strong> ${l.keterangan} <br>
                        <strong>Tautan Bukti Asli:</strong> <a href="${l.tautan_bukti}" target="_blank" style="color:var(--primary);">${l.sumber}</a> <br>
                        <small style="color:var(--text-muted); display:block; margin-top:8px;">Terdeteksi pada: ${l.waktu_pelacakan}</small>
                    </div>
                </div>
            `).join('');
            modalDetails.innerHTML = `
                <p style="margin-bottom:12px; color:var(--text-muted);">
                    Sistem kami mendeteksi multi-kandidat. Centang jejak mana saja yang <b>benar</b> merepresentasikan alumni ini, lalu klik Simpan Valid:
                </p>
                ${logHTML}
            `;
        } else {
             modalDetails.innerHTML = '<p>Tidak ada riwayat bukti terkait anomali profil ini.</p>';
        }

    } catch (e) {
        modalDetails.innerHTML = `<p style="color:red;">Error mengambil jejak: ${e.message}</p>`;
    }
}

function closeModal() {
    document.getElementById('verifyModal').classList.remove('active');
    targetVerifyId = null;
}

// KIRIM KEPUTUSAN ADMIN
async function aksiVerifikasi(statusBaru) {
    if (!targetVerifyId) return;

    // Ambil semua checkbox item jejak yang dicentang
    const checkedBoxes = document.querySelectorAll('.log-checkbox:checked');
    const validLogIds = Array.from(checkedBoxes).map(cb => parseInt(cb.value));

    if (statusBaru === 'Teridentifikasi' && validLogIds.length === 0) {
        showToast("Silakan centang setidaknya satu jejak rekaman yang valid sebelum menyimpan!", "warning");
        return;
    }

    try {
        const res = await fetch(`/api/alumni/${targetVerifyId}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status_baru: statusBaru, validLogIds: validLogIds })
        });

        const data = await res.json();
        if (data.success) {
            closeModal();
            fetchStatistik();
            fetchAlumni();
            showToast(data.message);
        } else {
            showToast(data.error, "error");
        }
    } catch (err) {
        showToast("Gagal mengubah status: " + err.message, "error");
    }
}

// LOGIKA MODAL DETAIL (Dengan Tombol Hapus per-Log)
let _currentDetailAlumniId = null; // Simpan ID aktif untuk refresh

async function openDetailModal(alumniId, nama) {
    _currentDetailAlumniId = alumniId;
    const detailBody = document.getElementById('detail-body');
    document.querySelector('#detailModal .modal-header h2').innerText = `Detail: ${nama}`;
    document.getElementById('detailModal').classList.add('active');
    
    detailBody.innerHTML = '<p>Sedang Mengambil Referensi Data...</p>';
    await muatLogDetail(alumniId);
}

async function muatLogDetail(alumniId) {
    const detailBody = document.getElementById('detail-body');
    try {
        const res = await fetch(`/api/alumni/${alumniId}/logs`);
        const logs = await res.json();
        
        if (logs.length > 0) {
            const logHTML = logs.map(l => `
                <div class="jejak-item" id="log-item-${l.id}">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                        <div style="flex:1;">
                            <strong>Confidence Score:</strong> <span style="color:var(--success); font-weight:bold;">${l.confidence_score}%</span><br>
                            <strong>Keterangan:</strong> ${l.keterangan}<br>
                            <strong>Sumber:</strong> <a href="${l.tautan_bukti}" target="_blank" style="color:var(--primary); font-weight:600;">${l.sumber}</a>
                            <small style="color:var(--text-muted); display:block; margin-top:6px;">Terdeteksi: ${l.waktu_pelacakan}</small>
                        </div>
                        <button onclick="hapusLog(${l.id}, ${alumniId})"
                            style="flex-shrink:0; padding:5px 10px; border-radius:6px; border:1.5px solid #FECACA; background:transparent; color:#EF4444; font-size:0.75rem; font-weight:600; cursor:pointer;"
                            title="Hapus rekam jejak ini">
                            ✕ Hapus
                        </button>
                    </div>
                </div>
            `).join('');
            
            detailBody.innerHTML = `
                <p style="margin-bottom:12px; color:var(--text-muted); font-size:0.85rem;">
                    Rekam jejak digital alumni. Anda dapat menghapus data yang tidak cocok.
                </p>
                ${logHTML}
            `;
        } else {
            detailBody.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:24px;">Semua rekam jejak telah dihapus atau tidak ada data.</p>';
        }
    } catch (e) {
        detailBody.innerHTML = `<p style="color:red;">Error: ${e.message}</p>`;
    }
}

async function hapusLog(logId, alumniId) {
    showConfirm('Hapus rekam jejak ini dari profil alumni?', async () => {
        try {
            const res = await fetch(`/api/logs/${logId}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                // Refresh konten modal tanpa menutupnya
                await muatLogDetail(alumniId);
                showToast("Rekam jejak berhasil dihapus");
            } else {
                showToast('Gagal menghapus: ' + data.error, "error");
            }
        } catch (e) {
            showToast('Error: ' + e.message, "error");
        }
    });
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('active');
    _currentDetailAlumniId = null;
}

// ==== FITUR TAMBAH TARGET BARU (FR-01 Dinamis) ====
function toggleForm() {
    const f = document.getElementById('add-form-section');
    f.style.display = f.style.display === 'none' ? 'block' : 'none';
}

async function submitTarget(e) {
    e.preventDefault();
    const payload = {
        nama_lengkap: document.getElementById('target_nama').value,
        afiliasi: document.getElementById('target_kampus').value,
        program_studi: document.getElementById('target_prodi').value,
        tahun_lulus: document.getElementById('target_tahun').value
    };

    try {
        const res = await fetch('/api/alumni/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await res.json();
        if(result.success) {
            document.getElementById('form-tambah').reset();
            toggleForm();
            fetchStatistik();
            fetchAlumni();
            showToast("Target berhasil ditambahkan. Silakan klik 'Jalankan Pelacakan Web' untuk mencari profil aslinya di Internet.");
        } else {
            showToast(result.error, "error");
        }
    } catch (err) {
        showToast("Error menambahkan target: " + err.message, "error");
    }
}

// HAPUS ALUMNI
async function hapusAlumni(id, nama) {
    showConfirm(`Apakah Anda yakin ingin menghapus data alumni "${nama}" secara permanen? Data log riwayat pencarian juga akan terhapus.`, async () => {
        try {
            const res = await fetch(`/api/alumni/${id}`, {
                method: 'DELETE'
            });
            const result = await res.json();
            
            if (result.success) {
                showToast("Data berhasil dihapus!");
                fetchStatistik();
                fetchAlumni();
            } else {
                showToast("Gagal menghapus data: " + result.error, "error");
            }
        } catch (err) {
            showToast("Terjadi kesalahan koneksi saat menghapus.", "error");
        }
    });
}

