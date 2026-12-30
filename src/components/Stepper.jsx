import React from "react";

// Kelompok tahapan yang ditampilkan ringkas di tab atas (6 kelompok),
// masing-masing mencakup satu atau lebih stage id dari backend.
const GROUPS = [
  { label: "Pengajuan", stages: [1] },
  { label: "Verifikasi", stages: [2] },
  { label: "Konsep & Rekomendasi", stages: [3, 4] },
  { label: "Persetujuan Pusat", stages: [5] },
  { label: "Proses ke Negara Tujuan", stages: [6, 7, 8] },
  { label: "Nodin & Sertifikat", stages: [9, 10] },
  { label: "Selesai", stages: [11] },
];

export default function Stepper({ stage }) {
  const currentGroupIdx = GROUPS.findIndex((g) => g.stages.includes(stage));

  return (
    <div className="stepper">
      {GROUPS.map((g, idx) => {
        let cls = "step";
        if (idx < currentGroupIdx) cls += " done";
        else if (idx === currentGroupIdx) cls += " current";
        return (
          <div className={cls} key={g.label}>
            <span className="num">{idx < currentGroupIdx ? "✓" : idx + 1}</span>
            {g.label}
            {idx === currentGroupIdx && stage !== 11 && <span className="step-tag">Proses</span>}
          </div>
        );
      })}
    </div>
  );
}
