import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import { useAuth } from "../../AuthContext.jsx";
import { PELAKU_ROLES, hasRoleAccess } from "../../roles.js";

const SIZE = 20;

export default function DaftarPermohonan({
  title = "Daftar Permohonan Nomor Registrasi Ekspor",
  subtitle = "Kelola seluruh permohonan Nomor Registrasi Unit Pengolahan Ikan (UPI) untuk ekspor.",
  stageFilter = null, // array of stage ids to show, or null for all
  statusFilter = "", // label status dipisah koma, mis. "Dikembalikan,Ditolak Negara"
  showNewButton = true,
  bannerIcon = "📦",
}) {
  const { roleId } = useAuth();
  const canCreate = showNewButton && hasRoleAccess(roleId, PELAKU_ROLES);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(statusFilter || "all");
  const [page, setPage] = useState(1);
  const [versi, setVersi] = useState(0);
  const navigate = useNavigate();
  const stage = stageFilter ? stageFilter.join(",") : "";

  useEffect(() => setPage(1), [q, status, stage]);

  useEffect(() => {
    let aktif = true;
    setLoading(true);
    // Jeda singkat agar tidak memanggil server pada setiap ketikan.
    const t = setTimeout(() => {
      api
        .listPermohonan({ q, status, stage, page, size: SIZE })
        .then((d) => aktif && (setData(d), setErr("")))
        .catch((e) => aktif && setErr(e.message))
        .finally(() => aktif && setLoading(false));
    }, 250);
    return () => {
      aktif = false;
      clearTimeout(t);
    };
  }, [q, status, stage, page, versi]);

  const totalPage = Math.max(1, Math.ceil(data.total / SIZE));
  const awal = data.total ? (page - 1) * SIZE + 1 : 0;

  return (
    <div>
      <div className="page-banner">
        <div>
          <h1>
            {bannerIcon} {title}
          </h1>
          <p>{subtitle}</p>
        </div>
        {canCreate && (
          <div className="page-banner-actions">
            <button className="btn btn-amber" onClick={() => navigate("/permohonan/baru")}>
              + Permohonan Baru
            </button>
          </div>
        )}
      </div>

      <div className="card card-pad">
        <div className="toolbar">
          <div className="search-input">
            <span>🔍</span>
            <input placeholder="Cari ID Permohonan, Nama UPI, atau No. Registrasi..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {!stageFilter && !statusFilter && (
            <select className="select-filter" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">Semua Status</option>
              {["Draft", "Menunggu Verifikasi", "Proses", "Dikembalikan", "Selesai", "Dibatalkan", "Ditolak Negara", "Listing", "Suspend"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          <button className="btn btn-outline" onClick={() => setVersi((v) => v + 1)}>
            ⟳ Muat Ulang
          </button>
        </div>

        {err ? (
          <div className="info-banner alert-error">⚠ {err}</div>
        ) : loading ? (
          <div className="empty-state">Memuat data...</div>
        ) : data.items.length === 0 ? (
          <div className="empty-state">
            <div className="big">🗃️</div>
            Tidak ada permohonan yang sesuai dengan filter saat ini.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>No. Permohonan</th>
                  <th>Nama UPI</th>
                  <th>Negara Tujuan</th>
                  <th>Jenis Produk</th>
                  <th>Tgl Pengajuan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p, idx) => (
                  <tr key={p.noregId}>
                    <td>{awal + idx}</td>
                    <td>
                      <div className="cell-id">{p.id}</div>
                    </td>
                    <td>{p.namaUPI}</td>
                    <td>{p.negaraTujuan}</td>
                    <td>{p.jenisProduk.join(", ")}</td>
                    <td>{p.tglPengajuan}</td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td>
                      <button className="btn btn-outline" onClick={() => navigate(`/permohonan/${p.id}`)}>
                        👁 Periksa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          Menampilkan {awal}–{Math.min(page * SIZE, data.total)} dari {data.total} data
          <button className="btn btn-outline" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
            ‹ Sebelumnya
          </button>
          <span className="page-btn active">{page}</span>
          <button className="btn btn-outline" disabled={page >= totalPage || loading} onClick={() => setPage(page + 1)}>
            Berikutnya ›
          </button>
        </div>
      </div>
    </div>
  );
}
