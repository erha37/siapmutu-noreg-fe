import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ambilBerkas, api, namaDokumen, urlDokumen } from "../../services/api.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import Stepper from "../../components/Stepper.jsx";
import PdfModal from "../../components/PdfModal.jsx";
import { useAuth } from "../../AuthContext.jsx";
import { BATAL_ROLES, isPelakuUsaha, allowedRolesForStage, stageRoleLabel, roleLabel, hasRoleAccess } from "../../roles.js";

const sertAwal = { noSertifikat: "", masaBerlakuSertifikat: "", ttdNama: "", ttdJabatan: "", ttdJabatanEn: "", ttdTempat: "" };

const APPENDIX = [
  ["products", "Products"],
  ["farmingProcessingArea", "Farming and Processing Area"],
  ["farmingHarvestingMethods", "Farming, harvesting, preparation and processing methods"],
  ["feedHandling", "Feed handling and control measures"],
  ["packingTransport", "Packing (labeling), transport and distribution methods"],
  ["ssop", "SSOP"],
  ["gmp", "GMP"],
  ["determinedCcp", "Determined CCP at the stage of"],
  ["traceabilitySystem", "Traceability tagging system"],
  ["preRequisiteApprovalNumber", "Pre requisite program approval number"],
  ["haccpApprovalNumber", "HACCP approval number"],
];

const Isian = ({ label, value }) => (
  <div className="field">
    <label>{label}</label>
    <input disabled value={value || "-"} />
  </div>
);

export default function DetailPermohonan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { roleId } = useAuth();
  const [item, setItem] = useState(null);
  const [catatan, setCatatan] = useState("");
  const [alasanBatal, setAlasanBatal] = useState(null); // null = formulir pembatalan tertutup
  const [sert, setSert] = useState(sertAwal);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pdf, setPdf] = useState(null);

  useEffect(() => {
    setItem(null);
    setErr("");
    api.getPermohonan(id).then(setItem).catch((e) => setErr(e.message));
  }, [id]);

  if (!item) return <div className="card card-pad">{err ? `⚠ ${err}` : "Memuat detail permohonan..."}</div>;

  const expectedRole = stageRoleLabel(item.stage);
  const boleh = hasRoleAccess(roleId, allowedRolesForStage(item.stage));

  // Aturan yang sama diperiksa ulang oleh backend.
  const berhenti = item.stage === 0;
  // Pelaku usaha hanya memantau selama permohonan ditangani petugas.
  const pantau = isPelakuUsaha(roleId) && item.stage >= 2 && item.stage <= 10;
  const bisaBatal = item.stage >= 1 && item.stage <= 9 && !item.nodin && (!item.surat || item.stage >= 7) && hasRoleAccess(roleId, BATAL_ROLES);

  async function doTransisi(action, extra = {}, isiCatatan = catatan) {
    setBusy(true);
    setErr("");
    try {
      setItem(await api.transisi(id, { action, catatan: isiCatatan, extra }));
      setCatatan("");
      setAlasanBatal(null);
      setSert(sertAwal);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function bukaDokumen(d) {
    const url = urlDokumen(d.namaFile);
    const ext = d.namaFile.split(".").pop().toLowerCase();
    const namaFile = `${d.jenis}.${ext}`;
    if (["pdf", "jpg", "jpeg", "png"].includes(ext)) return setPdf({ url, judul: d.jenis, namaFile });
    // Word/Excel tidak dapat ditampilkan browser: langsung diunduh.
    try {
      const href = URL.createObjectURL(await ambilBerkas(url));
      Object.assign(document.createElement("a"), { href, download: namaFile }).click();
      setTimeout(() => URL.revokeObjectURL(href), 10000);
    } catch (e) {
      setErr(e.message);
    }
  }

  const isiSert = (k) => ({ value: sert[k], onChange: (e) => setSert({ ...sert, [k]: e.target.value }) });
  const tombolKembalikan = (action) => (
    <button className="btn btn-danger" style={{ flex: 1 }} disabled={busy || !boleh || !catatan.trim()} title="Isi catatan terlebih dahulu" onClick={() => doTransisi(action)}>
      ✘ Tidak Sesuai
    </button>
  );

  return (
    <div>
      <div className="page-banner">
        <div>
          <h1>
            📦 {item.id} <span style={{ fontWeight: 400, fontSize: 14 }}>· {item.namaUPI}</span>
          </h1>
          <p>
            Negara tujuan ekspor: <strong>{item.negaraTujuan}</strong>
          </p>
        </div>
        <div className="page-banner-actions">
          <button className="btn btn-outline" onClick={() => navigate(-1)}>
            ← Kembali
          </button>
        </div>
      </div>

      {berhenti ? (
        <div className="info-banner alert-error">
          {item.status === "Dibatalkan" ? "🚫 Permohonan ini dibatalkan" : "✘ Permohonan ini ditolak oleh negara tujuan"}
          {item.catatan ? `: ${item.catatan}` : "."}
        </div>
      ) : (
        <Stepper stage={item.stage} />
      )}

      <div className="detail-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="card card-pad">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <p className="form-section-title" style={{ margin: 0 }}>
                Data Permohonan
              </p>
              <StatusBadge status={item.status} />
            </div>
            <div className="form-grid">
              <Isian label="Nama UPI" value={item.namaUPI} />
              <Isian label="ID UPI" value={item.upiId} />
              <Isian label="UPT Tujuan" value={item.kodeUpt} />
              <Isian label="Kode Negara" value={item.kodeNegara} />
              <Isian label="Pemilik / Penanggung Jawab" value={item.pemilikPenanggungJawab} />
              <Isian label="Alamat" value={item.alamat} />
              <Isian label="Kode Provinsi / Kota" value={[item.provinsi, item.kotaKabupaten].filter(Boolean).join(" / ")} />
              <Isian label="Telp / Email" value={[item.telp, item.email].filter(Boolean).join(" · ")} />
              <Isian label="Jenis Produk" value={item.jenisProduk.join(", ")} />
              {item.noSuratPermohonan && <Isian label="No. Surat Permohonan" value={`${item.noSuratPermohonan} (${item.tglKirimSurat || "-"})`} />}
              {item.noRegNegaraTujuan && <Isian label="No. Registrasi Negara Tujuan" value={item.noRegNegaraTujuan} />}
              {item.noSertifikat && <Isian label="No. Sertifikat Pengesahan" value={item.noSertifikat} />}
              {item.masaBerlakuSertifikat && <Isian label="Masa Berlaku Sertifikat" value={item.masaBerlakuSertifikat} />}
              {item.ttd.nama && <Isian label="Pejabat Penandatangan" value={`${item.ttd.nama} — ${item.ttd.jabatan || ""}`} />}
            </div>
          </div>

          <div className="card card-pad">
            <p className="form-section-title">Dokumen Persyaratan</p>
            <div className="doc-list">
              {item.dokumen.length === 0 && <div className="empty-state">Belum ada dokumen.</div>}
              {item.dokumen.map((d) => (
                <div className="doc-row" key={d.id}>
                  <div>
                    <div className="doc-name">{d.jenis}</div>
                    <div className="doc-file">
                      📎 {d.namaFile ? namaDokumen(d.namaFile) : "-"}
                      {d.nomor ? ` · No. ${d.nomor} · Grade ${d.grade || "-"} · ${d.jenisProdukHaccp || "-"} · Berlaku s.d. ${d.masaBerlaku || "-"}` : ""}
                    </div>
                  </div>
                  {d.namaFile && (
                    <button className="btn btn-outline" onClick={() => bukaDokumen(d)}>
                      👁 Lihat
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {item.butuhAppendix && !item.appendix3 && (
            <div className="info-banner alert-error">⚠ Negara tujuan mensyaratkan Appendix 3, tetapi permohonan ini belum mengisinya.</div>
          )}
          {item.appendix3 && (
            <div className="card card-pad">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <p className="form-section-title" style={{ margin: 0 }}>
                  Appendix 3 — Summary on Food Hygiene and Safety Conditions
                </p>
                <button
                  className="btn btn-outline"
                  onClick={() => setPdf({ url: `/api/permohonan/${encodeURIComponent(item.id)}/appendix.pdf`, judul: "Appendix 3", namaFile: `Appendix-${item.id}.pdf` })}
                >
                  🖨 Cetak Appendix
                </button>
              </div>
              <div className="form-grid">
                {APPENDIX.map(([k, label]) => (
                  <Isian key={k} label={label} value={item.appendix3[k]} />
                ))}
              </div>
            </div>
          )}

          <div className="card card-pad">
            <p className="form-section-title">Riwayat Proses</p>
            {item.history.map((h, i) => (
              <div className="history-item" key={i}>
                <div className="history-dot" />
                <div style={{ flex: 1 }}>
                  <div className="history-aktor">{h.aktor}</div>
                  <div className="history-aksi">{h.aksi}</div>
                  <div className="history-tanggal">{h.tanggal}</div>
                  {h.catatan && <div className="history-catatan">{h.catatan}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="action-box">
          <h3>Tindak Lanjut</h3>
          <div className="aktor-label">
            Tahap saat ini: <strong>{item.stageInfo?.label}</strong>
            {!berhenti && (
              <>
                <br />
                Aktor yang berwenang: <strong>{expectedRole}</strong>
              </>
            )}
          </div>

          {pantau && <div className="info-banner">ℹ Permohonan sedang diproses petugas. Perkembangannya dapat dilihat pada Riwayat Proses.</div>}
          {!boleh && !pantau && item.stage !== 11 && !berhenti && (
            <div className="info-banner alert-error">
              ⚠ Akun Anda ({roleLabel(roleId)}) tidak memiliki akses untuk tahap ini. Hanya <strong>{expectedRole}</strong> yang dapat melakukan aksi berikut.
            </div>
          )}
          {err && <div className="info-banner alert-error">⚠ {err}</div>}

          {item.stage === 1 && (
            <>
              {item.status === "Dikembalikan" && item.catatan && <div className="info-banner alert-error">↩ {item.catatan}</div>}
              <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }} disabled={!boleh} onClick={() => navigate(`/permohonan/${item.id}/ubah`)}>
                ✏ {item.status === "Draft" ? "Lengkapi & Ajukan" : "Perbaiki & Ajukan Ulang"}
              </button>
            </>
          )}

          {!pantau && (
            <>
              {(item.stage === 2 || (item.stage === 3 && !item.surat)) && (
                <div className="field">
                  <label>Catatan (wajib bila tidak sesuai)</label>
                  <textarea value={catatan} maxLength={500} onChange={(e) => setCatatan(e.target.value)} placeholder="Catatan verifikasi..." />
                </div>
              )}

              {item.stage === 2 && (
                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button className="btn btn-success" style={{ flex: 1 }} disabled={busy || !boleh} onClick={() => doTransisi("sesuai")}>
                    ✔ Sesuai
                  </button>
                  {tombolKembalikan("tidak_sesuai")}
                </div>
              )}

              {item.stage === 3 && !item.surat && (
                <>
                  <button className="btn btn-primary" style={{ width: "100%", margin: "8px 0" }} disabled={!boleh} onClick={() => navigate(`/surat/baru?negara=${item.kodeNegara}`)}>
                    ✍️ Buat Konsep Surat {item.negaraTujuan}
                  </button>
                  <div style={{ display: "flex" }}>{tombolKembalikan("kembalikan")}</div>
                </>
              )}

              {item.surat && item.stage >= 3 && item.stage <= 8 && (
                <>
                  <div className="info-banner">ℹ Tahap ini diproses bersama permohonan lain dalam satu surat.</div>
                  <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => navigate(`/surat/${item.surat.id}`)}>
                    Buka Surat {item.surat.nomor || "(konsep)"}
                  </button>
                </>
              )}

              {item.stage === 9 && (
                <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => navigate(item.nodin ? `/nodin/${item.nodin.id}` : `/nodin/baru?negara=${item.kodeNegara}`)}>
                  🗒️ {item.nodin ? "Buka Nota Dinas" : "Buat Nota Dinas"}
                </button>
              )}

              {item.stage === 10 && (
                <>
                  <div className="field">
                    <label>No. Sertifikat *</label>
                    <input {...isiSert("noSertifikat")} maxLength={100} placeholder="contoh: 1140/MM/NOREG/VR/XI/2026" />
                  </div>
                  <div className="field">
                    <label>Masa Berlaku Sertifikat</label>
                    <input type="date" {...isiSert("masaBerlakuSertifikat")} />
                  </div>
                  <div className="field">
                    <label>Nama Pejabat Penandatangan</label>
                    <input {...isiSert("ttdNama")} />
                  </div>
                  <div className="field">
                    <label>Jabatan (ID / EN) / Tempat</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input {...isiSert("ttdJabatan")} placeholder="Kepala BPPMHKP" />
                      <input {...isiSert("ttdJabatanEn")} placeholder="Head of BPPMHKP" />
                      <input {...isiSert("ttdTempat")} placeholder="Jakarta" />
                    </div>
                  </div>
                  <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }} disabled={busy || !boleh || !sert.noSertifikat.trim()} onClick={() => doTransisi("lanjut", sert)}>
                    Terbitkan Sertifikat Pengesahan
                  </button>
                </>
              )}

            </>
          )}

          {berhenti && <div className="info-banner">Tidak ada tindak lanjut. Bila UPI ingin mendaftar lagi, buat permohonan baru.</div>}

          {bisaBatal &&
            (alasanBatal === null ? (
              <button className="btn btn-outline" style={{ width: "100%", justifyContent: "center", marginTop: 16 }} disabled={busy} onClick={() => setAlasanBatal("")}>
                🚫 Batalkan Permohonan
              </button>
            ) : (
              <div style={{ marginTop: 16 }}>
                <div className="field">
                  <label>Alasan Pembatalan *</label>
                  <textarea value={alasanBatal} maxLength={500} autoFocus onChange={(e) => setAlasanBatal(e.target.value)} />
                </div>
                <div className="info-banner">⚠ Permohonan yang dibatalkan tidak dapat diaktifkan lagi.</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-outline" style={{ flex: 1, justifyContent: "center" }} disabled={busy} onClick={() => setAlasanBatal(null)}>
                    Tutup
                  </button>
                  <button className="btn btn-danger" style={{ flex: 1, justifyContent: "center" }} disabled={busy || !alasanBatal.trim()} onClick={() => doTransisi("batalkan", {}, alasanBatal)}>
                    Ya, Batalkan
                  </button>
                </div>
              </div>
            ))}

          {item.stage === 11 && (
            <div className="info-banner" style={{ background: "var(--green-50)", color: "var(--green-600)" }}>
              🏁 {item.tglSertifikat ? `Sertifikat Pengesahan Nomor Registrasi UPI telah terbit pada ${item.tglSertifikat}.` : `Status: ${item.status}.`}
            </div>
          )}
        </div>
      </div>

      {pdf && <PdfModal {...pdf} onClose={() => setPdf(null)} />}
    </div>
  );
}
