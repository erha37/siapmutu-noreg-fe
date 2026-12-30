import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../../services/api.js";
import { useAuth } from "../../AuthContext.jsx";
import { allowedRolesForStage, hasRoleAccess, roleLabel } from "../../roles.js";
import { JENIS } from "./jenis.js";

const KOLOM = ["nomor", "tanggal", "lampiran", "perihal", "kepada", "dari", "pembuka", "penutup", "ttdNama", "ttdJabatan", "ttdTempat"];
const kosong = Object.fromEntries(KOLOM.map((k) => [k, ""]));

export default function FormSurat({ jenis }) {
  const j = JENIS[jenis];
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { roleId } = useAuth();
  const boleh = hasRoleAccess(roleId, allowedRolesForStage(j.tahapSusun));

  const [negaraList, setNegaraList] = useState([]);
  const [negara, setNegara] = useState(id ? "" : params.get("negara") || "");
  const [items, setItems] = useState([]);
  const [pilih, setPilih] = useState(new Set());
  const [isi, setIsi] = useState(kosong);
  const [cari, setCari] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!boleh || id) return;
    api.kandidatNegara(jenis).then(setNegaraList).catch((e) => setErr(e.message));
  }, [jenis, id, boleh]);

  // Ubah: isi dari surat tersimpan, ditambah kandidat lain dari negara yang sama.
  useEffect(() => {
    if (!boleh || !id) return;
    setLoading(true);
    api
      .getSurat(id)
      .then(async (s) => {
        if (s.jenis !== jenis || !s.bisaDiubah) throw new Error("Dokumen ini sudah diajukan sehingga tidak dapat diubah.");
        const kandidat = await api.kandidatPermohonan(jenis, s.kodeNegara);
        setNegaraList([{ kode: s.kodeNegara, nama: s.negara, jumlah: s.items.length + kandidat.length }]);
        setNegara(s.kodeNegara);
        setItems([...s.items, ...kandidat]);
        setPilih(new Set(s.items.map((i) => i.noregId)));
        setIsi(Object.fromEntries(KOLOM.map((k) => [k, s[k]])));
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [id, jenis, boleh]);

  // Baru: setiap ganti negara, muat permohonan & redaksi baku negara tersebut.
  useEffect(() => {
    if (!boleh || id) return;
    setItems([]);
    setPilih(new Set());
    if (!negara) return;
    let aktif = true;
    setLoading(true);
    setErr("");
    Promise.all([api.kandidatPermohonan(jenis, negara), api.templateSurat(jenis, negara)])
      .then(([k, t]) => {
        if (!aktif) return;
        setItems(k);
        setIsi((lama) => ({ ...lama, ...t }));
      })
      .catch((e) => aktif && setErr(e.message))
      .finally(() => aktif && setLoading(false));
    return () => {
      aktif = false;
    };
  }, [negara, id, jenis, boleh]);

  if (!boleh) {
    return <div className="info-banner alert-error">⚠ Akun Anda ({roleLabel(roleId)}) tidak memiliki akses untuk menyusun {j.nama.toLowerCase()}.</div>;
  }

  const kunci = cari.trim().toLowerCase();
  const tampil = kunci ? items.filter((i) => `${i.id} ${i.namaUPI}`.toLowerCase().includes(kunci)) : items;
  const bisaPilih = tampil.filter((i) => i.appendixLengkap);
  const semua = bisaPilih.length > 0 && bisaPilih.every((i) => pilih.has(i.noregId));

  function toggle(noregId) {
    const s = new Set(pilih);
    s.has(noregId) ? s.delete(noregId) : s.add(noregId);
    setPilih(s);
  }
  function toggleSemua() {
    const s = new Set(pilih);
    bisaPilih.forEach((i) => (semua ? s.delete(i.noregId) : s.add(i.noregId)));
    setPilih(s);
  }

  async function simpan() {
    setBusy(true);
    setErr("");
    try {
      const data = { ...isi, noregIds: [...pilih] };
      const s = id ? await api.updateSurat(id, data) : await api.createSurat({ ...data, jenis, kodeNegara: negara });
      // Halaman detail langsung membuka modal PDF setelah konsep disimpan.
      navigate(`${j.basis}/${s.id}`, { replace: true, state: { bukaPdf: true } });
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  const input = (k, label, props = {}) => (
    <div className={"field" + (props.lebar ? " span-2" : "")}>
      <label>{label}</label>
      {props.area ? (
        <textarea value={isi[k]} rows={props.area} onChange={(e) => setIsi({ ...isi, [k]: e.target.value })} />
      ) : (
        <input type={props.type || "text"} maxLength={props.max} placeholder={props.placeholder} value={isi[k]} onChange={(e) => setIsi({ ...isi, [k]: e.target.value })} />
      )}
    </div>
  );

  return (
    <div>
      <div className="page-banner">
        <div>
          <h1>
            {j.ikon} {id ? "Ubah" : "Buat"} {j.nama}
          </h1>
          <p>{j.subtitle}</p>
        </div>
        <div className="page-banner-actions">
          <button className="btn btn-outline" onClick={() => navigate(-1)}>
            Batal
          </button>
        </div>
      </div>

      {err && <div className="info-banner alert-error">⚠ {err}</div>}

      <div className="card card-pad" style={{ marginBottom: 18 }}>
        <p className="form-section-title">1. Pilih negara dan permohonan</p>
        <div className="form-grid">
          <div className="field">
            <label>Negara Tujuan *</label>
            <select value={negara} disabled={!!id} onChange={(e) => setNegara(e.target.value)}>
              <option value="">-- Pilih negara --</option>
              {negaraList.map((n) => (
                <option key={n.kode} value={n.kode}>
                  {n.nama} ({n.jumlah} permohonan)
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Cari permohonan</label>
            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="No. permohonan atau nama UPI" />
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Memuat permohonan...</div>
        ) : !negara ? (
          <div className="empty-state">{negaraList.length ? "Pilih negara untuk menampilkan permohonannya." : j.kosong}</div>
        ) : tampil.length === 0 ? (
          <div className="empty-state">Tidak ada permohonan yang dapat dipilih.</div>
        ) : (
          <div className="table-wrap" style={{ marginTop: 14, maxHeight: 420, overflowY: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <input type="checkbox" aria-label="Pilih semua" checked={semua} disabled={!bisaPilih.length} onChange={toggleSemua} />
                  </th>
                  <th>No. Permohonan</th>
                  <th>Nama UPI</th>
                  <th>Jenis Produk</th>
                  <th>Tgl Pengajuan</th>
                  {jenis === "NODIN" && <th>No. Reg Negara Tujuan</th>}
                  {jenis === "NODIN" && <th>No. Surat</th>}
                </tr>
              </thead>
              <tbody>
                {tampil.map((i) => (
                  <tr key={i.noregId}>
                    <td>
                      <input type="checkbox" aria-label={`Pilih ${i.id}`} checked={pilih.has(i.noregId)} disabled={!i.appendixLengkap && !pilih.has(i.noregId)} onChange={() => toggle(i.noregId)} />
                    </td>
                    <td>
                      <div className="cell-id">{i.id}</div>
                      {!i.appendixLengkap && (
                        <button className="badge badge-red" style={{ border: 0 }} onClick={() => navigate(`/permohonan/${i.id}`)}>
                          Appendix belum diisi — periksa
                        </button>
                      )}
                    </td>
                    <td>{i.namaUPI}</td>
                    <td>{i.jenisProduk.join(", ")}</td>
                    <td>{i.tglPengajuan}</td>
                    {jenis === "NODIN" && <td>{i.noRegNegaraTujuan}</td>}
                    {jenis === "NODIN" && <td>{i.noSuratPermohonan}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {negara && !loading && (
        <div className="card card-pad">
          <p className="form-section-title">2. Isi {jenis === "SURAT" ? "surat" : "nota dinas"}</p>
          <div className="form-grid">
            {input("nomor", "Nomor (boleh diisi saat akan dikirim)", { max: 100 })}
            {input("tanggal", "Tanggal", { type: "date" })}
            {input("perihal", "Perihal", { max: 255, lebar: true })}
            {input("kepada", "Kepada", { area: 2 })}
            {jenis === "NODIN" ? input("dari", "Dari", { max: 255 }) : input("lampiran", "Lampiran", { max: 100 })}
            {input("pembuka", "Paragraf pembuka (sebelum tabel UPI)", { area: 5, lebar: true })}
            {input("penutup", "Paragraf penutup", { area: 4, lebar: true })}
            {input("ttdNama", "Nama penandatangan", { max: 250 })}
            {input("ttdJabatan", "Jabatan penandatangan", { max: 250 })}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 14, marginTop: 20 }}>
            <span className="cell-sub">{pilih.size} permohonan dipilih</span>
            <button className="btn btn-primary" disabled={busy || pilih.size === 0} onClick={simpan}>
              {busy ? "Menyimpan..." : "Simpan & Lihat PDF"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
