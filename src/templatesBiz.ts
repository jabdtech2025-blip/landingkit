import { b, foot, img, nav, sample, sampleReviews, styled, theme, type Template } from './templateKit'

/** Template usaha lokal: kuliner, jasa harian, kesehatan, properti, pendidikan, perjalanan, toko */
export const bizTemplates: Template[] = [
  // ---------------------------------------------------------------- Kafe & resto
  {
    id: 'resto-kafe', category: 'bisnis', name: 'Kafe & Restoran',
    description: 'Hangat dan menggugah selera: menu bergambar, suasana, jam buka, reservasi via WhatsApp.',
    keywords: 'kopi coffee shop warung makan resto kuliner',
    content: {
      theme: theme({
        primary: '#9a3412', font: 'DM Sans', headingFont: 'Fraunces', radius: 'lg', scale: 'lg', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'flat', spacing: 'airy', anim: 'up',
        colors: { bg: '#fdf8f3', surface: '#f6ece1', text: '#2b1d14', muted: '#7a6555', border: '#eadccd', accent: '#d97706' },
      }),
      seo: { title: 'Kopi Senja — Kafe & Ruang Kumpul', description: 'Kopi susu gula aren, makanan rumahan, dan sudut nyaman untuk kerja atau kumpul.', whatsapp: '' },
      blocks: [
        nav('Kopi Senja', [{ label: 'Menu', link: '#produk' }, { label: 'Suasana', link: '#galeri' }, { label: 'Lokasi', link: '#kontak' }], 'Reservasi', 'wa', { look: 'transparent' }),
        styled(b('hero', { badge: 'Buka setiap hari · 08.00–22.00', title: 'Secangkir hangat\nuntuk sore yang pelan', subtitle: 'Biji kopi lokal disangrai sendiri, makanan rumahan, dan sudut nyaman untuk kerja atau kumpul keluarga.', cta: 'Lihat menu', ctaLink: '#produk', cta2: 'Reservasi via WhatsApp', cta2Link: 'wa', layout: 'left', minHeight: 'screen', titleSize: 'xl' }),
          { bg: 'image', bgImage: img('1554118811-1e0d58224f24'), overlay: '55', text: 'light' }),
        b('about', { eyebrow: 'Cerita kami', title: 'Dari sangrai kecil di garasi, jadi ruang kumpul kota', text: 'Kami mulai dengan satu mesin sangrai dan keinginan sederhana: menyajikan kopi lokal yang jujur rasanya. Sekarang, Kopi Senja jadi tempat singgah untuk ngobrol, bekerja, atau sekadar menikmati sore.', bullets: 'Biji kopi dari petani lokal\nRoti & kue dipanggang setiap pagi\nWi-Fi kencang dan colokan di setiap meja', image: img('1511537190424-bbbab87ac5eb', 1200), layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'no', cta: '', ctaLink: '' }),
        styled(b('products', { title: 'Menu favorit', subtitle: 'Harga sudah termasuk pajak. Pesan antar tersedia lewat WhatsApp.', button: 'Pesan', columns: '3', mobileColumns: '2', imageRatio: '4/3', align: 'left', buttonStyle: 'outline', buttonIcon: 'yes', items: [
          { image: img('1517701604599-bb29b565090c', 800), badge: 'Terlaris', name: 'Es Kopi Susu Gula Aren', price: 'Rp22.000', oldPrice: '', desc: 'Espresso, susu segar, gula aren cair.', link: '' },
          { image: img('1506372023823-741c83b836fe', 800), badge: '', name: 'Cappuccino', price: 'Rp25.000', oldPrice: '', desc: 'Espresso dan busa susu yang lembut.', link: '' },
          { image: img('1442512595331-e89e73853f31', 800), badge: '', name: 'Kopi Seduh Manual', price: 'Rp28.000', oldPrice: '', desc: 'V60 dari biji single origin pilihan minggu ini.', link: '' },
          { image: img('1603133872878-684f208fb84b', 800), badge: 'Baru', name: 'Nasi Goreng Kampung', price: 'Rp32.000', oldPrice: '', desc: 'Telur mata sapi, kerupuk, dan acar.', link: '' },
          { image: img('1623334044303-241021148842', 800), badge: '', name: 'Croissant Mentega', price: 'Rp24.000', oldPrice: '', desc: 'Dipanggang setiap pagi.', link: '' },
          { image: img('1578985545062-69928b1d9587', 800), badge: '', name: 'Kue Cokelat', price: 'Rp27.000', oldPrice: '', desc: 'Cokelat pekat, disajikan hangat.', link: '' },
        ] }), { bg: 'muted' }),
        b('gallery', { title: 'Suasana', columns: '3', ratio: '4/3', gap: 'sm', zoom: 'yes', items: [
          { image: img('1600093463592-8e36ae95ef56', 900), caption: '' }, { image: img('1532713107108-dfb5d8d2fc42', 900), caption: '' }, { image: img('1521017432531-fbd92d768814', 900), caption: '' },
          { image: img('1542372147193-a7aca54189cd', 900), caption: '' }, { image: img('1442975631115-c4f7b05b8a2c', 900), caption: '' }, { image: img('1495474472287-4d71bcdd2085', 900), caption: '' },
        ] }),
        b('features', { title: 'Cocok untuk', subtitle: '', columns: '4', mobileColumns: '2', iconStyle: 'soft', align: 'center', items: [
          { icon: 'laptop', title: 'Kerja & belajar', text: 'Meja luas, Wi-Fi, dan colokan.' },
          { icon: 'users', title: 'Kumpul keluarga', text: 'Area lesehan dan ruang ramah anak.' },
          { icon: 'calendarcheck', title: 'Acara kecil', text: 'Sewa ruang untuk 10–30 orang.' },
          { icon: 'truck', title: 'Pesan antar', text: 'Antar sekitar kota via WhatsApp.' },
        ] }),
        sampleReviews('Kata pelanggan', [
          { quote: 'Es kopi gula arennya pas, tidak terlalu manis. Tempatnya nyaman buat kerja seharian.', name: 'Dewi', role: 'Pelanggan' },
          { quote: 'Nasi gorengnya mantap, porsinya pas. Pelayanannya ramah.', name: 'Rizal', role: 'Pelanggan' },
          { quote: 'Langganan buat acara arisan, ruangannya bersih dan luas.', name: 'Ibu Ani', role: 'Pelanggan' },
        ]),
        b('contact', { title: 'Lokasi & jam buka', address: 'Jl. Contoh No. 12, Kota Anda', phone: '', email: '', hours: 'Senin–Jumat 08.00–22.00 · Sabtu–Minggu 07.00–23.00', map: 'Kota Anda', cta: 'Reservasi via WhatsApp', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        b('cta', { title: 'Mau pesan untuk acara?', text: 'Paket kopi & snack untuk rapat, arisan, atau pengajian. Hubungi kami untuk penawaran.', cta: 'Tanya paket acara', link: 'wa', cta2: '', link2: '', tone: 'dark', align: 'center', size: 'md' }),
        foot('Kopi Senja', 'Kopi lokal, makanan rumahan, dan sudut nyaman.', { instagram: '@kopisenja' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Salon & barbershop
  {
    id: 'salon-barber', category: 'bisnis', name: 'Barbershop & Salon',
    description: 'Gelap dan maskulin dengan aksen emas: daftar harga, hasil karya, barber, booking via WhatsApp.',
    keywords: 'pangkas rambut cukur potong rambut salon kecantikan',
    content: {
      theme: theme({
        primary: '#c8a165', font: 'Inter', headingFont: 'Bricolage Grotesque', radius: 'md', mode: 'dark', scale: 'lg', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'square', style: 'solid', size: 'md', shadow: false, uppercase: true }, card: 'bordered', spacing: 'normal', anim: 'up',
        colors: { bg: '#0d0d0d', surface: '#171717', text: '#f5f5f4', muted: '#a8a29e', border: '#292524', accent: '#c8a165' },
      }),
      seo: { title: 'Gentleman Cut — Barbershop', description: 'Potong rambut, cukur, dan perawatan pria oleh barber berpengalaman. Booking mudah via WhatsApp.', whatsapp: '' },
      blocks: [
        nav('Gentleman Cut', [{ label: 'Harga', link: '#harga' }, { label: 'Hasil', link: '#galeri' }, { label: 'Barber', link: '#tim' }, { label: 'Lokasi', link: '#kontak' }], 'Booking', 'wa', { look: 'solid' }),
        styled(b('hero', { badge: 'Walk-in & booking', title: 'Rapi itu\nsikap.', subtitle: 'Potongan presisi, alat steril, dan hot towel di setiap layanan. Datang langsung atau booking jam pilihan Anda.', cta: 'Booking sekarang', ctaLink: 'wa', cta2: 'Lihat harga', cta2Link: '#harga', layout: 'left', minHeight: 'screen', titleSize: 'xl', trust: 'Buka setiap hari 10.00–21.00' }),
          { bg: 'image', bgImage: img('1585747860715-2ba37e788b70'), overlay: '60', text: 'light' }),
        b('pricing', { title: 'Layanan & harga', subtitle: 'Semua layanan sudah termasuk cuci dan styling.', badge: 'Paling dipilih', note: 'Pembayaran tunai, transfer, dan QRIS.', items: [
          { name: 'Haircut', price: 'Rp50.000', period: '', features: 'Konsultasi gaya\nPotong & cuci\nStyling pomade', cta: 'Booking', link: 'wa', highlight: 'no' },
          { name: 'Haircut + Shave', price: 'Rp80.000', period: '', features: 'Semua di Haircut\nCukur kumis & jenggot\nHot towel', cta: 'Booking', link: 'wa', highlight: 'yes' },
          { name: 'Gentleman Package', price: 'Rp150.000', period: '', features: 'Haircut + shave\nCreambath\nPijat kepala & bahu', cta: 'Booking', link: 'wa', highlight: 'no' },
        ] }),
        b('gallery', { title: 'Hasil potongan', columns: '3', ratio: '1/1', gap: 'sm', zoom: 'yes', items: [
          { image: img('1503951914875-452162b0f3f1', 900), caption: 'Classic taper' }, { image: img('1647140655214-e4a2d914971f', 900), caption: 'Skin fade' }, { image: img('1630827020718-3433092696e7', 900), caption: 'Textured crop' },
          { image: img('1761931403671-d020a14928d9', 900), caption: 'Scissor cut' }, { image: img('1605497788044-5a32c7078486', 900), caption: 'Blow dry' }, { image: img('1772442088712-df1780cbb709', 900), caption: 'Side part' },
        ] }),
        styled(b('features', { title: 'Kenapa Gentleman Cut', subtitle: '', columns: '4', mobileColumns: '2', iconStyle: 'plain', align: 'left', items: [
          { icon: 'scissors', title: 'Barber berpengalaman', text: 'Terlatih untuk fade, taper, dan potongan klasik.' },
          { icon: 'shield', title: 'Alat steril', text: 'Disterilkan setiap selesai satu pelanggan.' },
          { icon: 'clock', title: 'Tepat waktu', text: 'Booking jam Anda, tanpa antre lama.' },
          { icon: 'coffee', title: 'Santai', text: 'Kopi gratis selama menunggu.' },
        ] }), { bg: 'muted' }),
        b('team', { title: 'Barber kami', subtitle: '', columns: '3', mobileColumns: '1', photoStyle: 'rounded', look: 'plain', items: [
          { image: img('1700760934268-8aa0ef52ce0a', 800), name: 'Rizky', role: 'Head Barber', bio: 'Spesialis fade & potongan klasik.', link: '' },
          { image: img('1580618672591-eb180b1a973f', 800), name: 'Bayu', role: 'Barber', bio: 'Rapi untuk rambut tebal & bergelombang.', link: '' },
          { image: img('1634449571010-02389ed0f9b0', 800), name: 'Sinta', role: 'Hair Stylist', bio: 'Potong & styling untuk pelanggan wanita.', link: '' },
        ] }),
        sampleReviews('Ulasan pelanggan', [
          { quote: 'Fade-nya rapi banget, detail sampai garis leher.', name: 'Andre', role: 'Pelanggan' },
          { quote: 'Booking gampang, datang langsung dilayani.', name: 'Fikri', role: 'Pelanggan' },
          { quote: 'Hot towel-nya bikin rileks. Pasti balik lagi.', name: 'Yoga', role: 'Pelanggan' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Harus booking dulu?', a: 'Tidak wajib. Walk-in diterima, tapi booking memastikan Anda dapat jam yang diinginkan.' },
          { q: 'Berapa lama satu layanan?', a: 'Haircut sekitar 30–40 menit, paket lengkap sekitar 75 menit.' },
          { q: 'Melayani anak-anak?', a: 'Ya, untuk anak usia 4 tahun ke atas.' },
          { q: 'Bisa bayar non-tunai?', a: 'Bisa, lewat transfer bank dan QRIS.' },
        ] }),
        b('contact', { title: 'Lokasi', address: 'Jl. Contoh No. 5, Kota Anda', phone: '', email: '', hours: 'Setiap hari 10.00–21.00', map: 'Kota Anda', cta: 'Booking via WhatsApp', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        foot('Gentleman Cut', 'Barbershop untuk pria yang peduli penampilan.', { instagram: '@gentlemancut' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Klinik
  {
    id: 'klinik', category: 'bisnis', name: 'Klinik & Praktik Dokter',
    description: 'Bersih dan menenangkan: layanan, dokter, jam praktik, cara buat janji, formulir pendaftaran.',
    keywords: 'klinik gigi dokter kesehatan bidan apotek fisioterapi',
    content: {
      theme: theme({
        primary: '#0e7490', font: 'Plus Jakarta Sans', headingFont: 'Plus Jakarta Sans', radius: 'xl', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'shadow', spacing: 'normal', anim: 'up', pattern: 'none',
        colors: { bg: '#ffffff', surface: '#f0f9fb', text: '#0f2a33', muted: '#5b7280', border: '#dcecf0', accent: '#10b981' },
      }),
      seo: { title: 'Klinik Gigi Sehat — Perawatan Gigi Keluarga', description: 'Pemeriksaan, scaling, tambal, dan perawatan gigi anak oleh dokter gigi berpengalaman.', whatsapp: '' },
      blocks: [
        nav('Klinik Gigi Sehat', [{ label: 'Layanan', link: '#fitur' }, { label: 'Dokter', link: '#tim' }, { label: 'Buat janji', link: '#form' }, { label: 'Lokasi', link: '#kontak' }], 'Buat janji', '#form'),
        b('hero', { badge: 'Menerima pasien umum & BPJS*', title: 'Senyum sehat\nuntuk seluruh keluarga', subtitle: 'Perawatan gigi yang lembut dan transparan biayanya — dari pemeriksaan rutin sampai perawatan gigi anak.', cta: 'Buat janji', ctaLink: '#form', cta2: 'Chat admin', cta2Link: 'wa', layout: 'split', image: img('1629909613654-28e377c37b09', 1400), imageRatio: '4/3', imageStyle: 'shadow', titleSize: 'lg', trust: 'Alat steril · Dokter berpengalaman · Ramah anak', ctaNote: '[Sesuaikan: layanan BPJS yang tersedia di klinik Anda]' }),
        b('features', { title: 'Layanan kami', subtitle: 'Konsultasikan dulu — dokter akan menjelaskan pilihan dan perkiraan biaya sebelum tindakan.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'search', title: 'Pemeriksaan & konsultasi', text: 'Cek kondisi gigi dan gusi, termasuk rencana perawatan.' },
          { icon: 'sparkles', title: 'Scaling & pembersihan', text: 'Membersihkan karang gigi untuk gusi yang lebih sehat.' },
          { icon: 'shield', title: 'Tambal gigi', text: 'Tambalan sewarna gigi yang kuat dan rapi.' },
          { icon: 'baby', title: 'Gigi anak', text: 'Pendekatan ramah anak agar tidak takut ke dokter gigi.' },
          { icon: 'smile', title: 'Estetika', text: 'Bleaching dan perbaikan bentuk gigi.' },
          { icon: 'stethoscope', title: 'Cabut gigi', text: 'Termasuk gigi bungsu dengan pemeriksaan rontgen.' },
        ] }),
        styled(b('steps', { title: 'Cara buat janji', subtitle: 'Kurang dari 2 menit.', layout: 'horizontal', marker: 'number', items: [
          { icon: 'pencil', title: 'Isi formulir', text: 'Pilih layanan dan jadwal yang Anda inginkan.' },
          { icon: 'messagecircle', title: 'Konfirmasi admin', text: 'Admin mengonfirmasi jadwal lewat WhatsApp.' },
          { icon: 'calendarcheck', title: 'Datang sesuai jadwal', text: 'Tanpa antre lama. Bawa kartu identitas.' },
        ] }), { bg: 'muted' }),
        b('team', { title: 'Dokter kami', subtitle: '', columns: '3', mobileColumns: '1', photoStyle: 'rounded', look: 'card', items: [
          { image: img('1638202993928-7267aad84c31', 800), name: 'drg. Nama Dokter', role: 'Dokter Gigi Umum', bio: 'Praktik: Senin, Rabu, Jumat · 09.00–15.00', link: '' },
          { image: img('1612349317150-e413f6a5b16d', 800), name: 'drg. Nama Dokter, Sp.KGA', role: 'Dokter Gigi Anak', bio: 'Praktik: Selasa & Kamis · 13.00–20.00', link: '' },
          { image: img('1606811841689-23dfddce3e95', 800), name: 'drg. Nama Dokter', role: 'Dokter Gigi Umum', bio: 'Praktik: Sabtu · 09.00–14.00', link: '' },
        ] }),
        sampleReviews('Kata pasien', [
          { quote: 'Anak saya yang biasanya takut jadi mau periksa lagi. Dokternya sabar sekali.', name: 'Ibu Rina', role: 'Pasien' },
          { quote: 'Penjelasan biayanya jelas sebelum tindakan. Tidak ada biaya kejutan.', name: 'Pak Hendra', role: 'Pasien' },
          { quote: 'Kliniknya bersih, tepat waktu sesuai jadwal.', name: 'Maya', role: 'Pasien' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'single', openFirst: 'yes', items: [
          { q: 'Apakah menerima BPJS?', a: 'Tuliskan di sini apakah klinik melayani BPJS dan untuk tindakan apa saja.' },
          { q: 'Berapa biaya pemeriksaan?', a: 'Tuliskan kisaran biaya konsultasi. Biaya tindakan dijelaskan dokter sebelum dikerjakan.' },
          { q: 'Bisa datang tanpa janji?', a: 'Bisa, namun pasien dengan janji didahulukan. Buat janji agar tidak menunggu lama.' },
        ] }),
        styled(b('form', { title: 'Buat janji temu', text: 'Admin akan mengonfirmasi jadwal Anda lewat WhatsApp pada jam kerja.', layout: 'split', image: img('1631248055158-edec7a3c072b', 1200), button: 'Kirim permintaan', success: 'Terima kasih! Admin akan menghubungi Anda untuk konfirmasi jadwal.', afterSubmit: 'wa', consent: '', note: '', formFields: [
          { label: 'Nama pasien', type: 'text', options: '', required: 'yes', width: 'full' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Tanggal yang diinginkan', type: 'date', options: '', required: 'yes', width: 'half' },
          { label: 'Layanan', type: 'select', options: 'Pemeriksaan & konsultasi\nScaling\nTambal gigi\nGigi anak\nLainnya', required: 'yes', width: 'full' },
          { label: 'Keluhan (opsional)', type: 'textarea', options: '', required: 'no', width: 'full' },
        ] }), { bg: 'muted' }),
        b('contact', { title: 'Lokasi & jam praktik', address: 'Jl. Contoh No. 21, Kota Anda', phone: '', email: '', hours: 'Senin–Sabtu 09.00–20.00 · Minggu tutup', map: 'Kota Anda', cta: 'Chat admin', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        foot('Klinik Gigi Sehat', 'Perawatan gigi keluarga yang lembut dan transparan.', { instagram: '@klinikgigisehat' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Katering
  {
    id: 'katering', category: 'bisnis', name: 'Katering & Nasi Kotak',
    description: 'Segar dan menggugah: paket menu bergambar, harga per porsi, cara pesan, formulir pesanan ke WhatsApp.',
    keywords: 'catering nasi box tumpeng prasmanan makanan acara rantangan',
    content: {
      theme: theme({
        primary: '#15803d', font: 'DM Sans', headingFont: 'Outfit', radius: 'xl', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'shadow', spacing: 'normal', anim: 'up',
        colors: { bg: '#fbfdf8', surface: '#eef6e8', text: '#1a2e1c', muted: '#5f7361', border: '#dde9d6', accent: '#f59e0b' },
      }),
      seo: { title: 'Dapur Bunda — Katering Rumahan & Nasi Kotak', description: 'Nasi kotak, prasmanan, dan tumpeng untuk acara kantor, pengajian, dan keluarga. Pesan via WhatsApp.', whatsapp: '' },
      blocks: [
        nav('Dapur Bunda', [{ label: 'Paket', link: '#produk' }, { label: 'Cara pesan', link: '#langkah' }, { label: 'FAQ', link: '#faq' }], 'Pesan sekarang', '#form'),
        b('hero', { badge: 'Masakan rumahan · Halal', title: 'Katering rumahan\nuntuk setiap acara', subtitle: 'Nasi kotak, prasmanan, dan tumpeng dengan rasa masakan ibu. Dimasak di hari yang sama, diantar tepat waktu.', cta: 'Lihat paket', ctaLink: '#produk', cta2: 'Tanya via WhatsApp', cta2Link: 'wa', layout: 'split', image: img('1539755530862-00f623c00f52', 1400), imageRatio: '4/3', imageStyle: 'shadow', titleSize: 'lg', trust: 'Minimal pesan 20 porsi · Gratis antar dalam kota*' }),
        b('features', { title: 'Kenapa pesan di Dapur Bunda', subtitle: '', columns: '4', mobileColumns: '2', iconStyle: 'soft', align: 'center', items: [
          { icon: 'leaf', title: 'Bahan segar', text: 'Belanja pagi, masak hari itu juga.' },
          { icon: 'badgecheck', title: 'Halal', text: 'Bahan dan proses terjaga.' },
          { icon: 'clock', title: 'Tepat waktu', text: 'Tiba sebelum acara dimulai.' },
          { icon: 'utensils', title: 'Menu fleksibel', text: 'Bisa tukar lauk sesuai selera.' },
        ] }),
        styled(b('products', { title: 'Paket populer', subtitle: 'Harga per porsi. Bisa disesuaikan dengan anggaran acara Anda.', button: 'Pesan paket ini', columns: '3', mobileColumns: '1', imageRatio: '4/3', align: 'left', buttonStyle: 'solid', buttonIcon: 'yes', items: [
          { image: img('1609570324378-ec0c4c9b6ba8', 900), badge: 'Hemat', name: 'Nasi Kotak Ekonomis', price: 'Rp20.000', oldPrice: '', desc: 'Nasi, ayam goreng, sayur, sambal, kerupuk.', link: '' },
          { image: img('1680674774705-90b4904b3a7f', 900), badge: 'Terlaris', name: 'Nasi Kotak Spesial', price: 'Rp30.000', oldPrice: '', desc: 'Nasi, ayam bakar/rendang, 2 lauk, buah, air mineral.', link: '' },
          { image: img('1763647818427-326fa8e6699f', 900), badge: '', name: 'Prasmanan', price: 'Rp45.000', oldPrice: '', desc: 'Min. 100 porsi, 6 menu + pondokan, termasuk alat saji.', link: '' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'Cara pesan', subtitle: 'Pesan paling lambat H-2 untuk nasi kotak, H-7 untuk prasmanan.', layout: 'horizontal', marker: 'number', items: [
          { icon: 'clipboardcheck', title: 'Pilih paket', text: 'Tentukan paket, jumlah porsi, dan tanggal acara.' },
          { icon: 'messagecircle', title: 'Konfirmasi', text: 'Kami kirim rincian menu dan total biaya.' },
          { icon: 'wallet', title: 'Bayar DP 50%', text: 'Pelunasan saat pesanan diantar.' },
          { icon: 'truck', title: 'Diantar', text: 'Pesanan tiba tepat waktu di lokasi acara.' },
        ] }),
        b('gallery', { title: 'Dari dapur kami', columns: '4', mobileColumns: '2', ratio: '1/1', gap: 'sm', zoom: 'yes', items: [
          { image: img('1696385793103-71f51f6fd3b7', 800), caption: '' }, { image: img('1742808838159-1848c1a36209', 800), caption: '' },
          { image: img('1647093953000-9065ed6f85ef', 800), caption: '' }, { image: img('1770911066371-4dd324261acf', 800), caption: '' },
        ] }),
        sampleReviews('Dipercaya pelanggan', [
          { quote: 'Pesan 150 nasi kotak untuk rapat kantor, datang tepat waktu dan rasanya enak.', name: 'Bu Lina', role: 'Staf HRD' },
          { quote: 'Prasmanan untuk walimah anak kami, tamu banyak yang tanya nama kateringnya.', name: 'Pak Arif', role: 'Pelanggan' },
          { quote: 'Rendangnya juara! Langganan tiap pengajian bulanan.', name: 'Ibu Siti', role: 'Pelanggan' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Minimal pesan berapa porsi?', a: 'Nasi kotak minimal 20 porsi, prasmanan minimal 100 porsi.' },
          { q: 'Ada biaya antar?', a: 'Gratis untuk dalam kota. Luar kota dihitung sesuai jarak.' },
          { q: 'Bisa request menu?', a: 'Bisa. Kami sesuaikan lauk dan tingkat pedas sesuai permintaan.' },
          { q: 'Bagaimana pembayarannya?', a: 'DP 50% saat konfirmasi, pelunasan saat pesanan diterima.' },
        ] }),
        styled(b('form', { title: 'Formulir pesanan', text: 'Isi formulir, lalu pesanan Anda terkirim ke WhatsApp kami.', layout: 'card', button: 'Kirim pesanan', success: 'Terima kasih! Kami segera menghubungi Anda.', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Paket', type: 'select', options: 'Nasi Kotak Ekonomis\nNasi Kotak Spesial\nPrasmanan\nTumpeng\nLainnya', required: 'yes', width: 'half' },
          { label: 'Jumlah porsi', type: 'number', options: '', required: 'yes', width: 'half' },
          { label: 'Tanggal acara', type: 'date', options: '', required: 'yes', width: 'half' },
          { label: 'Alamat antar', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Catatan', type: 'textarea', options: '', required: 'no', width: 'full' },
        ] }), { bg: 'muted' }),
        foot('Dapur Bunda', 'Katering rumahan untuk acara keluarga, kantor, dan pengajian.', { instagram: '@dapurbunda' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Properti
  {
    id: 'properti', category: 'bisnis', name: 'Properti & Perumahan',
    description: 'Mewah dan meyakinkan: tipe unit bergambar, keunggulan lokasi, galeri, simulasi, jadwal survei.',
    keywords: 'rumah perumahan developer kpr kavling apartemen agen properti',
    content: {
      theme: theme({
        primary: '#1e3a5f', font: 'Manrope', headingFont: 'Playfair Display', radius: 'sm', scale: 'lg', headingWeight: '600', headingTracking: 'normal',
        button: { shape: 'square', style: 'solid', size: 'lg', shadow: false, uppercase: false }, card: 'bordered', container: 'wide', spacing: 'airy', anim: 'fade',
        colors: { bg: '#ffffff', surface: '#f4f6f8', text: '#14202e', muted: '#5f6b78', border: '#e2e7ec', accent: '#b8955b' },
      }),
      seo: { title: 'Griya Asri Residence — Rumah Modern Siap Huni', description: 'Rumah modern 2 lantai di lokasi strategis. Bisa KPR, DP ringan. Jadwalkan survei sekarang.', whatsapp: '' },
      blocks: [
        nav('Griya Asri Residence', [{ label: 'Tipe unit', link: '#produk' }, { label: 'Galeri', link: '#galeri' }, { label: 'Lokasi', link: '#kontak' }, { label: 'FAQ', link: '#faq' }], 'Jadwalkan survei', '#form', { look: 'transparent' }),
        styled(b('hero', { badge: 'Unit terbatas · Siap huni', title: 'Rumah modern\ndi tengah ketenangan', subtitle: 'Hunian 2 lantai dengan taman pribadi, 10 menit dari pusat kota. Bisa KPR dengan DP ringan.', cta: 'Jadwalkan survei', ctaLink: '#form', cta2: 'Lihat tipe unit', cta2Link: '#produk', layout: 'left', minHeight: 'screen', titleSize: 'xl' }),
          { bg: 'image', bgImage: img('1600596542815-ffad4c1539a9'), overlay: '45', text: 'light' }),
        b('features', { title: 'Keunggulan kawasan', subtitle: 'Dirancang untuk keluarga yang menginginkan kenyamanan jangka panjang.', columns: '4', mobileColumns: '2', iconStyle: 'plain', align: 'left', items: [
          { icon: 'mappin', title: 'Lokasi strategis', text: '10 menit ke pusat kota, sekolah, dan rumah sakit.' },
          { icon: 'shield', title: 'Keamanan 24 jam', text: 'One gate system dan CCTV.' },
          { icon: 'trees', title: 'Ruang hijau', text: 'Taman bermain dan jalur jogging.' },
          { icon: 'key', title: 'Legalitas jelas', text: 'SHM, IMB/PBG lengkap.' },
        ] }),
        styled(b('products', { title: 'Pilihan tipe unit', subtitle: 'Harga dapat berubah sewaktu-waktu. Hubungi kami untuk harga dan promo terbaru.', button: 'Tanya unit ini', columns: '3', mobileColumns: '1', imageRatio: '4/3', align: 'left', buttonStyle: 'outline', buttonIcon: 'no', items: [
          { image: img('1600585154340-be6161a56a0c', 1000), badge: 'Tersisa sedikit', name: 'Tipe 45/90', price: 'Mulai Rp650 jt', oldPrice: '', desc: '2 kamar tidur · 1 kamar mandi · carport.', link: '' },
          { image: img('1613490493576-7fde63acd811', 1000), badge: 'Favorit keluarga', name: 'Tipe 70/120', price: 'Mulai Rp950 jt', oldPrice: '', desc: '3 kamar tidur · 2 kamar mandi · taman belakang.', link: '' },
          { image: img('1568605114967-8130f3a36994', 1000), badge: '', name: 'Tipe 110/150', price: 'Mulai Rp1,4 M', oldPrice: '', desc: '4 kamar tidur · 3 kamar mandi · balkon.', link: '' },
        ] }), { bg: 'muted' }),
        b('gallery', { title: 'Galeri', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1560448204-e02f11c3d0e2', 1000), caption: 'Ruang keluarga' }, { image: img('1616594039964-ae9021a400a0', 1000), caption: 'Kamar utama' }, { image: img('1586023492125-27b2c045efd7', 1000), caption: 'Interior minimalis' },
          { image: img('1772797583328-f83bc3f94f80', 1000), caption: 'Ruang tamu' }, { image: img('1631679706909-1844bbd07221', 1000), caption: 'Ruang santai' }, { image: img('1721815693498-cc28507c0ba2', 1000), caption: 'Tampak depan' },
        ] }),
        styled(b('compare', { title: 'Perbandingan tipe', subtitle: '', col1: 'Tipe 45', col2: 'Tipe 70', col3: 'Tipe 110', highlight: '2', items: [
          { label: 'Luas tanah', v1: '90 m²', v2: '120 m²', v3: '150 m²' },
          { label: 'Kamar tidur', v1: '2', v2: '3', v3: '4' },
          { label: 'Kamar mandi', v1: '1', v2: '2', v3: '3' },
          { label: 'Carport', v1: '1 mobil', v2: '1 mobil', v3: '2 mobil' },
          { label: 'Taman belakang', v1: 'tidak', v2: 'ya', v3: 'ya' },
        ], note: 'Spesifikasi lengkap dapat diminta melalui WhatsApp.' }), { bg: 'muted' }),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Bisa KPR?', a: 'Bisa, bekerja sama dengan beberapa bank. Tim kami membantu pengajuan hingga akad.' },
          { q: 'Berapa DP minimal?', a: 'Tuliskan ketentuan DP dan promo yang berlaku.' },
          { q: 'Bagaimana status sertifikat?', a: 'Tuliskan status legalitas (SHM/HGB, IMB/PBG).' },
          { q: 'Kapan unit bisa dihuni?', a: 'Tuliskan jadwal serah terima kunci.' },
        ] }),
        styled(b('form', { title: 'Jadwalkan survei lokasi', text: 'Tim marketing akan menghubungi Anda untuk mengatur waktu kunjungan.', layout: 'split', image: img('1600585154340-be6161a56a0c', 1200), button: 'Jadwalkan', success: 'Terima kasih! Tim kami segera menghubungi Anda.', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'full' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Tanggal survei', type: 'date', options: '', required: 'no', width: 'half' },
          { label: 'Tipe yang diminati', type: 'select', options: 'Tipe 45\nTipe 70\nTipe 110\nBelum tahu', required: 'no', width: 'full' },
        ] }), { bg: 'dark' }),
        b('contact', { title: 'Kantor pemasaran', address: 'Jl. Contoh Raya No. 1, Kota Anda', phone: '', email: '', hours: 'Setiap hari 09.00–17.00', map: 'Kota Anda', cta: 'Chat marketing', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        foot('Griya Asri Residence', 'Hunian modern yang tenang untuk keluarga Anda.', { instagram: '@griyaasri' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Kursus & bimbel
  {
    id: 'kursus-bimbel', category: 'bisnis', name: 'Kursus & Bimbel',
    description: 'Cerah dan memotivasi: program belajar, biaya, pengajar, alur pendaftaran, formulir daftar.',
    keywords: 'les privat bimbingan belajar kursus bahasa inggris coding sekolah',
    content: {
      theme: theme({
        primary: '#6d28d9', font: 'Lexend', headingFont: 'Lexend', radius: 'xl', scale: 'md', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'shadow', spacing: 'normal', anim: 'up', pattern: 'dots',
        colors: { bg: '#fcfbff', surface: '#f3efff', text: '#1e1538', muted: '#6b6287', border: '#e6e0f7', accent: '#f59e0b' },
      }),
      seo: { title: 'Bimbel Cerdas — Les SD, SMP, SMA', description: 'Kelas kecil, pengajar berpengalaman, laporan perkembangan rutin. Daftar kelas uji coba gratis.', whatsapp: '' },
      blocks: [
        nav('Bimbel Cerdas', [{ label: 'Program', link: '#fitur' }, { label: 'Biaya', link: '#harga' }, { label: 'Pengajar', link: '#tim' }, { label: 'FAQ', link: '#faq' }], 'Daftar', '#form'),
        b('hero', { badge: 'Pendaftaran semester baru dibuka', title: 'Belajar lebih paham,\nbukan sekadar hafal', subtitle: 'Kelas kecil maksimal 8 siswa, pengajar sabar, dan laporan perkembangan untuk orang tua setiap bulan.', cta: 'Daftar kelas uji coba', ctaLink: '#form', cta2: 'Lihat program', cta2Link: '#fitur', layout: 'split', image: img('1509062522246-3755977927d7', 1400), imageRatio: '4/3', imageStyle: 'shadow', titleSize: 'lg', trust: 'Kelas uji coba pertama gratis' }),
        b('features', { title: 'Program belajar', subtitle: 'Pilih sesuai jenjang dan kebutuhan anak.', columns: '3', mobileColumns: '1', iconStyle: 'solid', align: 'left', items: [
          { icon: 'pencil', title: 'Calistung & SD', text: 'Membaca, menulis, berhitung, dan pendampingan PR.' },
          { icon: 'bookopen', title: 'SMP', text: 'Matematika, IPA, dan Bahasa Inggris sesuai kurikulum.' },
          { icon: 'graduationcap', title: 'SMA & persiapan kampus', text: 'Pendalaman materi dan latihan soal tes masuk PTN.' },
        ] }),
        styled(b('pricing', { title: 'Biaya per bulan', subtitle: '8 pertemuan per bulan, 90 menit per pertemuan.', badge: 'Paling diminati', note: 'Biaya pendaftaran sekali bayar. Diskon saudara kandung tersedia.', items: [
          { name: 'SD', price: 'Rp300.000', period: '/bulan', features: '8 pertemuan\nMaks. 8 siswa per kelas\nLaporan bulanan', cta: 'Daftar', link: '#form', highlight: 'no' },
          { name: 'SMP', price: 'Rp400.000', period: '/bulan', features: '8 pertemuan\nTry out bulanan\nKonsultasi PR via WA', cta: 'Daftar', link: '#form', highlight: 'yes' },
          { name: 'SMA', price: 'Rp500.000', period: '/bulan', features: '8 pertemuan\nBank soal tes masuk\nKonseling jurusan', cta: 'Daftar', link: '#form', highlight: 'no' },
        ] }), { bg: 'muted' }),
        b('team', { title: 'Pengajar kami', subtitle: 'Berpengalaman dan terbiasa mengajar dengan sabar.', columns: '3', mobileColumns: '1', photoStyle: 'circle', look: 'card', items: [
          { image: img('1577896851231-70ef18881754', 800), name: 'Nama Pengajar', role: 'Matematika', bio: 'Tuliskan latar pendidikan dan pengalaman mengajar.', link: '' },
          { image: img('1758270703928-6a8597669abc', 800), name: 'Nama Pengajar', role: 'Bahasa Inggris', bio: 'Tuliskan latar pendidikan dan pengalaman mengajar.', link: '' },
          { image: img('1758270704262-ecc82b23dc37', 800), name: 'Nama Pengajar', role: 'IPA', bio: 'Tuliskan latar pendidikan dan pengalaman mengajar.', link: '' },
        ] }),
        styled(b('steps', { title: 'Cara mendaftar', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'pencil', title: 'Isi formulir', text: 'Data siswa dan jenjang kelas.' },
          { icon: 'calendarcheck', title: 'Kelas uji coba', text: 'Gratis, untuk melihat cara belajar kami.' },
          { icon: 'clipboardcheck', title: 'Tes penempatan', text: 'Agar anak masuk kelas yang sesuai.' },
          { icon: 'rocket', title: 'Mulai belajar', text: 'Jadwal tetap setiap pekan.' },
        ] }), { bg: 'muted' }),
        sample(b('stats', { title: 'Hasil siswa kami', subtitle: '', look: 'cards', columns: '4', valueSize: 'lg', items: [
          { value: '— siswa', label: 'aktif (isi angka asli)' }, { value: '—%', label: 'nilai naik (isi data asli)' }, { value: '— tahun', label: 'berpengalaman' }, { value: '8', label: 'siswa per kelas' },
        ] })),
        sampleReviews('Kata orang tua', [
          { quote: 'Nilai matematika anak saya naik setelah 3 bulan. Laporan bulanannya sangat membantu.', name: 'Ibu Dian', role: 'Orang tua siswa SMP' },
          { quote: 'Pengajarnya sabar, anak jadi semangat belajar.', name: 'Pak Yusuf', role: 'Orang tua siswa SD' },
          { quote: 'Persiapan tes masuk kampusnya terarah.', name: 'Nadia', role: 'Siswa SMA' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'single', openFirst: 'no', items: [
          { q: 'Bagaimana jika anak tidak cocok?', a: 'Kelas uji coba pertama gratis, jadi Anda bisa menilai dulu sebelum mendaftar.' },
          { q: 'Apakah ada kelas online?', a: 'Tuliskan apakah tersedia kelas online dan jadwalnya.' },
          { q: 'Bisa ganti jadwal?', a: 'Bisa, dengan pemberitahuan paling lambat H-1.' },
        ] }),
        b('form', { title: 'Daftar kelas uji coba', text: 'Gratis untuk pertemuan pertama. Kami hubungi untuk mengatur jadwal.', layout: 'card', button: 'Daftar sekarang', success: 'Terima kasih! Kami segera menghubungi Anda.', afterSubmit: 'wa', formFields: [
          { label: 'Nama siswa', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Kelas', type: 'select', options: 'TK/Calistung\nSD\nSMP\nSMA', required: 'yes', width: 'half' },
          { label: 'Nama orang tua', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
        ] }),
        foot('Bimbel Cerdas', 'Belajar lebih paham bersama pengajar yang sabar.', { instagram: '@bimbelcerdas' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Umrah & haji
  {
    id: 'travel-umrah', category: 'bisnis', name: 'Travel Umrah & Haji',
    description: 'Teduh dan terpercaya: slider promo, paket dengan tipe kamar & total otomatis, pendaftaran online bertahap dengan unggah dokumen.',
    keywords: 'umroh haji plus travel religi ziarah ppiu',
    content: {
      theme: theme({
        primary: '#065f46', font: 'Manrope', headingFont: 'Lora', radius: 'lg', scale: 'lg', headingWeight: '700', headingTracking: 'normal',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'bordered', spacing: 'airy', anim: 'fade',
        colors: { bg: '#fffdf8', surface: '#f3efe3', text: '#1c2a24', muted: '#66736b', border: '#e7e0cf', accent: '#b8862b' },
      }),
      seo: { title: 'Baitul Safar — Umrah & Haji Plus', description: 'Paket umrah dengan pembimbing berpengalaman, hotel dekat Masjidil Haram, dan pendampingan sejak manasik.', whatsapp: '' },
      blocks: [
        nav('Baitul Safar', [{ label: 'Paket', link: '#harga' }, { label: 'Fasilitas', link: '#fitur' }, { label: 'Daftar', link: '#form' }, { label: 'FAQ', link: '#faq' }], 'Konsultasi', 'wa', { look: 'transparent' }),
        styled(b('hero', { badge: 'Keberangkatan rutin setiap bulan', title: 'Beribadah dengan tenang,\nkami yang mengurus sisanya', subtitle: 'Pembimbing berpengalaman, hotel dekat Masjidil Haram, dan pendampingan sejak manasik hingga kembali ke tanah air.', cta: 'Lihat paket', ctaLink: '#harga', cta2: 'Konsultasi gratis', cta2Link: 'wa', layout: 'center', minHeight: 'screen', titleSize: 'lg', trust: 'Nomor izin PPIU: [isi nomor izin resmi Kemenag]' }),
          { bg: 'image', bgImage: img('1591604129939-f1efa4d9f7fa'), overlay: '55', text: 'light' }),
        b('slider', { title: '', ratio: '21/9', mobileRatio: '4/3', perView: '1', autoplay: '5', arrows: 'yes', dots: 'yes', textPos: 'bottom', items: [
          { image: img('1584551246679-0daf3d275d0f', 1600), title: 'Promo early bird Umrah Plus Thaif', text: 'Daftar sebelum akhir bulan, hemat hingga Rp1,5 juta per jamaah.', button: 'Lihat paket', link: '#harga' },
          { image: img('1780265861345-a787b955b505', 1600), title: 'Umrah Ramadhan — itikaf di Masjidil Haram', text: 'Kuota kursi terbatas setiap tahun.', button: 'Tanya kuota', link: 'wa' },
          { image: img('1564769625905-50e93615e769', 1600), title: 'Tabungan umrah mulai Rp500 ribu/bulan', text: 'Berangkat sesuai target, tanpa bunga.', button: 'Konsultasi', link: 'wa' },
        ] }),
        sample(styled(b('stats', { title: '', subtitle: '', look: 'plain', columns: '4', valueSize: 'lg', countUp: 'yes', items: [
          { value: '12.000+', label: 'Jamaah diberangkatkan' }, { value: '15', label: 'Tahun pengalaman' }, { value: '98%', label: 'Jamaah puas' }, { value: '40', label: 'Pembimbing ibadah' },
        ] }), { padding: 'sm' })),
        b('features', { title: 'Fasilitas setiap paket', subtitle: '', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'plane', title: 'Tiket pesawat PP', text: 'Penerbangan langsung atau satu kali transit.' },
          { icon: 'hotel', title: 'Hotel dekat masjid', text: 'Jarak hotel tercantum jelas di setiap paket.' },
          { icon: 'users', title: 'Pembimbing ibadah', text: 'Muthawwif dan tour leader berpengalaman.' },
          { icon: 'bookopen', title: 'Manasik', text: 'Bimbingan manasik sebelum berangkat.' },
          { icon: 'utensils', title: 'Makan 3x sehari', text: 'Menu Indonesia selama di Tanah Suci.' },
          { icon: 'shield', title: 'Asuransi & visa', text: 'Diurus sepenuhnya oleh tim kami.' },
        ] }),
        styled(b('products', { title: 'Paket & jadwal keberangkatan', subtitle: 'Harga per orang. Pilih tipe kamar dan jumlah jamaah — total dihitung otomatis.', button: 'Pesan kursi', columns: '3', mobileColumns: '1', imageRatio: '4/3', align: 'left', buttonStyle: 'solid', buttonIcon: 'yes',
          quantity: 'yes', filter: 'yes', search: 'no', items: [
          { image: img('1564769625905-50e93615e769', 900), badge: 'Sisa kursi terbatas', name: 'Umrah Reguler 9 hari · Berangkat Februari', price: 'Rp29,9 jt', oldPrice: '', category: 'Umrah', desc: 'Hotel bintang 3 (±500 m dari masjid) · Ziarah Makkah & Madinah · Manasik 2x.', variants: 'Quad (ber-4) | Rp29,9 jt\nTriple (ber-3) | Rp31,5 jt\nDouble (ber-2) | Rp33,9 jt', link: '' },
          { image: img('1584551246679-0daf3d275d0f', 900), badge: 'Paling diminati', name: 'Umrah Plus Thaif 12 hari · Berangkat Maret', price: 'Rp36,5 jt', oldPrice: '', category: 'Umrah', desc: 'Hotel bintang 4 (±200 m dari masjid) · City tour Thaif · Penerbangan langsung.', variants: 'Quad (ber-4) | Rp36,5 jt\nTriple (ber-3) | Rp38,2 jt\nDouble (ber-2) | Rp40,9 jt', link: '' },
          { image: img('1780265861345-a787b955b505', 900), badge: 'Ramadhan', name: 'Umrah Ramadhan 15 hari · Itikaf 10 malam terakhir', price: 'Rp42 jt', oldPrice: '', category: 'Umrah', desc: 'Hotel bintang 4 · Buka puasa & sahur di hotel · Pembimbing khusus itikaf.', variants: 'Quad (ber-4) | Rp42 jt\nTriple (ber-3) | Rp44 jt\nDouble (ber-2) | Rp47,5 jt', link: '' },
          { image: img('1591604129939-f1efa4d9f7fa', 900), badge: '', name: 'Haji Plus (Haji Khusus) · Estimasi tunggu 5–7 tahun', price: 'USD 13.500', oldPrice: '', category: 'Haji', desc: 'Kuota resmi haji khusus · Maktab dekat Jamarat · Bimbingan manasik berkala.', variants: '', link: '' },
        ] }), { bg: 'muted', anchor: 'harga' }),
        b('steps', { title: 'Alur pendaftaran', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'messagecircle', title: 'Konsultasi', text: 'Pilih paket dan jadwal keberangkatan.' },
          { icon: 'filetext', title: 'Lengkapi dokumen', text: 'Paspor, KTP, KK, dan foto.' },
          { icon: 'wallet', title: 'Pembayaran', text: 'DP untuk mengunci kursi, pelunasan H-30.' },
          { icon: 'bookopen', title: 'Manasik', text: 'Bimbingan sebelum keberangkatan.' },
        ] }),
        b('gallery', { title: 'Perjalanan jamaah', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1564769625905-50e93615e769', 1000), caption: 'Masjidil Haram' }, { image: img('1584551246679-0daf3d275d0f', 1000), caption: 'Masjid Nabawi' }, { image: img('1780265861345-a787b955b505', 1000), caption: 'Suasana malam di Makkah' },
        ] }),
        sampleReviews('Kata jamaah', [
          { quote: 'Pembimbingnya sabar, orang tua kami merasa sangat terbantu.', name: 'Keluarga Bapak Hadi', role: 'Jamaah umrah' },
          { quote: 'Hotel benar-benar dekat seperti yang dijanjikan.', name: 'Ibu Hj. Ratna', role: 'Jamaah umrah' },
          { quote: 'Manasiknya lengkap, kami berangkat dengan percaya diri.', name: 'Pak Imam', role: 'Jamaah umrah' },
        ]),
        styled(b('form', { title: 'Daftar online', text: 'Isi data calon jamaah. Tim kami menghubungi Anda untuk konfirmasi kursi dan pembayaran.', layout: 'card', image: '', firstStep: 'Data calon jamaah', nextButton: 'Lanjut', button: 'Kirim pendaftaran',
          consent: 'Saya setuju dihubungi melalui WhatsApp untuk proses pendaftaran.', note: 'Data Anda hanya dipakai untuk keperluan pendaftaran.', success: 'Pendaftaran terkirim. Kami hubungi Anda maksimal 1×24 jam kerja.', afterSubmit: 'message', redirect: '',
          formFields: [
            { label: 'Nama lengkap (sesuai paspor)', type: 'text', options: '', required: 'yes', width: 'full' },
            { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
            { label: 'Kota asal', type: 'text', options: '', required: 'yes', width: 'half' },
            { label: 'Paket & keberangkatan', type: 'step', options: '', required: 'no', width: 'full' },
            { label: 'Paket', type: 'select', options: 'Umrah Reguler 9 hari, Umrah Plus Thaif 12 hari, Umrah Ramadhan 15 hari, Haji Plus', required: 'yes', width: 'full' },
            { label: 'Tipe kamar', type: 'radio', options: 'Quad, Triple, Double', required: 'yes', width: 'full' },
            { label: 'Jumlah jamaah', type: 'number', options: '', required: 'yes', width: 'half' },
            { label: 'Sudah punya paspor?', type: 'radio', options: 'Sudah, Belum', required: 'yes', width: 'half' },
            { label: 'Dokumen', type: 'step', options: '', required: 'no', width: 'full' },
            { label: 'Foto paspor atau KTP', type: 'file', options: 'foto', required: 'no', width: 'full' },
            { label: 'Catatan (kebutuhan khusus, kursi roda, dll.)', type: 'textarea', options: '', required: 'no', width: 'full' },
          ] }), { anchor: 'form' }),
        b('faq', { title: 'Pertanyaan umum', layout: 'single', openFirst: 'yes', items: [
          { q: 'Apakah travel ini berizin resmi?', a: 'Ya. Cantumkan nomor izin PPIU dari Kementerian Agama dan ajak jamaah memeriksanya di situs resmi Kemenag.' },
          { q: 'Bisa mencicil?', a: 'Tuliskan skema pembayaran atau tabungan umrah yang tersedia.' },
          { q: 'Bagaimana jika belum punya paspor?', a: 'Tim kami membantu proses pembuatan paspor.' },
          { q: 'Apa yang terjadi jika jadwal berubah?', a: 'Tuliskan kebijakan perubahan jadwal dan pengembalian dana.' },
        ] }),
        styled(b('cta', { title: 'Niatkan sekarang, kami bantu langkahnya', text: 'Konsultasikan paket dan jadwal yang paling cocok untuk Anda dan keluarga.', cta: 'Konsultasi via WhatsApp', link: 'wa', cta2: '', link2: '', tone: 'primary', align: 'center', size: 'lg' }), {}),
        b('contact', { title: 'Kantor kami', address: 'Jl. Contoh No. 8, Kota Anda', phone: '', email: '', hours: 'Senin–Sabtu 08.00–16.00', map: 'Kota Anda', cta: 'Konsultasi', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        foot('Baitul Safar', 'Perjalanan ibadah yang tenang dan amanah.', { instagram: '@baitulsafar' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Toko fashion
  {
    id: 'toko', category: 'bisnis', name: 'Toko Fashion & Hijab',
    description: 'Lembut dan modern: katalog produk bergambar, keranjang ke WhatsApp, keunggulan, lookbook.',
    keywords: 'toko online baju gamis hijab busana muslim butik olshop',
    content: {
      theme: theme({
        primary: '#9d174d', font: 'DM Sans', headingFont: 'DM Serif Display', radius: 'md', scale: 'lg', headingWeight: '600', headingTracking: 'normal',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'flat', spacing: 'airy', anim: 'up',
        colors: { bg: '#fffafb', surface: '#fbeff3', text: '#2a1520', muted: '#7d6370', border: '#f1dde5', accent: '#c2410c' },
      }),
      seo: { title: 'Nur Hijab — Busana Muslim Sehari-hari', description: 'Gamis, hijab, dan outer berbahan adem. Gratis ongkir untuk pembelian tertentu. Pesan via WhatsApp.', whatsapp: '' },
      blocks: [
        nav('Nur Hijab', [{ label: 'Koleksi', link: '#produk' }, { label: 'Lookbook', link: '#galeri' }, { label: 'FAQ', link: '#faq' }], 'Chat admin', 'wa', { announce: 'Gratis ongkir minimal belanja Rp300.000 · Bisa COD', announceStyle: 'primary', announceClose: 'yes' }),
        b('hero', { badge: 'Koleksi terbaru', title: 'Anggun setiap hari,\nnyaman sepanjang hari', subtitle: 'Gamis, hijab, dan outer berbahan adem yang jatuh dengan rapi. Dijahit dengan rapi, dikirim cepat.', cta: 'Belanja koleksi', ctaLink: '#produk', cta2: 'Tanya ukuran', cta2Link: 'wa', layout: 'split-reverse', image: img('1693985007521-e08e64770947', 1200), imageRatio: '3/4', imageStyle: 'plain', titleSize: 'lg' }),
        styled(b('features', { title: '', subtitle: '', columns: '4', mobileColumns: '2', iconStyle: 'plain', align: 'center', items: [
          { icon: 'truck', title: 'Gratis ongkir', text: 'Min. belanja Rp300.000' },
          { icon: 'wallet', title: 'Bisa COD', text: 'Bayar di tempat' },
          { icon: 'recycle', title: 'Tukar ukuran', text: 'Maks. 7 hari' },
          { icon: 'shirt', title: 'Bahan adem', text: 'Tidak menerawang' },
        ] }), { bg: 'muted', padding: 'sm' }),
        b('products', { title: 'Koleksi pilihan', subtitle: 'Klik "Pesan" untuk memesan langsung via WhatsApp.', button: 'Pesan', columns: '4', mobileColumns: '2', imageRatio: '3/4', align: 'left', buttonStyle: 'outline', buttonIcon: 'yes', items: [
          { image: img('1657092358800-5fb01872c3f0', 800), badge: 'Best seller', name: 'Gamis Aisyah', price: 'Rp189.000', oldPrice: 'Rp229.000', desc: 'Katun rayon, busui friendly.', link: '' },
          { image: img('1760462800673-683821966fbf', 800), badge: '', name: 'Hijab Voal Premium', price: 'Rp59.000', oldPrice: '', desc: 'Tegak di dahi, mudah dibentuk.', link: '' },
          { image: img('1515886657613-9f3515b0c78f', 800), badge: 'Baru', name: 'Outer Linen', price: 'Rp149.000', oldPrice: '', desc: 'Ringan untuk dipakai harian.', link: '' },
          { image: img('1558769132-cb1aea458c5e', 800), badge: '', name: 'Tunik Basic', price: 'Rp129.000', oldPrice: '', desc: 'Tersedia 6 warna.', link: '' },
        ] }),
        b('about', { eyebrow: 'Tentang kami', title: 'Dibuat untuk muslimah yang aktif', text: 'Nur Hijab lahir dari keinginan sederhana: busana syar’i yang tetap nyaman dipakai bekerja, mengajar, atau mengantar anak sekolah. Setiap potong kami jahit dengan rapi dan kami cek satu per satu sebelum dikirim.', bullets: 'Bahan dipilih langsung dari pemasok tepercaya\nDijahit penjahit lokal\nDikemas rapi, siap jadi hadiah', image: img('1441984904996-e0b6ba687e04', 1200), layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'yes', cta: 'Chat admin', ctaLink: 'wa' }),
        b('gallery', { title: 'Lookbook', columns: '3', ratio: '3/4', gap: 'sm', zoom: 'yes', items: [
          { image: img('1529139574466-a303027c1d8b', 900), caption: '' }, { image: img('1777915836952-3c54a7888145', 900), caption: '' }, { image: img('1483985988355-763728e1935b', 900), caption: '' },
        ] }),
        sampleReviews('Ulasan pembeli', [
          { quote: 'Bahannya adem dan jahitannya rapi. Sudah order ketiga kalinya.', name: 'Fitri', role: 'Pembeli' },
          { quote: 'Admin ramah, bantu pilih ukuran sampai pas.', name: 'Nisa', role: 'Pembeli' },
          { quote: 'Pengiriman cepat, packing rapi untuk hadiah.', name: 'Laila', role: 'Pembeli' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Bagaimana cara memesan?', a: 'Klik "Pesan" pada produk, lalu lanjutkan percakapan di WhatsApp.' },
          { q: 'Berapa lama pengiriman?', a: 'Dikirim 1×24 jam setelah pembayaran. Estimasi tiba 2–5 hari kerja.' },
          { q: 'Bisa tukar ukuran?', a: 'Bisa, maksimal 7 hari setelah barang diterima, selama label masih terpasang.' },
          { q: 'Ada tabel ukuran?', a: 'Ada. Minta ke admin atau lihat di keterangan setiap produk.' },
        ] }),
        b('cta', { title: 'Mau jadi reseller?', text: 'Dapatkan harga khusus untuk pembelian grosir dan dropship.', cta: 'Daftar reseller', link: 'wa', cta2: '', link2: '', tone: 'soft', align: 'center', size: 'md' }),
        foot('Nur Hijab', 'Busana muslim nyaman untuk setiap hari.', { instagram: '@nurhijab' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Bengkel (baru)
  {
    id: 'bengkel', category: 'bisnis', name: 'Bengkel Motor & Mobil',
    description: 'Tegas dan industrial: layanan servis, paket harga, booking servis, garansi, lokasi bengkel.',
    keywords: 'bengkel servis motor mobil oli tune up ganti oli otomotif',
    content: {
      theme: theme({
        primary: '#ea580c', font: 'Inter', headingFont: 'Space Grotesk', radius: 'sm', mode: 'dark', scale: 'lg', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'square', style: 'solid', size: 'md', shadow: false, uppercase: true }, card: 'bordered', spacing: 'normal', anim: 'up', pattern: 'grid',
        colors: { bg: '#111214', surface: '#1a1c1f', text: '#f4f4f5', muted: '#a1a1aa', border: '#2a2d31', accent: '#facc15' },
      }),
      seo: { title: 'Bengkel Jaya Motor — Servis Motor & Mobil', description: 'Servis berkala, tune up, ganti oli, dan perbaikan mesin. Booking servis via WhatsApp, tanpa antre.', whatsapp: '' },
      blocks: [
        nav('Jaya Motor', [{ label: 'Layanan', link: '#fitur' }, { label: 'Harga', link: '#harga' }, { label: 'Cara booking', link: '#langkah' }, { label: 'Lokasi', link: '#kontak' }], 'Booking servis', 'wa', { look: 'solid' }),
        styled(b('hero', { badge: 'Buka Senin–Sabtu · 08.00–17.00', title: 'Servis jujur,\nkendaraan tenang.', subtitle: 'Mekanik berpengalaman, suku cadang asli, dan penjelasan sebelum perbaikan. Booking dulu, datang langsung dikerjakan.', cta: 'Booking servis', ctaLink: 'wa', cta2: 'Lihat harga', cta2Link: '#harga', layout: 'left', minHeight: 'tall', titleSize: 'xl', trust: 'Garansi servis 7 hari' }),
          { bg: 'image', bgImage: img('1625047509248-ec889cbff17f'), overlay: '65', text: 'light' }),
        b('features', { title: 'Layanan kami', subtitle: 'Motor dan mobil, semua merek.', columns: '3', mobileColumns: '1', iconStyle: 'solid', align: 'left', items: [
          { icon: 'wrench', title: 'Servis berkala', text: 'Pengecekan menyeluruh sesuai jarak tempuh.' },
          { icon: 'droplet', title: 'Ganti oli', text: 'Oli asli, pilihan sesuai rekomendasi pabrikan.' },
          { icon: 'zap', title: 'Kelistrikan', text: 'Aki, lampu, dan sistem pengapian.' },
          { icon: 'settings', title: 'Tune up & mesin', text: 'Mesin kembali halus dan irit.' },
          { icon: 'activity', title: 'Rem & kaki-kaki', text: 'Kampas rem, shock, dan spooring.' },
          { icon: 'car', title: 'Servis panggilan', text: 'Mogok di jalan? Mekanik kami datang.' },
        ] }),
        styled(b('pricing', { title: 'Paket servis', subtitle: 'Harga jasa, belum termasuk suku cadang.', badge: 'Paling sering dipilih', note: 'Kami selalu menjelaskan perkiraan biaya sebelum perbaikan dimulai.', items: [
          { name: 'Servis Ringan Motor', price: 'Rp65.000', period: '', features: 'Cek & setel rem\nBersihkan karburator/injeksi\nCek kelistrikan', cta: 'Booking', link: 'wa', highlight: 'no' },
          { name: 'Servis Besar Motor', price: 'Rp150.000', period: '', features: 'Semua di servis ringan\nBongkar & bersihkan CVT\nTune up mesin', cta: 'Booking', link: 'wa', highlight: 'yes' },
          { name: 'Servis Berkala Mobil', price: 'Rp250.000', period: '', features: 'Ganti oli & filter\nScan kelistrikan\nCek 30 titik', cta: 'Booking', link: 'wa', highlight: 'no' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'Cara booking servis', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'messagecircle', title: 'Chat WhatsApp', text: 'Sebutkan kendaraan dan keluhan.' },
          { icon: 'calendar', title: 'Pilih jadwal', text: 'Kami siapkan slot dan suku cadang.' },
          { icon: 'wrench', title: 'Dikerjakan', text: 'Datang sesuai jadwal, langsung ditangani.' },
          { icon: 'badgecheck', title: 'Garansi 7 hari', text: 'Ada keluhan? Kami cek ulang gratis.' },
        ] }),
        b('gallery', { title: 'Bengkel kami', columns: '3', ratio: '4/3', gap: 'sm', zoom: 'yes', items: [
          { image: img('1767681092416-bccf9410bda4', 1000), caption: '' }, { image: img('1775590766345-c117265f0c1b', 1000), caption: '' }, { image: img('1591637333184-19aa84b3e01f', 1000), caption: '' },
        ] }),
        sampleReviews('Kata pelanggan', [
          { quote: 'Dijelaskan dulu apa yang rusak dan biayanya. Tidak ada tambahan mendadak.', name: 'Hendra', role: 'Pelanggan' },
          { quote: 'Booking pagi, siang sudah selesai. Motor jadi enak lagi.', name: 'Wawan', role: 'Pelanggan' },
          { quote: 'Mobil mogok di jalan, mekaniknya cepat datang.', name: 'Bu Ratna', role: 'Pelanggan' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Bisa servis tanpa booking?', a: 'Bisa, namun pelanggan dengan booking didahulukan.' },
          { q: 'Suku cadangnya asli?', a: 'Ya. Kami tunjukkan kemasan dan suku cadang lama yang diganti.' },
          { q: 'Berapa lama servis?', a: 'Servis ringan ±1 jam, servis besar 2–4 jam tergantung kondisi.' },
          { q: 'Melayani servis panggilan?', a: 'Ya, untuk wilayah sekitar bengkel. Biaya panggilan dihitung sesuai jarak.' },
        ] }),
        b('contact', { title: 'Lokasi bengkel', address: 'Jl. Contoh No. 45, Kota Anda', phone: '', email: '', hours: 'Senin–Sabtu 08.00–17.00 · Minggu tutup', map: 'Kota Anda', cta: 'Booking via WhatsApp', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        foot('Jaya Motor', 'Bengkel motor & mobil yang jujur dan rapi.', { instagram: '@jayamotor' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Laundry (baru)
  {
    id: 'laundry', category: 'bisnis', name: 'Laundry Kiloan & Satuan',
    description: 'Segar dan bersih: harga kiloan/satuan, antar-jemput, langkah pesan, formulir jemput cucian.',
    keywords: 'laundry cuci setrika dry clean binatu kiloan sepatu',
    content: {
      theme: theme({
        primary: '#0284c7', font: 'Nunito', headingFont: 'Outfit', radius: 'xl', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'shadow', spacing: 'normal', anim: 'up', pattern: 'dots',
        colors: { bg: '#f8fcff', surface: '#e8f5fd', text: '#0c2536', muted: '#58707f', border: '#d4e9f5', accent: '#22c55e' },
      }),
      seo: { title: 'Bersih Laundry — Antar Jemput Gratis', description: 'Laundry kiloan dan satuan, wangi dan rapi. Gratis antar-jemput, selesai 1–2 hari. Pesan via WhatsApp.', whatsapp: '' },
      blocks: [
        nav('Bersih Laundry', [{ label: 'Harga', link: '#harga' }, { label: 'Cara pesan', link: '#langkah' }, { label: 'FAQ', link: '#faq' }], 'Jemput cucian', '#form'),
        b('hero', { badge: 'Gratis antar-jemput*', title: 'Cucian beres,\nwaktu Anda lebih lega', subtitle: 'Dicuci terpisah per pelanggan, disetrika rapi, wangi tahan lama. Kami jemput dan antar kembali ke rumah Anda.', cta: 'Jadwalkan penjemputan', ctaLink: '#form', cta2: 'Lihat harga', cta2Link: '#harga', layout: 'split', image: img('1604335398980-ededcadcc37d', 1400), imageRatio: '4/3', imageStyle: 'shadow', titleSize: 'lg', ctaNote: '*Minimal 4 kg, dalam radius 5 km' }),
        b('features', { title: 'Kenapa pilih kami', subtitle: '', columns: '4', mobileColumns: '2', iconStyle: 'soft', align: 'center', items: [
          { icon: 'droplet', title: 'Cuci terpisah', text: 'Tidak dicampur dengan cucian orang lain.' },
          { icon: 'sparkles', title: 'Wangi & rapi', text: 'Pilihan parfum, setrika uap.' },
          { icon: 'truck', title: 'Antar-jemput', text: 'Gratis dalam radius 5 km.' },
          { icon: 'clock', title: 'Cepat', text: 'Reguler 2 hari, kilat 6 jam.' },
        ] }),
        styled(b('pricing', { title: 'Daftar harga', subtitle: '', badge: 'Paling hemat', note: 'Harga satuan untuk jas, bed cover, sepatu, dan karpet — tanyakan lewat WhatsApp.', items: [
          { name: 'Cuci Kering Lipat', price: 'Rp6.000', period: '/kg', features: 'Selesai 2 hari\nDilipat rapi\nParfum pilihan', cta: 'Pesan', link: '#form', highlight: 'no' },
          { name: 'Cuci Setrika', price: 'Rp8.000', period: '/kg', features: 'Selesai 2 hari\nSetrika uap\nDikemas plastik', cta: 'Pesan', link: '#form', highlight: 'yes' },
          { name: 'Kilat 6 Jam', price: 'Rp14.000', period: '/kg', features: 'Selesai di hari yang sama\nCuci setrika\nPrioritas antar', cta: 'Pesan', link: '#form', highlight: 'no' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'Cara pesan', subtitle: 'Tiga langkah, tanpa keluar rumah.', layout: 'horizontal', marker: 'number', items: [
          { icon: 'calendar', title: 'Jadwalkan jemput', text: 'Isi formulir atau chat WhatsApp.' },
          { icon: 'droplet', title: 'Kami cuci', text: 'Ditimbang, dicuci, disetrika.' },
          { icon: 'truck', title: 'Diantar kembali', text: 'Bayar saat cucian diterima.' },
        ] }),
        b('gallery', { title: 'Proses kami', columns: '3', ratio: '4/3', gap: 'sm', zoom: 'yes', items: [
          { image: img('1610305401607-8745a10c75dd', 900), caption: 'Mesin cuci terawat' }, { image: img('1489274495757-95c7c837b101', 900), caption: 'Setrika uap' }, { image: img('1635274605638-d44babc08a4f', 900), caption: 'Dilipat rapi' },
        ] }),
        sampleReviews('Kata pelanggan', [
          { quote: 'Wanginya tahan lama dan lipatannya rapi sekali.', name: 'Rahma', role: 'Pelanggan' },
          { quote: 'Antar-jemputnya tepat waktu. Sangat membantu untuk ibu bekerja.', name: 'Ibu Wulan', role: 'Pelanggan' },
          { quote: 'Langganan untuk kos-kosan, harganya bersahabat.', name: 'Pak Didi', role: 'Pemilik kos' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Bagaimana jika pakaian luntur atau rusak?', a: 'Kami memisahkan pakaian berwarna. Tuliskan kebijakan ganti rugi usaha Anda di sini.' },
          { q: 'Bisa langganan bulanan?', a: 'Bisa. Tersedia paket langganan untuk keluarga dan kos-kosan.' },
          { q: 'Menerima cuci sepatu dan karpet?', a: 'Ya, dengan harga satuan. Tanyakan lewat WhatsApp.' },
          { q: 'Pembayaran bagaimana?', a: 'Tunai atau transfer saat cucian diantar.' },
        ] }),
        styled(b('form', { title: 'Jadwalkan penjemputan', text: 'Kami konfirmasi jadwal jemput lewat WhatsApp.', layout: 'card', button: 'Jadwalkan', success: 'Terima kasih! Kami segera mengonfirmasi jadwal jemput.', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Layanan', type: 'select', options: 'Cuci Kering Lipat\nCuci Setrika\nKilat 6 Jam\nSatuan (sepatu/bed cover/karpet)', required: 'yes', width: 'half' },
          { label: 'Waktu jemput', type: 'select', options: 'Pagi (08–11)\nSiang (11–14)\nSore (14–17)', required: 'yes', width: 'half' },
          { label: 'Alamat jemput', type: 'textarea', options: '', required: 'yes', width: 'full' },
        ] }), { bg: 'muted' }),
        foot('Bersih Laundry', 'Laundry kiloan & satuan dengan antar-jemput.', { instagram: '@bersihlaundry' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Fotografer (baru)
  {
    id: 'fotografer', category: 'bisnis', name: 'Fotografer & Videografer',
    description: 'Editorial dan minimalis: portofolio besar, paket foto, alur pemesanan, formulir booking tanggal.',
    keywords: 'foto prewedding wisuda produk dokumentasi studio video wedding photographer',
    content: {
      theme: theme({
        primary: '#e7e5e4', font: 'Inter', headingFont: 'DM Serif Display', radius: 'none', mode: 'dark', scale: 'lg', headingWeight: '500', headingTracking: 'normal',
        button: { shape: 'square', style: 'outline', size: 'md', shadow: false, uppercase: true }, card: 'flat', container: 'wide', spacing: 'airy', anim: 'fade',
        colors: { bg: '#0b0b0b', surface: '#151515', text: '#f5f5f4', muted: '#a3a3a3', border: '#262626', accent: '#d6b98c' },
      }),
      seo: { title: 'Lensa Cerita — Fotografi Wedding, Wisuda & Produk', description: 'Mengabadikan momen dengan cahaya alami dan cerita yang jujur. Cek tanggal dan paket via WhatsApp.', whatsapp: '' },
      blocks: [
        nav('Lensa Cerita', [{ label: 'Karya', link: '#galeri' }, { label: 'Paket', link: '#harga' }, { label: 'Proses', link: '#langkah' }, { label: 'Booking', link: '#form' }], 'Cek tanggal', '#form', { look: 'transparent', border: 'no' }),
        styled(b('hero', { badge: '', title: 'Momen yang\nlayak dikenang.', subtitle: 'Fotografi wedding, wisuda, keluarga, dan produk — dengan cahaya alami dan cerita yang jujur.', cta: 'Cek ketersediaan tanggal', ctaLink: '#form', cta2: 'Lihat karya', cta2Link: '#galeri', layout: 'left', minHeight: 'screen', titleSize: 'xl' }),
          { bg: 'image', bgImage: img('1532712938310-34cb3982ef74'), overlay: '50', text: 'light' }),
        b('gallery', { title: 'Karya pilihan', columns: '3', mobileColumns: '2', ratio: '3/4', gap: 'sm', zoom: 'yes', items: [
          { image: img('1511285560929-80b456fea0bc', 900), caption: 'Wedding' }, { image: img('1761839258657-457dda39b5cc', 900), caption: 'Keluarga' }, { image: img('1520854221256-17451cc331bf', 900), caption: 'Prewedding' },
          { image: img('1559056199-641a0ac8b55e', 900), caption: 'Produk' }, { image: img('1529156069898-49953e39b3ac', 900), caption: 'Acara' }, { image: img('1772133924806-d4d7a4c20b41', 900), caption: 'Wedding' },
        ] }),
        b('about', { eyebrow: 'Di balik kamera', title: 'Bukan sekadar foto, tapi cerita', text: 'Kami percaya foto terbaik lahir dari suasana yang santai. Itu sebabnya kami mengenal Anda lebih dulu, merencanakan konsep bersama, lalu membiarkan momen terjadi apa adanya.', bullets: 'Konsep dibahas bersama sebelum hari H\nEditing warna yang natural dan konsisten\nFile dikirim lewat galeri online pribadi', image: img('1495745966610-2a67f2297e5e', 1200), layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'no', cta: '', ctaLink: '' }),
        styled(b('pricing', { title: 'Paket', subtitle: 'Paket dapat disesuaikan. Biaya transport luar kota dihitung terpisah.', badge: 'Paling dipilih', note: '', items: [
          { name: 'Wisuda / Keluarga', price: 'Rp750 rb', period: '', features: 'Sesi 2 jam\n40 foto edit\nGaleri online', cta: 'Cek tanggal', link: '#form', highlight: 'no' },
          { name: 'Prewedding', price: 'Rp2,5 jt', period: '', features: 'Sesi 4 jam, 2 lokasi\n80 foto edit\nVideo teaser 1 menit', cta: 'Cek tanggal', link: '#form', highlight: 'yes' },
          { name: 'Wedding Day', price: 'Rp6 jt', period: '', features: '2 fotografer, 8 jam\nSemua foto + 200 edit\nAlbum cetak 20×30', cta: 'Cek tanggal', link: '#form', highlight: 'no' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'Prosesnya', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'calendar', title: 'Cek tanggal', text: 'Kami konfirmasi ketersediaan.' },
          { icon: 'messagecircle', title: 'Diskusi konsep', text: 'Lokasi, gaya, dan jadwal.' },
          { icon: 'camera', title: 'Hari pemotretan', text: 'Santai, kami arahkan.' },
          { icon: 'image', title: 'Hasil dikirim', text: '7–14 hari lewat galeri online.' },
        ] }),
        sampleReviews('Kata klien', [
          { quote: 'Hasilnya natural sekali, seperti kami sedang tidak difoto.', name: 'Nadia & Raka', role: 'Klien prewedding' },
          { quote: 'Tepat waktu, ramah ke orang tua, dan hasilnya cepat.', name: 'Keluarga Pak Darma', role: 'Klien wedding' },
          { quote: 'Foto produk kami jadi jauh lebih menjual.', name: 'Sari', role: 'Pemilik toko online' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'single', openFirst: 'no', items: [
          { q: 'Berapa DP untuk mengunci tanggal?', a: 'DP 30% untuk mengunci tanggal, pelunasan H-7.' },
          { q: 'Melayani luar kota?', a: 'Ya. Biaya transport dan akomodasi dihitung terpisah.' },
          { q: 'Bisa minta semua file mentah?', a: 'Paket Wedding Day termasuk semua file. Paket lain bisa ditambahkan.' },
        ] }),
        styled(b('form', { title: 'Cek ketersediaan tanggal', text: 'Tanggal terkunci setelah DP. Kami balas dalam 1×24 jam.', layout: 'card', button: 'Cek tanggal', success: 'Terima kasih! Kami segera mengabari ketersediaan tanggal Anda.', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Jenis sesi', type: 'select', options: 'Wisuda/Keluarga\nPrewedding\nWedding\nProduk\nAcara', required: 'yes', width: 'half' },
          { label: 'Tanggal', type: 'date', options: '', required: 'yes', width: 'half' },
          { label: 'Lokasi & catatan', type: 'textarea', options: '', required: 'no', width: 'full' },
        ] }), { bg: 'muted' }),
        foot('Lensa Cerita', 'Fotografi wedding, keluarga, dan produk.', { instagram: '@lensacerita', layout: 'centered' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Kontraktor (baru)
  {
    id: 'kontraktor', category: 'bisnis', name: 'Kontraktor & Renovasi',
    description: 'Kokoh dan profesional: layanan, sebelum–sesudah, proyek, alur kerja, survei gratis.',
    keywords: 'jasa bangun rumah renovasi tukang arsitek interior kanopi atap',
    content: {
      theme: theme({
        primary: '#ca8a04', font: 'Manrope', headingFont: 'Montserrat', radius: 'sm', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'square', style: 'solid', size: 'md', shadow: false, uppercase: true }, card: 'bordered', container: 'wide', spacing: 'normal', anim: 'up',
        colors: { bg: '#ffffff', surface: '#f6f5f2', text: '#1c1917', muted: '#6b645c', border: '#e7e3dc', accent: '#1c1917' },
      }),
      seo: { title: 'Bangun Karya — Kontraktor & Renovasi Rumah', description: 'Bangun rumah, renovasi, dan interior dengan RAB transparan dan pengawasan harian. Survei gratis.', whatsapp: '' },
      blocks: [
        nav('Bangun Karya', [{ label: 'Layanan', link: '#fitur' }, { label: 'Proyek', link: '#galeri' }, { label: 'Proses', link: '#langkah' }, { label: 'FAQ', link: '#faq' }], 'Survei gratis', '#form'),
        styled(b('hero', { badge: 'Survei & konsultasi gratis', title: 'Bangun dan renovasi\ntanpa was-was', subtitle: 'RAB transparan sejak awal, progres dilaporkan setiap pekan, dan garansi pekerjaan setelah serah terima.', cta: 'Jadwalkan survei', ctaLink: '#form', cta2: 'Lihat proyek', cta2Link: '#galeri', layout: 'left', minHeight: 'tall', titleSize: 'xl' }),
          { bg: 'image', bgImage: img('1541888946425-d81bb19240f5'), overlay: '60', text: 'light' }),
        b('features', { title: 'Layanan', subtitle: 'Rumah tinggal, ruko, dan kantor.', columns: '3', mobileColumns: '1', iconStyle: 'solid', align: 'left', items: [
          { icon: 'home', title: 'Bangun rumah baru', text: 'Dari desain, perizinan, sampai serah terima kunci.' },
          { icon: 'hammer', title: 'Renovasi', text: 'Tambah lantai, dapur, kamar mandi, atau fasad.' },
          { icon: 'sofa', title: 'Interior', text: 'Kitchen set, lemari, dan plafon.' },
          { icon: 'paintbrush', title: 'Pengecatan & finishing', text: 'Interior dan eksterior.' },
          { icon: 'building2', title: 'Kanopi & atap', text: 'Baja ringan dan kanopi.' },
          { icon: 'clipboardcheck', title: 'Desain & RAB', text: 'Gambar kerja dan rincian biaya.' },
        ] }),
        styled(b('beforeafter', { title: 'Sebelum & sesudah', subtitle: 'Geser untuk melihat perubahannya.', before: img('1634586648651-f1fb9ec10d90', 1400), after: img('1618832515490-e181c4794a45', 1400), beforeLabel: 'Sebelum', afterLabel: 'Sesudah', ratio: '16/9', caption: 'Renovasi dapur — contoh ilustrasi, ganti dengan proyek Anda.' }), { bg: 'muted' }),
        b('gallery', { title: 'Proyek kami', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1613490493576-7fde63acd811', 1000), caption: 'Rumah tinggal 2 lantai' }, { image: img('1772442198620-3674b427e59e', 1000), caption: 'Pekerjaan struktur' }, { image: img('1586023492125-27b2c045efd7', 1000), caption: 'Interior ruang tamu' },
        ] }),
        styled(b('steps', { title: 'Cara kami bekerja', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'mappin', title: 'Survei lokasi', text: 'Gratis, mengukur dan memahami kebutuhan.' },
          { icon: 'filetext', title: 'Desain & RAB', text: 'Rincian biaya per item pekerjaan.' },
          { icon: 'handshake', title: 'Kontrak', text: 'Jadwal, termin pembayaran, garansi.' },
          { icon: 'hammer', title: 'Pengerjaan', text: 'Laporan foto progres setiap pekan.' },
          { icon: 'key', title: 'Serah terima', text: 'Garansi pekerjaan setelah selesai.' },
        ] }), { bg: 'dark' }),
        sample(b('stats', { title: '', subtitle: '', look: 'band', columns: '4', valueSize: 'lg', items: [
          { value: '— proyek', label: 'selesai (isi angka asli)' }, { value: '— tahun', label: 'pengalaman' }, { value: '— kota', label: 'wilayah layanan' }, { value: '— bulan', label: 'garansi pekerjaan' },
        ] })),
        sampleReviews('Kata klien', [
          { quote: 'RAB-nya rinci, tidak ada biaya tambahan tanpa persetujuan.', name: 'Pak Bambang', role: 'Klien renovasi' },
          { quote: 'Laporan progres tiap minggu bikin tenang meski kami di luar kota.', name: 'Ibu Sari', role: 'Klien bangun rumah' },
          { quote: 'Selesai sesuai jadwal dan hasilnya rapi.', name: 'Rudi', role: 'Pemilik ruko' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Apakah survei dikenai biaya?', a: 'Gratis untuk wilayah layanan kami.' },
          { q: 'Bagaimana sistem pembayaran?', a: 'Bertahap sesuai progres pekerjaan, tertulis di kontrak.' },
          { q: 'Ada garansi?', a: 'Tuliskan masa garansi untuk struktur, kebocoran, dan finishing.' },
          { q: 'Bisa bantu urus perizinan?', a: 'Bisa, termasuk gambar kerja untuk pengajuan PBG.' },
        ] }),
        styled(b('form', { title: 'Jadwalkan survei gratis', text: 'Ceritakan rencana Anda. Kami hubungi untuk mengatur jadwal survei.', layout: 'split', image: img('1772442198624-4fc4d7281e89', 1200), button: 'Jadwalkan survei', success: 'Terima kasih! Kami segera menghubungi Anda.', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Jenis pekerjaan', type: 'select', options: 'Bangun rumah baru\nRenovasi\nInterior\nKanopi/atap\nLainnya', required: 'yes', width: 'full' },
          { label: 'Lokasi proyek', type: 'text', options: '', required: 'yes', width: 'full' },
          { label: 'Ceritakan rencana Anda', type: 'textarea', options: '', required: 'no', width: 'full' },
        ] }), {}),
        foot('Bangun Karya', 'Kontraktor & renovasi dengan RAB transparan.', { instagram: '@bangunkarya' }),
      ],
    },
  },
]
