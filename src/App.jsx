import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Login from "./pages/Login.jsx";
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

// Menu Konsep Surat (/surat) dan Nota Dinas (/nodin) memakai halaman yang sama.
function ruteSurat(jenis, basis, label) {
  const halaman = [
    ["", label, <DaftarSurat key={jenis} jenis={jenis} />],
    ["/baru", `Buat ${label}`, <FormSurat key={jenis} jenis={jenis} />],
    ["/:id", `Detail ${label}`, <DetailSurat key={jenis} jenis={jenis} />],
    ["/:id/ubah", `Ubah ${label}`, <FormSurat key={jenis + "-ubah"} jenis={jenis} />],
  ];
  return halaman.map(([path, judul, el]) => (
    <Route key={basis + path} path={basis + path} element={<Page crumbs={["Nomor Registrasi Ekspor", judul]}>{el}</Page>} />
  ));
}

function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <Routes>
        <Route path="/" element={<Navigate to="/permohonan" replace />} />
        <Route
          path="/permohonan"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Daftar Permohonan"]}>
              <DaftarPermohonan />
            </Page>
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
            <Page crumbs={["Nomor Registrasi Ekspor", "Verifikasi"]}>
              <DaftarPermohonan
                title="Verifikasi Permohonan Nomor Registrasi"
                subtitle="Pemeriksaan dan validasi kelengkapan data serta dokumen persyaratan oleh Verifikator."
                stageFilter={[2]}
                showNewButton={false}
                bannerIcon="🔎"
              />
            </Page>
          }
        />
        <Route
          path="/rekomendasi"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Rekomendasi & Persetujuan"]}>
              <DaftarSurat
                key="rekomendasi"
                jenis="SURAT"
                title="✅ Rekomendasi & Persetujuan"
                subtitle="Reviu konsep surat oleh Ketua Tim Kerja dan persetujuan oleh Kepala Pusat."
                status="DIAJUKAN,DIREKOMENDASI"
              />
            </Page>
          }
        />
        <Route
          path="/pengiriman"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Pengiriman & Balasan Negara"]}>
              <DaftarPermohonan
                title="Pengiriman Surat & Balasan Negara Tujuan"
                subtitle="Pantau surat yang dikirim ke otoritas negara tujuan serta balasan nomor registrasi yang diterima."
                stageFilter={[6, 7, 8]}
                showNewButton={false}
                bannerIcon="✉️"
              />
            </Page>
          }
        />
        <Route
          path="/sertifikat"
          element={
            <Page crumbs={["Nomor Registrasi Ekspor", "Sertifikat Terbit"]}>
              <DaftarPermohonan
                title="Sertifikat Pengesahan Nomor Registrasi UPI"
                subtitle="Daftar permohonan yang telah selesai dan memiliki Sertifikat Pengesahan Nomor Registrasi UPI."
                stageFilter={[10, 11]}
                showNewButton={false}
                bannerIcon="📜"
              />
            </Page>
          }
        />
        <Route path="*" element={<Navigate to="/permohonan" replace />} />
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
