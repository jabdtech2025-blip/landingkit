# Template email autentikasi Lamankit

Supabase Dashboard → **Authentication** → **Emails** → tab **Templates**.
Untuk tiap template: pilih tabnya, isi **Subject**, buka bagian **Body** (Source), hapus isinya, tempel seluruh isi file HTML, lalu **Save changes**.

| Tab di Supabase | Subject | File |
| --- | --- | --- |
| Konfirmasi signup | `Konfirmasi email Anda untuk Lamankit` | `confirm-signup.html` |
| Reset password | `Atur ulang kata sandi Lamankit` | `reset-password.html` |
| Magic link | `Tautan masuk ke Lamankit` | `magic-link.html` |
| Change email address | `Konfirmasi perubahan email Lamankit` | `change-email.html` |
| Invite user | `Anda diundang ke Lamankit` | `invite.html` |

Variabel `{{ .ConfirmationURL }}`, `{{ .Email }}`, `{{ .NewEmail }}` dan `{{ .Token }}` diisi otomatis oleh Supabase — jangan diubah.
Logo diambil dari `https://lamankit.web.id/brand/lamankit-full-light.png`; bila gambar diblokir, teks "Lamankit" tetap tampil.

Template hanya terkirim rapi bila SMTP sendiri sudah aktif (lihat tutorial bagian E4 · Resend). Tanpa SMTP sendiri, Supabase membatasi email bawaan dan hanya mengirim ke anggota tim proyek.
