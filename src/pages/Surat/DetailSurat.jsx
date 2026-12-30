import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../../services/api.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import PdfModal from "../../components/PdfModal.jsx";
import { useAuth } from "../../AuthContext.jsx";
import { allowedRolesForStage, hasRoleAccess, stageRoleLabel } from "../../roles.js";
import { JENIS, pdfSurat } from "./jenis.js";

const inputAwal = { catatan: "", nomor: "", tanggal: "", ttdNama: "", ttdJabatan: "", noBalasan: "", tglBalasan: "" };

// Tahap proses yang sedang ditunggu, untuk menentukan peran yang berwenang.
function tahapSurat(s) {
  if (s.jenis === "NODIN") return s.status === "DIKIRIM" ? 10 : 9;
  if (s.status === "DIKIRIM") return s.tglBalasan ? 8 : 7;
  return { DRAFT: 3, REVISI: 3, DIAJUKAN: 4, DIREKOMENDASI: 5, DISETUJUI: 6 }[s.status];
}

export default function DetailSurat({ jenis }) {
  const j = JENIS[jenis];
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { roleId } = useAuth();
  const [surat, setSurat] = useState(null);
  const [f, setF] = useState(inputAwal);
  const [noreg, setNoreg] = useState({});
  const [ditolak, setDitolak] = useState([]); // noregId yang dicentang "Ditolak"
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdf, setPdf] = useState(null);

  function terima(s) {
    setSurat(s);
    setNoreg({});
    setDitolak([]);
    setF({ ...inputAwal, nomor: s.nomor, tanggal: s.tanggal, ttdNama: s.ttdNama, ttdJabatan: s.ttdJabatan });
  }

  useEffect(() => {
    setSurat(null);
    setErr("");
    api
      .getSurat(id)
      .then((s) => {
        if (s.jenis !== jenis) throw new Error("Surat tidak ditemukan");
        terima(s);
        if (location.state?.bukaPdf) {
          setPdf(pdfSurat(s));
          navigate(location.pathname, { replace: true, state: null }); // jangan terbuka lagi saat dimuat ulang
        }
      })
      .catch((e) => setErr(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, jenis]);

  if (!surat) return <div className="card card-pad">{err ? `⚠ ${err}` : "Memuat..."}</div>;

  const tahap = tahapSurat(surat);
  const boleh = hasRoleAccess(roleId, allowedRolesForStage(tahap));
  const mati = busy || !boleh;
  const inputNoreg = surat.jenis === "SURAT" && tahap === 8;
  const sisaNoreg = surat.items.filter((i) => i.stage === 8);
  const isi = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  async function jalankan(fn) {
    setBusy(true);
    setErr("");
    try {
      await fn();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  const aksi = (nama) => jalankan(async () => terima(await api.aksiSurat(id, { aksi: nama, ...f })));

  function hapus() {
    if (!window.confirm(`Hapus ${j.nama.toLowerCase()} ini? ${surat.jumlah} permohonan di dalamnya akan kembali ke daftar pilihan.`)) return;
    jalankan(async () => {
      await api.hapusSurat(id);
      navigate(j.basis, { replace: true });
    });
  }

  function tolakNegara() {
    if (!window.confirm(`Tandai ${ditolak.length} permohonan sebagai ditolak negara tujuan? Status ini tidak dapat dikembalikan.`)) return;
    jalankan(async () => terima(await api.tolakNegara(id, ditolak, f.catatan)));
  }

  const tombol = (label, nama, kelas = "btn-primary", syarat = true) => (
    <button className={`btn ${kelas}`} style={{ width: "100%", justifyContent: "center", marginTop: 8 }} disabled={mati || !syarat} onClick={() => aksi(nama)}>
      {label}
    </button>
  );
  const catatan = (label) => (
    <div className="field">
      <label>{label}</label>
      <textarea {...isi("catatan")} />
    </div>
  );
  const nomorTanggal = (
    <>
      <div className="field">
        <label>Nomor *</label>
        <input {...isi("nomor")} maxLength={100} />
      </div>
      <div className="field">
        <label>Tanggal *</label>
        <input type="date" {...isi("tanggal")} />
      </div>
    </>
  );

  return (
    <div>
      <div className="page-banner">
        <div>
          <h1>
            {j.ikon} {surat.nomor || `${j.nama} ${surat.negara}`}
          </h1>
          <p>
            {surat.negara} · {surat.jumlah} permohonan · {surat.perihal}
          </p>
        </div>
        <div className="page-banner-actions">
          <button className="btn btn-amber" onClick={() => setPdf(pdfSurat(surat))}>
            📄 Lihat PDF
          </button>
          <button className="btn btn-outline" onClick={() => navigate(j.basis)}>
            ← Daftar
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card card-pad">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <p className="form-section-title" style={{ margin: 0 }}>
              Permohonan dalam {jenis === "SURAT" ? "surat" : "nota dinas"} ini
            </p>
            <StatusBadge status={surat.status} />
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>No. Permohonan</th>
                  <th>Nama UPI</th>
                  <th>Jenis Produk</th>
                  <th>No. Reg Negara Tujuan</th>
                  {inputNoreg && sisaNoreg.length > 0 && <th>Ditolak</th>}
                </tr>
              </thead>
              <tbody>
                {surat.items.map((i, n) => (
                  <tr key={i.noregId}>
                    <td>{n + 1}</td>
                    <td>
                      <a
                        className="cell-id"
                        href={`/permohonan/${i.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/permohonan/${i.id}`);
                        }}
                      >
                        {i.id}
                      </a>
                    </td>
                    <td>{i.namaUPI}</td>
                    <td>{i.jenisProduk.join(", ")}</td>
                    <td>
                      {inputNoreg && i.stage === 8 ? (
                        <input
                          className="no-reg"
                          aria-label={`No. registrasi ${i.namaUPI}`}
                          maxLength={100}
                          disabled={mati || ditolak.includes(i.noregId)}
                          value={noreg[i.noregId] || ""}
                          onChange={(e) => setNoreg({ ...noreg, [i.noregId]: e.target.value })}
                          placeholder="Isi No. Reg"
                        />
                      ) : i.stage === 0 ? (
                        <span title={i.alasanBerhenti}>
                          <StatusBadge status={i.status} />
                        </span>
                      ) : (
                        i.noRegNegaraTujuan || "-"
                      )}
                    </td>
                    {inputNoreg && sisaNoreg.length > 0 && (
                      <td>
                        {i.stage === 8 && (
                          <input
                            type="checkbox"
                            aria-label={`${i.namaUPI} ditolak negara tujuan`}
                            disabled={mati}
                            checked={ditolak.includes(i.noregId)}
                            onChange={(e) => {
                              setDitolak(e.target.checked ? [...ditolak, i.noregId] : ditolak.filter((x) => x !== i.noregId));
                              if (e.target.checked) setNoreg({ ...noreg, [i.noregId]: "" });
                            }}
                          />
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="action-box">
          <h3>Tindak Lanjut</h3>
          <div className="aktor-label">
            Aktor yang berwenang: <strong>{stageRoleLabel(tahap)}</strong>
          </div>
          {err && <div className="info-banner alert-error">⚠ {err}</div>}
          {surat.catatan && <div className="info-banner">📝 {surat.catatan}</div>}

          {surat.bisaDiubah && (
            <>
              {jenis === "SURAT" ? (
                tombol("Ajukan Rekomendasi", "ajukan")
              ) : (
                <>
                  {nomorTanggal}
                  {tombol("Kirim ke Kepala BPPMHKP", "kirim", "btn-primary", f.nomor.trim() && f.tanggal)}
                </>
              )}
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="btn btn-outline" style={{ flex: 1 }} disabled={mati} onClick={() => navigate(`${j.basis}/${id}/ubah`)}>
                  ✏ Ubah
                </button>
                <button className="btn btn-danger" style={{ flex: 1 }} disabled={mati} onClick={hapus}>
                  🗑 Hapus
                </button>
              </div>
            </>
          )}

          {surat.status === "DIAJUKAN" && (
            <>
              {catatan("Catatan (wajib bila tidak sesuai)")}
              {tombol("✔ Sesuai, Rekomendasikan", "rekomendasi", "btn-success")}
              {tombol("✘ Tidak Sesuai, Kembalikan", "tolak", "btn-danger", !!f.catatan.trim())}
            </>
          )}

          {surat.status === "DIREKOMENDASI" && (
            <>
              <div className="field">
                <label>Nama Pejabat Penandatangan</label>
                <input {...isi("ttdNama")} maxLength={250} />
              </div>
              <div className="field">
                <label>Jabatan</label>
                <input {...isi("ttdJabatan")} maxLength={250} />
              </div>
              {catatan("Catatan (wajib bila ditolak)")}
              {tombol("✔ Setujui Surat", "setujui", "btn-success")}
              {tombol("✘ Tolak, Kembalikan untuk Revisi", "tolak_persetujuan", "btn-danger", !!f.catatan.trim())}
            </>
          )}

          {surat.status === "DISETUJUI" && (
            <>
              {nomorTanggal}
              {tombol("Tandai Terkirim ke Negara Tujuan", "kirim", "btn-primary", f.nomor.trim() && f.tanggal)}
            </>
          )}

          {jenis === "SURAT" && tahap === 7 && (
            <>
              <div className="field">
                <label>Tanggal Balasan Negara Tujuan *</label>
                <input type="date" {...isi("tglBalasan")} />
              </div>
              <div className="field">
                <label>Nomor Surat Balasan</label>
                <input {...isi("noBalasan")} maxLength={100} />
              </div>
              {tombol("Catat Balasan Diterima", "balasan", "btn-primary", !!f.tglBalasan)}
            </>
          )}

          {inputNoreg &&
            (sisaNoreg.length ? (
              <>
                <div className="info-banner">ℹ Balasan diterima {surat.tglBalasan}. Isi No. Reg pada tabel; boleh bertahap bila belum semua UPI disetujui. Centang Ditolak untuk UPI yang ditolak negara tujuan.</div>
                <button
                  className="btn btn-primary"
                  style={{ width: "100%", justifyContent: "center" }}
                  disabled={mati || !Object.values(noreg).some((v) => v.trim())}
                  onClick={() => jalankan(async () => terima(await api.inputNoreg(id, Object.entries(noreg).map(([noregId, nomor]) => ({ noregId: Number(noregId), nomor })))))}
                >
                  Simpan No. Reg ke SiapMutu
                </button>
                {ditolak.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div className="field">
                      <label>Alasan Penolakan Negara Tujuan *</label>
                      <textarea {...isi("catatan")} maxLength={500} />
                    </div>
                    <button className="btn btn-danger" style={{ width: "100%", justifyContent: "center" }} disabled={mati || !f.catatan.trim()} onClick={tolakNegara}>
                      ✘ Tandai {ditolak.length} Permohonan Ditolak
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="info-banner">✅ Semua permohonan sudah ditindaklanjuti. Yang memiliki No. Reg dilanjutkan melalui menu Nota Dinas.</div>
            ))}

          {jenis === "NODIN" && surat.status === "DIKIRIM" && (
            <div className="info-banner">✅ Nota dinas terkirim. Penerbitan sertifikat dilakukan per permohonan oleh Kepala BPPMHKP melalui menu Sertifikat Terbit.</div>
          )}
        </div>
      </div>

      {pdf && <PdfModal {...pdf} onClose={() => setPdf(null)} />}
    </div>
  );
}
