import { b, foot, img, inDays, nav, sample, sampleReviews, styled, theme, type Template } from './templateKit'
import { inviteTemplates } from './templatesInvite'
import { bizTemplates } from './templatesBiz'
import { lembagaTemplates } from './templatesLembaga'
import { enTemplates } from './templatesEn'

export type { Template }
export { TEMPLATE_CATEGORIES } from './templateKit'

const base: Template[] = [
  // ---------------------------------------------------------------- Jasa / agensi
  {
    id: 'jasa', category: 'produk', name: 'Jasa / Agensi',
    description: 'Modern dan meyakinkan: layanan, portofolio, proses kerja, paket harga, konsultasi gratis.',
    keywords: 'jasa website desain konsultan agensi digital marketing freelancer studio',
    content: {
      theme: theme({
        primary: '#4338ca', font: 'Inter', headingFont: 'Plus Jakarta Sans', radius: 'xl', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'bordered', container: 'normal', spacing: 'airy', anim: 'up', pattern: 'glow',
        colors: { bg: '#ffffff', surface: '#f5f6fb', text: '#0f1222', muted: '#5d6378', border: '#e5e7f0', accent: '#06b6d4' },
      }),
      seo: { title: 'Studio Web Anda — Jasa Pembuatan Website untuk UMKM', description: 'Website cepat, rapi di HP, dan siap mendatangkan pelanggan. Konsultasi gratis.', whatsapp: '' },
      blocks: [
        nav('Studio Web Anda', [{ label: 'Layanan', link: '#fitur' }, { label: 'Portofolio', link: '#galeri' }, { label: 'Proses', link: '#langkah' }, { label: 'Harga', link: '#harga' }], 'Konsultasi gratis', 'wa'),
        b('hero', { badge: 'Konsultasi & penawaran gratis', title: 'Website yang bekerja\nuntuk bisnis Anda', subtitle: 'Kami merancang website dan landing page yang rapi di HP, cepat dibuka, dan memudahkan pelanggan menghubungi Anda.', cta: 'Konsultasi gratis', ctaLink: 'wa', cta2: 'Lihat portofolio', cta2Link: '#galeri', layout: 'split', image: img('1498050108023-c5249f4df085', 1400), imageRatio: '4/3', imageStyle: 'shadow', titleSize: 'lg', trust: 'Selesai 7–14 hari kerja · Revisi sampai cocok' }),
        b('features', { title: 'Layanan', subtitle: 'Dari halaman promosi sampai sistem yang mengelola operasional.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'rocket', title: 'Landing page', text: 'Satu halaman jualan untuk iklan dan promosi, lengkap dengan tombol WhatsApp.' },
          { icon: 'globe', title: 'Website company profile', text: 'Beberapa halaman, domain sendiri, siap ditemukan di Google.' },
          { icon: 'shoppingcart', title: 'Toko online', text: 'Katalog produk dan pesanan langsung ke WhatsApp.' },
          { icon: 'code', title: 'Sistem & aplikasi web', text: 'Pendaftaran, laporan, dan dashboard sesuai alur kerja.' },
          { icon: 'search', title: 'SEO & kecepatan', text: 'Struktur rapi dan cepat dibuka di HP.' },
          { icon: 'wrench', title: 'Perawatan', text: 'Pembaruan konten dan perbaikan setelah online.' },
        ] }),
        styled(b('gallery', { title: 'Portofolio', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1460925895917-afdab827c52f', 1000), caption: 'Dashboard penjualan — sistem web' }, { image: img('1554118811-1e0d58224f24', 1000), caption: 'Kafe lokal — landing page' }, { image: img('1629909613654-28e377c37b09', 1000), caption: 'Klinik gigi — website & booking' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'Proses kerja', subtitle: 'Jelas dari awal sampai online.', layout: 'horizontal', marker: 'number', items: [
          { icon: 'messagecircle', title: 'Konsultasi', text: 'Kami pahami tujuan dan kebutuhan Anda.' },
          { icon: 'filetext', title: 'Penawaran', text: 'Rincian fitur, biaya, dan jadwal.' },
          { icon: 'paintbrush', title: 'Desain & bangun', text: 'Anda melihat progres dan memberi masukan.' },
          { icon: 'rocket', title: 'Online', text: 'Serah terima, panduan, dan pendampingan.' },
        ] }),
        styled(b('pricing', { title: 'Paket harga', subtitle: 'Bayar sekali. Harga final disesuaikan setelah konsultasi.', badge: 'Paling dipilih', note: 'Domain & hosting tahun berikutnya dihitung terpisah.', items: [
          { name: 'Landing Page', price: 'Rp1,5 jt', period: '', features: '1 halaman\nTombol WhatsApp & formulir\nRapi di HP\n2x revisi', cta: 'Pilih paket', link: 'wa', highlight: 'no' },
          { name: 'Website Bisnis', price: 'Rp3,5 jt', period: '', features: 'Hingga 5 halaman\nDomain + hosting 1 tahun\nSEO dasar & Google Analytics\n3x revisi', cta: 'Pilih paket', link: 'wa', highlight: 'yes' },
          { name: 'Sistem Custom', price: 'Diskusi', period: '', features: 'Analisis kebutuhan\nLogin & hak akses\nLaporan & ekspor data', cta: 'Diskusikan', link: 'wa', highlight: 'no' },
        ] }), { bg: 'muted' }),
        sample(b('stats', { title: '', subtitle: '', look: 'band', columns: '4', valueSize: 'lg', items: [
          { value: '—', label: 'proyek selesai (isi angka asli)' }, { value: '—', label: 'klien (isi data asli)' }, { value: '7 hari', label: 'rata-rata pengerjaan' }, { value: '1×24 jam', label: 'balasan chat' },
        ] })),
        sampleReviews('Kata klien', [
          { quote: 'Pesanan dari website naik setelah tombol WhatsApp dipasang di setiap produk.', name: 'Rina', role: 'Pemilik toko kue' },
          { quote: 'Prosesnya cepat dan komunikatif, hasilnya rapi.', name: 'Andi', role: 'Konsultan pajak' },
          { quote: 'Sekarang saya bisa ubah harga sendiri tanpa tanya developer.', name: 'Siti', role: 'Usaha katering' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Berapa lama pengerjaannya?', a: 'Landing page 7 hari kerja, website bisnis sekitar 14 hari kerja setelah materi lengkap.' },
          { q: 'Bisa dicicil?', a: 'Bisa. DP 50% di awal dan pelunasan saat website online.' },
          { q: 'Saya belum punya teks dan foto.', a: 'Kami bantu susun teks dan memilih foto yang sesuai.' },
          { q: 'Bisa saya ubah sendiri?', a: 'Bisa. Kami berikan panduan untuk mengubah teks dan gambar.' },
        ] }),
        b('form', { title: 'Konsultasi gratis', text: 'Ceritakan kebutuhan Anda. Kami balas dalam 1×24 jam.', layout: 'card', button: 'Kirim', success: 'Terima kasih! Kami segera menghubungi Anda.', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Kebutuhan', type: 'select', options: 'Landing page\nWebsite bisnis\nToko online\nSistem custom\nBelum tahu', required: 'yes', width: 'full' },
          { label: 'Ceritakan singkat', type: 'textarea', options: '', required: 'no', width: 'full' },
        ] }),
        foot('Studio Web Anda', 'Website & landing page untuk UMKM.', { instagram: '@studioanda', email: 'halo@studioanda.id' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Produk digital
  {
    id: 'produk', category: 'produk', name: 'Produk Digital & Kelas Online',
    description: 'Berani dan menjual: manfaat, isi produk, profil penulis, harga promo, hitung mundur, garansi.',
    keywords: 'ebook kelas online kursus webinar template produk digital mentoring',
    content: {
      theme: theme({
        primary: '#f97316', font: 'Inter', headingFont: 'Sora', radius: 'xl', mode: 'dark', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'gradient', size: 'lg', shadow: true, uppercase: false }, card: 'glass', spacing: 'normal', anim: 'up', pattern: 'glow',
        colors: { bg: '#0b0d14', surface: '#141826', text: '#f1f3f9', muted: '#9aa3b8', border: '#232a3d', accent: '#facc15' },
      }),
      seo: { title: 'E-book: Jualan Online dari Nol dalam 30 Hari', description: 'Panduan praktis mulai jualan online: riset produk, foto pakai HP, sampai iklan pertama.', whatsapp: '' },
      blocks: [
        nav('Jualan dari Nol', [{ label: 'Isi', link: '#fitur' }, { label: 'Penulis', link: '#tentang' }, { label: 'Harga', link: '#harga' }, { label: 'FAQ', link: '#faq' }], 'Beli sekarang', '#harga', { look: 'glass' }),
        b('hero', { badge: 'Harga promo terbatas', title: 'Mulai jualan online\ndalam 30 hari', subtitle: 'Panduan langkah demi langkah: menemukan produk, memotret dengan HP, menulis caption, sampai iklan pertama dengan modal kecil.', cta: 'Dapatkan sekarang — Rp79.000', ctaLink: '#harga', cta2: 'Lihat isi', cta2Link: '#fitur', layout: 'split', image: img('1457369804613-52c61a468e7d', 1200), imageRatio: '4/3', imageStyle: 'tilt', titleSize: 'lg', trust: 'PDF 120 halaman · Akses seumur hidup · Garansi uang kembali 7 hari' }),
        b('features', { title: 'Yang akan Anda pelajari', subtitle: '', columns: '3', mobileColumns: '1', iconStyle: 'solid', align: 'left', items: [
          { icon: 'target', title: 'Riset produk', text: 'Cara menemukan produk yang benar-benar dicari pembeli.' },
          { icon: 'camera', title: 'Foto produk pakai HP', text: 'Pencahayaan dan sudut yang membuat produk terlihat menarik.' },
          { icon: 'pencil', title: 'Caption yang menjual', text: '30 template caption siap pakai.' },
          { icon: 'megaphone', title: 'Iklan pertama', text: 'Setting iklan dengan modal Rp20 ribu per hari.' },
          { icon: 'messagecircle', title: 'Melayani di WhatsApp', text: 'Skrip balasan dari tanya sampai transfer.' },
          { icon: 'chartbar', title: 'Membaca angka', text: 'Menghitung untung dan menentukan harga.' },
        ] }),
        styled(b('about', { eyebrow: 'Tentang penulis', title: 'Ditulis oleh praktisi, bukan teori', text: 'Tuliskan siapa Anda: pengalaman berjualan, hasil yang pernah dicapai, dan kenapa Anda menulis panduan ini.', bullets: '[Isi pengalaman nyata Anda]\n[Isi pencapaian yang bisa dibuktikan]', image: img('1649972904349-6e44c42644a7', 1000), layout: 'split', imageRatio: '1/1', imageStyle: 'rounded', valign: 'center', reverse: 'yes', cta: '', ctaLink: '' }), { bg: 'muted' }),
        b('gallery', { title: 'Intip isinya', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1434030216411-0b793f4b4173', 900), caption: 'Lembar kerja riset produk' }, { image: img('1559056199-641a0ac8b55e', 900), caption: 'Contoh foto produk pakai HP' }, { image: img('1460925895917-afdab827c52f', 900), caption: 'Membaca hasil iklan' },
        ] }),
        b('pricing', { title: 'Pilih paket', subtitle: 'Sekali bayar, akses selamanya.', badge: 'Paling hemat', note: 'Garansi uang kembali 7 hari jika isi tidak sesuai.', items: [
          { name: 'E-book', price: 'Rp79.000', period: '', features: 'E-book PDF 120 halaman\n30 template caption\nPembaruan gratis', cta: 'Beli e-book', link: 'wa', highlight: 'no' },
          { name: 'E-book + Kelas', price: 'Rp199.000', period: '', features: 'Semua di paket E-book\n6 video kelas\nGrup diskusi\nSesi tanya jawab bulanan', cta: 'Beli paket lengkap', link: 'wa', highlight: 'yes' },
        ] }),
        b('countdown', { title: 'Harga promo berakhir dalam', text: 'Setelah itu harga kembali normal.', until: inDays(7, '23:59').replace('T', ' '), look: 'boxes', showSeconds: 'yes', card: 'yes', cta: 'Ambil promo', link: '#harga' }),
        sampleReviews('Kata pembaca', [
          { quote: 'Bab foto produknya langsung saya praktikkan, hasilnya beda jauh.', name: 'Mega', role: 'Penjual kue rumahan' },
          { quote: 'Template caption-nya sangat membantu, tinggal sesuaikan.', name: 'Rafi', role: 'Penjual aksesoris' },
          { quote: 'Akhirnya berani pasang iklan pertama.', name: 'Lia', role: 'Pemula' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'single', openFirst: 'no', items: [
          { q: 'Bagaimana cara menerima e-book?', a: 'Setelah pembayaran dikonfirmasi, tautan unduhan dikirim lewat WhatsApp dan email.' },
          { q: 'Cocok untuk pemula?', a: 'Ya. Panduan dimulai dari nol, tanpa istilah yang rumit.' },
          { q: 'Bagaimana jika tidak cocok?', a: 'Hubungi kami dalam 7 hari untuk pengembalian dana.' },
        ] }),
        styled(b('cta', { title: 'Siap mulai jualan?', text: 'Langkah pertama selalu paling berat. Mulai hari ini dengan panduan yang jelas.', cta: 'Dapatkan sekarang', link: '#harga', cta2: '', link2: '', tone: 'primary', align: 'center', size: 'lg' }), {}),
        foot('Jualan dari Nol', 'Panduan praktis untuk penjual pemula.', { instagram: '@jualandarinol' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Event / seminar
  {
    id: 'event', category: 'produk', name: 'Seminar & Workshop',
    description: 'Energik dan informatif: materi, pembicara, jadwal acara, tiket, hitung mundur, pendaftaran.',
    keywords: 'seminar workshop pelatihan webinar acara event konferensi kajian akbar tiket',
    content: {
      theme: theme({
        primary: '#047857', font: 'Inter', headingFont: 'Space Grotesk', radius: 'lg', scale: 'md', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'rounded', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'bordered', spacing: 'normal', anim: 'up', pattern: 'grid',
        colors: { bg: '#ffffff', surface: '#f1f8f5', text: '#0d1f19', muted: '#566b63', border: '#dcebe4', accent: '#f59e0b' },
      }),
      seo: { title: 'Workshop Digital Marketing untuk UMKM', description: 'Workshop praktik satu hari: konten, iklan, dan WhatsApp Business untuk UMKM. Kursi terbatas.', whatsapp: '' },
      blocks: [
        nav('Workshop UMKM Digital', [{ label: 'Materi', link: '#fitur' }, { label: 'Pembicara', link: '#tim' }, { label: 'Jadwal', link: '#acara' }, { label: 'Tiket', link: '#harga' }], 'Daftar', '#form'),
        styled(b('hero', { badge: 'Kursi terbatas · Bersertifikat', title: 'Workshop Digital Marketing\nuntuk UMKM', subtitle: 'Satu hari praktik langsung: membuat konten, memasang iklan, dan mengelola pesanan lewat WhatsApp Business.', cta: 'Daftar sekarang', ctaLink: '#form', cta2: 'Lihat jadwal', cta2Link: '#acara', layout: 'left', minHeight: 'tall', titleSize: 'lg', trust: 'Sabtu · 09.00–16.00 · Gedung Serbaguna, Kota Anda' }),
          { bg: 'image', bgImage: img('1540575467063-178a50c2df87'), overlay: '60', text: 'light' }),
        b('features', { title: 'Yang akan Anda praktikkan', subtitle: 'Bawa HP dan laptop — semua langsung dipraktikkan.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'camera', title: 'Konten yang menarik', text: 'Foto dan video produk memakai HP.' },
          { icon: 'megaphone', title: 'Iklan berbayar', text: 'Menentukan target dan anggaran iklan pertama.' },
          { icon: 'messagecircle', title: 'WhatsApp Business', text: 'Katalog, label, dan balasan cepat.' },
        ] }),
        styled(b('team', { title: 'Pembicara', subtitle: '', columns: '3', mobileColumns: '1', photoStyle: 'circle', look: 'card', items: [
          { image: img('1758691737543-09a1b2b715fa', 800), name: 'Nama Pembicara', role: 'Praktisi digital marketing', bio: '[Isi profil singkat pembicara]', link: '' },
          { image: img('1606836591695-4d58a73eba1e', 800), name: 'Nama Pembicara', role: 'Pemilik brand lokal', bio: '[Isi profil singkat pembicara]', link: '' },
          { image: img('1573164574572-cb89e39749b4', 800), name: 'Nama Pembicara', role: 'Konsultan UMKM', bio: '[Isi profil singkat pembicara]', link: '' },
        ] }), { bg: 'muted' }),
        b('eventinfo', { title: 'Jadwal acara', subtitle: '', items: [
          { name: 'Registrasi & pembukaan', date: inDays(30, '08:30'), endTime: '09:00', place: 'Gedung Serbaguna', address: 'Jl. Contoh No. 2, Kota Anda', map: '' },
          { name: 'Sesi 1 — Konten & iklan', date: inDays(30, '09:00'), endTime: '12:00', place: 'Ruang utama', address: '', map: '' },
          { name: 'Sesi 2 — WhatsApp Business & studi kasus', date: inDays(30, '13:00'), endTime: '16:00', place: 'Ruang utama', address: '', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'list' }),
        styled(b('pricing', { title: 'Tiket', subtitle: 'Termasuk makan siang, materi, dan sertifikat.', badge: 'Paling hemat', note: '', items: [
          { name: 'Early bird', price: 'Rp150.000', period: '', features: 'Sampai H-14\nMakan siang & snack\nSertifikat', cta: 'Daftar', link: '#form', highlight: 'yes' },
          { name: 'Reguler', price: 'Rp200.000', period: '', features: 'Makan siang & snack\nSertifikat\nMateri digital', cta: 'Daftar', link: '#form', highlight: 'no' },
          { name: 'Rombongan (3 orang)', price: 'Rp500.000', period: '', features: 'Hemat Rp100.000\nSemua fasilitas reguler', cta: 'Daftar', link: '#form', highlight: 'no' },
        ] }), { bg: 'muted' }),
        b('countdown', { title: 'Acara dimulai dalam', text: '', until: inDays(30, '09:00').replace('T', ' '), look: 'boxes', showSeconds: 'no', card: 'yes', cta: 'Amankan kursi', link: '#form' }),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Perlu bawa apa?', a: 'HP yang sudah terpasang WhatsApp Business, dan laptop bila ada.' },
          { q: 'Apakah ada rekaman?', a: 'Peserta mendapat rekaman dan materi digital setelah acara.' },
          { q: 'Bagaimana jika berhalangan hadir?', a: 'Tiket dapat dialihkan ke orang lain paling lambat H-1.' },
          { q: 'Cara pembayaran?', a: 'Transfer bank. Rincian dikirim lewat WhatsApp setelah mendaftar.' },
        ] }),
        b('form', { title: 'Formulir pendaftaran', text: 'Kami kirim rincian pembayaran lewat WhatsApp.', layout: 'card', button: 'Daftar sekarang', success: 'Terima kasih! Rincian pembayaran segera kami kirim.', afterSubmit: 'wa', formFields: [
          { label: 'Nama lengkap', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Nama usaha', type: 'text', options: '', required: 'no', width: 'half' },
          { label: 'Jenis tiket', type: 'select', options: 'Early bird\nReguler\nRombongan (3 orang)', required: 'yes', width: 'half' },
        ] }),
        foot('Workshop UMKM Digital', 'Belajar praktik, langsung bisa diterapkan.', { instagram: '@workshopumkm' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Portofolio kreatif
  {
    id: 'portofolio', category: 'personal', name: 'Portofolio Kreatif',
    description: 'Bersih dan berani: karya pilihan, layanan, proses, tentang saya, formulir proyek.',
    keywords: 'portofolio desainer ilustrator freelancer arsitek kreatif personal brand',
    content: {
      theme: theme({
        primary: '#111111', font: 'Inter', headingFont: 'Space Grotesk', radius: 'md', scale: 'lg', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'flat', container: 'wide', spacing: 'airy', anim: 'up',
        colors: { bg: '#f7f6f3', surface: '#efede8', text: '#111111', muted: '#6b6a66', border: '#e2dfd8', accent: '#ff5a36' },
      }),
      seo: { title: 'Nama Anda — Desainer Grafis & Brand Identity', description: 'Desain logo, identitas merek, dan materi promosi untuk usaha yang ingin tampil beda.', whatsapp: '' },
      blocks: [
        nav('Nama Anda', [{ label: 'Karya', link: '#galeri' }, { label: 'Layanan', link: '#fitur' }, { label: 'Tentang', link: '#tentang' }], 'Ajak kerja sama', '#form', { border: 'no' }),
        b('hero', { badge: 'Tersedia untuk proyek baru', title: 'Desain yang membuat\nmerek Anda diingat.', subtitle: 'Saya membantu usaha kecil dan menengah membangun identitas visual — dari logo sampai kemasan — yang rapi dan konsisten.', cta: 'Lihat karya', ctaLink: '#galeri', cta2: 'Ajak kerja sama', cta2Link: '#form', layout: 'split', image: img('1510074377623-8cf13fb86c08', 1400), imageRatio: '4/3', imageStyle: 'plain', titleSize: 'xl' }),
        b('gallery', { title: 'Karya pilihan', columns: '2', ratio: '4/3', gap: 'lg', zoom: 'yes', items: [
          { image: img('1557777586-f6682739fcf3', 1200), caption: 'Identitas merek — butik busana' }, { image: img('1559056199-641a0ac8b55e', 1200), caption: 'Kemasan — kopi lokal' },
          { image: img('1616706161242-f1d591350d1c', 1200), caption: 'Ilustrasi — buku anak' }, { image: img('1784434597704-4f85599e70c1', 1200), caption: 'Materi promosi — kafe' },
        ] }),
        styled(b('features', { title: 'Layanan', subtitle: '', columns: '3', mobileColumns: '1', iconStyle: 'none', align: 'left', items: [
          { icon: 'palette', title: 'Brand identity', text: 'Logo, palet warna, tipografi, dan panduan merek.' },
          { icon: 'package', title: 'Desain kemasan', text: 'Label dan kemasan yang menonjol di rak dan feed.' },
          { icon: 'megaphone', title: 'Materi promosi', text: 'Konten media sosial, brosur, dan banner.' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'Cara saya bekerja', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'messagecircle', title: 'Brief', text: 'Memahami usaha, pelanggan, dan tujuan Anda.' },
          { icon: 'lightbulb', title: 'Konsep', text: '2–3 arah desain untuk dipilih.' },
          { icon: 'paintbrush', title: 'Penyempurnaan', text: 'Revisi sampai sesuai.' },
          { icon: 'package', title: 'Serah file', text: 'File siap cetak dan siap digital.' },
        ] }),
        b('about', { eyebrow: 'Tentang saya', title: 'Halo, saya [nama Anda]', text: 'Tuliskan perjalanan Anda sebagai desainer, jenis klien yang paling sering Anda bantu, dan apa yang membuat cara kerja Anda berbeda.', bullets: '[Isi pengalaman nyata]\n[Isi klien atau proyek yang boleh disebutkan]', image: img('1772441936562-b7136602856e', 1000), layout: 'split', imageRatio: '3/4', imageStyle: 'rounded', valign: 'center', reverse: 'yes', cta: '', ctaLink: '' }),
        sampleReviews('Kata klien', [
          { quote: 'Logo barunya membuat toko kami terlihat jauh lebih profesional.', name: 'Dina', role: 'Pemilik butik' },
          { quote: 'Prosesnya jelas dan komunikatif. Kemasannya jadi pembeda di pasar.', name: 'Bayu', role: 'Pemilik brand kopi' },
          { quote: 'Cepat paham apa yang kami mau.', name: 'Ika', role: 'Penerbit' },
        ]),
        styled(b('form', { title: 'Punya proyek?', text: 'Ceritakan singkat kebutuhan Anda. Saya balas dalam 1×24 jam.', layout: 'card', button: 'Kirim', success: 'Terima kasih! Saya segera membalas.', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Email atau WhatsApp', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Jenis proyek', type: 'select', options: 'Brand identity\nKemasan\nMateri promosi\nLainnya', required: 'yes', width: 'full' },
          { label: 'Ceritakan proyek Anda', type: 'textarea', options: '', required: 'yes', width: 'full' },
        ] }), { bg: 'dark' }),
        foot('Nama Anda', 'Desainer grafis & brand identity.', { instagram: '@namaanda', layout: 'centered' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Coming soon
  {
    id: 'coming-soon', category: 'personal', name: 'Segera Hadir / Waitlist',
    description: 'Penuh antisipasi: hitung mundur peluncuran, bocoran fitur, daftar tunggu, promo pendaftar awal.',
    keywords: 'coming soon segera hadir launching peluncuran pre order waitlist',
    content: {
      theme: theme({
        primary: '#7c3aed', font: 'Inter', headingFont: 'Sora', radius: 'xl', mode: 'dark', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'gradient', size: 'lg', shadow: true, uppercase: false }, card: 'glass', container: 'narrow', spacing: 'normal', anim: 'zoom', pattern: 'glow',
        colors: { bg: '#0a0a12', surface: '#151526', text: '#f3f2fb', muted: '#a09cba', border: '#26253d', accent: '#22d3ee' },
      }),
      seo: { title: 'Segera Hadir — Nama Produk Anda', description: 'Sesuatu yang baru sedang kami siapkan. Daftar sekarang untuk mendapat kabar pertama dan promo peluncuran.', whatsapp: '' },
      blocks: [
        styled(b('hero', { badge: 'Segera hadir', title: 'Sesuatu yang baru\nsedang kami siapkan.', subtitle: 'Daftar sekarang untuk menjadi yang pertama mencoba — dan dapatkan potongan harga khusus pendaftar awal.', cta: 'Masuk daftar tunggu', ctaLink: '#form', cta2: '', cta2Link: '', layout: 'center', minHeight: 'tall', titleSize: 'lg' }),
          { bg: 'image', bgImage: img('1620121692029-d088224ddc74'), overlay: '40', text: 'light' }),
        b('countdown', { title: 'Peluncuran dalam', text: '', until: inDays(21, '19:00').replace('T', ' '), look: 'boxes', showSeconds: 'yes', card: 'yes', cta: '', link: '' }),
        b('features', { title: 'Bocoran', subtitle: 'Sedikit gambaran tentang apa yang akan datang.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'center', items: [
          { icon: 'sparkles', title: 'Lebih mudah', text: 'Ganti dengan manfaat utama produk Anda.' },
          { icon: 'zap', title: 'Lebih cepat', text: 'Ganti dengan keunggulan kedua.' },
          { icon: 'gift', title: 'Bonus pendaftar awal', text: 'Potongan harga untuk 100 pendaftar pertama.' },
        ] }),
        b('about', { eyebrow: 'Kenapa kami membuatnya', title: 'Berawal dari masalah yang kami alami sendiri', text: 'Ceritakan singkat masalah yang ingin diselesaikan produk Anda dan untuk siapa produk ini dibuat.', bullets: '', image: img('1622737133809-d95047b9e673', 1000), layout: 'split', imageRatio: '1/1', imageStyle: 'rounded', valign: 'center', reverse: 'no', cta: '', ctaLink: '' }),
        b('form', { title: 'Masuk daftar tunggu', text: 'Kami kabari saat peluncuran. Tanpa spam.', layout: 'split', image: img('1618005182384-a83a8bd57fbe', 1000), button: 'Daftarkan saya', success: 'Anda sudah masuk daftar tunggu. Sampai jumpa di hari peluncuran!', afterSubmit: 'message', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Email atau WhatsApp', type: 'text', options: '', required: 'yes', width: 'half' },
        ] }),
        b('faq', { title: 'Pertanyaan', layout: 'single', openFirst: 'no', items: [
          { q: 'Kapan diluncurkan?', a: 'Sesuai hitung mundur di atas. Pendaftar daftar tunggu mendapat kabar lebih dulu.' },
          { q: 'Apakah mendaftar dikenai biaya?', a: 'Tidak. Mendaftar gratis dan tidak mengikat.' },
        ] }),
        foot('Nama Produk Anda', 'Segera hadir.', { layout: 'centered', showWa: 'no', instagram: '@namaproduk' }),
      ],
    },
  },
  // ---------------------------------------------------------------- CV / link-in-bio (baru)
  {
    id: 'cv-linkinbio', category: 'personal', name: 'CV Online & Link-in-Bio',
    description: 'Rapi dan personal: profil, tautan penting, pengalaman, keahlian, karya — cocok untuk bio Instagram & lamaran kerja.',
    keywords: 'cv resume curriculum vitae link in bio linktree profil pribadi personal lamaran kerja',
    content: {
      theme: theme({
        primary: '#0f172a', font: 'Inter', headingFont: 'Manrope', radius: 'xl', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'lg', shadow: false, uppercase: false }, card: 'bordered', container: 'narrow', spacing: 'normal', anim: 'up',
        colors: { bg: '#f8fafc', surface: '#ffffff', text: '#0f172a', muted: '#64748b', border: '#e2e8f0', accent: '#6366f1' },
      }),
      seo: { title: 'Nama Anda — Profil & Portofolio', description: 'Profil singkat, pengalaman, keahlian, dan cara menghubungi saya.', whatsapp: '' },
      blocks: [
        b('about', { eyebrow: 'Halo, saya', title: 'Nama Anda', text: 'Posisi atau profesi Anda · Kota\n\nSatu-dua kalimat tentang apa yang Anda kerjakan dan apa yang sedang Anda cari (proyek, pekerjaan, atau kolaborasi).', bullets: '', image: img('1773332611612-ffdaa753afb1', 800), layout: 'stacked', imageRatio: '1/1', imageStyle: 'circle', valign: 'center', reverse: 'no', cta: 'Hubungi via WhatsApp', ctaLink: 'wa' }),
        b('text', { eyebrow: '', title: '', body: '', cta: 'Lihat portofolio', ctaLink: '#galeri', cta2: 'Lihat pengalaman', cta2Link: '#langkah', align: 'center', size: 'md', width: 'narrow', columns: '1' }),
        styled(b('steps', { title: 'Pengalaman', subtitle: '', layout: 'vertical', marker: 'icon', items: [
          { icon: 'briefcase', title: '2024 – sekarang · Jabatan, Perusahaan', text: 'Tanggung jawab utama dan satu pencapaian yang bisa diukur.' },
          { icon: 'briefcase', title: '2021 – 2024 · Jabatan, Perusahaan', text: 'Tanggung jawab utama dan satu pencapaian yang bisa diukur.' },
          { icon: 'graduationcap', title: '2017 – 2021 · Jurusan, Universitas', text: 'IPK, organisasi, atau prestasi yang relevan.' },
        ] }), { bg: 'muted' }),
        b('features', { title: 'Keahlian', subtitle: '', columns: '2', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'code', title: 'Keahlian utama', text: 'Alat atau teknologi yang Anda kuasai.' },
          { icon: 'chartbar', title: 'Keahlian kedua', text: 'Contoh penerapannya.' },
          { icon: 'users', title: 'Kepemimpinan', text: 'Pengalaman memimpin tim atau proyek.' },
          { icon: 'globe', title: 'Bahasa', text: 'Indonesia, Inggris, Arab, dll.' },
        ] }),
        b('gallery', { title: 'Karya & proyek', columns: '2', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1460925895917-afdab827c52f', 900), caption: 'Nama proyek — peran Anda' }, { image: img('1522071820081-009f0129c71c', 900), caption: 'Nama proyek — peran Anda' },
        ] }),
        styled(b('cta', { title: 'Mari terhubung', text: 'Terbuka untuk peluang kerja, proyek lepas, dan kolaborasi.', cta: 'Kirim pesan WhatsApp', link: 'wa', cta2: 'Kirim email', link2: 'mailto:email@anda.com', tone: 'dark', align: 'center', size: 'md' }), {}),
        foot('Nama Anda', '', { layout: 'centered', instagram: '@namaanda', linkedin: '' }),
      ],
    },
  },
  {
    id: 'kosong', category: 'produk', name: 'Mulai dari kosong', description: 'Halaman kosong — susun sendiri dari pustaka bagian.', keywords: 'kosong blank polos',
    content: {
      theme: theme({ primary: '#2563eb', font: 'Plus Jakarta Sans', headingFont: 'Plus Jakarta Sans', colors: {} }),
      seo: { title: '', description: '', whatsapp: '' },
      blocks: [b('hero'), b('footer')],
    },
  },
]

export const templates: Template[] = [...inviteTemplates, ...bizTemplates, ...lembagaTemplates, ...base.filter((x) => x.id !== 'kosong'), ...enTemplates, ...base.filter((x) => x.id === 'kosong')]
