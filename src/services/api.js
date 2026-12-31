import axios from "axios";

const BASE = "/api";
const urlFile = import.meta.env.VITE_PUBLIC_API_URL_FILE;

// Token kedaluwarsa atau ditolak: hapus sesi, lalu minta login ulang.
function sesiHabis() {
  for (const k of ["loginData", "token", "refreshToken", "user"]) localStorage.removeItem(k);
  window.location.replace("/login?sesi=habis");
}

async function handle(res) {
  if (res.status === 401) sesiHabis();
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request gagal (${res.status})`);
  }
  return res.json();
}

// Token diperiksa backend; header X-User-* hanya cadangan untuk data yang tidak ada di token.
function headers(json = true) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    // data login rusak: kirim tanpa identitas
  }
  const h = json ? { "Content-Type": "application/json" } : {};
  h.Authorization = `Bearer ${localStorage.getItem("token") || ""}`;
  if (user?.userId) h["X-User-Id"] = String(user.userId);
  if (user?.roleId) h["X-User-Role"] = String(user.roleId);
  if (user?.kodeTrader) h["X-User-Trader"] = String(user.kodeTrader);
  const nama = user?.nama || user?.username;
  if (nama) h["X-User-Name"] = encodeURIComponent(nama);
  return h;
}

const ambil = (path) => fetch(`${BASE}${path}`, { headers: headers(false) }).then(handle);

// File upload terpisah (ke file server), bukan ke backend.
function putDokumen(fileID, file) {
  const formData = new FormData();
  formData.append("file", file);
  return axios.post(urlFile + "/upload?nomorAju=" + fileID, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

// Alamat dokumen: URL file server apa adanya; berkas lama lewat backend.
export const urlDokumen = (path) => (path.startsWith(urlFile + "/") ? path : `${BASE}/dokumen/${path}`);
// URLSearchParams dipakai karena decodeURIComponent melempar galat pada "%" yang rusak.
export const namaDokumen = (path) => new URLSearchParams("n=" + path.split("/").pop()).get("n");

// Identitas hanya dikirim ke backend sendiri, tidak ke file server.
export async function ambilBerkas(url) {
  const lokal = url.startsWith(BASE);
  const res = await fetch(url, lokal ? { headers: headers(false) } : undefined);
  if (lokal && res.status === 401) sesiHabis();
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Berkas gagal dimuat (${res.status})`);
  return res.blob();
}

const kirim = (method, path, data) =>
  fetch(`${BASE}${path}`, { method, headers: headers(), body: data === undefined ? undefined : JSON.stringify(data) }).then(handle);

export const api = {
  getMeta: () => ambil("/meta"),
  getTrader: () => ambil("/trader"),
  getDashboard: (params) => ambil(`/dashboard?${new URLSearchParams(params)}`),
  cariTrader: (npwp) => kirim("POST", "/trader/cari", { npwp }),
  cocokkanTrader: (npwp) => kirim("POST", "/trader", { npwp }),
  listPermohonan: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return ambil(`/permohonan${qs ? "?" + qs : ""}`);
  },
  getPermohonan: (id) => ambil(`/permohonan/${id}`),
  createPermohonan: (data) => kirim("POST", "/permohonan", data),
  updatePermohonan: (id, data) => kirim("PUT", `/permohonan/${id}`, data),
  transisi: (id, payload) => kirim("POST", `/permohonan/${id}/transisi`, payload),
  // fileId baru per unggahan supaya dua berkas bernama sama tidak saling menimpa.
  uploadDokumen: async (file) => {
    const fileId = crypto.randomUUID();
    try {
      await putDokumen(fileId, file);
    } catch (e) {
      throw new Error(`Berkas "${file.name}" gagal diunggah ke file server${e.response ? ` (${e.response.status})` : ""}.`);
    }
    return `${urlFile}/view/${fileId}/${encodeURIComponent(file.name)}`;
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
