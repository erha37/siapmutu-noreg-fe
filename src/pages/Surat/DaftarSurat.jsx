import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import PdfModal from "../../components/PdfModal.jsx";
import { useAuth } from "../../AuthContext.jsx";
import { allowedRolesForStage, hasRoleAccess } from "../../roles.js";
import { JENIS, pdfSurat } from "./jenis.js";

// `status` (opsional) membatasi daftar, dipakai menu Rekomendasi & Persetujuan.
export default function DaftarSurat({ jenis, title, subtitle, status = "" }) {
  const j = JENIS[jenis];
  const navigate = useNavigate();
  const { roleId } = useAuth();
  const bolehSusun = !status && hasRoleAccess(roleId, allowedRolesForStage(j.tahapSusun));
  const [rows, setRows] = useState(null);
  const [kandidat, setKandidat] = useState([]);
  const [err, setErr] = useState("");
  const [pdf, setPdf] = useState(null);

  useEffect(() => {
    let aktif = true;
    Promise.all([api.listSurat(status ? { jenis, status } : { jenis }), status ? [] : api.kandidatNegara(jenis)])
      .then(([s, k]) => aktif && (setRows(s), setKandidat(k)))
      .catch((e) => aktif && setErr(e.message));
    return () => {
      aktif = false;
    };
  }, [jenis, status]);

  return (
    <div>
      <div className="page-banner">
        <div>
          <h1>{title || `${j.ikon} ${j.nama}`}</h1>
          <p>{subtitle || j.subtitle}</p>
        </div>
        {bolehSusun && (
          <div className="page-banner-actions">
            <button className="btn btn-amber" onClick={() => navigate(`${j.basis}/baru`)}>
              + Buat {j.nama}
            </button>
          </div>
        )}
      </div>

      {err && <div className="info-banner alert-error">⚠ {err}</div>}

      {!status && rows && (
        <div className="card card-pad" style={{ marginBottom: 18 }}>
          <p className="form-section-title">Menunggu dibuatkan {j.nama.toLowerCase()}</p>
          {kandidat.length === 0 ? (
            <div className="cell-sub">{j.kosong}</div>
          ) : (
            <div className="checkbox-row">
              {kandidat.map((n) => (
                <button key={n.kode} className="checkbox-chip" disabled={!bolehSusun} onClick={() => navigate(`${j.basis}/baru?negara=${encodeURIComponent(n.kode)}`)}>
                  {n.nama} <strong>({n.jumlah})</strong>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card card-pad">
        {!rows ? (
          !err && <div className="empty-state">Memuat data...</div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="big">🗃️</div>
            {status ? "Tidak ada surat yang menunggu rekomendasi atau persetujuan." : `Belum ada ${j.nama.toLowerCase()}.`}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nomor / Perihal</th>
                  <th>Negara Tujuan</th>
                  <th>Jumlah Permohonan</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.id}>
                    <td>{i + 1}</td>
                    <td>
                      <div className="cell-id">{s.nomor || "(belum bernomor)"}</div>
                      <div className="cell-sub">{s.perihal}</div>
                    </td>
                    <td>{s.negara}</td>
                    <td>{s.jumlah}</td>
                    <td>{s.tanggal || "-"}</td>
                    <td>
                      <StatusBadge status={s.status} />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn btn-outline" onClick={() => navigate(`${j.basis}/${s.id}`)}>
                          👁 Buka
                        </button>
                        <button className="btn btn-outline" onClick={() => setPdf(pdfSurat(s))}>
                          📄 PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pdf && <PdfModal {...pdf} onClose={() => setPdf(null)} />}
    </div>
  );
}
