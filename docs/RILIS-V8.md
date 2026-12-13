# LandingKit v8 — Rilis "Maraton A–D"

Tanggal: 13 Desember 2026 · Cabang: `maraton-a-d`

Dokumen ini merangkum semua perubahan, langkah pemasangan, dan hal yang masih butuh tindakan Anda.

---

## 1. Langkah pemasangan (urut)

1. **Database** — di Supabase → SQL Editor, jalankan `supabase/migrations/v8_maraton.sql`
   (aman dijalankan ulang; jalankan setelah `schema.sql` yang sudah ada). Domain sendiri yang
   sudah terpasang sebelum v8 otomatis dianggap terverifikasi.
2. **Edge Function** (Supabase CLI):
   ```bash
   supabase functions deploy midtrans-create          # diperbarui (bug tagihan)
   supabase functions deploy domain-verify            # baru
   supabase functions deploy notify-lead --no-verify-jwt   # baru, dipanggil database
   supabase functions deploy ai-generate              # baru, opsional
   ```
3. **Vercel** — tidak perlu pengaturan tambahan untuk pratinjau link WhatsApp/Facebook:
   `api/og.ts` + `vercel.json` memakai `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` yang sudah ada.
4. **Redeploy** frontend di Vercel.
5. Uji cepat: lihat bagian **5. Cara menguji**.

### Variabel yang bisa diisi nanti (fitur tetap jalan tanpa ini)

| Fitur | Di mana | Variabel |
|---|---|---|
| Domain otomatis masuk Vercel | Secret Edge Function `domain-verify` | `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, (opsional) `VERCEL_TEAM_ID` |
| Notifikasi email | Secret `notify-lead` | `RESEND_API_KEY`, `NOTIFY_FROM`, `NOTIFY_SECRET`, `APP_URL` |
| Notifikasi WhatsApp | Secret `notify-lead` | `FONNTE_TOKEN` (WA gateway) |
| Penulis AI | Secret `ai-generate` + env Vercel | `AI_API_KEY`, `AI_PROVIDER` (`openai`/`anthropic`), `AI_MODEL`, `AI_BASE_URL`, `AI_DAILY_LIMIT` · Vercel: `VITE_AI_ENABLED=true` |
| Cari foto Unsplash langsung | Env Vercel | `VITE_UNSPLASH_KEY` |
| Pembayaran otomatis | Sudah ada | `MIDTRANS_SERVER_KEY` dkk. (lihat `PANDUAN-MIDTRANS.md`) |

Setelah `notify-lead` dipasang, sambungkan ke database (sekali, di SQL Editor):
```sql
update public.platform_secrets
set notify_url = 'https://<ref>.supabase.co/functions/v1/notify-lead',
    notify_secret = '<sama dengan NOTIFY_SECRET>'
where id = 1;
```
Tabel `platform_secrets` tidak bisa dibaca pengguna mana pun (sudah diuji).

---

## 2. Perubahan per tahap

### A — Perbaikan bug & fondasi
| # | Masalah sebelumnya | Perbaikan |
|---|---|---|
| A1 | Satu nilai data tak dikenal membuat editor layar putih total | `src/lib/content.ts` menormalkan & memvalidasi semua konten (tema, gaya, blok, id ganda). Error boundary di tingkat aplikasi, kanvas editor, dan **per blok** (blok rusak tampil kotak peringatan, halaman lain tetap jalan) |
| A2 | Di HP panel pengaturan blok tersembunyi | Panel muncul sebagai **lembar dari bawah** di HP & tablet; tombol naik/turun di daftar blok untuk layar sentuh |
| A3 | Pratinjau "Desktop" hanya 737px di laptop | Kanvas dirender selebar perangkat sungguhan (1280/820/390px) lalu **diperkecil agar muat**; opsi zoom "Pas" |
| A4 | Enter menambah baris; tak ada tanda sedang mengedit; panel tidak ikut | **Enter = selesai, Shift+Enter = baris baru**; garis fokus lebih jelas; panel kanan ikut berubah selagi mengetik |
| A5 | Label "ada perubahan belum terbit" padahal sudah terbit | Pembanding konten kanonik (tidak terpengaruh urutan kunci jsonb) — juga di kartu dashboard |
| A6 | Seret-urutkan meleset | Seret dengan **garis penanda posisi**, dipindah saat dilepas |
| A7 | Kanvas tidak bergulir ke blok yang dipilih/baru | Kanvas otomatis bergulir ke blok dari daftar, pintasan, atau blok baru |
| A8 | Panel properti dirender dua kali | Dirender sekali sesuai ukuran layar |
| A9 | Link menu menutupi judul bagian | Jarak aman sesuai tinggi navbar + banner; menunggu menu HP menutup; kebal animasi "naik saat muncul" |
| A10 | Tagihan transfer manual dibatalkan otomatis saat klik Midtrans | `midtrans-create` tidak lagi membatalkan tagihan manual; admin **bisa menandai lunas tagihan yang sempat dibatalkan** |
| A11 | MRR dihitung dari voucher 100% | MRR dari tagihan lunas terakhir (dibagi bulan); masa coba/voucher/hadiah ditampilkan terpisah |
| A12 | Slug terlarang hanya 8 kata | ±110 kata (bank, e-wallet, instansi, "login", "verifikasi", dll.) + pemeriksaan potongan kata rawan phishing — di klien & database |
| A13 | Domain sendiri tanpa verifikasi | Verifikasi **DNS TXT** (`_landingkit.<domain>`), domain hanya dilayani setelah terverifikasi, ganti domain = verifikasi ulang, validasi format, domain platform ditolak, otomatis ditambahkan ke Vercel bila token dipasang |
| A14 | Preview link WA/FB tampil judul LandingKit | `api/og.ts`: crawler media sosial mendapat meta judul/deskripsi/gambar halaman pelanggan (termasuk nama tamu undangan `?to=`) |
| A15 | Pengunjung mengunduh seluruh aplikasi | Semua rute dimuat terpisah; mode demo & template tidak ikut ke produksi. Unduhan JS halaman publik ±897 KB → ±614 KB (±185 KB gzip) |
| + | Laporan penyalahgunaan | Tautan "Laporkan halaman ini" di halaman publik → tab **Laporan** di Superadmin (tutup / turunkan halaman) |

### B — Editor profesional
- **Pustaka section**: 32 desain siap pakai dengan **pratinjau langsung memakai tema halaman** (Hero foto layar penuh, gradien, split, katalog geser, FAQ kartu, CTA foto, dll.), plus tab blok kosong & bagian global.
- **Template bergambar** di dialog halaman baru (pratinjau asli template), tab **Template saya**, dan **Simpan sebagai template saya** dari editor.
- **Isi cepat** saat membuat halaman: nama usaha, slogan, WhatsApp, alamat → langsung masuk ke navbar, footer, kontak, dan SEO.
- **Gaya per bagian**: ukuran judul, warna judul, warna tombol, jarak atas-bawah khusus HP.
- **Tampilan di HP** untuk Katalog, Galeri, Fitur, Testimoni, Tim: 1 kolom / 2 kolom / **geser ke samping**.
- **Pemilih tautan**: WhatsApp / bagian halaman (daftar otomatis) / URL / telepon / email — menggantikan isian mentah "wa".
- **Foto stok gratis**: 60+ foto Unsplash terkurasi dalam 14 kategori (opsional pencarian Unsplash), **titik fokus gambar** dengan pratinjau potongan.
- **Pemeriksaan sebelum terbit**: teks contoh, SEO bawaan template, nomor WA contoh, testimoni contoh template, gambar kosong, latar gambar kosong, hitung mundur lewat, form tanpa kolom, kontras, tanpa kontak — dengan tombol **Perbaiki** langsung ke bloknya.
- **Judul seimbang** (tanpa kata yatim) & judul XL lebih lebar.
- **Identitas merek akun** (Akun → Merek): logo, favicon, warna, font, WA, kontak → dipakai otomatis untuk halaman baru + tombol **Terapkan merek saya** di tab Tema.
- **Salin blok antarhalaman** (Ctrl+C / tombol salin → Tempel di pustaka section).
- SEO: **favicon** per halaman, opsi **sembunyikan dari Google**, og:url.
- Perbaikan kontras kartu di bagian berlatar lembut (mode gelap).

### C — Konversi
- Tab **Konversi** di editor:
  - Tombol **WhatsApp melayang** (teks, pesan pembuka, posisi).
  - **Bar tombol menempel** di bawah (HP saja/semua, muncul setelah digulir).
  - **Popup** (setelah X detik / saat mau keluar / setelah digulir %), gambar, jadwal mulai–selesai, frekuensi.
  - **Keranjang & pemesanan**: katalog → keranjang → nama, WA, alamat, metode bayar, catatan → tercatat di **Leads & pesanan** (lencana "Pesanan Rp…") lalu lanjut ke WhatsApp berisi rincian. Ongkir via WA / tarif tetap + gratis minimal / gratis.
  - **A/B test judul hero**: pengunjung dibagi 50:50, hasil + tingkat keyakinan statistik di **Analitik**.
- **Banner pengumuman terjadwal** (mulai/sampai) di blok Navigasi.
- Formulir: jenis **pilih satu**, **pilih beberapa**, **tersembunyi**; **UTM & halaman rujukan** otomatis ikut ke lead.
- **Notifikasi lead/pesanan** ke email & WhatsApp pemilik (Akun → Notifikasi; butuh layanan dipasang admin) + **lencana lead baru** di menu.

### D — Pertumbuhan
- **Penulis AI** (tombol ✨ di setiap kolom teks + "Tulis isi halaman dengan AI" saat membuat halaman). Aktif setelah kunci API dipasang; kuota harian per pengguna; prompt melarang testimoni/angka karangan.
- **Masa coba** paket berbayar (bawaan Pro 14 hari, diatur di Superadmin → Pengaturan), sekali per akun, tidak bisa dimanipulasi dari klien.
- **Paket sekali bayar** (contoh: *Undangan* Rp79.000, aktif 180 hari) — bisa dibuat/diubah di Superadmin → Paket → Cara bayar.
- **Tim & ruang kerja**: undang anggota (Editor / Lihat saja) sesuai kuota paket (Pro 1, Bisnis 5), pemilihan ruang kerja di menu kiri. Viewer tidak bisa mengubah/menerbitkan, editor tidak bisa menghapus halaman pemilik.
- **Draf S&K & Kebijakan Privasi** diperbarui (UU PDP, peran pengendali/prosesor, subprosesor, notifikasi 3×24 jam, transaksi, AI, domain). Lihat catatan hukum di bawah.

---

## 3. Masih butuh tindakan Anda
- **Kunci layanan**: WA gateway, email, AI, Vercel API (tabel di atas). Semua fitur sudah siap; tinggal diisi.
- **Ongkir otomatis** (RajaOngkir/Biteship) belum dipasang karena belum ada akun. Saat ini: ongkir via WA / tarif tetap.
- **Pembayaran pembeli langsung di halaman** (QRIS/VA untuk pelanggan Anda) sengaja belum dibuat: platform akan ikut memegang uang pihak lain (perlu kajian izin & rekening penampung). Alur pesanan sekarang: keranjang → tercatat → WhatsApp.
- **Hukum**: minta ahli hukum meninjau `Legal.tsx` (S&K & Privasi). Pastikan juga kewajiban **pendaftaran PSE Lingkup Privat** ke Komdigi untuk layanan berbayar ini.
- **Uji di staging** setelah migrasi: verifikasi domain sungguhan, satu transaksi Midtrans sandbox, notifikasi.

---

## 4. Berkas utama yang berubah
- Baru: `src/lib/content.ts`, `src/lib/audit.ts`, `src/lib/brand.ts`, `src/lib/stock.ts`, `src/lib/useMedia.ts`,
  `src/components/ErrorBoundary.tsx`, `src/blocks/sections.ts`, `src/pages/editor/SectionLibrary.tsx`,
  `src/pages/editor/PublishCheck.tsx`, `src/pages/Account.tsx`, `api/og.ts`,
  `supabase/migrations/v8_maraton.sql`, `supabase/functions/{domain-verify,notify-lead,ai-generate}`,
  `tests/sql/run.mjs`, `tests/ui/ui_test.py`
- Diubah besar: `src/blocks/Renderer.tsx`, `src/pages/editor/Editor.tsx`, `src/pages/editor/panels.tsx`,
  `src/components/FieldEditor.tsx`, `src/pages/Dashboard.tsx`, `src/pages/PublicPage.tsx`, `src/App.tsx`,
  `src/lib/api/*`, `src/pages/{Admin,Analytics,Billing,Leads,Legal}.tsx`, `vercel.json`
- Patch lengkap terhadap `main`: `maraton-a-d.patch`

---

## 5. Cara menguji
```bash
npm install
npm run build          # tsc + vite
npm run lint           # oxlint (hanya peringatan gaya, 0 error)
npm run test:sql       # 44 uji database di PGlite (skema + migrasi v8, RLS per peran)
# uji UI (mode demo): jalankan `npx vite preview --port 4173` lalu
pip install playwright && python -m playwright install chromium
npm run test:ui        # 33 uji alur editor, keranjang, HP, data rusak
```
Hasil saat rilis: build ✓, 44/44 uji SQL ✓, 33/33 uji UI ✓.
