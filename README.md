# SiapMutu — Nomor Registrasi Ekspor (Frontend)

## Update: Halaman Login

Ditambahkan halaman login (`src/pages/Login.jsx`) yang tampilannya mengikuti
contoh desain SIAPMUTU (panel kiri putih berisi form, panel kanan biru tua
dengan tagline "BRING SAFETY THROUGH QUALITY" dan daftar layanan), dan sudah
terhubung ke service login yang sudah ada di `src/services/UserServices.tsx`
(`UserService.login(username, password)`, memanggil `VITE_PUBLIC_API_URL_USER` + `/auth/login`).

### Yang ditambahkan/diubah

- `src/pages/Login.jsx` — halaman login baru (username, password, verifikasi
  captcha sisi klien, tombol Login & Register, link "Lupa Password?", footer
  versi/tanggal).
- `src/AuthContext.jsx` — menyimpan status login (token + data user) di
  `localStorage`, dipakai di seluruh aplikasi lewat `useAuth()`.
- `src/components/RequireAuth.jsx` — pembungkus rute: mengarahkan ke `/login`
  jika belum login.
- `src/App.jsx` — menambahkan rute publik `/login`, dan membungkus seluruh
  rute lain (Permohonan, Verifikasi, dst.) dengan `RequireAuth`.
- `src/components/Topbar.jsx` — menampilkan username hasil login (dari
  `AuthContext`) dan tombol **Logout**. Dropdown "Simulasi Peran" yang sudah
  ada sebelumnya (`RoleContext`) tetap dipertahankan — itu dipakai untuk
  mensimulasikan aktor alur kerja (Verifikator, Kepala Pusat, dst.), terpisah
  dari identitas login sungguhan.
- `src/index.css` — ditambahkan seluruh styling halaman login (bagian
  `/* ================= Login Page ================= */` di akhir file).
- `package.json` — ditambahkan dependency `axios` (dipakai oleh
  `UserServices.tsx`, sebelumnya belum terdaftar).
- `tsconfig.json` — ditambahkan (minimal) supaya editor mengenali file
  `UserServices.tsx` dengan baik; Vite sendiri sudah bisa build file `.tsx`
  tanpa ini.
- `src/pages/DaftarPermohonan.jsx`, `DetailPermohonan.jsx`,
  `FormPermohonanBaru.jsx` — perbaikan import `api.js` dari `../api.js`
  menjadi `../services/api.js` mengikuti struktur folder `services/` yang baru.

### Catatan tentang response API login

Bentuk response `/auth/login` dari API produksi tidak diketahui persis di sini,
sehingga `AuthContext.loginSuccess()` ditulis cukup toleran — ia mencoba
membaca token dari `data.token`, `data.accessToken`, atau `data.data.token`.
**Sesuaikan bagian ini** (`src/AuthContext.jsx`) dengan bentuk response yang
sebenarnya dikembalikan API Anda, misalnya nama field token/`user` yang
berbeda.

### Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:5173` — akan diarahkan ke `/login` bila belum ada
token tersimpan. Setelah login berhasil (atau sembarang kredensial yang lolos
captcha + API merespons sukses), akan diarahkan ke `/permohonan`.

## Update: Akses Berdasarkan Role dari Backend

Mekanisme simulasi aktor (`RoleContext.jsx`, dropdown "Simulasi Peran" di
Topbar) sudah **dihapus**. Akses ke setiap tombol aksi pada halaman detail
permohonan sekarang murni berdasarkan **role asli hasil login** (`roleId` dari
`AuthContext`, diisi dari response API `/auth/login`).

### File baru/berubah

- `src/roles.js` — daftar label role (`ROLE_LABELS`) dan pemetaan tahap → role
  yang berwenang (`STAGE_ROLES`):

  | Role ID | Nama Role |
  | --- | --- |
  | 1 | Administrator |
  | 2 | Admin UPT |
  | 3 | Operator UPT |
  | 4 | Admin Perusahaan |
  | 5 | Operator Perusahaan |
  | 6 | Verifikator Pusat |
  | 7 | Verifikator UPT |
  | 11 | Kepala Pusat |
  | 12 | Kepala BPPMHKP |

  Pemetaan tahap alur proses → role yang boleh mengambil aksi:

  | Tahap | Role yang berwenang |
  | --- | --- |
  | 1 — Ajukan ulang setelah dikembalikan | 4, 5 (UPI/Pelaku Usaha) |
  | 2 — Verifikasi | 6 (Verifikator Pusat) |
  | 3 — Konsep Surat | 6 *(sementara, role "Tim Kerja" belum ada)* |
  | 4 — Rekomendasi | 6 *(sementara, role "Ketua Tim Kerja" belum ada)* |
  | 5 — Persetujuan | 11 (Kepala Pusat) |
  | 6–9 — Kirim surat s.d. Kirim Nodin | 6 *(sementara)* |
  | 10 — Terbit Sertifikat | 12 (Kepala BPPMHKP) |

  Ubah `STAGE_ROLES` di file ini saat role "Tim Kerja"/"Ketua Tim Kerja" sudah
  tersedia di backend.

- `src/AuthContext.jsx` — sekarang juga mengekstrak `roleId` dari response
  login (mencoba beberapa kemungkinan nama field: `roleId`, `role_id`,
  `idRole`, `role`, dst. — **sesuaikan** bila nama field dari API Anda
  berbeda) dan mengeksposnya lewat `useAuth().roleId`.
- `src/pages/DetailPermohonan.jsx` — tombol aksi tiap tahap kini di-gate oleh
  `roleId` asli, bukan simulasi teks aktor.
- `src/pages/DaftarPermohonan.jsx` & `src/pages/FormPermohonanBaru.jsx` —
  tombol/halaman "Permohonan Baru" hanya bisa diakses oleh role 4/5 (Admin
  Perusahaan, Operator Perusahaan); role lain yang membuka `/permohonan/baru`
  langsung lewat URL akan melihat pesan akses ditolak, bukan form.
- `src/components/Topbar.jsx` — dropdown simulasi peran dihapus, digantikan
  tampilan role asli (`roleLabel(roleId)`) di sebelah nama pengguna.
- `src/RoleContext.jsx` — **dihapus**, sudah tidak dipakai di mana pun.
