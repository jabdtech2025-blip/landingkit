# LandingKit v9 — catatan rilis per tahap

Rencana lengkap ada di dokumen "LandingKit — Penjelasan & Rencana Lanjutan setelah v8".
Setiap tahap di-push terpisah ke `main`. Fitur yang butuh kunci layanan **mati dengan sendirinya**
sampai kuncinya dipasang, jadi aplikasi tetap aman walau langkah pemasangan belum dikerjakan.

| Tahap | Isi | SQL yang perlu dijalankan |
|---|---|---|
| 1 · Fondasi | Anti-spam formulir, Sentry, CI | `supabase/migrations/v9_01_fondasi.sql` |

Urutan SQL: `schema.sql` → `v8_maraton.sql` → `v9_01_…` → `v9_02_…` dst. Semua aman dijalankan ulang.

---

## Tahap 1 · Fondasi

### Yang berubah
- **Anti-spam formulir, keranjang, dan ucapan tamu** (aktif begitu SQL dijalankan, tanpa kunci apa pun):
  - Kolom jebakan bot (honeypot) kini juga diperiksa di server.
  - Kiriman yang terjadi kurang dari 1,5 detik setelah formulir muncul dibuang diam-diam.
  - Batas kiriman per jaringan: 15 per halaman per 10 menit, 300 per jam di seluruh LandingKit.
    Batasnya sengaja longgar karena banyak pengunjung berbagi IP (WiFi pesantren/kantor, jaringan seluler).
    IP tidak disimpan; yang disimpan hanya hash harian, dan catatannya dihapus otomatis setelah 1 hari.
  - Batas total per halaman dinaikkan dari 30 menjadi 120 per 10 menit, supaya lonjakan iklan tidak tertolak.
- **Cloudflare Turnstile (opsional):** widget verifikasi di formulir dan keranjang, dimuat dari domain LandingKit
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
   1. dash.cloudflare.com → Turnstile → Add widget → hostname: domain aplikasi LandingKit
      (mis. `landingkit-seven.vercel.app`; tambahkan domain utama nanti) → mode *Managed*.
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
