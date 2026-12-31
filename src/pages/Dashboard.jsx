import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

const KELOMPOK = [
  { kunci: "masuk", label: "Permohonan Masuk", singkat: "Masuk", ket: "Menunggu verifikasi", warna: "#d97706" },
  { kunci: "proses", label: "Di Proses", singkat: "Proses", ket: "Lolos verifikasi, belum terbit", warna: "#1e5fd9" },
  { kunci: "terbit", label: "Terbit", singkat: "Terbit", ket: "Sertifikat terbit atau listing", warna: "#16a34a" },
  { kunci: "suspend", label: "Suspend", singkat: "Suspend", ket: "Nomor registrasi ditangguhkan", warna: "#9f1239" },
];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const angka = (n) => n.toLocaleString("id-ID");

function Kluster({ judul, kolom, rows }) {
  const maks = rows[0]?.total; // sudah terurut dari yang terbanyak
  return (
    <section className="card card-pad">
      <h2 className="kluster-judul">{judul}</h2>
      {rows.length === 0 ? (
        <div className="empty-state">Tidak ada permohonan pada periode ini.</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table kluster">
            <thead>
              <tr>
                <th>{kolom}</th>
                <th aria-hidden="true" />
                {KELOMPOK.map((k) => (
                  <th key={k.kunci} className="angka">
                    <span className="kunci" style={{ background: k.warna }} />
                    {k.singkat}
                  </th>
                ))}
                <th className="angka">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.nama}>
                  <td>{r.nama}</td>
                  <td className="kluster-batang" aria-hidden="true">
                    <div className="batang" style={{ width: `${(r.total / maks) * 100}%` }}>
                      {KELOMPOK.filter((k) => r[k.kunci]).map((k) => (
                        <span key={k.kunci} title={`${r.nama} – ${k.label}: ${angka(r[k.kunci])}`} style={{ flexGrow: r[k.kunci], background: k.warna }} />
                      ))}
                    </div>
                  </td>
                  {KELOMPOK.map((k) => (
                    <td key={k.kunci} className="angka">
                      {angka(r[k.kunci])}
                    </td>
                  ))}
                  <td className="angka">
                    <b>{angka(r.total)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [tahun, setTahun] = useState(""); // kosong = tahun berjalan menurut server
  const [bulan, setBulan] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let aktif = true;
    setLoading(true);
    setErr("");
    api
      .getDashboard({ ...(tahun && { tahun }), bulan })
      .then((d) => aktif && setData(d))
      .catch((e) => aktif && (setData((d) => d && { ...d, ringkasan: null }), setErr(e.message)))
      .finally(() => aktif && setLoading(false));
    return () => {
      aktif = false;
    };
  }, [tahun, bulan]);

  return (
    <div>
      <div className="page-banner">
        <div>
          <h1>📊 Dashboard Nomor Registrasi Ekspor</h1>
          <p>Jumlah permohonan menurut tanggal pengajuan, per status, negara tujuan, dan provinsi asal UPI.</p>
        </div>
      </div>

      <div className="toolbar">
        <select className="select-filter" aria-label="Bulan" value={bulan} onChange={(e) => setBulan(e.target.value)}>
          <option value="">Semua Bulan</option>
          {BULAN.map((b, i) => (
            <option key={b} value={i + 1}>
              {b}
            </option>
          ))}
        </select>
        <select className="select-filter" aria-label="Tahun" value={tahun || data?.tahun || ""} onChange={(e) => setTahun(e.target.value)}>
          {data?.tahunTersedia.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {err && <div className="info-banner alert-error">⚠ {err}</div>}
      {!data && loading && <div className="card card-pad">Memuat data...</div>}
      {data?.ringkasan && (
        <div style={{ opacity: loading ? 0.5 : 1 }} aria-busy={loading}>
          <div className="stat-grid">
            {KELOMPOK.map((k) => (
              <div key={k.kunci} className="card card-pad">
                <div className="stat-label">
                  <span className="kunci" style={{ background: k.warna }} />
                  {k.label}
                </div>
                <div className="stat-value">{angka(data.ringkasan[k.kunci])}</div>
                <div className="cell-sub">{k.ket}</div>
              </div>
            ))}
          </div>
          {data.lainnya > 0 && (
            <div className="info-banner">
              {angka(data.lainnya)} permohonan lain pada periode ini berstatus draft, dikembalikan, dibatalkan, atau ditolak negara tujuan, dan tidak dihitung di halaman ini.
            </div>
          )}
          <div className="kluster-grid">
            <Kluster judul="Kluster per Negara Tujuan" kolom="Negara" rows={data.negara} />
            <Kluster judul="Provinsi Asal UPI" kolom="Provinsi" rows={data.provinsi} />
          </div>
        </div>
      )}
    </div>
  );
}
