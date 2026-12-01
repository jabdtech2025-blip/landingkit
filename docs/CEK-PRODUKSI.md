# Checklist siap produksi LandingKit

Kerjakan berurutan. Bila satu langkah terlewat, gejalanya tertulis di kolom kanan.

| # | Langkah | Gejala bila terlewat |
|---|---------|----------------------|
| 1 | Buat project Supabase, lalu jalankan **seluruh** `supabase/schema.sql` di SQL Editor (aman diulang). **Jalankan ulang setiap kali file ini berubah.** | Paket kembali ke Gratis setelah bayar, kunjungan selalu 0, error "function does not exist". |
| 2 | Vercel → Settings → Environment Variables: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API). Lalu **Redeploy**. | Banner merah "MODE DEMO". Data hanya ada di browser itu, halaman terbit tidak bisa dibuka orang lain, dan paket hilang saat ganti browser atau hapus cache. |
| 3 | Daftar akun di situs Anda, lalu jadikan superadmin di SQL Editor: `update profiles set is_admin = true where email = 'email@anda.com';` | Menu Admin tidak muncul. |
| 4 | Supabase → Authentication → URL Configuration: isi **Site URL** dengan domain Vercel Anda. Tambahkan juga ke Redirect URLs. | Tautan konfirmasi email mengarah ke localhost. |
| 5 | Pembayaran manual: tagihan berstatus "Menunggu" sampai admin menekan **Tandai lunas** di Admin → Tagihan. | Pengguna sudah transfer, tetapi paket belum aktif. |
| 6 | Pembayaran otomatis Midtrans: ikuti `docs/PANDUAN-MIDTRANS.md`, yaitu deploy 2 Edge Function, set secret `MIDTRANS_SERVER_KEY` dan `APP_URL`, isi **Payment Notification URL** di dashboard Midtrans, set `VITE_PAYMENT_GATEWAY=midtrans` di Vercel, lalu Redeploy. | Sudah bayar di Midtrans, tetapi paket tetap Gratis karena webhook tidak pernah sampai. |
| 7 | Alamat halaman pelanggan: default-nya `https://domain-anda/p/slug`. Untuk `slug.domainanda.com`, set `VITE_ROOT_DOMAIN=domainanda.com`, tambahkan domain `domainanda.com` dan `*.domainanda.com` di Vercel → Domains (DNS wildcard), lalu buka aplikasi lewat `domainanda.com`. | Tautan "Buka halaman" mengarah ke domain yang belum ada. |

## Cek cepat setelah deploy
1. Pastikan tidak ada banner merah/kuning "Mode demo" di dashboard.
2. Buat halaman, terbitkan, lalu buka tautannya di jendela **incognito**. Halaman harus tampil.
3. Uji paket dengan voucher 100% (Admin → Voucher) atau Midtrans sandbox. Setelah lunas, dashboard harus menampilkan "Paket aktif: Pro".
4. Login dari browser atau HP lain. Halaman dan paket harus tetap ada.
