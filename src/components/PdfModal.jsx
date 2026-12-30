import React, { useEffect, useState } from "react";

// Modal pratinjau PDF. `url` = endpoint backend yang mengembalikan PDF.
export default function PdfModal({ url, judul, namaFile = "dokumen.pdf", onClose }) {
  const [blobUrl, setBlobUrl] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let aktif = true;
    let objek = "";
    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `PDF gagal dimuat (${res.status})`);
        return res.blob();
      })
      .then((blob) => {
        if (!aktif) return;
        objek = URL.createObjectURL(blob);
        setBlobUrl(objek);
      })
      .catch((e) => aktif && setErr(e.message));
    return () => {
      aktif = false;
      if (objek) URL.revokeObjectURL(objek);
    };
  }, [url]);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-pdf" role="dialog" aria-modal="true" aria-label={judul}>
        <div className="modal-head">
          <h3>{judul}</h3>
          <div className="modal-actions">
            {blobUrl && (
              <a className="btn btn-outline" href={blobUrl} download={namaFile}>
                ⬇ Unduh
              </a>
            )}
            <button className="btn btn-primary" onClick={onClose} autoFocus>
              Tutup
            </button>
          </div>
        </div>
        <div className="modal-body">
          {err ? <div className="empty-state">⚠ {err}</div> : blobUrl ? <iframe title={judul} src={blobUrl} /> : <div className="empty-state">Menyiapkan PDF...</div>}
        </div>
      </div>
    </div>
  );
}
