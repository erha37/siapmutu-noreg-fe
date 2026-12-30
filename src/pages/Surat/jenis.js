// Perbedaan teks & hak akses antara menu Konsep Surat dan Nota Dinas.
export const JENIS = {
  SURAT: {
    basis: "/surat",
    ikon: "✍️",
    nama: "Konsep Surat",
    subtitle: "Gabungkan permohonan terverifikasi dari satu negara ke dalam satu surat permohonan ke negara tujuan.",
    kosong: "Belum ada permohonan terverifikasi yang menunggu konsep surat.",
    tahapSusun: 3, // tahap pada STAGE_ROLES yang menentukan siapa boleh menyusun
  },
  NODIN: {
    basis: "/nodin",
    ikon: "🗒️",
    nama: "Nota Dinas",
    subtitle: "Gabungkan permohonan satu negara yang nomor registrasinya sudah diinput ke dalam satu nota dinas untuk Kepala BPPMHKP.",
    kosong: "Belum ada permohonan dengan nomor registrasi negara tujuan yang menunggu nota dinas.",
    tahapSusun: 9,
  },
};

export const pdfSurat = (s) => ({
  url: `/api/surat/${s.id}/pdf`,
  judul: `${JENIS[s.jenis].nama} — ${s.negara}${s.nomor ? ` — ${s.nomor}` : ""}`,
  namaFile: `${s.jenis}-${s.kodeNegara}-${s.id}.pdf`,
});
