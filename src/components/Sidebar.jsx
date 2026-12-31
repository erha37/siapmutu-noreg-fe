import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { isPelakuUsaha, roleLabel } from "../roles.js";

const menuPelaku = [
  { to: "/permohonan", label: "Daftar Permohonan" },
  { to: "/sertifikat", label: "Sertifikat Terbit" },
  { to: "/ditolak", label: "Permohonan Ditolak" },
];
const menuPetugas = [
  { to: "/verifikasi", label: "Verifikasi", icon: "🔎" },
  { to: "/surat", label: "Konsep Surat", icon: "✍️" },
  { to: "/rekomendasi", label: "Rekomendasi & Persetujuan", icon: "✅" },
  { to: "/pengiriman", label: "Pengiriman & Balasan Negara", icon: "✉️" },
  { to: "/nodin", label: "Nota Dinas", icon: "🗒️" },
  { to: "/sertifikat", label: "Sertifikat Terbit", icon: "📜" },
];

export default function Sidebar() {
  const { roleId } = useAuth();
  const pelaku = isPelakuUsaha(roleId);
  const menu = pelaku ? menuPelaku : menuPetugas;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">SM</div>
        <div>
          <div className="sidebar-brand-title">SIAPMUTU</div>
          <div className="sidebar-brand-sub">
            KEMENTERIAN KELAUTAN
            <br />
            DAN PERIKANAN
          </div>
          <span className="sidebar-gen-badge">Generasi II</span>
        </div>
      </div>

      <NavLink to="/dashboard" className={({ isActive }) => "nav-item" + (isActive ? " active" : "")}>
        <span className="icon">📊</span> Dashboard
      </NavLink>

      <div className="sidebar-section-label">MODUL LAYANAN</div>
      <div className="nav-group">
        <NavLink to={menu[0].to} className={({ isActive }) => "nav-item" + (isActive ? " active" : "")}>
          <span className="icon">📦</span> Nomor Registrasi Ekspor
        </NavLink>
        <div className="nav-sub">
          {menu.map((it) => (
            <NavLink key={it.to} to={it.to} className={({ isActive }) => "nav-subitem" + (isActive ? " active" : "")}>
              {it.label}
            </NavLink>
          ))}
        </div>
      </div>

      {!pelaku && (
        <>
          <div className="sidebar-section-label">PENGATURAN SISTEM</div>
          <div className="nav-group">
            <div className="nav-item">
              <span className="icon">🗂️</span> Master Data
            </div>
            <div className="nav-item">
              <span className="icon">📊</span> Audit Logs
            </div>
          </div>
        </>
      )}

      <div className="sidebar-footer">
        {!pelaku && (
          <>
            <div className="nav-item">
              <span className="icon">🏢</span> Profil Perusahaan
            </div>
            <div className="nav-item">
              <span className="icon">❓</span> Bantuan
            </div>
          </>
        )}
        <div className="sidebar-version">
          <span className="dot-online" /> {roleLabel(roleId)} &nbsp;v2.0
        </div>
      </div>
    </aside>
  );
}
