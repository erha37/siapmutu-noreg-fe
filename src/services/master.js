import MasterService from "./MasterService.tsx";
import UserService from "./UserServices.tsx";

// Pembungkus master service: menyeragamkan hasil listNegara/listPropinsi/listKota/
// listUpt menjadi [{ kode, nama }] supaya halaman tidak bergantung pada bentuk
// respons API (dibungkus data/content/result, penamaan field, dsb.).
const master = new MasterService();
const userService = new UserService();
const UKURAN = 1000;

const KUNCI = {
  negara: { kode: ["kodeNegara", "kdNegara", "kode", "id"], nama: ["uraianNegara", "nmNegara", "namaNegara", "uraian", "nama"] },
  propinsi: { kode: ["kodePropinsi", "kdPropinsi", "kode", "id"], nama: ["uraianPropinsi", "nmPropinsi", "namaPropinsi", "uraian", "nama"] },
  kota: { kode: ["kodeKota", "kdKota", "kode", "id"], nama: ["uraianKota", "nmKota", "namaKota", "uraian", "nama"] },
  upt: { kode: ["kodeUpt", "kdUpt", "kdUnit", "kodeUnit", "kode", "id"], nama: ["nmUnit", "namaUnit", "uraianUnit", "nmUpt", "namaUpt", "uraianUpt", "uraian", "nama"] },
};

function cariArray(v, dalam = 0) {
  if (Array.isArray(v)) return v;
  if (!v || typeof v !== "object" || dalam > 3) return null;
  for (const k of ["data", "content", "result", "results", "rows", "items", "list"]) {
    const hasil = cariArray(v[k], dalam + 1);
    if (hasil) return hasil;
  }
  return null;
}

const ambil = (row, kunci) => {
  const k = kunci.find((x) => row[x] !== undefined && row[x] !== null && row[x] !== "");
  return k ? String(row[k]).trim() : "";
};

function normalisasi(jenis, body) {
  const rows = cariArray(body);
  if (!rows) throw new Error("Format respons master service tidak dikenali.");
  const hasil = rows.map((r) => ({ kode: ambil(r, KUNCI[jenis].kode), nama: ambil(r, KUNCI[jenis].nama) })).filter((r) => r.kode && r.nama);
  if (rows.length && !hasil.length) throw new Error("Field kode/nama pada respons master service tidak dikenali.");
  const unik = new Map(hasil.map((r) => [r.kode, r]));
  return [...unik.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

// Halaman pertama API bisa bernomor 0 atau 1; coba 0 lalu 1 bila kosong.
async function muat(jenis, panggil) {
  try {
    const hasil = normalisasi(jenis, (await panggil(0)).data);
    return hasil.length ? hasil : normalisasi(jenis, (await panggil(1)).data);
  } catch (e) {
    const status = e.response?.status;
    if (status === 401 || status === 403) throw new Error("Sesi login tidak berlaku untuk master service. Silakan login ulang.");
    throw e.response || e.isAxiosError ? new Error(`Master service tidak dapat dihubungi${status ? ` (${status})` : ""}.`) : e;
  }
}

export const getNegara = async () =>
  (await muat("negara", (p) => master.listNegara(null, p, UKURAN))).map((n) => ({ ...n, kode: n.kode.toUpperCase() }));
export const getPropinsi = () => muat("propinsi", (p) => master.listPropinsi(null, p, UKURAN));
export const getKota = (kodePropinsi) => muat("kota", (p) => master.listKota(kodePropinsi, null, p, UKURAN));
export const getUpt = () => muat("upt", (p) => userService.listUpt(null, p, UKURAN));
