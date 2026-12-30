import React from "react";

const MAP = {
  "Menunggu Verifikasi": { cls: "badge-amber", icon: "⏳" },
  Proses: { cls: "badge-blue", icon: "🔄" },
  Disetujui: { cls: "badge-green", icon: "✔" },
  Dikembalikan: { cls: "badge-red", icon: "↩" },
  Draft: { cls: "badge-grey", icon: "📝" },
  Listing: { cls: "badge-green", icon: "✔" },
  Suspend: { cls: "badge-red", icon: "⛔" },
  Dibatalkan: { cls: "badge-grey", icon: "🚫" },
  "Ditolak Negara": { cls: "badge-red", icon: "✘" },
  // Status surat / nota dinas
  DRAFT: { cls: "badge-grey", icon: "📝", label: "Konsep" },
  REVISI: { cls: "badge-red", icon: "↩", label: "Perlu Revisi" },
  DIAJUKAN: { cls: "badge-amber", icon: "⏳", label: "Menunggu Rekomendasi" },
  DIREKOMENDASI: { cls: "badge-blue", icon: "👍", label: "Menunggu Persetujuan" },
  DISETUJUI: { cls: "badge-green", icon: "✔", label: "Disetujui" },
  DIKIRIM: { cls: "badge-green", icon: "✉️", label: "Terkirim" },
  Selesai: { cls: "badge-green", icon: "🏁" },
};

export default function StatusBadge({ status }) {
  const m = MAP[status] || { cls: "badge-grey", icon: "" };
  return (
    <span className={`badge ${m.cls}`}>
      {m.icon} {m.label || status}
    </span>
  );
}
