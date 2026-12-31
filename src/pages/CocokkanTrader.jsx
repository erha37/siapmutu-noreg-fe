import React, { useState } from "react";
import { api } from "../services/api.js";

// Dipakai sekali per akun: menghubungkan kodeTrader login dengan data perusahaan lewat NPWP.
export default function CocokkanTrader({ onSelesai }) {
  const [npwp, setNpwp] = useState("");
  const [perusahaan, setPerusahaan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function jalankan(aksi) {
    setErr("");
    setBusy(true);
    try {
      await aksi();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  function cari(e) {
    e.preventDefault();
    jalankan(async () => setPerusahaan((await api.cariTrader(npwp)).perusahaan));
  }

  return (
    <form className="card card-pad" onSubmit={cari} style={{ maxWidth: 560 }}>
      <p className="form-section-title">Cocokkan Akun dengan Perusahaan</p>
      <div className="info-banner">ℹ Masukkan NPWP perusahaan Anda. Langkah ini hanya sekali dan tidak dapat diubah sendiri.</div>
      {err && <div className="info-banner alert-error" role="alert">⚠ {err}</div>}
      <div className="field">
        <label htmlFor="npwp">NPWP *</label>
        <input
          id="npwp"
          inputMode="numeric"
          maxLength={25}
          required
          value={npwp}
          disabled={busy}
          onChange={(e) => {
            setNpwp(e.target.value);
            setPerusahaan(null);
          }}
          placeholder="15 atau 16 digit"
        />
      </div>
      {perusahaan ? (
        <>
          <p>
            Perusahaan ditemukan: <strong>{perusahaan.join(", ")}</strong>. Apakah ini perusahaan Anda?
          </p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => jalankan(async () => onSelesai(await api.cocokkanTrader(npwp)))}>
            Ya, cocokkan
          </button>
        </>
      ) : (
        <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={busy}>
          {busy ? "Mencari..." : "Cari Perusahaan"}
        </button>
      )}
    </form>
  );
}
