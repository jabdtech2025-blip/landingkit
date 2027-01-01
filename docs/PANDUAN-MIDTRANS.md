# Panduan Integrasi Midtrans — Lamankit

Panduan ini mengaktifkan **pembayaran otomatis** di Lamankit: pelanggan klik "Bayar Pro", membayar lewat QRIS / virtual account / e-wallet / kartu, dan paketnya **aktif sendiri** tanpa admin.

Kode integrasi sudah ada di repo. Yang perlu Anda lakukan hanya **akun, kunci, dan deploy** (± 30–45 menit untuk sandbox).

---

## Cara kerjanya

```
Pelanggan klik "Bayar Pro"
   │
   ▼
Edge Function  midtrans-create        ← harga diambil dari tabel plans (tidak bisa dimanipulasi)
   │  membuat tagihan + transaksi Snap
   ▼
Halaman bayar Midtrans (QRIS, VA, e-wallet, kartu)
   │
   ├──► Pelanggan kembali ke /dashboard/paket?bayar=selesai  (menunggu konfirmasi)
   │
   └──► Midtrans mengirim notifikasi ke Edge Function  midtrans-webhook
          1. cek tanda tangan  SHA512(order_id + status_code + gross_amount + ServerKey)
          2. cek ulang status ke API Midtrans
          3. cocokkan nominal dengan tagihan
          4. tandai lunas + aktifkan paket 30 hari × jumlah bulan
```

File yang terlibat:

| File | Fungsi |
|---|---|
| `supabase/functions/midtrans-create/index.ts` | Membuat tagihan & transaksi Snap, mengembalikan URL bayar |
| `supabase/functions/midtrans-webhook/index.ts` | Menerima notifikasi Midtrans, verifikasi, melunasi tagihan |
| `supabase/functions/_shared/midtrans.ts` | Konfigurasi sandbox/production, tanda tangan |
| `supabase/schema.sql` | `create_invoice(..., 'midtrans')`, `gateway_settle`, `gateway_attach` |
| `src/pages/Billing.tsx` | Tombol "Bayar otomatis", halaman konfirmasi |

Transfer manual (kode unik + konfirmasi WhatsApp) tetap tersedia sebagai pilihan cadangan.

---

## Tahap 1 — Daftar akun Midtrans

1. Buka **dashboard.midtrans.com** → **Daftar / Register**.
2. Pilih jenis usaha: **Perorangan** atau **Badan Usaha (CV/PT)**. Metode pembayaran yang tersedia bisa berbeda antara keduanya — cek halaman "Differences in available payment methods" di docs Midtrans.
3. Siapkan dokumen sesuai jenis usaha (KTP, NPWP, rekening bank, dan dokumen legal untuk badan usaha). Daftar resmi: docs Midtrans → *What are the legal documents required for Midtrans account registration?*
4. Isi URL website: gunakan alamat landing page Lamankit Anda (mis. `https://lamankit.web.id`). Pastikan sudah ada halaman **harga**, **syarat & ketentuan**, **kebijakan privasi**, dan **kontak** — Lamankit sudah menyediakannya.

> Mode **Sandbox** bisa langsung dipakai setelah mendaftar, sambil menunggu verifikasi akun Production.

---

## Tahap 2 — Ambil kunci akses (Sandbox)

1. Masuk dashboard Midtrans, pastikan di lingkungan **Sandbox** (sidebar oranye).
2. Buka **Settings → Access Keys → tab Payment**.
3. Klik **Generate server key** (tampilan Access Keys sejak 28 Okt 2026):
   - **Key name:** `lamankit-supabase` · **Notes:** `Edge Function Supabase untuk pembayaran paket Lamankit`
   - **Permissions:** Snap Checkout = **Write**, Core API = **Read** (untuk cek status transaksi); lainnya None
   - **Expiry date:** No expiry → **Generate** → salin kuncinya saat itu juga (hanya ditampilkan sekali).
4. Salin juga **Signature Secret Key** di halaman yang sama. Sejak 28 Okt 2026 tanda tangan notifikasi
   dihitung dengan kunci ini, bukan Server Key.

> ⚠️ **Server Key itu rahasia.** Jangan taruh di kode frontend, file `.env` Vercel, atau GitHub. Simpan hanya sebagai *secret* Supabase (Tahap 5). Client Key tidak diperlukan karena kita memakai halaman bayar redirect.

---

## Tahap 3 — Siapkan Supabase CLI

Di komputer Anda (butuh Node.js), dari folder repo `landingkit`:

```bash
npx supabase login                         # buka browser, izinkan akses
npx supabase link --project-ref ABCDEFGHIJ # ganti dengan Project Ref Anda
```

*Project Ref* ada di Supabase Dashboard → **Project Settings → General** (atau di URL `https://supabase.com/dashboard/project/ABCDEFGHIJ`).

---

## Tahap 4 — Perbarui database

Supabase Dashboard → **SQL Editor** → tempel seluruh isi `supabase/schema.sql` → **Run**.

Aman dijalankan ulang; data lama tidak terhapus. Ini menambah kolom `gateway`, `payment_url`, dan fungsi `gateway_settle` yang hanya bisa dipanggil server.

---

## Tahap 5 — Simpan secret

```bash
npx supabase secrets set \
  MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxxxxxx \
  MIDTRANS_SIGNATURE_KEY=xxxxxxxxxxxxxxxx \
  MIDTRANS_IS_PRODUCTION=false \
  APP_URL=https://lamankit.web.id
```

- `MIDTRANS_SIGNATURE_KEY` = Signature Secret Key (Tahap 2). Tanpa ini, notifikasi pembayaran ditolak (403) bila Server Key Anda berbeda dari Signature Secret Key.
- Tanpa CLI: isi di Supabase Dashboard → Edge Functions → Secrets.
- `APP_URL` = alamat aplikasi Lamankit Anda **tanpa garis miring di akhir**. Pelanggan kembali ke `APP_URL/dashboard/paket` setelah bayar.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` sudah tersedia otomatis di Edge Function — tidak perlu diisi.

---

## Tahap 6 — Deploy Edge Function

**Tanpa CLI (lewat Supabase Dashboard):** Edge Functions → Deploy a new function → Via Editor. Tempel isi
`supabase/dashboard/midtrans-create.ts` (nama `midtrans-create`) dan `supabase/dashboard/midtrans-webhook.ts`
(nama `midtrans-webhook`). Untuk `midtrans-webhook`, matikan **Enforce JWT Verification** di Details.
Langkah lengkap: `supabase/dashboard/README.md`.

**Dengan CLI:**

```bash
npx supabase functions deploy midtrans-create
npx supabase functions deploy midtrans-webhook --no-verify-jwt
```

`--no-verify-jwt` **wajib** untuk webhook karena Midtrans tidak mengirim token login Supabase. Keamanannya dijamin oleh verifikasi tanda tangan + pengecekan ulang ke API Midtrans.

URL webhook Anda:

```
https://ABCDEFGHIJ.supabase.co/functions/v1/midtrans-webhook
```

---

## Tahap 7 — Daftarkan URL notifikasi di Midtrans

1. Dashboard Midtrans (Sandbox) → **Settings → Configuration**.
2. **Payment Notification URL**: isi URL webhook dari Tahap 6.
3. **Finish Redirect URL** boleh diisi `https://lamankit.web.id/dashboard/paket?bayar=selesai` (Lamankit juga mengirimkannya per transaksi).
4. Klik **Update**. Gunakan tombol *Test notification* bila tersedia — webhook akan menjawab `OK`.

---

## Tahap 8 — Aktifkan di aplikasi

Vercel → Project → **Settings → Environment Variables**:

```
VITE_PAYMENT_GATEWAY=midtrans
```

Lalu **Redeploy**. Di halaman **Paket & tagihan** akan muncul pilihan **Bayar otomatis** (bawaan) dan **Transfer manual**.

---

## Tahap 9 — Uji di Sandbox

1. Masuk sebagai pengguna biasa (bukan admin) → **Paket & tagihan** → **Bayar Pro**.
2. Di halaman bayar Midtrans, pilih metode, misalnya **Virtual Account BCA**, lalu salin nomor VA.
3. Bayar memakai **simulator Sandbox Midtrans** (lihat docs Midtrans → *Testing Payment on Sandbox*). Untuk kartu, gunakan nomor kartu uji dari halaman yang sama.
4. Kembali ke aplikasi: halaman menampilkan **"Pembayaran berhasil — paket Pro aktif!"** dalam beberapa detik.
5. Periksa:
   - **Superadmin → Tagihan**: tagihan berlabel `Midtrans · settlement` dan status **Lunas**.
   - **Superadmin → Log aktivitas**: `invoice.paid … midtrans`.
   - Supabase → **Edge Functions → midtrans-webhook → Logs**: baris `midtrans INV-… settlement → paid`.

---

## Tahap 10 — Go-live (Production)

1. Lengkapi verifikasi akun di dashboard Midtrans sampai **Production** aktif, lalu aktifkan metode pembayaran yang diinginkan.
2. Di lingkungan **Production**: Settings → Access Keys → **Generate server key** (izin sama dengan Tahap 2), lalu salin juga **Signature Secret Key** Production.
3. Ganti secret (Dashboard → Edge Functions → Secrets, atau CLI):
   ```bash
   npx supabase secrets set MIDTRANS_SERVER_KEY=Mid-server-xxxx MIDTRANS_SIGNATURE_KEY=xxxx MIDTRANS_IS_PRODUCTION=true
   ```
   (Secret baru langsung dipakai; deploy ulang hanya bila diminta CLI.)
4. Di dashboard Midtrans **Production** → Settings → Configuration → isi **Payment Notification URL** yang sama.
5. Lakukan satu transaksi nyata kecil untuk memastikan semuanya berjalan.

---

## Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| "Midtrans belum dikonfigurasi" | Secret `MIDTRANS_SERVER_KEY` / `APP_URL` belum diset → ulangi Tahap 5 |
| "Gagal menghubungi Midtrans" | Server Key salah, atau kunci Sandbox dipakai dengan `MIDTRANS_IS_PRODUCTION=true` (atau sebaliknya). Cek log `midtrans-create` |
| Sudah bayar tapi paket belum aktif | Notification URL belum diisi / salah, atau webhook di-deploy tanpa `--no-verify-jwt` (log menunjukkan 401). Lihat *Notification history* di dashboard Midtrans |
| Log webhook: `403 Tanda tangan tidak valid` | Server Key di secret berbeda dengan akun/lingkungan Midtrans yang mengirim notifikasi |
| Log: `amount_mismatch` | Nominal dibayar ≠ tagihan (jarang terjadi). Tercatat di Log aktivitas; cek manual di dashboard Midtrans |
| Tombol "Bayar otomatis" tidak muncul | `VITE_PAYMENT_GATEWAY=midtrans` belum diset atau belum redeploy Vercel |
| Pelanggan menutup halaman bayar | Tagihan tetap tersimpan; tombol **Lanjutkan pembayaran** tersedia selama 24 jam |

---

## Catatan keamanan

- Harga selalu dihitung database dari tabel `plans` — permintaan dari browser hanya berisi ID paket.
- Webhook menolak notifikasi dengan tanda tangan salah, lalu tetap memastikan status ke API Midtrans sebelum mengubah data.
- Nominal yang dibayar wajib sama dengan tagihan.
- Notifikasi ganda aman (status `already_paid`), dan pembayaran yang masuk setelah tagihan dibatalkan tetap mengaktifkan paket karena uangnya sudah diterima.
- Fungsi `gateway_settle` hanya bisa dipanggil *service role*; pengguna tidak bisa "melunasi" tagihannya sendiri.
