const BASE = "/api";

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request gagal (${res.status})`);
  }
  return res.json();
}

// Identitas pengguna untuk riwayat proses di backend.
function headers(json = true) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    // data login rusak: kirim tanpa identitas
  }
  const h = json ? { "Content-Type": "application/json" } : {};
  if (user?.userId) h["X-User-Id"] = String(user.userId);
  const nama = user?.nama || user?.username;
  if (nama) h["X-User-Name"] = encodeURIComponent(nama);
  return h;
}

const kirim = (method, path, data) =>
  fetch(`${BASE}${path}`, { method, headers: headers(), body: data === undefined ? undefined : JSON.stringify(data) }).then(handle);

export const api = {
  getMeta: () => fetch(`${BASE}/meta`).then(handle),
  listPermohonan: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return fetch(`${BASE}/permohonan${qs ? "?" + qs : ""}`).then(handle);
  },
  getPermohonan: (id) => fetch(`${BASE}/permohonan/${id}`).then(handle),
  createPermohonan: (data) => kirim("POST", "/permohonan", data),
  updatePermohonan: (id, data) => kirim("PUT", `/permohonan/${id}`, data),
  transisi: (id, payload) => kirim("POST", `/permohonan/${id}/transisi`, payload),
  uploadDokumen: (file) => {
    const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    return fetch(`${BASE}/dokumen?ext=${encodeURIComponent(ext)}`, { method: "POST", headers: headers(false), body: file }).then(handle);
  },

  // Surat permohonan (jenis SURAT) & nota dinas (jenis NODIN)
  kandidatNegara: (jenis) => fetch(`${BASE}/surat/kandidat?jenis=${jenis}`).then(handle),
  kandidatPermohonan: (jenis, negara) => fetch(`${BASE}/surat/kandidat?jenis=${jenis}&negara=${encodeURIComponent(negara)}`).then(handle),
  templateSurat: (jenis, negara) => fetch(`${BASE}/surat/template?jenis=${jenis}&negara=${encodeURIComponent(negara)}`).then(handle),
  listSurat: (params) => fetch(`${BASE}/surat?${new URLSearchParams(params)}`).then(handle),
  getSurat: (id) => fetch(`${BASE}/surat/${id}`).then(handle),
  createSurat: (data) => kirim("POST", "/surat", data),
  updateSurat: (id, data) => kirim("PUT", `/surat/${id}`, data),
  hapusSurat: (id) => kirim("DELETE", `/surat/${id}`),
  aksiSurat: (id, data) => kirim("POST", `/surat/${id}/aksi`, data),
  inputNoreg: (id, items) => kirim("POST", `/surat/${id}/noreg`, { items }),
  tolakNegara: (id, noregIds, catatan) => kirim("POST", `/surat/${id}/tolak-negara`, { noregIds, catatan }),
};
