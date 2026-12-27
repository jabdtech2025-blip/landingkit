# Deploy Edge Function lewat Supabase Dashboard (tanpa CLI)

Supabase Dashboard → **Edge Functions** → **Deploy a new function** → **Via Editor**:

1. Isi **nama fungsi** persis seperti tabel di bawah. Nama ini menjadi alamat fungsi, jadi salah ketik membuat aplikasi tidak menemukannya.
2. Hapus contoh kode di editor, lalu tempel **seluruh** isi file dari kolom "File yang ditempel".
3. Klik **Deploy function**.
4. Bila kolom JWT bertuliskan **Matikan**, buka fungsi itu → **Details** → matikan **Enforce JWT Verification** → **Save**.

Untuk memperbarui fungsi yang sudah ada: buka fungsinya → tab **Code** → tempel isi file terbaru → **Deploy updates**.

| Nama fungsi | File yang ditempel | JWT verification |
| --- | --- | --- |
| `media-r2` | `supabase/dashboard/media-r2.ts` | Biarkan menyala |
| `midtrans-create` | `supabase/dashboard/midtrans-create.ts` | Biarkan menyala |
| `midtrans-webhook` | `supabase/dashboard/midtrans-webhook.ts` | **Matikan** |
| `lead-submit` | `supabase/functions/lead-submit/index.ts` | **Matikan** |
| `notify-lead` | `supabase/functions/notify-lead/index.ts` | **Matikan** |
| `stock-search` | `supabase/functions/stock-search/index.ts` | Biarkan menyala |
| `ai-generate` | `supabase/functions/ai-generate/index.ts` | Biarkan menyala |
| `domain-verify` | `supabase/functions/domain-verify/index.ts` | Biarkan menyala |

Tiga file di folder ini adalah versi **satu file** yang dibuat otomatis, karena editor Dashboard tidak bisa membaca impor ke `../_shared`. Fungsi lain tidak memakai kode bersama, jadi `index.ts`-nya bisa langsung ditempel.

Jangan mengedit file di folder ini. Ubah sumbernya di `supabase/functions/`, lalu jalankan `npm run build:dashboard`. Pemeriksaan otomatis (`npm run test:edge`, juga di CI) gagal bila file di sini tertinggal dari sumbernya.

Secret (kunci rahasia) diisi di **Edge Functions → Secrets**, bukan di kode.
