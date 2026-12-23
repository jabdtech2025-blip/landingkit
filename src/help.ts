/** Artikel pusat bantuan (markdown ringan). Tambah artikel baru cukup di daftar ini. */
export interface HelpArticle { slug: string; cat: string; title: string; body: string; keywords?: string }

export const HELP_CATS = ['Memulai', 'Editor', 'Jualan & leads', 'Situs & SEO', 'Tim & klien', 'Akun & paket'] as const

export const HELP: HelpArticle[] = [
  {
    slug: 'halaman-pertama', cat: 'Memulai', title: 'Membuat halaman pertama dalam 10 menit', keywords: 'mulai template baru',
    body: `1. Di **Halaman saya**, klik **Halaman baru**.
2. Pilih template yang paling dekat dengan usaha Anda (bisa diganti total nanti).
3. Isi **Isi cepat**: nama usaha, alamat halaman (slug), slogan, dan nomor WhatsApp — otomatis dipasang di menu, kaki halaman, kontak, dan SEO.
4. Klik **Buat & edit**. Ubah teks langsung di pratinjau, ganti foto, lalu klik **Terbitkan**.

Tips: sebelum terbit, editor menampilkan daftar periksa (judul SEO, nomor WhatsApp contoh, testimoni contoh, dll.). Perbaiki yang relevan — klik **Perbaiki** untuk langsung ke bagiannya.`,
  },
  {
    slug: 'edit-langsung', cat: 'Editor', title: 'Mengubah teks, gambar, dan urutan bagian', keywords: 'ketik tebal miring tautan foto stok seret',
    body: `- **Teks**: klik judul atau paragraf di pratinjau lalu ketik. **Enter** selesai, **Shift+Enter** baris baru. Di teks panjang, sorot kata lalu pakai **Ctrl+B** (tebal), **Ctrl+I** (miring), **Ctrl+K** (tautan).
- **Gambar**: pilih bagian, lalu di panel kanan klik ikon unggah, pustaka media, atau **Foto stok gratis** (±500 foto kurasi). Atur **titik fokus** agar wajah/produk tidak terpotong di HP.
- **Urutan**: seret di daftar kiri, atau pakai panah di toolbar kecil di atas bagian (Alt+↑/↓).
- **Tambah bagian**: tombol **+** di antara bagian, atau **Tambah bagian** → pilih desain siap pakai.
- **Urungkan**: Ctrl+Z. Semua perubahan tersimpan otomatis sebagai draf.`,
  },
  {
    slug: 'terbit-jadwal', cat: 'Editor', title: 'Terbit, pratinjau rahasia, dan jadwal terbit', keywords: 'publish draf live jadwal pratinjau',
    body: `- **Terbitkan** menayangkan draf saat ini. Setelah terbit, perubahan baru tetap draf sampai Anda menekan Terbitkan lagi — pengunjung tidak melihat pekerjaan setengah jadi.
- **Pratinjau draf (tautan rahasia)** di menu Terbitkan: bagikan ke atasan/klien sebelum tayang.
- **Jadwalkan terbit** (paket Pro): siapkan promo hari ini, halaman berganti otomatis pada tanggal & jam yang Anda pilih.
- **Riwayat**: tab Riwayat menyimpan versi sebelumnya; klik **Pulihkan versi ini** untuk kembali.`,
  },
  {
    slug: 'domain-sendiri', cat: 'Situs & SEO', title: 'Memakai domain sendiri (www.usahaanda.com)', keywords: 'dns cname txt verifikasi domain',
    body: `Tersedia di paket berbayar yang mencakup domain sendiri.

1. Editor → tab **Atur** → isi **Domain sendiri**, misalnya \`www.usahaanda.com\`, lalu **Simpan alamat**.
2. Di pengelola DNS domain Anda, tambahkan:
   - **CNAME** \`www\` → \`cname.vercel-dns.com\`
   - **TXT** dengan nama dan nilai yang ditampilkan di editor (untuk membuktikan kepemilikan).
3. Klik **Periksa & verifikasi**. Perubahan DNS bisa butuh beberapa menit hingga 24 jam.

Subhalaman otomatis ikut memakai domain ini, misalnya \`www.usahaanda.com/tentang\`.`,
  },
  {
    slug: 'formulir-leads', cat: 'Jualan & leads', title: 'Formulir dan mengelola leads', keywords: 'form crm kanban csv webhook notifikasi',
    body: `- Tambahkan bagian **Formulir**. Atur kolomnya sendiri (teks, nomor WA, pilihan, centang, tersembunyi) dan apa yang terjadi setelah kirim: pesan sukses, lanjut chat WhatsApp dengan data formulir, atau buka URL lain.
- Setiap kiriman masuk ke **Leads & pesanan** lengkap dengan sumber trafik. Ubah status di papan (Baru → Dihubungi → Negosiasi → Deal) dan tulis catatan follow-up.
- **Notifikasi**: Akun → Notifikasi lead & pesanan.
- **Webhook** (Pro): tab Integrasi → kirim setiap lead ke Google Sheets, n8n, Make, Zapier, atau bot Telegram.
- Formulir dilindungi anti-spam otomatis (jebakan bot & batas kiriman), tanpa mengganggu pengunjung.`,
  },
  {
    slug: 'katalog-keranjang', cat: 'Jualan & leads', title: 'Katalog produk dan keranjang pesanan WhatsApp', keywords: 'produk keranjang checkout ongkir pesanan',
    body: `1. Tambahkan bagian **Katalog Produk**, isi nama, harga, foto, dan deskripsi.
2. Editor → tab **Konversi** → aktifkan **Keranjang & pemesanan**. Atur metode bayar, ongkir (tetap, gratis, atau dihitung via WhatsApp), dan apakah alamat diminta.
3. Pengunjung menambah produk ke keranjang, mengisi data, lalu pesanan terkirim ke WhatsApp Anda **dan** tercatat di Leads & pesanan.

Bila piksel iklan terpasang, event AddToCart, InitiateCheckout, dan Purchase (dengan total rupiah) dikirim otomatis.`,
  },
  {
    slug: 'koleksi-blog', cat: 'Situs & SEO', title: 'Koleksi konten dan blog', keywords: 'artikel blog koleksi entri produk portofolio',
    body: `Koleksi adalah daftar konten yang dikelola sekali dan bisa tampil di halaman mana pun: artikel, produk, portofolio, tim.

1. Menu **Koleksi** → **Koleksi baru** → pilih preset **Blog**.
2. Tambah entri, tulis isi (markdown), lalu set status **Terbit**.
3. Di editor halaman, tambahkan bagian **Daftar Koleksi** dan pilih koleksinya.

Setiap koleksi punya halaman daftar sendiri (mis. \`/blog\`) dengan pencarian dan nomor halaman, dan setiap entri punya halaman detail yang bisa dibagikan dan diindeks Google.`,
  },
  {
    slug: 'subhalaman', cat: 'Situs & SEO', title: 'Membuat situs multi-halaman', keywords: 'subhalaman tentang layanan menu situs',
    body: `Di **Halaman saya**, setiap kartu halaman punya bagian **Subhalaman → Tambah**. Isi judul (mis. "Tentang Kami"); alamatnya dibuat otomatis (\`/tentang-kami\`).

- Tema, menu, dan kaki halaman disalin dari halaman utama.
- Subhalaman yang sudah terbit otomatis muncul di menu navigasi (bisa dimatikan di bagian Navigasi).
- Untuk tautan manual, isi Link dengan \`/tentang-kami\` atau \`/#kontak\`.
- Subhalaman tidak memakan kuota landing page; kuotanya mengikuti paket.`,
  },
  {
    slug: 'sitemap-seo', cat: 'Situs & SEO', title: 'SEO: judul, deskripsi, sitemap, dan Google', keywords: 'seo google sitemap robots search console',
    body: `- Editor → **Atur**: isi **Judul SEO** (±60 karakter) dan **Deskripsi SEO** (±160 karakter), plus gambar pratinjau link.
- Sitemap dibuat otomatis di \`/sitemap.xml\` dan \`/robots.txt\` untuk setiap alamat (subdomain maupun domain sendiri).
- Daftarkan sitemap di Google Search Console agar halaman, subhalaman, dan artikel cepat terindeks.
- Halaman pribadi (mis. undangan) bisa disembunyikan: centang **Sembunyikan dari Google**.`,
  },
  {
    slug: 'merek-tema', cat: 'Editor', title: 'Gaya merek dan tema', keywords: 'warna font logo tombol tema merek',
    body: `- **Akun → Identitas merek**: logo, warna, font, kontak, dan gaya (sudut, tombol, kartu). Diisi sekali.
- Di editor → tab **Tema**, centang **Ikuti gaya merek akun**: halaman ikut berubah setiap merek disimpan — termasuk yang sudah terbit.
- Atau atur tema per halaman: preset, palet warna, tipografi, tombol, kartu, pola latar.
- **Salin gaya** / **Tempel gaya** di bagian mana pun untuk menyamakan tampilan antar bagian.`,
  },
  {
    slug: 'bagian-global', cat: 'Editor', title: 'Bagian global dan "Bagian saya"', keywords: 'navbar footer global pakai ulang',
    body: `- **Bagian global**: pilih bagian (mis. navbar/footer) → **Jadikan bagian global**. Ubah sekali, semua halaman yang memakainya ikut berubah — termasuk yang sudah live.
- **Bagian saya**: simpan salinan bagian yang sudah Anda desain, lalu pakai lagi di halaman lain lewat **Tambah bagian → Bagian saya**. Salinannya bebas diubah per halaman.`,
  },
  {
    slug: 'pixel-iklan', cat: 'Jualan & leads', title: 'Memasang Meta Pixel, TikTok Pixel, GA4, dan GTM', keywords: 'pixel facebook tiktok google analytics tag manager iklan event',
    body: `Editor → tab **Integrasi** (paket Pro), isi ID yang Anda dapat dari masing-masing platform. Format ID diperiksa otomatis.

Event yang dikirim tanpa kode tambahan: kunjungan, klik tombol, chat WhatsApp (Contact), isi formulir (Lead), lihat produk (ViewContent), tambah ke keranjang (AddToCart), mulai checkout (InitiateCheckout), pesanan terkirim (Purchase). Di Google Tag Manager, event masuk ke dataLayer sebagai \`lk_lead\`, \`lk_add_to_cart\`, \`lk_purchase\`, dan seterusnya.`,
  },
  {
    slug: 'analitik-utm', cat: 'Jualan & leads', title: 'Membaca analitik dan sumber trafik', keywords: 'utm sumber trafik konversi ab test',
    body: `Menu **Analitik** menampilkan kunjungan & leads harian, tombol paling sering diklik, dan konversi per sumber.

Agar sumber tercatat akurat, tambahkan \`?utm_source=instagram\` (atau facebook, tiktok, google, wa) di link bio dan iklan. Di tab **Konversi** ada **A/B test judul hero**: pengunjung dibagi 50:50, pemenang dianggap pasti bila keyakinan ≥ 95%.`,
  },
  {
    slug: 'tim-persetujuan', cat: 'Tim & klien', title: 'Anggota tim dan persetujuan sebelum terbit', keywords: 'tim editor viewer review approval',
    body: `**Akun → Anggota tim**: undang lewat email sebagai **Editor** (mengubah & menerbitkan) atau **Lihat saja**.

Centang **Wajibkan persetujuan sebelum terbit** bila editor tidak boleh langsung menayangkan. Editor lalu menekan **Ajukan untuk terbit**, dan Anda melihat banner di editor untuk **Setujui & terbitkan** atau **Kembalikan** dengan catatan. Tab **Komentar** menampung diskusi per bagian.`,
  },
  {
    slug: 'review-klien', cat: 'Tim & klien', title: 'Minta klien mereview halaman tanpa akun', keywords: 'review klien komentar setujui agensi',
    body: `Di editor, buka menu panah di samping **Terbitkan** → **Salin tautan review klien**. Klien membuka tautan itu, mengklik bagian mana pun untuk berkomentar, lalu menekan **Setujui halaman**. Komentar dan persetujuan langsung muncul di tab **Komentar** editor. Klien tidak melihat diskusi internal tim Anda.`,
  },
  {
    slug: 'undangan-tamu', cat: 'Memulai', title: 'Undangan digital: link tamu dan ucapan', keywords: 'undangan pernikahan tamu ucapan wa',
    body: `1. Buat halaman dari template **Undangan**.
2. Menu panah di samping Terbitkan → **Link tamu undangan (WhatsApp)**. Tempel daftar nama tamu (satu per baris, nomor WA opsional).
3. Setiap tamu mendapat link pribadi; namanya tampil di sampul. Klik **Kirim WhatsApp** per tamu.

Ucapan & doa tamu bisa dikelola (disembunyikan bila tidak pantas) di menu **Ucapan tamu**.`,
  },
  {
    slug: 'paket-tagihan', cat: 'Akun & paket', title: 'Paket, pembayaran, invoice, dan kuitansi', keywords: 'bayar transfer midtrans voucher invoice kuitansi',
    body: `- **Paket & tagihan**: pilih paket bulanan atau tahunan, masukkan kode promo bila ada, lalu bayar lewat pembayaran online atau transfer manual (dengan kode unik agar mudah dicocokkan).
- Di **Riwayat tagihan**, klik **Invoice** (belum dibayar) atau **Kuitansi** (lunas) untuk membuka dokumen siap cetak — pilih **Cetak / simpan PDF**.
- Saat paket berakhir, akun kembali ke Gratis. Data tidak dihapus; fitur berbayar berhenti sampai diperpanjang.`,
  },
  {
    slug: 'bahasa-inggris', cat: 'Akun & paket', title: 'Bahasa Inggris untuk dasbor dan halaman', keywords: 'english inggris bahasa',
    body: `- Tombol **English** di menu kiri mengganti bahasa dasbor & editor.
- Untuk halaman publik: editor → **Atur → Bahasa halaman → Inggris**. Teks sistem (keranjang, formulir, hitung mundur, halaman blog, tanggal) ikut berbahasa Inggris; isi halaman tetap Anda tulis sendiri.
- Ada template siap pakai di kategori **English**.`,
  },
]
