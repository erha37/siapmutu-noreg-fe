import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, namaDokumen } from "../../services/api.js";
import { getNegara, getPropinsi, getKota, getUpt } from "../../services/master.js";
import { useAuth } from "../../AuthContext.jsx";
import { PELAKU_ROLES, roleLabel, hasRoleAccess } from "../../roles.js";

const MAX_FILE = 2 * 1024 * 1024;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.xls,.xlsx,.doc,.docx";

const emptyForm = {
  kodeNegara: "",
  kodeUpt: "",
  upiId: "",
  namaUPI: "",
  pemilikPenanggungJawab: "",
  alamat: "",
  provinsi: "",
  kotaKabupaten: "",
  telp: "",
  fax: "",
  email: "",
  jenisProduk: [],
};

// Isian Appendix 3 sesuai PPTX slide 5-6 (nomor HACCP otomatis dari sertifikat).
const APPENDIX = [
  {
    judul: "Production Conditions (product chain and export)",
    isian: [
      ["farmingProcessingArea", "Farming and Processing Area", 500],
      ["farmingHarvestingMethods", "Farming, harvesting, preparation and processing methods", 1000],
      ["feedHandling", "Feed handling and control measures applied in farming process", 500],
      ["packingTransport", "Packing (labeling), transport and distribution methods", 500],
    ],
  },
  {
    judul: "Quality Management System Applied",
    isian: [
      ["ssop", "Pre requisite program — SSOP", 1000],
      ["gmp", "Pre requisite program — GMP", 1000],
      ["determinedCcp", "Determined CCP at the stage of", 1000],
      ["traceabilitySystem", "Traceability is carried out by a tagging system as follow: name/code of supplier/date of RM is receive", 1000],
      ["preRequisiteApprovalNumber", "Pre requisite program was approved by CA with number", 500],
    ],
  },
];
const emptyAppendix = Object.fromEntries([["products", ""], ...APPENDIX.flatMap((b) => b.isian.map(([k]) => [k, ""]))]);

let urutKey = 0;
const barisDok = (kode, isi = {}) => ({ key: ++urutKey, kode, namaFile: "", nomor: "", tanggalTerbit: "", masaBerlaku: "", grade: "", jenisProdukHaccp: "", ...isi });

export default function FormPermohonanBaru() {
  const { id } = useParams(); // terisi = memperbaiki permohonan draft/dikembalikan
  const navigate = useNavigate();
  const { roleId, user } = useAuth();
  const allowed = hasRoleAccess(roleId, PELAKU_ROLES);

  const [meta, setMeta] = useState(null);
  const [negara, setNegara] = useState({ data: [], loading: true, err: "" });
  const [ref, setRef] = useState({ propinsi: [], upt: [], kota: [], err: "" });
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [docs, setDocs] = useState([]);
  const [appendix, setAppendix] = useState(emptyAppendix);
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function muatNegara() {
    setNegara({ data: [], loading: true, err: "" });
    getNegara()
      .then((data) => setNegara({ data, loading: false, err: data.length ? "" : "Daftar negara dari master service kosong." }))
      .catch((e) => setNegara({ data: [], loading: false, err: e.message }));
  }

  useEffect(() => {
    if (!allowed) return;
    muatNegara();
    Promise.allSettled([getPropinsi(), getUpt()]).then(([p, u]) =>
      setRef((r) => ({ ...r, propinsi: p.value || [], upt: u.value || [], err: p.reason?.message || u.reason?.message || "" }))
    );
    Promise.all([api.getMeta(), id ? api.getPermohonan(id) : null])
      .then(([m, p]) => {
        if (p && p.stage !== 1) throw new Error("Permohonan ini sedang diproses sehingga tidak dapat diubah.");
        if (p) {
          setForm(Object.fromEntries(Object.keys(emptyForm).map((k) => [k, p[k] ?? emptyForm[k]])));
          if (p.appendix3) setAppendix(Object.fromEntries(Object.keys(emptyAppendix).map((k) => [k, p.appendix3[k] || ""])));
          setCatatan(p.status === "Dikembalikan" ? p.catatan || "" : "");
        }
        const lama = (p?.dokumen || []).map((d) => barisDok(d.kode, Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v ?? ""]))));
        setDocs(lama.some((d) => d.kode === m.kodeHaccp) ? lama : [barisDok(m.kodeHaccp), ...lama]);
        setMeta(m);
      })
      .catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, id]);

  useEffect(() => {
    if (!form.provinsi) return setRef((r) => ({ ...r, kota: [] }));
    let aktif = true;
    getKota(form.provinsi)
      .then((kota) => aktif && setRef((r) => ({ ...r, kota })))
      .catch((e) => aktif && setRef((r) => ({ ...r, kota: [], err: e.message })));
    return () => {
      aktif = false;
    };
  }, [form.provinsi]);

  if (!allowed) {
    return (
      <div className="card card-pad">
        <div className="info-banner alert-error">
          ⚠ Akun Anda ({roleLabel(roleId)}) tidak memiliki akses untuk membuat permohonan. Hanya{" "}
          <strong>
            {roleLabel(4)} / {roleLabel(5)}
          </strong>{" "}
          (UPI/Pelaku Usaha) yang dapat mengajukan permohonan.
        </div>
        <button className="btn btn-outline" style={{ marginTop: 12 }} onClick={() => navigate(-1)}>
          ← Kembali
        </button>
      </div>
    );
  }
  if (!meta) return <div className="card card-pad">{error ? `⚠ ${error}` : "Memuat formulir..."}</div>;

  const aturan = meta.negaraKhusus[form.kodeNegara];
  const butuhAppendix = !!aturan?.appendix;
  const namaNegara = negara.data.find((n) => n.kode === form.kodeNegara)?.nama || form.kodeNegara;
  const jenisDok = [...meta.dokumenWajib, ...(aturan?.dokumenTambahan || [])];
  const haccp = docs.filter((d) => d.kode === meta.kodeHaccp);
  const tabs = ["1. Data Permohonan", "2. Dokumen Persyaratan", ...(butuhAppendix ? ["3. Appendix 3 *"] : [])];
  const tabAktif = Math.min(tab, tabs.length - 1);

  const isi = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const ubahDok = (key, patch) => setDocs((ds) => ds.map((d) => (d.key === key ? { ...d, ...patch } : d)));

  async function unggah(kode, key, file) {
    if (!file) return;
    if (file.size > MAX_FILE) return setError(`Berkas "${file.name}" melebihi 2 MB.`);
    if (!ACCEPT.split(",").some((x) => file.name.toLowerCase().endsWith(x))) return setError(`Jenis berkas harus salah satu dari: ${ACCEPT}.`);
    setError("");
    const k = key ?? barisDok(kode).key;
    if (!key) setDocs((ds) => [...ds, { ...barisDok(kode), key: k }]);
    ubahDok(k, { uploading: true });
    try {
      const path = await api.uploadDokumen(file);
      ubahDok(k, { namaFile: path, uploading: false });
    } catch (e) {
      ubahDok(k, { uploading: false });
      setError(e.message);
    }
  }

  function periksa() {
    if (!form.kodeNegara || !form.namaUPI.trim() || !form.alamat.trim() || !form.email.trim() || !form.jenisProduk.length) {
      return [0, "Lengkapi Negara Tujuan, Nama UPI, Alamat, Email, dan minimal satu Jenis Produk."];
    }
    if (docs.some((d) => d.uploading)) return [1, "Tunggu hingga semua berkas selesai diunggah."];
    const kurang = jenisDok.filter((j) => !docs.some((d) => d.kode === j.kode && d.namaFile));
    if (kurang.length) return [1, `Unggah dokumen berikut terlebih dahulu: ${kurang.map((d) => d.label).join(", ")}.`];
    if (haccp.some((d) => !d.namaFile || !d.nomor.trim() || !d.tanggalTerbit || !d.masaBerlaku || !d.grade || !d.jenisProdukHaccp.trim())) {
      return [1, "Lengkapi berkas, Nomor, Tanggal, Masa Berlaku, Grade, dan Jenis Produk pada setiap Sertifikat HACCP."];
    }
    if (butuhAppendix && !appendix.products.trim()) return [2, `Negara ${namaNegara} mensyaratkan Appendix. Isi kolom Products (bertanda *) terlebih dahulu.`];
    return null;
  }

  async function handleSubmit() {
    const salah = periksa();
    if (salah) {
      setTab(salah[0]);
      return setError(salah[1]);
    }
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        negaraTujuan: namaNegara,
        kodeTrader: user?.kodeTrader || null,
        dokumen: docs
          .filter((d) => jenisDok.some((j) => j.kode === d.kode) && d.namaFile)
          .map(({ id: docId, kode, namaFile, nomor, tanggalTerbit, masaBerlaku, grade, jenisProdukHaccp }) => ({
            id: docId,
            kode,
            namaFile,
            nomor,
            tanggalTerbit,
            masaBerlaku,
            grade,
            jenisProdukHaccp,
          })),
        appendix3: butuhAppendix ? appendix : null,
      };
      const hasil = id ? await api.updatePermohonan(id, payload) : await api.createPermohonan(payload);
      navigate(`/permohonan/${hasil.id}`, { replace: true });
    } catch (e) {
      setError(e.message);
      setSubmitting(false);
    }
  }

  const pilihBerkas = (kode, d) => (
    <div className="field">
      <label>Berkas * {d?.namaFile && <span className="doc-file">✅ {namaDokumen(d.namaFile)}</span>}</label>
      <input type="file" accept={ACCEPT} disabled={d?.uploading} onChange={(e) => unggah(kode, d?.key, e.target.files[0])} />
      {d?.uploading && <div className="doc-file">Mengunggah...</div>}
    </div>
  );

  // Nilai lama yang tidak ada di daftar API tetap ditampilkan agar tidak hilang diam-diam.
  const opsi = (list, nilai) => (nilai && !list.some((o) => o.kode === nilai) ? [{ kode: nilai, nama: nilai }, ...list] : list);
  const pilihan = (list, nilai, kosong) => (
    <>
      <option value="">{kosong}</option>
      {opsi(list, nilai).map((o) => (
        <option key={o.kode} value={o.kode}>
          {o.nama}
        </option>
      ))}
    </>
  );

  return (
    <div>
      <div className="page-banner">
        <div>
          <h1>📝 {id ? `Perbaiki Permohonan ${id}` : "Permohonan Baru Nomor Registrasi Ekspor"}</h1>
          <p>Isi data pelaku usaha, unggah dokumen persyaratan, dan appendix bila disyaratkan negara tujuan.</p>
        </div>
        <div className="page-banner-actions">
          <button className="btn btn-outline" onClick={() => navigate(-1)}>
            Batal
          </button>
        </div>
      </div>

      <div className="card card-pad">
        <div className="tabline">
          {tabs.map((t, i) => (
            <div key={t} className={"tab" + (tabAktif === i ? " active" : "")} onClick={() => setTab(i)}>
              {t}
            </div>
          ))}
        </div>

        {catatan && <div className="info-banner alert-error">↩ Catatan verifikator: {catatan}</div>}
        {error && <div className="info-banner alert-error">⚠ {error}</div>}

        {tabAktif === 0 && (
          <>
            {negara.err && (
              <div className="info-banner alert-error">
                ⚠ Daftar negara gagal dimuat: {negara.err}
                <button className="btn btn-outline" onClick={muatNegara}>
                  Coba lagi
                </button>
              </div>
            )}
            {ref.err && !negara.err && <div className="info-banner alert-error">⚠ Daftar provinsi/kota/UPT belum lengkap: {ref.err}</div>}
            <p className="form-section-title">A. Negara Tujuan & Profil Pelaku Usaha</p>
            <div className="form-grid">
              <div className="field">
                <label>Negara Tujuan *</label>
                <select {...isi("kodeNegara")} disabled={negara.loading}>
                  {pilihan(negara.data, form.kodeNegara, negara.loading ? "Memuat daftar negara..." : "-- Pilih negara --")}
                </select>
              </div>
              <div className="field">
                <label>Nama UPI *</label>
                <input {...isi("namaUPI")} maxLength={50} placeholder="PT. Contoh Bahari" />
              </div>
              {aturan && (
                <div className="info-banner span-2">
                  ℹ {namaNegara} memiliki persyaratan khusus:{" "}
                  {[butuhAppendix && "wajib mengisi Appendix 3 (tab 3)", ...aturan.dokumenTambahan.map((d) => d.label)].filter(Boolean).join("; ")}.
                </div>
              )}
              <div className="field">
                <label>ID UPI</label>
                <input {...isi("upiId")} inputMode="numeric" maxLength={15} />
              </div>
              <div className="field">
                <label>UPT Tujuan</label>
                <select {...isi("kodeUpt")}>{pilihan(ref.upt, form.kodeUpt, "-- Pilih UPT --")}</select>
              </div>
              <div className="field">
                <label>Pemilik / Penanggung Jawab</label>
                <input {...isi("pemilikPenanggungJawab")} maxLength={50} />
              </div>
              <div className="field">
                <label>Email *</label>
                <input type="email" {...isi("email")} maxLength={100} />
              </div>
              <div className="field span-2">
                <label>Alamat *</label>
                <input {...isi("alamat")} maxLength={300} />
              </div>
              <div className="field">
                <label>Provinsi</label>
                <select value={form.provinsi} onChange={(e) => setForm({ ...form, provinsi: e.target.value, kotaKabupaten: "" })}>
                  {pilihan(ref.propinsi, form.provinsi, "-- Pilih provinsi --")}
                </select>
              </div>
              <div className="field">
                <label>Kota / Kabupaten</label>
                <select {...isi("kotaKabupaten")} disabled={!form.provinsi}>
                  {pilihan(ref.kota, form.kotaKabupaten, "-- Pilih kota/kabupaten --")}
                </select>
              </div>
              <div className="field">
                <label>Telp</label>
                <input {...isi("telp")} maxLength={30} />
              </div>
              <div className="field">
                <label>Fax</label>
                <input {...isi("fax")} maxLength={30} />
              </div>
            </div>

            <p className="form-section-title" style={{ marginTop: 20 }}>
              B. Jenis Produk *
            </p>
            <div className="checkbox-row">
              {meta.jenisProdukOptions.map((p) => {
                const pilih = form.jenisProduk.includes(p);
                return (
                  <div
                    key={p}
                    className={"checkbox-chip" + (pilih ? " checked" : "")}
                    onClick={() => setForm({ ...form, jenisProduk: pilih ? form.jenisProduk.filter((x) => x !== p) : [...form.jenisProduk, p] })}
                  >
                    {pilih ? "☑" : "☐"} {p}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tabAktif === 1 && (
          <>
            <div className="info-banner">ℹ Ukuran maksimal 2 MB per berkas. Tambahkan satu baris HACCP untuk setiap produk.</div>
            <div className="doc-list">
              {haccp.map((d, i) => (
                <div key={d.key} className="doc-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div className="doc-name">
                      Sertifikat HACCP {haccp.length > 1 ? `#${i + 1}` : ""}
                    </div>
                    {haccp.length > 1 && (
                      <button className="btn btn-outline" onClick={() => setDocs(docs.filter((x) => x.key !== d.key))}>
                        Hapus
                      </button>
                    )}
                  </div>
                  <div className="form-grid">
                    {pilihBerkas(d.kode, d)}
                    <div className="field">
                      <label>Nomor *</label>
                      <input value={d.nomor} maxLength={100} onChange={(e) => ubahDok(d.key, { nomor: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Tanggal *</label>
                      <input type="date" value={d.tanggalTerbit} onChange={(e) => ubahDok(d.key, { tanggalTerbit: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Berlaku sampai dengan *</label>
                      <input type="date" value={d.masaBerlaku} onChange={(e) => ubahDok(d.key, { masaBerlaku: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Grade *</label>
                      <select value={d.grade} onChange={(e) => ubahDok(d.key, { grade: e.target.value })}>
                        <option value="">-- Pilih Grade --</option>
                        {meta.gradeOptions.map((g) => (
                          <option key={g} value={g}>
                            Grade {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Jenis Produk * (sesuai HACCP)</label>
                      <input value={d.jenisProdukHaccp} maxLength={300} onChange={(e) => ubahDok(d.key, { jenisProdukHaccp: e.target.value })} />
                    </div>
                  </div>
                </div>
              ))}
              <div>
                <button className="btn btn-outline" onClick={() => setDocs([...docs, barisDok(meta.kodeHaccp)])}>
                  + Tambah Sertifikat HACCP
                </button>
              </div>
              {jenisDok
                .filter((j) => j.kode !== meta.kodeHaccp)
                .map((j) => (
                  <div key={j.kode} className="doc-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
                    <div className="doc-name">{j.label}</div>
                    {pilihBerkas(j.kode, docs.find((d) => d.kode === j.kode))}
                  </div>
                ))}
            </div>
          </>
        )}

        {tabAktif === 2 && butuhAppendix && (
          <>
            <div className="info-banner">
              ℹ Data dengan tanda bintang (*) harus diisi. Appendix 3 wajib menggunakan <strong>Bahasa Inggris</strong>.
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Business Name *</label>
                <input disabled value={form.namaUPI} placeholder="Mengikuti Nama UPI" />
              </div>
              <div className="field">
                <label>Address *</label>
                <input disabled value={form.alamat} placeholder="Mengikuti Alamat" />
              </div>
              <div className="field span-2">
                <label>Products *</label>
                <input value={appendix.products} maxLength={500} onChange={(e) => setAppendix({ ...appendix, products: e.target.value })} />
              </div>
            </div>
            {APPENDIX.map((b) => (
              <React.Fragment key={b.judul}>
                <p className="form-section-title" style={{ marginTop: 20 }}>
                  {b.judul}
                </p>
                <div className="form-grid">
                  {b.isian.map(([k, label, max]) => (
                    <div className="field" key={k}>
                      <label>{label}</label>
                      <textarea value={appendix[k]} maxLength={max} onChange={(e) => setAppendix({ ...appendix, [k]: e.target.value })} />
                    </div>
                  ))}
                </div>
              </React.Fragment>
            ))}
            <div className="field" style={{ marginTop: 16 }}>
              <label>HACCP was approved by CA with number</label>
              <input disabled value={haccp.filter((d) => d.nomor).map((d) => `${d.nomor} (${d.jenisProdukHaccp})`).join("; ")} placeholder="Mengikuti Sertifikat HACCP pada tab 2" />
            </div>
          </>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 18 }}>
          {tabAktif > 0 && (
            <button className="btn btn-outline" onClick={() => setTab(tabAktif - 1)}>
              ← Sebelumnya
            </button>
          )}
          {tabAktif < tabs.length - 1 ? (
            <button className="btn btn-primary" onClick={() => setTab(tabAktif + 1)}>
              Berikutnya →
            </button>
          ) : (
            <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>
              {submitting ? "Mengirim..." : id ? "Simpan & Ajukan Ulang" : "Kirim Permohonan"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
