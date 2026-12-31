import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import { useAuth } from "./AuthContext.jsx";
import { isPelakuUsaha } from "./roles.js";
import { api } from "./services/api.js";
import Login from "./pages/Login.jsx";
import CocokkanTrader from "./pages/CocokkanTrader.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import DaftarPermohonan from "./pages/Permohonan/DaftarPermohonan.jsx";
import FormPermohonanBaru from "./pages/Permohonan/FormPermohonanBaru.jsx";
import DetailPermohonan from "./pages/Permohonan/DetailPermohonan.jsx";
import DaftarSurat from "./pages/Surat/DaftarSurat.jsx";
import FormSurat from "./pages/Surat/FormSurat.jsx";
import DetailSurat from "./pages/Surat/DetailSurat.jsx";

function Page({ crumbs, children }) {
  return (
    <div className="main">
      <Topbar crumbs={crumbs} />
      <div className="content">{children}</div>
    </div>
  );
}

// Halaman awal: pelaku usaha ke daftar permohonannya, petugas ke Verifikasi.
function Beranda() {
  const { roleId } = useAuth();
  return <Navigate to={isPelakuUsaha(roleId) ? "/permohonan" : "/verifikasi"} replace />;
}

// Menu milik peran lain dialihkan ke halaman awal. Datanya sendiri dibatasi backend.
function Khusus({ pelaku = false, petugas = false, children }) {
  const { roleId } = useAuth();
  return (isPelakuUsaha(roleId) ? pelaku : petugas) ? children : <Beranda />;
}

// Menu Konsep Surat (/surat) dan Nota Dinas (/nodin) memakai halaman yang sama.
function ruteSurat(jenis, basis, label) {
  const halaman = [
    ["", label, <DaftarSurat key={jenis} jenis={jenis} />],
    ["/baru", `Buat ${label}`, <FormSurat key={jenis} jenis={jenis} />],
    ["/:id", `Detail ${label}`, <DetailSurat key={jenis} jenis={jenis} />],
    ["/:id/ubah", `Ubah ${label}`, <FormSurat key={jenis + "-ubah"} jenis={jenis} />],
  ];
  return halaman.map(([path, judul, el]) => (
    <Route key={basis + path} path={basis + path} element={<Khusus petugas><Page crumbs={["Nomor Registrasi Ekspor", judul]}>{el}</Page></Khusus>} />
  ));
}

function AppShell() {
  const { roleId } = useAuth();
  const pelaku = isPelakuUsaha(roleId);
  const [trader, setTrader] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (pelaku) api.getTrader().then(setTrader).catch((e) => setErr(e.message));
  }, [pelaku]);

  // Pelaku usaha baru bisa memakai menu setelah akunnya dicocokkan dengan perusahaan.
  if (pelaku && !trader?.cocok) {
    return (
      <div className="app-shell">
        <Sidebar />
        <Page crumbs={["Nomor Registrasi Ekspor", "Cocokkan Perusahaan"]}>
          {trader ? <CocokkanTrader onSelesai={setTrader} /> : <div className="card card-pad">{err ? `⚠ ${err}` : "Memuat..."}</div>}
        </Page>
      </div>
    );
  }
  return (
    <div className="app-shell">
      <Sidebar />
      <Routes>
        <Route path="/" element={<Beranda />} />
        <Route
          path="/dashboard"
          element={
            <Page crumbs={["Dashboard"]}>
              <Dashboard />
            </Page>
          }
        />
        <Route
          path="/permohonan"
          element={
            <Khusus pelaku>
              <Page crumbs={["Nomor Registrasi Ekspor", "Daftar Permohonan"]}>
                <DaftarPermohonan />
              </Page>
            </Khusus>
          }
        />
        <Route
          path="/permohonan/baru"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Permohonan Baru"]}>
              <FormPermohonanBaru />
            </Page>
          }
        />
        <Route
          path="/permohonan/:id"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Detail Permohonan"]}>
              <DetailPermohonan />
            </Page>
          }
        />
        <Route
          path="/permohonan/:id/ubah"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Perbaiki Permohonan"]}>
              <FormPermohonanBaru />
            </Page>
          }
        />
        {ruteSurat("SURAT", "/surat", "Konsep Surat")}
        {ruteSurat("NODIN", "/nodin", "Nota Dinas")}
        <Route
          path="/verifikasi"
          element={
            <Khusus petugas>
              <Page crumbs={["Nomor Registrasi Ekspor", "Verifikasi"]}>
                <DaftarPermohonan
                  title="Verifikasi Permohonan Nomor Registrasi"
                  subtitle="Pemeriksaan dan validasi kelengkapan data serta dokumen persyaratan oleh Verifikator."
                  stageFilter={[2]}
                  showNewButton={false}
                  bannerIcon="🔎"
                />
              </Page>
            </Khusus>
          }
        />
        <Route
          path="/rekomendasi"
          element={
            <Khusus petugas>
              <Page crumbs={["Nomor Registrasi Ekspor", "Rekomendasi & Persetujuan"]}>
                <DaftarSurat
                  key="rekomendasi"
                  jenis="SURAT"
                  title="✅ Rekomendasi & Persetujuan"
                  subtitle="Reviu konsep surat oleh Ketua Tim Kerja dan persetujuan oleh Kepala Pusat."
                  status="DIAJUKAN,DIREKOMENDASI"
                />
              </Page>
            </Khusus>
          }
        />
        <Route
          path="/pengiriman"
          element={
            <Khusus petugas>
              <Page crumbs={["Nomor Registrasi Ekspor", "Pengiriman & Balasan Negara"]}>
                <DaftarPermohonan
                  title="Pengiriman Surat & Balasan Negara Tujuan"
                  subtitle="Pantau surat yang dikirim ke otoritas negara tujuan serta balasan nomor registrasi yang diterima."
                  stageFilter={[6, 7, 8]}
                  showNewButton={false}
                  bannerIcon="✉️"
                />
              </Page>
            </Khusus>
          }
        />
        <Route
          path="/sertifikat"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Sertifikat Terbit"]}>
              <DaftarPermohonan
                title="Sertifikat Pengesahan Nomor Registrasi UPI"
                subtitle="Daftar permohonan yang telah selesai dan memiliki Sertifikat Pengesahan Nomor Registrasi UPI."
                stageFilter={isPelakuUsaha(roleId) ? [11] : [10, 11]} // tahap 10 = menunggu penerbitan
                showNewButton={false}
                bannerIcon="📜"
              />
            </Page>
          }
        />
        <Route
          path="/ditolak"
          element={
            <Khusus pelaku>
              <Page crumbs={["Nomor Registrasi Ekspor", "Permohonan Ditolak"]}>
                <DaftarPermohonan
                  key="ditolak"
                  title="Permohonan Ditolak"
                  subtitle="Permohonan yang dikembalikan verifikator untuk diperbaiki, atau ditolak oleh negara tujuan."
                  statusFilter="Dikembalikan,Ditolak Negara"
                  showNewButton={false}
                  bannerIcon="↩"
                />
              </Page>
            </Khusus>
          }
        />
        <Route path="*" element={<Beranda />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      />
    </Routes>
  );
}
