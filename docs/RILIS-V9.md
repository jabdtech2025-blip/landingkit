# Lamanin v9 — catatan rilis per tahap

Rencana lengkap ada di dokumen "Lamanin — Penjelasan & Rencana Lanjutan setelah v8".
Setiap tahap di-push terpisah ke `main`. Fitur yang butuh kunci layanan **mati dengan sendirinya**
sampai kuncinya dipasang, jadi aplikasi tetap aman walau langkah pemasangan belum dikerjakan.

| Tahap | Isi | SQL yang perlu dijalankan |
|---|---|---|
| 1 · Fondasi | Anti-spam formulir, Sentry, CI | `supabase/migrations/v9_01_fondasi.sql` |
| 3 · Editor I | Toolbar kanvas, sisip bagian, blok baru, ikon, HP, Bagian saya, kode head | `supabase/migrations/v9_02_editor.sql` |
| 4 · Editor II | Gaya merek global, komentar tim, review sebelum terbit, review klien | `supabase/migrations/v9_03_tim.sql` |
| 5 · Foto & media | Cloudflare R2, WebP, pencarian Unsplash lewat server, 494 foto kurasi | `supabase/migrations/v9_04_media.sql` |
| 6 · Situs & SEO | Subhalaman, halaman blog, sitemap/robots, TikTok Pixel, GTM, event belanja | `supabase/migrations/v9_05_situs.sql` |
| 7 · Bahasa Inggris | Antarmuka English, bahasa per halaman publik, 3 template English | — (tanpa SQL) |
| 8 · Bisnis | Invoice & kuitansi, ringkasan admin, langkah awal, pusat bantuan | `supabase/migrations/v9_06_bisnis.sql` |
| 9 · Pertumbuhan | Halaman penjualan, referral, paket Agensi + kunci bagian, galeri template komunitas | `supabase/migrations/v9_07_pertumbuhan.sql` |

Urutan SQL: `schema.sql` → `v8_maraton.sql` → `v9_01_…` → `v9_02_…` dst. Semua aman dijalankan ulang.

---

## Tahap 1 · Fondasi

### Yang berubah
- **Anti-spam formulir, keranjang, dan ucapan tamu** (aktif begitu SQL dijalankan, tanpa kunci apa pun):
  - Kolom jebakan bot (honeypot) kini juga diperiksa di server.
  - Kiriman yang terjadi kurang dari 1,5 detik setelah formulir muncul dibuang diam-diam.
  - Batas kiriman per jaringan: 15 per halaman per 10 menit, 300 per jam di seluruh Lamanin.
    Batasnya sengaja longgar karena banyak pengunjung berbagi IP (WiFi pesantren/kantor, jaringan seluler).
    IP tidak disimpan; yang disimpan hanya hash harian, dan catatannya dihapus otomatis setelah 1 hari.
  - Batas total per halaman dinaikkan dari 30 menjadi 120 per 10 menit, supaya lonjakan iklan tidak tertolak.
- **Cloudflare Turnstile (opsional):** widget verifikasi di formulir dan keranjang, dimuat dari domain Lamanin
  (`public/turnstile.html`) lewat iframe. Karena itu halaman yang tampil di domain pelanggan pun cukup memakai
  satu hostname di Cloudflare. Superadmin → Pengaturan punya sakelar "Wajibkan verifikasi Turnstile".
- **Sentry (opsional):** error di browser terkirim ke Sentry. Tanpa `VITE_SENTRY_DSN`, pustakanya tidak ikut
  ke berkas aplikasi sama sekali. Data pribadi disaring: tanpa info pengguna, cookie, header, isi formulir,
  query string (mis. `?to=Nama Tamu`), dan ketikan di kolom.
- **CI GitHub Actions** (`.github/workflows/ci.yml`): setiap push ke `main` menjalankan lint, pengecekan tipe,
  build, uji database (PGlite, semua migrasi 2×), dan uji antarmuka Playwright (mode demo).

### Pemasangan
1. **SQL (wajib agar anti-spam server aktif):** jalankan `supabase/migrations/v9_01_fondasi.sql` di SQL Editor.
   Sebelum dijalankan, aplikasi tetap normal; perlindungannya saja yang belum aktif di server.
2. **Turnstile (opsional, gratis):**
   1. dash.cloudflare.com → Turnstile → Add widget → hostname: domain aplikasi Lamanin
      (mis. `lamanin.web.id`) → mode *Managed*.
   2. Salin **Site Key** → Vercel → Environment Variables: `VITE_TURNSTILE_SITE_KEY`.
      Bila aplikasi juga dibuka lewat domain lain, isi `VITE_APP_URL` dengan alamat utama aplikasi.
   3. Salin **Secret Key** → `npx supabase secrets set TURNSTILE_SECRET=<secret>`
   4. `npx supabase functions deploy lead-submit --no-verify-jwt`
   5. Redeploy Vercel. Widget mulai tampil; kiriman bertoken lewat `lead-submit`.
   6. Setelah dicoba berhasil, nyalakan Superadmin → Pengaturan → "Wajibkan verifikasi Turnstile".
      Selama sakelar ini mati, kiriman tanpa token masih diterima (berguna saat masa peralihan).
3. **Sentry (opsional, paket Developer gratis):** sentry.io → buat proyek *Browser JavaScript* → salin DSN →
   Vercel: `VITE_SENTRY_DSN` → redeploy. Uji: buka halaman yang rusak di editor, error muncul di Sentry.
4. **CI:** otomatis berjalan di tab *Actions* GitHub. Untuk mewajibkan lolos sebelum merge:
   Settings → Branches → aturan untuk `main` → *Require status checks* → pilih kedua job CI.

### Diuji
- `npm run test:sql`: semua uji lama + 11 uji anti-spam baru (jebakan bot, waktu isi, batas per jaringan,
  IP tidak tersimpan mentah, ucapan tamu, Turnstile wajib, jalur terverifikasi khusus service_role).
- `npm run test:ui`: 33 uji antarmuka tetap lulus.
- Uji tambahan dengan Site Key uji Cloudflare: widget tampil di formulir halaman publik, kiriman ditahan
  sampai token diterima, lalu terkirim.

---

## Tahap 2 · Riset editor
Hasilnya (perbandingan dengan Wix, Framer, Webflow, Canva Sites, Hostinger dan daftar kerja Tahap 3) ada di dokumen
rencana, bagian "Tahap 2 · Hasil riset editor". Keputusan utama: tetap editor berbasis bagian, bukan kanvas bebas.

---

## Tahap 3 · Editor I

### Yang berubah
- **Toolbar melayang di kanvas** pada blok yang dipilih: naikkan, turunkan, gandakan, sembunyikan, buka Gaya, hapus.
  Ukurannya tetap walau kanvas diperkecil.
- **Tombol "+ Tambah bagian" di batas setiap blok** (muncul saat kursor di atas blok): pustaka section terbuka dan
  bagian baru disisipkan tepat di posisi itu, tidak lagi selalu sebelum footer.
- **Blok baru:** Tabel perbandingan (tulis "ya"/"tidak" untuk ✓/✗, kolom bisa ditonjolkan), Tab (kapsul atau garis
  bawah, dengan gambar & tombol per tab), Sebelum–sesudah (slider foto). Masing-masing punya desain siap pakai di pustaka.
- **Video latar** untuk bagian berlatar gambar (Gaya → Latar → Gambar → Video latar). Otomatis tidak diputar untuk
  pengunjung yang memakai mode hemat data / koneksi 2G; gambar latar tetap tampil.
- **Pustaka ikon** 130+ ikon dengan nama & kata kunci Indonesia dan kotak pencarian (blok Fitur & Langkah).
  Ikon lama tetap sama.
- **Khusus tampilan HP** di tab Gaya: ukuran judul di HP, perataan di HP, jarak atas-bawah di HP, tampil di HP/desktop saja.
- **Bagian saya:** tombol "Simpan ke Bagian saya" di panel blok; bagian tersimpan muncul di tab baru "Bagian saya" pada
  pustaka section dan bisa dipakai di halaman mana pun (salinan bebas diubah, beda dengan Bagian global yang tersinkron).
- **Pemeriksaan sebelum terbit** bertambah: judul hero terlalu panjang untuk HP, tautan video latar yang bukan berkas
  video, foto sebelum–sesudah kosong, tabel perbandingan tanpa baris.
- **Kode tambahan di `<head>`** (Atur → paling bawah, paket Pro): untuk tag verifikasi Google/Facebook, live chat, dll.
  Hanya tag meta/link/script/noscript/style. **Hanya dijalankan di domain sendiri yang terverifikasi**, tidak di alamat
  Lamanin, subdomain, maupun pratinjau, sehingga skrip tidak bisa menyentuh sesi login pengguna Lamanin.

### Teks kaya (menyusul di commit terpisah)
- Kolom teks panjang (deskripsi, subjudul, isi) bisa **tebal**, *miring*, dan bertautan: sorot teks di kanvas → toolbar
  kecil B / I / Tautan, atau Ctrl+B, Ctrl+I, Ctrl+K. Judul tetap teks polos agar konsisten.
- Disimpan sebagai markdown ringan (`**tebal**`, `*miring*`, `[teks](https://…)`), bukan HTML, jadi aman dan tetap
  terbaca di panel kanan. Tautan hanya https/http, mailto, tel, dan #bagian. Halaman lama tidak berubah.

### Pemasangan
- Jalankan `supabase/migrations/v9_02_editor.sql` agar "Bagian saya" aktif. Sebelum dijalankan, tab "Bagian saya"
  kosong dan tombol simpan menampilkan pesan bahwa fitur belum aktif; fitur lain tetap berjalan.

### Diuji
- `npm run test:sql` lulus (termasuk migrasi v9_02 dijalankan 2×).
- `npm run test:ui`: semua uji lama + 8 uji baru (toolbar kanvas, naikkan dari kanvas, sisip setelah hero, tabel
  perbandingan, tombol Gaya, pengaturan HP, Bagian saya, sebelum–sesudah).

---

## Tahap 4 · Editor II

### Yang berubah
- **Gaya merek global.** Akun → Identitas merek kini punya bagian *Gaya tampilan*: sudut, ketebalan judul, bentuk &
  gaya tombol, gaya kartu (di samping warna & font yang sudah ada). Di editor → tab Tema ada centang
  **Ikuti gaya merek akun**. Halaman yang dicentang ikut berubah setiap merek disimpan — **termasuk versi yang sudah
  terbit**, tanpa perlu terbit ulang. Mengubah warna/font/tombol secara manual di halaman itu otomatis melepas ikatannya
  (ada pemberitahuan). Halaman baru otomatis mengikuti bila merek punya pengaturan gaya.
- **Komentar tim per bagian.** Panel blok punya *Komentar bagian ini*; tab baru **Komentar** di editor berisi semua
  catatan, filter yang selesai, dan lompat ke bagiannya. Bagian yang punya komentar terbuka diberi lencana di kanvas.
  Anggota "Lihat saja" juga bisa berkomentar. Hanya penulis/pemilik yang bisa menghapus.
- **Review sebelum terbit.** Akun → Anggota tim → *Wajibkan persetujuan sebelum terbit*. Bila aktif, editor tidak bisa
  menerbitkan/menjadwalkan (dicegah di database); tombol Terbitkan berubah menjadi alur **Ajukan untuk terbit** dengan
  catatan. Pemilik melihat banner di editor: **Setujui & terbitkan** atau **Kembalikan** dengan catatan.
- **Review klien tanpa akun.** Menu Terbitkan → *Salin tautan review klien*. Klien membuka pratinjau draf dalam mode
  review: klik bagian mana pun untuk berkomentar, lalu **Setujui halaman**. Klien hanya melihat catatan klien;
  diskusi internal tim tidak ditampilkan. Dibatasi 30 komentar per jam per halaman.

### Belum dikerjakan dari daftar Tahap 4
- **Kunci bagian** (mencegah bagian diubah anggota tim). Ditunda karena perlu penegakan di database agar tidak hanya
  sekadar tampilan; akan digabung saat paket agensi (Tahap 9).

### Pemasangan
- Jalankan `supabase/migrations/v9_03_tim.sql`. Sebelum dijalankan: tab Komentar kosong, tombol kirim komentar/review
  menampilkan pesan "Fitur ini belum aktif", dan merek tetap tersimpan tetapi belum diterapkan otomatis ke halaman.

### Diuji
- `npm run test:sql`: +17 uji (merek diterapkan ke draf & versi terbit hanya bila mengikuti, pengguna lain tak bisa
  memicu, review wajib menahan terbit & jadwal, ajuan/kembalikan, RLS komentar, viewer boleh berkomentar, pengunjung
  tak bisa membaca, review klien dengan token benar/salah, diskusi internal tersembunyi dari klien).
- `npm run test:ui`: +10 uji (lencana komentar, tab Komentar, tandai selesai, mode review klien, komentar & persetujuan
  klien, persetujuan tampil di editor, simpan merek → halaman ikut berubah).

---

## Tahap 5 · Foto & media

### Yang berubah
- **Unggahan WebP.** Foto dikecilkan (maks. 1600 px) dan disimpan sebagai WebP, ±25–35% lebih kecil dari JPG, transparansi
  PNG tetap terjaga. Browser tanpa encoder WebP otomatis memakai JPG/PNG.
- **Cloudflare R2 (mati sampai dipasang).** Bila Edge Function `media-r2` + secret R2 terpasang, unggahan baru langsung
  dikirim browser ke R2 lewat URL bertanda tangan (berlaku 10 menit, jenis & ukuran file dikunci di tanda tangan, maks.
  10 MB, hanya untuk ruang kerja yang boleh ia edit). Bila belum terpasang atau R2 sedang gangguan, aplikasi otomatis
  kembali ke Supabase Storage — pengguna tidak terhalang.
- **Pindahkan foto lama ke R2.** Admin → Pengaturan → *Penyimpanan foto* menampilkan jumlah & ukuran file di Supabase vs
  R2, dan tombol **Pindahkan N foto lama ke R2**. Proses bertahap (15 file per putaran): salin ke R2 → ganti URL di semua
  halaman (draf, versi terbit, terjadwal, riwayat versi), bagian global, Bagian saya, template, koleksi, logo merek →
  hapus file lama dari Supabase.
- **Pencarian Unsplash lewat server (mati sampai dipasang).** Kunci API kini disimpan sebagai secret di Edge Function
  `stock-search`, tidak lagi terlihat di browser. Hasil menampilkan nama fotografer + tautan Unsplash, ada *Muat lebih
  banyak*, kata kunci Indonesia diterjemahkan otomatis (kopi → coffee, pengantin → bride, …), dan "download" dilaporkan
  ke Unsplash saat foto dipilih — sesuai pedoman API Unsplash (syarat untuk naik ke kuota produksi 5.000 permintaan/jam).
- **Koleksi kurasi 494 foto dalam 30 kategori** (dari 70 foto / 14 kategori). Kategori baru: Minuman & jus, Kuliner
  nusantara, Kecantikan & spa, Skincare & kosmetik, Konstruksi & renovasi, Anak & keluarga, Kerajinan & batik, Bisnis & tim,
  Kreatif & fotografi, Wisata, Hotel & penginapan, Otomotif, Logistik & pengiriman, Pertanian & kebun, Hewan peliharaan,
  Latar & tekstur. Semuanya berlisensi Unsplash gratis (bukan Unsplash+) dan dicocokkan satu per satu dengan hasil
  pencarian Unsplash. Kotak cari kini juga bekerja **tanpa kunci API** (mencari di koleksi, bahasa Indonesia/Inggris).

### Pemasangan
1. Jalankan `supabase/migrations/v9_04_media.sql`.
2. **Cloudflare R2** (opsional, disarankan sebelum pengguna banyak):
   1. Cloudflare → R2 → *Create bucket*, mis. `lamanin-media`.
   2. Bucket → *Settings* → *Public access*: hubungkan **custom domain** (mis. `media.domainanda.com`, disarankan) atau
      aktifkan `r2.dev` (hanya untuk uji coba, ada batas kecepatan).
   3. Bucket → *Settings* → *CORS policy*, tempel:
      ```json
      [{ "AllowedOrigins": ["https://lamanin.web.id", "http://localhost:5173"],
         "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3600 }]
      ```
      (Ganti/tambah domain aplikasi Anda.)
   4. R2 → *Manage API tokens* → *Create API token* → izin **Object Read & Write**, batasi ke bucket tadi. Catat
      *Access Key ID* dan *Secret Access Key*. *Account ID* ada di halaman R2.
   5. Pasang secret & deploy:
      ```bash
      supabase secrets set R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... \
        R2_BUCKET=lamanin-media R2_PUBLIC_URL=https://media.domainanda.com
      supabase functions deploy media-r2
      ```
   6. Admin → Pengaturan → *Penyimpanan foto* harus bertuliskan "Cloudflare R2 aktif". Unggah satu foto untuk mencoba,
      lalu tekan **Pindahkan foto lama ke R2**.
3. **Unsplash** (opsional): daftar di unsplash.com/developers → *New Application* → salin **Access Key**.
   ```bash
   supabase secrets set UNSPLASH_ACCESS_KEY=...
   supabase functions deploy stock-search
   ```
   Mode demo Unsplash dibatasi 50 pencarian/jam; ajukan *Production* di dasbor Unsplash (fitur atribusi & pelaporan
   download yang disyaratkan sudah ada). Setelah itu hapus `VITE_UNSPLASH_KEY` dari Vercel bila dulu pernah diisi.

### Catatan
- Foto stok tetap dimuat dari server Unsplash (hotlink) sesuai pedoman mereka — tidak memakan kuota penyimpanan Anda.
- Pembatasan kuota penyimpanan per paket belum diterapkan; statistik di dasbor admin bisa dipakai untuk memantau.

### Diuji
- `npm run test:edge`: tanda tangan SigV4 R2 dicocokkan dengan contoh resmi AWS (ikut dijalankan di CI).
- `npm run test:sql`: +7 uji (kolom penyimpanan, penggantian URL massal hanya lewat server & hanya milik pemilik yang benar,
  draf & versi terbit ikut diganti, statistik khusus admin).
- `npm run test:ui`: +5 uji (tombol foto stok, jumlah koleksi ≥480, 30 kategori, cari dalam koleksi tanpa kunci API,
  pesan kosong).

---

## Tahap 6 · Situs & SEO

### Yang berubah
- **Situs multi-halaman.** Di Dasbor, setiap kartu halaman punya bagian **Subhalaman → Tambah**. Isi judul (mis. "Tentang
  Kami"), alamat dibuat otomatis (`/tentang-kami`, bisa diubah). Tema, menu, dan kaki halaman disalin dari halaman utama
  (bila memakai *bagian global*, tetap tersambung). Judul SEO otomatis "Tentang Kami — Nama Usaha".
  - Alamat: `/p/slug/tentang-kami`, `slug.domain/tentang-kami`, atau `domainanda.com/tentang-kami` — domain & subdomain
    mengikuti halaman utama, tidak perlu verifikasi ulang.
  - Menu navigasi otomatis menampilkan subhalaman yang sudah terbit (bisa dimatikan di blok Navigasi). Tautan manual cukup
    ditulis `/tentang-kami` atau `/#kontak` — diarahkan ke situs yang benar di alamat mana pun.
  - Logo di subhalaman kembali ke beranda situs. Tiap subhalaman diterbitkan, dijadwalkan, dan punya riwayat sendiri.
  - Subhalaman **tidak** dihitung sebagai kuota landing page; kuotanya per situs (kolom baru *Subhalaman per situs* di
    Superadmin → Paket; bawaan: Gratis/Undangan 0, paket berdomain sendiri 20, lainnya 5).
- **Halaman blog / daftar koleksi.** Setiap koleksi kini punya halaman sendiri di `/nama-koleksi` (mis. `/blog`): kartu
  entri, pencarian, halaman 1·2·3 (12 per halaman), dibungkus menu & kaki halaman situs. Blok *Daftar Koleksi* punya
  tombol **Lihat semua** ke halaman itu. Preset koleksi baru **Blog** (judul, sampul, tanggal, ringkasan, penulis, isi).
  Halaman detail kini punya tautan "Semua Blog" dan data terstruktur Google (BlogPosting, atau Product bila ada harga).
- **Sitemap & robots.** `/sitemap.xml` dan `/robots.txt` dibuat dinamis per alamat:
  - Di situs pelanggan: halaman utama, subhalaman terbit, halaman koleksi, dan semua entri terbit. Halaman "Sembunyikan dari
    Google" → sitemap kosong + `Disallow: /`.
  - Di aplikasi utama: beranda, daftar, syarat, privasi, dan halaman `/p/slug` publik yang bisa diindeks (yang memakai
    domain sendiri dilewati agar tidak dobel). Dasbor/editor/pratinjau diblokir.
  - Pratinjau tautan WhatsApp/Facebook kini juga benar untuk subhalaman, halaman blog, dan detail artikel.
- **TikTok Pixel, Google Tag Manager & event belanja.** Tab Integrasi: Meta Pixel, TikTok Pixel, GA4, GTM (format ID
  diperiksa). Event terkirim ke semua piksel: kunjungan, klik tombol, chat WhatsApp (Contact), formulir (Lead), lihat produk
  (ViewContent), tambah ke keranjang (AddToCart), mulai checkout (InitiateCheckout), pesanan terkirim (Purchase dengan nilai
  rupiah). Di GTM masuk ke dataLayer sebagai `lk_lead`, `lk_add_to_cart`, `lk_purchase`, dll.

### Pemasangan
1. Jalankan `supabase/migrations/v9_05_situs.sql`.
2. Redeploy Vercel (fungsi baru `api/sitemap.ts`, `api/robots.ts`, dan aturan di `vercel.json` ikut otomatis).
3. Daftarkan `https://alamat-anda/sitemap.xml` di Google Search Console (aplikasi utama & tiap domain pelanggan bila mau).

Sebelum SQL dijalankan: subhalaman belum bisa dibuat (pesan jelas), halaman blog menampilkan 404, piksel & sitemap aplikasi
utama tetap bekerja.

### Catatan
- Tautan manual yang diawali `/` (selain `/p/…`) kini dianggap tautan antar-halaman situs.
- Pesanan via WhatsApp dihitung sebagai *Purchase* agar iklan bisa dioptimasi ke pesanan; nilai = total keranjang.

### Diuji
- `npm run test:sql`: +18 uji (validasi alamat, alamat terlarang/ganda, tidak bertingkat, tidak bisa menempel ke situs
  orang lain, kuota per paket, tidak dihitung sebagai landing page, draf tersembunyi, menu situs, slug internal tidak bisa
  dibuka, daftar koleksi hanya entri terbit + pencarian, isi sitemap, noindex).
- `npm run test:ui`: +18 uji (buat subhalaman dari dasbor, alamat otomatis, menu disalin, judul SEO otomatis, tampil di
  alamat publik, masuk menu halaman utama dengan tautan benar, 404, blog 12 per halaman + halaman 2 + pencarian, data
  terstruktur, validasi ID GTM).

---

## Tahap 7 · Bahasa Inggris

### Yang berubah
- **Antarmuka English.** Tombol **English / Bahasa Indonesia** ada di beranda, halaman masuk/daftar, dan menu kiri dasbor.
  Pilihan disimpan di browser. Kamus ±1.400 teks mencakup beranda pemasaran, masuk/daftar, dasbor, editor (tab, toolbar,
  panel blok & gaya, tema, pustaka bagian, komentar, link tamu), koleksi, leads, analitik, pustaka, paket & tagihan,
  akun/merek/tim, syarat & privasi. Kamus hanya diunduh bila bahasa Inggris dipilih (±31 KB gzip).
  - Isi halaman milik pelanggan di kanvas editor **tidak** ikut diterjemahkan.
  - Dasbor superadmin tetap berbahasa Indonesia. Pesan galat dari server (mis. batas paket) masih berbahasa Indonesia.
- **Bahasa per halaman publik.** Editor → Atur → **Bahasa halaman**. Bila *Inggris*: `<html lang="en">`, dan teks sistem
  ikut berbahasa Inggris — keranjang & checkout, tombol "Add to cart"/"Order", hitung mundur (Days/Hours/…), formulir
  (Send/Sending…), anti-spam, ucapan tamu, halaman blog ("14 posts", Search, All …), detail artikel, laporan halaman,
  format tanggal. Isi halaman tetap ditulis sendiri oleh pemilik.
- **Template English**: *Agency / Services*, *Online Shop* (keranjang aktif, harga $), *Event / Webinar* — di kategori
  baru **English** pada jendela Halaman baru. Semuanya otomatis memakai bahasa halaman Inggris.

### Cara kerja (untuk pengembang)
- `src/i18n/en-app.json` dan `src/i18n/en-site.json` berisi pasangan *teks Indonesia → English*. Penerjemah DOM
  (`src/i18n/index.ts`) mengganti teks yang persis cocok, termasuk teks yang dipecah React di sekitar `{ekspresi}`
  (pola di `APP_PATTERNS`/`SITE_PATTERNS`). Teks baru di kode cukup ditambahkan ke kamus. Untuk kata yang artinya
  bergantung konteks, pakai `<span data-tr="Sign up">Daftar</span>`; untuk area yang tidak boleh diterjemahkan,
  `data-no-tr`.

### Diuji
- `npm run test:ui`: +10 uji (ganti ke English dan kembali, judul & menu dasbor, kategori & template English, tab
  editor, isi kanvas tidak diterjemahkan, halaman publik `lang="en"`, tombol keranjang & halaman blog berbahasa Inggris).

---

## Tahap 8 · Bisnis

### Yang berubah
- **Invoice & kuitansi langganan.** Paket & tagihan → Riwayat tagihan → **Invoice** (belum dibayar) atau **Kuitansi**
  (lunas, nomor `KW-…`). Halaman `/tagihan/NOMOR` siap cetak / simpan PDF: identitas penagih, pelanggan (nama usaha &
  alamat dari identitas merek), paket & periode, potongan voucher, kode unik, total, metode & tanggal bayar. Admin bisa
  membuka dokumen pelanggan mana pun dari tab Tagihan. *Faktur pajak belum diterbitkan* (ditunda sesuai keputusan).
- **Identitas penagih.** Superadmin → Pengaturan → *Identitas di invoice & kuitansi*: nama usaha/PT, alamat, email,
  telepon, NPWP, catatan kaki dokumen.
- **Dasbor admin: tab Ringkasan** (tab pertama): MRR perkiraan, pendapatan bulan ini vs bulan lalu, pelanggan berbayar &
  konversi, masa coba aktif, pengguna baru 7/30 hari, halaman terbit, kunjungan & leads 30 hari, berhenti berlangganan
  30 hari, grafik pendapatan 12 bulan & pendaftar 12 minggu, sebaran paket aktif, dan pintasan ke tagihan menunggu /
  laporan penyalahgunaan terbuka.
- **Langkah awal (onboarding)** di dasbor pengguna: 6 langkah (buat halaman → identitas merek → SEO & WhatsApp → terbitkan
  → kunjungan pertama → lead pertama) dengan progres dan tombol aksi untuk langkah berikutnya. Hilang sendiri setelah
  selesai, atau bisa disembunyikan.
- **Pusat bantuan** `/bantuan` (terbuka tanpa login): 18 artikel dalam 6 kategori, pencarian, artikel terkait, tombol
  WhatsApp tim. Tautan di menu kiri dasbor dan kaki beranda. Artikel ada di `src/help.ts`.

### Pemasangan
1. Jalankan `supabase/migrations/v9_06_bisnis.sql`.
2. Superadmin → Pengaturan → isi *Identitas di invoice & kuitansi*.

Sebelum SQL dijalankan: invoice/kuitansi tetap bisa dicetak (penagih tampil sebagai "Lamanin"), tab Ringkasan
menampilkan pesan untuk menjalankan migrasi.

### Catatan
- MRR = jumlah tagihan lunas yang masih berjalan dibagi jumlah bulannya — perkiraan, bukan laporan akuntansi.
- Artikel bantuan saat ini berbahasa Indonesia.

### Diuji
- `npm run test:sql`: +5 uji (ringkasan khusus admin, isi ringkasan, MRR & pendapatan, identitas penagih tersimpan tanpa
  mengubah pengaturan lain, hanya admin yang boleh mengubah).
- `npm run test:ui`: +9 uji (langkah awal & menyembunyikan, tautan invoice, invoice belum dibayar + kode unik, kuitansi
  lunas, pencarian pusat bantuan, ringkasan admin, simpan identitas penagih).

---

## Tahap 9 · Pertumbuhan

### Yang berubah
- **Halaman penjualan Lamanin** (beranda): kartu fitur baru (situs multi-halaman, blog, review klien, kerja tim, 494
  foto, bahasa Inggris, galeri komunitas, ajak teman), FAQ baru (agensi, multi-halaman, program ajak teman), pita "baru"
  diperbarui, tautan Pusat bantuan.
- **Ajak teman (referral kredit).** Paket & tagihan → kartu *Ajak teman*: tautan `…/daftar?ref=KODE` + statistik
  (mendaftar, sudah berlangganan, hari didapat). Tautan dibuka → kode disimpan → diklaim otomatis setelah teman
  mendaftar/masuk (maks. 3 hari sejak daftar, belum pernah membayar, bukan kode sendiri).
  - Saat **pembayaran pertama** teman lunas (transfer, Midtrans, atau voucher 100%), pengajak mendapat
    `referral_days` hari (bawaan 30, ubah di tabel `platform_settings`). Bila pengajak sedang berlangganan berbayar →
    langsung menambah masa aktif; bila belum → disimpan sebagai *bonus menunggu* dan otomatis ditambahkan saat ia
    berlangganan. Hadiah hanya sekali per teman; pengguna tidak bisa mengubah kolom bonus/pengajaknya sendiri.
- **Paket Agensi** (dibuat otomatis oleh migrasi; ubah harga/kuota di Superadmin → Paket): 100 situs, 50 subhalaman per
  situs, 15 anggota tim, semua fitur Bisnis, plus fitur agensi:
  - **Kunci bagian**: pemilik mencentang *Kunci bagian* di panel bagian. Anggota tim & klien tidak bisa mengubah,
    menyembunyikan, menghapus, membuka kunci, atau mengunci bagian lain — **dicegah di database**, bukan hanya tampilan.
    Ikon gembok tampil di toolbar bagian. (Ini fitur "kunci bagian" yang ditunda dari Tahap 4.)
  - Flag baru *Fitur agensi* bisa dinyalakan di paket mana pun dari Superadmin → Paket.
- **Galeri template komunitas.** Halaman baru → tab **Komunitas** (cari & filter kategori, jumlah pemakaian, nama
  pembuat). Di tab *Template saya* → **Bagikan ke komunitas** (deskripsi, kategori, nama pembuat; bisa diperbarui atau
  berhenti membagikan). Salinan publik **dibersihkan** dari nomor WhatsApp, piksel iklan, kode `<head>`, A/B test,
  pengaturan keranjang, dan favicon. Superadmin → tab *Template komunitas* untuk menyembunyikan yang tidak pantas.

### Pemasangan
1. Jalankan `supabase/migrations/v9_07_pertumbuhan.sql`.
2. (Opsional) atur hadiah referral: `update platform_settings set referral_days = 30;` (0 = program dimatikan).

### Diuji
- `npm run test:sql`: +24 uji (kode referral unik & tetap, tidak bisa kode sendiri/sekali saja, kolom bonus terlindungi,
  +30 hari untuk pengajak berbayar, hanya pembayaran pertama, bonus tersimpan & terpakai saat berlangganan, kunci
  bagian: edit/hapus/mengunci ditolak untuk tim tetapi bagian lain & pemilik bebas, paket Agensi, galeri: privat tidak
  tampil, hanya pemilik membagikan, filter & cari, data pribadi dibersihkan, hitungan pemakaian, moderasi admin).
- `npm run test:ui`: +8 uji (tautan ajakan, opsi & penyimpanan kunci bagian, bagikan template, tampil di galeri, membuat
  halaman dari template komunitas, fitur baru di beranda).

---

## Tahap 10 · Editor lengkap (Desember 2026)

### Blok baru (10)
- **Slider** — banner/foto bergeser otomatis, panah, titik, 1–3 slide per tampilan, rasio HP & desktop terpisah.
- **Kuis** — satu soal per layar, umpan balik benar/salah + penjelasan, skor akhir, tombol lanjut ke WhatsApp membawa skor.
- **Jadwal Mingguan** — kelompok per hari, "Hari ini" & label "Berlangsung" otomatis (dari jam "08.00–10.00").
- **Tabel** — tulis `a | b | c` per baris atau tempel langsung dari Excel/Google Sheets.
- **Unduhan** — daftar berkas (PDF kini bisa diunggah ke Pustaka, maks. 10 MB).
- **Daftar Cabang** — banyak lokasi, filter kota, petunjuk arah & WhatsApp per cabang.
- **Kalkulator Cicilan/Tabungan** — harga/pilihan paket, DP, tenor, margin flat → angsuran per bulan, lanjut WhatsApp.
- **Tombol Bagikan** — WhatsApp, Facebook, X, Telegram, salin link, dan menu bagikan bawaan HP.

### Peningkatan blok
- **Katalog Produk**: varian per produk (`Ukuran M | Rp85.000`), pilihan jumlah + total otomatis, filter kategori, pencarian.
- **Koleksi**: chip filter berdasarkan salah satu kolom koleksi.
- **Angka**: angka berjalan naik saat terlihat (angka asli tetap terbaca Google).
- **Formulir**: bertahap (kolom "Langkah baru"), unggah berkas (privat, dibuka dari Leads), kolom bersyarat
  ("Label = jawaban"), tanggal tutup otomatis.
- **Keranjang**: kode kupon (% atau Rp, minimal belanja), potongan tercatat di pesanan & pesan WhatsApp.

### Halaman & situs
- **Kata sandi halaman** (tab Atur) — isi halaman baru dikirim server setelah sandi benar; otomatis tidak diindeks.
- **Banner persetujuan cookie** (tab Integrasi) — piksel & Analytics baru dimuat setelah pengunjung setuju.
- **WhatsApp bergilir** (tab Atur) — chat dibagi ke beberapa admin; satu pengunjung tetap ke admin yang sama.
- **Pengalihan & halaman 404 situs** (tab Atur, halaman utama).
- **Mode terang/gelap untuk pengunjung** (tab Tema).
- **Data terstruktur** (LocalBusiness/Organization + FAQPage) di HTML untuk mesin pencari.
- **A/B test bagian mana pun** — pilih bagian → *Buat versi B untuk A/B test*; separuh pengunjung melihat versi B.
  Hasil di Analitik menghitung leads + klik tombol; *Pakai versi B* atau *Hapus versi B* untuk menyelesaikan.

### Editor
- Daftar blok menampilkan judul tiap bagian; Ctrl+S simpan, Ctrl+C/Ctrl+V salin–tempel blok antarhalaman, "?" daftar pintasan.
- Menu ⋯ → **Bagikan: link UTM & kode QR** (QR bisa diunduh untuk brosur/spanduk).
- Tema: **Ambil warna dari logo**, 15 font baru (termasuk Amiri, Noto Naskh Arabic, Cairo, Tajawal).
- Pemeriksaan sebelum terbit: kontras teks redup & warna utama, teks di atas foto tanpa lapisan gelap, tombol
  "klik di sini", jawaban kuis tidak cocok dengan pilihan.

### Template
- Baru: **Kursus Online & Lembaga Bahasa** (program per bahasa + varian kelas, jadwal, tes level bahasa Arab, daftar 2 langkah).
- **Travel Umrah & Haji** memakai slider promo, harga per tipe kamar dengan total per jumlah jamaah, dan pendaftaran
  bertahap dengan unggah paspor/KTP.

### Pemasangan
1. Jalankan `supabase/migrations/v9_09_lamanin.sql` (bila belum) lalu `supabase/migrations/v9_10_editor_lengkap.sql`.
   v9_10 membuat bucket privat `lead-files`, mengizinkan PDF di bucket `media`, dan menambah kata sandi halaman.
2. Redeploy Vercel. Tanpa v9_10, fitur lain tetap jalan; unggah berkas, PDF, dan kata sandi menampilkan pesan
   "butuh pembaruan database".

### Diuji
- `npm run test:sql`: +7 uji (pasang/lepas sandi hanya pemilik, halaman terkunci tanpa isi & noindex, sandi salah/benar,
  hash tidak pernah dikirim, unggah berkas hanya ke folder halaman terbit).
- `npm run test:templates`: 35 template lolos (slider wajib berfoto).
- `npm run test:ui`: +14 uji (judul di daftar blok, persetujuan cookie, slider, varian × jumlah, filter, kupon, formulir
  bertahap + unggah berkas, pengalihan, 404, halaman berkata sandi). Bisa dijalankan dengan Chrome lokal:
  `CHROME_PATH=/usr/bin/google-chrome npm run test:ui`.

---

## Ringkasan pemasangan v9 (urut)

1. Jalankan SQL di Supabase → SQL Editor, berurutan: `v9_01_fondasi.sql`, `v9_02_editor.sql`, `v9_03_tim.sql`,
   `v9_04_media.sql`, `v9_05_situs.sql`, `v9_06_bisnis.sql`, `v9_07_pertumbuhan.sql`, `v9_08_perbaikan.sql`,
   `v9_09_lamanin.sql`, `v9_10_editor_lengkap.sql`. Semua aman dijalankan ulang.
2. Redeploy Vercel (fungsi `api/sitemap`, `api/robots`, `api/og` ikut).
3. Opsional, kapan saja (fitur tetap mati/aman sampai diisi):
   - Turnstile: `VITE_TURNSTILE_SITE_KEY` (Vercel) + secret `TURNSTILE_SECRET` + `supabase functions deploy lead-submit`.
   - Sentry: `VITE_SENTRY_DSN` (Vercel).
   - Cloudflare R2: secret `R2_*` + `supabase functions deploy media-r2`, atau tanpa CLI lewat Dashboard (`supabase/dashboard/README.md`). Langkah lengkap di Tahap 5.
   - Unsplash: secret `UNSPLASH_ACCESS_KEY` + `supabase functions deploy stock-search`.
4. Superadmin → Pengaturan: isi *Identitas di invoice & kuitansi*. Superadmin → Paket: cek harga paket Agensi.
