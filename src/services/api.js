const BASE = "/api";

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request gagal (${res.status})`);
  }
  return res.json();
}

// Identitas pengguna: dipakai backend untuk membatasi data dan mencatat riwayat.
function headers(json = true) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    // data login rusak: kirim tanpa identitas
  }
  const h = json ? { "Content-Type": "application/json" } : {};
  if (user?.userId) h["X-User-Id"] = String(user.userId);
  if (user?.roleId) h["X-User-Role"] = String(user.roleId);
  if (user?.kodeTrader) h["X-User-Trader"] = String(user.kodeTrader);
  if (user?.npwp) h["X-User-Npwp"] = String(user.npwp);
  const nama = user?.nama || user?.username;
  if (nama) h["X-User-Name"] = encodeURIComponent(nama);
  return h;
}

const ambil = (path) => fetch(`${BASE}${path}`, { headers: headers(false) }).then(handle);

// PDF dan berkas unggahan: diambil dengan identitas, jadi tidak bisa lewat tautan langsung.
export async function ambilBerkas(url) {
  const res = await fetch(url, { headers: headers(false) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Berkas gagal dimuat (${res.status})`);
  return res.blob();
}

const kirim = (method, path, data) =>
  fetch(`${BASE}${path}`, { method, headers: headers(), body: data === undefined ? undefined : JSON.stringify(data) }).then(handle);

export const api = {
  getMeta: () => ambil("/meta"),
  listPermohonan: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return ambil(`/permohonan${qs ? "?" + qs : ""}`);
  },
  getPermohonan: (id) => ambil(`/permohonan/${id}`),
  createPermohonan: (data) => kirim("POST", "/permohonan", data),
  updatePermohonan: (id, data) => kirim("PUT", `/permohonan/${id}`, data),
  transisi: (id, payload) => kirim("POST", `/permohonan/${id}/transisi`, payload),
  uploadDokumen: (file) => {
    const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    return fetch(`${BASE}/dokumen?ext=${encodeURIComponent(ext)}`, { method: "POST", headers: headers(false), body: file }).then(handle);
  },

  // Surat permohonan (jenis SURAT) & nota dinas (jenis NODIN)
  kandidatNegara: (jenis) => ambil(`/surat/kandidat?jenis=${jenis}`),
  kandidatPermohonan: (jenis, negara) => ambil(`/surat/kandidat?jenis=${jenis}&negara=${encodeURIComponent(negara)}`),
  templateSurat: (jenis, negara) => ambil(`/surat/template?jenis=${jenis}&negara=${encodeURIComponent(negara)}`),
  listSurat: (params) => ambil(`/surat?${new URLSearchParams(params)}`),
  getSurat: (id) => ambil(`/surat/${id}`),
  createSurat: (data) => kirim("POST", "/surat", data),
  updateSurat: (id, data) => kirim("PUT", `/surat/${id}`, data),
  hapusSurat: (id) => kirim("DELETE", `/surat/${id}`),
  aksiSurat: (id, data) => kirim("POST", `/surat/${id}/aksi`, data),
  inputNoreg: (id, items) => kirim("POST", `/surat/${id}/noreg`, { items }),
  tolakNegara: (id, noregIds, catatan) => kirim("POST", `/surat/${id}/tolak-negara`, { noregIds, catatan }),
};
