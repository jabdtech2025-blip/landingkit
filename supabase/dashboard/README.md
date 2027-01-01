# Deploy Edge Function lewat Supabase Dashboard (tanpa CLI)

Semua fungsi Lamankit memakai kode bersama dari `supabase/functions/_shared`, yang tidak bisa dibaca editor Dashboard.
Karena itu **selalu tempel file dari folder ini** (`supabase/dashboard/<nama>.ts`), jangan `supabase/functions/<nama>/index.ts`.

Supabase Dashboard → **Edge Functions** → **Deploy a new function** → **Via Editor**:

1. Isi **nama fungsi** persis seperti tabel di bawah (nama ini menjadi alamat fungsi).
2. Hapus contoh kode, tempel **seluruh** isi file dari kolom "File".
3. Klik **Deploy function**.
4. Bila kolom JWT bertuliskan **Matikan**: buka fungsinya → **Details** → matikan **Enforce JWT Verification** → **Save**.

Memperbarui fungsi yang sudah ada: buka fungsinya → tab **Code** → tempel isi terbaru → **Deploy updates**.

| Nama fungsi | Untuk apa | File | JWT verification | Secret yang dipakai |
| --- | --- | --- | --- | --- |
| `lead-submit` | Formulir & pesanan keranjang dari pengunjung (**wajib**) | `supabase/dashboard/lead-submit.ts` | **Matikan** | `TURNSTILE_SECRET` (opsional, anti-spam) |
| `notify-lead` | Email/WA ke pemilik saat ada lead | `supabase/dashboard/notify-lead.ts` | **Matikan** | `NOTIFY_SECRET`, `RESEND_API_KEY`, `NOTIFY_FROM`, `APP_URL`, `FONNTE_TOKEN` (opsional) |
| `media-r2` | Unggah foto ke Cloudflare R2 | `supabase/dashboard/media-r2.ts` | Biarkan menyala | `R2_*` |
| `midtrans-create` | Membuat halaman bayar Midtrans | `supabase/dashboard/midtrans-create.ts` | Biarkan menyala | `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, `APP_URL` |
| `midtrans-webhook` | Notifikasi pembayaran Midtrans | `supabase/dashboard/midtrans-webhook.ts` | **Matikan** | `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_KEY` |
| `domain-verify` | Verifikasi domain sendiri pelanggan | `supabase/dashboard/domain-verify.ts` | Biarkan menyala | `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` (opsional) |
| `stock-search` | Cari foto stok di editor | `supabase/dashboard/stock-search.ts` | Biarkan menyala | `UNSPLASH_ACCESS_KEY` |
| `ai-generate` | Bantuan tulis AI | `supabase/dashboard/ai-generate.ts` | Biarkan menyala | `AI_API_KEY`, `AI_PROVIDER`, `AI_MODEL`, … |

Jangan mengedit file di folder ini. Ubah sumbernya di `supabase/functions/`, lalu jalankan `npm run build:dashboard`.
Pemeriksaan otomatis (`npm run test:edge`, juga di CI) gagal bila file di sini tertinggal dari sumbernya.

Secret (kunci rahasia) diisi di **Edge Functions → Secrets**, bukan di kode.
