# LandingKit — Platform Landing Page, CMS & CRM

Platform multi-tenant: pelanggan daftar, pilih template, edit landing page dengan editor blok, terbitkan di subdomain (`namatoko.landingkit.id`) atau domain sendiri, dan menerima leads dari formulir.

**Stack:** React + Vite + TypeScript + Tailwind · Supabase (Auth, Postgres, RLS) · Vercel

## Identitas merek
Logo "Blok L" (sidebar + footer membentuk huruf L, ditambah satu blok modul — landing page yang dirakit dari kit). File di `public/brand/`: `landingkit-mark.svg/.png`, `landingkit-full-light.svg/.png` (untuk latar terang), `landingkit-full-dark.svg/.png` (untuk latar gelap); favicon di `public/favicon.svg`. Semua SVG berbasis path, tidak bergantung font terpasang. Warna merek: hitam `#0a0a0a`, putih, abu `#737373`.

## Rilis terbaru
**v9 (berjalan per tahap)** — catatan dan langkah pasang tiap tahap: **[docs/RILIS-V9.md](docs/RILIS-V9.md)**. Jalankan migrasi `supabase/migrations/v9_*.sql` berurutan setelah v8.

**v8 (Desember 2026)** — editor profesional (pustaka section bergambar, editor HP, kanvas desktop asli, pemeriksaan sebelum terbit, foto stok, titik fokus, merek akun), widget konversi (WA melayang, bar menempel, popup, keranjang, A/B test), verifikasi domain DNS, preview link WA/FB dari server, masa coba, paket sekali bayar, tim & ruang kerja, notifikasi lead, penulis AI, laporan penyalahgunaan. Detail & langkah pasang: **[docs/RILIS-V8.md](docs/RILIS-V8.md)**. Setelah `schema.sql`, jalankan juga `supabase/migrations/v8_maraton.sql`.

## Fitur
**Pembuat tema**
- 8 preset (Hitam Minimal, Malam Neon, Indigo Modern, Elegan Serif, Hijau Segar, Hangat Ceria, Korporat Biru, Pastel Lembut), tombol acak, salin/tempel tema antar halaman
- Warna: utama, aksen, dan palet kustom (latar, permukaan, teks, teks redup, garis) dengan indikator kontras WCAG; warna teks tombol otomatis terbaca
- Tipografi: 18 font Google (judul & isi terpisah), ukuran judul, ketebalan, jarak huruf, tinggi baris, judul kapital
- Tombol: bentuk (kotak/membulat/kapsul), gaya (penuh/garis/lembut/gradien), ukuran, bayangan, kapital — dengan pratinjau langsung
- Kartu (datar/garis/bayang/kaca), 5 tingkat sudut, lebar konten, jarak antar bagian, pola latar (titik/kisi/cahaya), animasi default

**Gaya per bagian (lanjutan)**: latar kustom & gradien (warna + arah), warna teks, 5 tingkat jarak, lebar konten, garis pemisah, salin/tempel gaya antar blok

**Editor**: pratinjau desktop/tablet/HP + zoom, cari & kategori blok, naik/turun/duplikat/hapus dari panel, pintasan keyboard (Ctrl+D, Delete, ↑/↓, Alt+↑/↓, Esc)

**CMS & editor**
- Edit langsung di kanvas: klik judul/paragraf di pratinjau lalu ketik (Enter = selesai)
- 17 blok: Navigasi, Hero, Fitur, Tentang, Angka, Katalog Produk, **Daftar Koleksi**, Galeri, Video, Hitung Mundur, Harga, Testimoni, FAQ, CTA, Formulir, Kontak & Peta, Footer
- Gaya per bagian: latar (normal/lembut/warna/gelap/gambar + overlay), jarak, perataan, animasi muncul, tampil di desktop/HP saja, anchor ID
- **Draf vs live**: autosave ke draf, "Terbitkan perubahan" memindahkan draf ke publik; buang perubahan draf
- **Jadwal terbit** (Pro): draf otomatis tayang pada waktu yang ditentukan
- **Pratinjau rahasia**: tautan draf yang bisa dibagikan tanpa login
- **Bagian global**: navbar/footer/CTA dipakai bersama di banyak halaman, ubah sekali berlaku di semua
- **Pustaka media**: unggah banyak gambar (diperkecil otomatis), pilih dari pustaka di setiap kolom gambar
- **Koleksi konten**: struktur kolom bebas (teks, markdown, angka, harga, gambar, tautan, tanggal, ya/tidak), entri draf/terbit, urutan, preset Artikel/Produk/Portofolio/Tim/Layanan
- **Halaman detail entri** otomatis (`/<halaman>/<koleksi>/<entri>`) dengan markdown, info, CTA WhatsApp, dan entri terkait — cocok untuk blog & katalog
- CSS kustom (Pro), SEO + og:image, undo/redo, riwayat versi, form builder, 5 template

**Pertumbuhan**
- Analitik: kunjungan & leads per hari, klik tombol, sumber trafik (UTM/referrer), konversi per sumber
- CRM leads: status (Baru → Dihubungi → Negosiasi → Deal/Batal), catatan, pencarian, papan kanban, chat WA, ekspor CSV
- Integrasi per halaman: Meta Pixel (PageView + Lead), GA4 (generate_lead, cta_click), webhook leads (POST JSON via pg_net)

**Pengaturan paket (Superadmin → Paket)**
- Tambah, edit, duplikat, urutkan, sembunyikan, dan hapus paket
- Per paket: nama, deskripsi, harga bulanan, diskon tahunan (bayar 6–12 bulan), batas halaman/koleksi/entri/riwayat versi, fitur (domain sendiri, integrasi, analitik lanjutan, CSV, jadwal terbit, CSS kustom, badge), poin di halaman harga (manual atau otomatis), label "Rekomendasi"
- Pratinjau kartu harga langsung; semua perubahan tercatat di log aktivitas
- Halaman harga, halaman tagihan, batas di editor, dan aturan database membaca tabel `plans` — tidak ada harga yang tertulis di kode lagi
- Pengaman: paket `free` selalu Rp0 & aktif (cadangan saat langganan habis), paket yang masih dipakai tidak bisa dihapus, harga tagihan dihitung di server

**Promo & kode voucher**
- Promo per paket (Superadmin → Paket): harga promo, label, batas waktu — tampil sebagai harga coret di halaman harga & tagihan, dan dipakai saat bayar
- Kode voucher (Superadmin → Voucher): diskon persen (dengan batas maksimal) atau nominal, paket tertentu, bulanan/tahunan, masa berlaku, kuota total & per pengguna, khusus pelanggan baru, aktif/nonaktif
- Statistik pemakaian per kode (dipakai, lunas, total potongan, pendapatan) dan tautan promo siap bagi (`/?kode=KODE`) yang otomatis mengisi kode saat checkout
- Semua validasi & perhitungan di database (`voucher_quote`); voucher 100% langsung mengaktifkan paket tanpa pembayaran

**Bisnis platform**
- Paket Gratis / Pro / Bisnis, batas ditegakkan di database (halaman, versi, domain, integrasi)
- Tagihan bulanan/tahunan (hemat 2 bulan) dengan nominal + kode unik, harga dihitung di server
- Superadmin: tandai tagihan lunas (paket otomatis aktif), ubah paket, tangguhkan pengguna, turunkan halaman, pengumuman global, log aktivitas, MRR & pemasukan bulan ini

## Jalankan lokal (mode demo, tanpa backend)
```bash
npm install
npm run dev
```
Masuk dengan `demo@landingkit.id` / `demo123` (superadmin, paket Bisnis) atau `rina@tokokue.id` / `demo123` (pengguna gratis dengan tagihan menunggu). Data tersimpan di localStorage.

## Produksi
1. Buat project Supabase → SQL Editor → jalankan `supabase/schema.sql` (aman dijalankan ulang; juga meng-upgrade database v1). Untuk webhook, aktifkan ekstensi **pg_net**.
2. Salin `.env.example` ke `.env`, isi kunci Supabase, `VITE_ROOT_DOMAIN`, `VITE_ADMIN_WA`, dan data rekening `VITE_BANK_*`.
3. Daftar akun Anda di aplikasi, lalu jadikan superadmin:
   `update public.profiles set is_admin = true where email = 'anda@email.com';`
4. Deploy ke Vercel (env yang sama). `vercel.json` sudah berisi rewrite SPA.
5. **Subdomain:** tambahkan domain `landingkit.id` dan wildcard `*.landingkit.id` di Vercel (DNS wildcard CNAME/NS ke Vercel).
6. **Domain kustom pelanggan:** pelanggan arahkan CNAME ke `cname.vercel-dns.com`, lalu admin menambahkan domainnya di project Vercel. Aplikasi otomatis mencocokkan hostname dengan kolom `custom_domain`.

## Pembayaran otomatis (Midtrans)
Pelanggan membayar lewat QRIS / virtual account / e-wallet / kartu dan paket aktif otomatis lewat webhook. Kode ada di `supabase/functions/`; langkah akun, kunci, dan deploy ada di **[docs/PANDUAN-MIDTRANS.md](docs/PANDUAN-MIDTRANS.md)**. Di mode demo, alurnya disimulasikan tanpa uang sungguhan.

## Halaman bisnis
Beranda (`/`) adalah landing page penjualan LandingKit: hero dengan ilustrasi produk, masalah → solusi, cara kerja, fitur mendalam, solusi per industri, perbandingan, harga bulanan/tahunan, keamanan, FAQ, dan footer lengkap. Halaman **Syarat & Ketentuan** (`/syarat`) dan **Kebijakan Privasi** (`/privasi`) tersedia sebagai templat — sesuaikan dan minta penasihat hukum meninjaunya sebelum dipakai resmi.

## Mengubah default
- Nama aplikasi & rekening: `src/config.ts` / `.env`. Harga & batas paket diatur dari Superadmin → Paket (nilai awal ada di `DEFAULT_PLANS` dan seed `schema.sql`).
- Blok & kolomnya: `src/blocks/schema.ts`, tampilannya: `src/blocks/Renderer.tsx`.
- Template: `src/templates.ts`.

## Keamanan
- Skema SQL sudah diuji otomatis (PGlite): idempoten, RLS antar-akun, batas paket, publish/jadwal, pratinjau token, entri draf tersembunyi, tagihan.
- RLS di semua tabel; halaman publik dibaca lewat RPC `get_public_page` (hanya yang terbit).
- Leads dikirim via RPC `submit_lead` (validasi halaman terbit, batas ukuran) + honeypot anti-spam.
- Pengguna tidak bisa mengubah `plan`/`is_admin` sendiri (trigger), batas halaman & domain kustom ditegakkan trigger.

## Langkah berikutnya yang disarankan
- Agregasi analitik harian (materialized view) bila events sudah jutaan baris
- Tim/workspace (beberapa anggota per akun) dan A/B testing judul hero
