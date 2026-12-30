// Daftar role yang dikirim backend setelah login (field roleId pada data user).
export const ROLE_LABELS = {
  1: "Administrator",
  2: "Admin UPT",
  3: "Operator UPT",
  4: "Admin Perusahaan",
  5: "Operator Perusahaan",
  6: "Verifikator Pusat",
  7: "Verifikator UPT",
  11: "Kepala Pusat",
  12: "Kepala BPPMHKP",
};

export function roleLabel(roleId) {
  return ROLE_LABELS[roleId] || (roleId != null ? `Role ${roleId}` : "-");
}

// Role mana saja yang boleh menjalankan aksi pada tiap tahap alur proses
// (lihat backend/src/workflow/stages.js untuk definisi 11 tahapnya).
// Catatan sementara (sampai role "Tim Kerja"/"Ketua Tim Kerja" tersedia di
// backend): tahap 4 untuk sementara memakai role 6
// (Verifikator Pusat), sesuai arahan — role tersebut yang memproses
// permohonan selama role khusus untuk tahap-tahap itu belum dibuat.
export const STAGE_ROLES = {
  1: [4, 5], // Ajukan ulang setelah dikembalikan — UPI/Pelaku Usaha (Admin/Operator Perusahaan)
  2: [6], // Verifikasi Permohonan — Verifikator Pusat
  3: [3, 6, 7], // Konsep Surat — Operator UPT / Verifikator
  4: [6], // Rekomendasi — sementara Verifikator Pusat (pengganti Ketua Tim Kerja)
  5: [11], // Persetujuan — Kepala Pusat
  6: [3, 6, 7], // Kirim Surat ke Negara Tujuan — Operator UPT / Verifikator
  7: [3, 6, 7], // Terima Balasan Negara Tujuan — Operator UPT / Verifikator
  8: [3, 6, 7], // Input No. Reg ke SiapMutu — Operator UPT / Verifikator
  9: [3, 6, 7], // Konsep & Kirim Nodin ke Kepala BPPMHKP — Operator UPT / Verifikator
  10: [12], // Terbit Sertifikat — Kepala BPPMHKP
};

// Pembatalan permohonan: pemilik permohonan (UPI) atau Verifikator Pusat.
export const BATAL_ROLES = [4, 5, 6];

// Pelaku usaha: Admin/Operator Perusahaan. Backend membatasi datanya per kodeTrader.
export const PELAKU_ROLES = [4, 5];
export const isPelakuUsaha = (roleId) => PELAKU_ROLES.includes(Number(roleId));

// Administrator (role 1) selalu memiliki akses penuh ke seluruh tahap/fitur,
// di luar pemetaan STAGE_ROLES di atas.
export const ADMIN_ROLE_ID = 1;

export function allowedRolesForStage(stage) {
  return STAGE_ROLES[stage] || [];
}

export function stageRoleLabel(stage) {
  return allowedRolesForStage(stage).map(roleLabel).join(" / ") || "-";
}

// Dipakai untuk pengecekan akses: true jika roleId adalah Administrator,
// atau termasuk dalam daftar role yang diizinkan.
export function hasRoleAccess(roleId, allowedRoles) {
  const r = Number(roleId);
  if (r === ADMIN_ROLE_ID) return true;
  return (allowedRoles || []).includes(r);
}
