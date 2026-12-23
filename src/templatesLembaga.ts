import { b, foot, img, inDays, nav, sample, sampleReviews, styled, theme, type Template } from './templateKit'

/** Template lembaga: masjid, pesantren/sekolah, rumah tahfidz, yayasan */
export const lembagaTemplates: Template[] = [
  // ---------------------------------------------------------------- Masjid
  {
    id: 'masjid-lembaga', category: 'lembaga', name: 'Masjid & Majelis Taklim',
    description: 'Teduh dan berwibawa: jadwal kajian, program, infak digital, galeri kegiatan, lokasi.',
    keywords: 'masjid mushola dkm takmir kajian majelis taklim infak sedekah',
    content: {
      theme: theme({
        primary: '#14532d', font: 'Manrope', headingFont: 'Lora', radius: 'lg', scale: 'lg', headingWeight: '700', headingTracking: 'normal',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'bordered', spacing: 'airy', anim: 'fade',
        colors: { bg: '#fcfcf7', surface: '#f1f2e8', text: '#18261c', muted: '#5f6d61', border: '#e1e4d5', accent: '#b8862b' },
      }),
      seo: { title: 'Masjid Al-Ikhlas — Jadwal Kajian & Kegiatan', description: 'Informasi kajian rutin, program, dan infak Masjid Al-Ikhlas.', whatsapp: '' },
      blocks: [
        nav('Masjid Al-Ikhlas', [{ label: 'Kajian', link: '#acara' }, { label: 'Program', link: '#fitur' }, { label: 'Infak', link: '#kado' }, { label: 'Lokasi', link: '#kontak' }], 'Hubungi takmir', 'wa', { look: 'transparent' }),
        styled(b('hero', { badge: 'Ahlan wa sahlan', title: 'Memakmurkan masjid,\nmenguatkan jamaah', subtitle: 'Pusat ibadah, ilmu, dan kepedulian warga. Mari hadir di kajian rutin dan ambil bagian dalam kebaikan.', cta: 'Jadwal kajian', ctaLink: '#acara', cta2: 'Salurkan infak', cta2Link: '#kado', layout: 'center', minHeight: 'tall', titleSize: 'lg' }),
          { bg: 'image', bgImage: img('1590273089302-ebbc53986b6e'), overlay: '55', text: 'light' }),
        b('eventinfo', { title: 'Kajian rutin', subtitle: 'Terbuka untuk umum, putra dan putri.', items: [
          { name: 'Kajian Tafsir Ahad Pagi', date: inDays(7, '06:00'), endTime: '07:30', place: 'Ruang utama masjid', address: 'Bersama [isi nama ustadz]', map: '' },
          { name: 'Kajian Fikih Muslimah', date: inDays(10, '09:00'), endTime: '11:00', place: 'Lantai 2', address: 'Bersama [isi nama ustadzah]', map: '' },
          { name: 'Tahsin Al-Qur’an Dewasa', date: inDays(9, '19:30'), endTime: '21:00', place: 'Serambi masjid', address: 'Setiap Selasa malam', map: '' },
        ], showMap: 'no', showCalendar: 'yes', layout: 'list' }),
        styled(b('features', { title: 'Program masjid', subtitle: '', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'bookopen', title: 'TPQ anak', text: 'Belajar membaca Al-Qur’an setiap sore, Senin–Kamis.' },
          { icon: 'mosque', title: 'Kajian rutin', text: 'Tafsir, fikih, dan akhlak bersama asatidz.' },
          { icon: 'heart', title: 'Santunan', text: 'Santunan yatim dan dhuafa setiap bulan.' },
          { icon: 'utensils', title: 'Jumat berkah', text: 'Berbagi makanan untuk jamaah setiap Jumat.' },
          { icon: 'users', title: 'Remaja masjid', text: 'Kegiatan pemuda: mentoring dan bakti sosial.' },
          { icon: 'stethoscope', title: 'Layanan sosial', text: 'Ambulans dan pemulasaraan jenazah.' },
        ] }), { bg: 'muted' }),
        b('about', { eyebrow: 'Tentang masjid', title: 'Rumah bersama bagi warga', text: 'Masjid Al-Ikhlas dibangun atas swadaya warga dan terus berkembang menjadi pusat kegiatan ibadah, pendidikan, dan sosial. Seluruh pengelolaan dana dilaporkan secara terbuka setiap bulan.', bullets: 'Laporan keuangan diumumkan setiap Jumat\nKapasitas ±500 jamaah\nParkir, tempat wudu, dan area ramah lansia', image: img('1584551246679-0daf3d275d0f', 1200), layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'no', cta: '', ctaLink: '' }),
        b('gallery', { title: 'Kegiatan', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1587617425953-9075d28b8c46', 1000), caption: 'Tadarus' }, { image: img('1576764402988-7143f9cca90a', 1000), caption: 'Kajian kitab' }, { image: img('1778754607099-e42d3664ced6', 1000), caption: 'Kubah masjid' },
        ] }),
        styled(b('gift', { title: 'Infak & sedekah', subtitle: 'Infak Anda digunakan untuk operasional masjid, kegiatan dakwah, dan santunan. Laporan disampaikan setiap bulan.', accounts: [
          { bank: 'Bank Syariah Indonesia', number: '0000000000', holder: 'a.n. [isi nama rekening masjid]' },
        ], qris: '', addressLabel: '', address: '' }), { bg: 'muted' }),
        b('contact', { title: 'Lokasi', address: 'Jl. Contoh No. 1, Kota Anda', phone: '', email: '', hours: 'Terbuka setiap waktu salat', map: 'Kota Anda', cta: 'Hubungi takmir', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        foot('Masjid Al-Ikhlas', 'Memakmurkan masjid, menguatkan jamaah.', { instagram: '@masjidalikhlas' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Pesantren / sekolah PPDB (baru)
  {
    id: 'pesantren-ppdb', category: 'lembaga', name: 'Pesantren & Sekolah (PPDB)',
    description: 'Berwibawa dan jelas: program unggulan, jenjang, biaya, alur & jadwal pendaftaran, formulir PPDB.',
    keywords: 'pondok pesantren sekolah islam ppdb psb santri baru pendaftaran mts ma sdit smp sma boarding',
    content: {
      theme: theme({
        primary: '#1e3a8a', font: 'Plus Jakarta Sans', headingFont: 'Lora', radius: 'lg', scale: 'md', headingWeight: '700', headingTracking: 'normal',
        button: { shape: 'rounded', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'shadow', container: 'wide', spacing: 'normal', anim: 'up',
        colors: { bg: '#ffffff', surface: '#f3f6fc', text: '#111a33', muted: '#5a6582', border: '#e1e7f3', accent: '#c59b2c' },
      }),
      seo: { title: 'PPDB Pondok Pesantren Darul Ilmi — Tahun Ajaran Baru', description: 'Pendaftaran santri baru jenjang SMP & SMA. Program tahfidz, bahasa Arab, dan sains. Daftar online.', whatsapp: '' },
      blocks: [
        nav('Darul Ilmi', [{ label: 'Program', link: '#fitur' }, { label: 'Jenjang', link: '#info' }, { label: 'Biaya', link: '#harga' }, { label: 'Alur', link: '#langkah' }, { label: 'FAQ', link: '#faq' }], 'Daftar sekarang', '#form',
          { announce: 'Pendaftaran gelombang 1 dibuka — kuota terbatas', announceStyle: 'accent', announceLink: '#form' }),
        b('hero', { badge: 'Penerimaan Santri Baru', title: 'Mencetak generasi\nQur’ani yang berilmu', subtitle: 'Pendidikan berasrama yang memadukan tahfidz Al-Qur’an, bahasa Arab, dan kurikulum nasional dalam lingkungan yang aman dan terarah.', cta: 'Daftar online', ctaLink: '#form', cta2: 'Unduh brosur', cta2Link: 'wa', layout: 'split', image: img('1509062522246-3755977927d7', 1400), imageRatio: '4/3', imageStyle: 'shadow', titleSize: 'lg', trust: 'Terakreditasi · [isi status akreditasi]' }),
        sample(styled(b('stats', { title: '', subtitle: '', look: 'band', columns: '4', valueSize: 'lg', items: [
          { value: '—', label: 'santri aktif (isi angka asli)' }, { value: '—', label: 'hafiz 30 juz (isi data asli)' }, { value: '—', label: 'tahun berdiri' }, { value: '—', label: 'pengajar' },
        ] }), { bg: 'primary' })),
        b('features', { title: 'Program unggulan', subtitle: 'Seimbang antara ilmu agama, akademik, dan karakter.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'bookopen', title: 'Tahfidz Al-Qur’an', text: 'Target hafalan bertahap dengan sistem setoran dan murajaah harian.' },
          { icon: 'messagesquare', title: 'Bahasa Arab & Inggris', text: 'Lingkungan berbahasa dan kelas percakapan.' },
          { icon: 'graduationcap', title: 'Kurikulum nasional', text: 'Ijazah resmi, persiapan ujian dan seleksi PTN.' },
          { icon: 'school', title: 'Asrama terbimbing', text: 'Musyrif mendampingi kegiatan harian santri.' },
          { icon: 'trophy', title: 'Ekstrakurikuler', text: 'Pramuka, panahan, jurnalistik, dan robotik.' },
          { icon: 'heartpulse', title: 'Kesehatan', text: 'Klinik pesantren dan menu gizi seimbang.' },
        ] }),
        styled(b('tabs', { title: 'Jenjang pendidikan', subtitle: '', tabStyle: 'pills', items: [
          { label: 'SMP / MTs', title: 'Jenjang SMP (3 tahun)', text: 'Untuk lulusan SD/MI. Target hafalan 10 juz, dasar bahasa Arab, dan kurikulum nasional.', image: img('1580582932707-520aed937b7b', 1200), cta: 'Daftar SMP', link: '#form' },
          { label: 'SMA / MA', title: 'Jenjang SMA (3 tahun)', text: 'Untuk lulusan SMP/MTs. Target hafalan 20 juz, penjurusan IPA/IPS, dan bimbingan masuk perguruan tinggi.', image: img('1427504494785-3a9ca7044f45', 1200), cta: 'Daftar SMA', link: '#form' },
          { label: 'Takhassus Tahfidz', title: 'Program khusus tahfidz (1 tahun)', text: 'Program intensif menghafal Al-Qur’an untuk lulusan SMP/SMA.', image: img('1542816417-0983c9c9ad53', 1200), cta: 'Daftar program', link: '#form' },
        ] }), { bg: 'muted', anchor: 'info' }),
        b('pricing', { title: 'Biaya pendidikan', subtitle: 'Rincian lengkap tersedia di brosur. Tersedia beasiswa untuk santri berprestasi dan kurang mampu.', badge: '', note: '[Sesuaikan dengan rincian biaya lembaga Anda]', items: [
          { name: 'Biaya pendaftaran', price: 'Rp300.000', period: '', features: 'Tes masuk & wawancara\nSekali bayar', cta: 'Daftar', link: '#form', highlight: 'no' },
          { name: 'Uang pangkal', price: 'Rp8.500.000', period: '', features: 'Seragam & kitab\nPerlengkapan asrama\nBisa diangsur', cta: 'Tanya rincian', link: 'wa', highlight: 'yes' },
          { name: 'SPP & asrama', price: 'Rp1.500.000', period: '/bulan', features: 'Makan 3x sehari\nLaundry\nKegiatan harian', cta: 'Tanya rincian', link: 'wa', highlight: 'no' },
        ] }),
        styled(b('steps', { title: 'Alur pendaftaran', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'pencil', title: 'Isi formulir', text: 'Daftar online lewat halaman ini.' },
          { icon: 'wallet', title: 'Bayar pendaftaran', text: 'Transfer dan kirim bukti ke panitia.' },
          { icon: 'clipboardcheck', title: 'Tes & wawancara', text: 'Baca Al-Qur’an, akademik, dan wawancara orang tua.' },
          { icon: 'badgecheck', title: 'Pengumuman', text: 'Hasil diumumkan lewat WhatsApp.' },
          { icon: 'home', title: 'Daftar ulang', text: 'Santri masuk asrama sesuai jadwal.' },
        ] }), { bg: 'muted' }),
        b('countdown', { title: 'Pendaftaran gelombang 1 ditutup dalam', text: 'Setelah kuota terpenuhi, pendaftaran dilanjutkan ke gelombang berikutnya.', until: inDays(45, '23:59').replace('T', ' '), look: 'boxes', showSeconds: 'no', card: 'yes', cta: 'Daftar sekarang', link: '#form' }),
        sampleReviews('Kata wali santri', [
          { quote: 'Anak kami jadi lebih mandiri dan disiplin salat berjamaah.', name: 'Bapak Ridwan', role: 'Wali santri SMP' },
          { quote: 'Laporan hafalan dikirim rutin, kami bisa memantau dari rumah.', name: 'Ibu Halimah', role: 'Wali santri SMA' },
          { quote: 'Asatidznya perhatian dan komunikatif.', name: 'Ibu Nurul', role: 'Wali santri' },
        ]),
        b('faq', { title: 'Pertanyaan umum', layout: 'two', openFirst: 'no', items: [
          { q: 'Kapan jadwal tes masuk?', a: '[Isi jadwal tes untuk setiap gelombang]' },
          { q: 'Apakah ada beasiswa?', a: 'Ada, untuk santri berprestasi, hafiz, dan yatim/dhuafa. Syarat dapat ditanyakan ke panitia.' },
          { q: 'Kapan orang tua boleh menjenguk?', a: '[Isi aturan kunjungan dan perpulangan santri]' },
          { q: 'Apakah santri boleh membawa HP?', a: '[Isi aturan penggunaan HP dan komunikasi dengan orang tua]' },
        ] }),
        styled(b('form', { title: 'Formulir pendaftaran online', text: 'Panitia akan menghubungi Anda untuk langkah berikutnya.', layout: 'card', button: 'Kirim pendaftaran', success: 'Pendaftaran terkirim. Panitia akan menghubungi Anda melalui WhatsApp.', afterSubmit: 'wa', consent: 'Saya menyatakan data yang diisi benar.', formFields: [
          { label: 'Nama lengkap calon santri', type: 'text', options: '', required: 'yes', width: 'full' },
          { label: 'Jenis kelamin', type: 'radio', options: 'Putra\nPutri', required: 'yes', width: 'half' },
          { label: 'Jenjang', type: 'select', options: 'SMP / MTs\nSMA / MA\nTakhassus Tahfidz', required: 'yes', width: 'half' },
          { label: 'Asal sekolah', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Tanggal lahir', type: 'date', options: '', required: 'yes', width: 'half' },
          { label: 'Nama orang tua/wali', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp orang tua', type: 'tel', options: '', required: 'yes', width: 'half' },
          { label: 'Alamat', type: 'textarea', options: '', required: 'yes', width: 'full' },
        ] }), { bg: 'muted' }),
        b('contact', { title: 'Sekretariat PPDB', address: 'Jl. Contoh No. 10, Kota Anda', phone: '', email: '', hours: 'Senin–Sabtu 08.00–15.00', map: 'Kota Anda', cta: 'Chat panitia', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
        foot('Pondok Pesantren Darul Ilmi', 'Mencetak generasi Qur’ani yang berilmu dan berakhlak.', { instagram: '@darulilmi' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Rumah tahfidz / TPQ (baru)
  {
    id: 'rumah-tahfidz', category: 'lembaga', name: 'Rumah Tahfidz & TPQ',
    description: 'Lembut dan menenangkan: program tahsin & tahfidz, kelas anak/dewasa, SPP, pendaftaran, wakaf.',
    keywords: 'tahfidz tpq tpa tahsin mengaji quran rumah quran ngaji anak dewasa',
    content: {
      theme: theme({
        primary: '#0f766e', font: 'Nunito', headingFont: 'Fraunces', radius: 'xl', scale: 'md', headingWeight: '700', headingTracking: 'normal',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'shadow', spacing: 'airy', anim: 'up', pattern: 'dots',
        colors: { bg: '#fbfdfb', surface: '#ecf6f2', text: '#14302a', muted: '#58726b', border: '#d7ebe3', accent: '#d4a017' },
      }),
      seo: { title: 'Rumah Tahfidz An-Nur — Tahsin & Tahfidz Anak dan Dewasa', description: 'Belajar membaca dan menghafal Al-Qur’an dengan metode bertahap. Kelas anak, remaja, dan dewasa.', whatsapp: '' },
      blocks: [
        nav('Rumah Tahfidz An-Nur', [{ label: 'Program', link: '#fitur' }, { label: 'Biaya', link: '#harga' }, { label: 'Daftar', link: '#form' }, { label: 'Wakaf', link: '#kado' }], 'Daftar', '#form'),
        styled(b('hero', { badge: 'Menerima santri baru', title: 'Dekat dengan Al-Qur’an,\nsejak hari ini', subtitle: 'Belajar membaca dengan tartil dan menghafal secara bertahap — untuk anak, remaja, dan dewasa, dibimbing ustadz/ustadzah yang sabar.', cta: 'Daftar santri baru', ctaLink: '#form', cta2: 'Lihat program', cta2Link: '#fitur', layout: 'center', minHeight: 'tall', titleSize: 'lg' }),
          { bg: 'image', bgImage: img('1587617425953-9075d28b8c46'), overlay: '55', text: 'light' }),
        b('features', { title: 'Program belajar', subtitle: 'Setiap santri dites terlebih dahulu agar masuk kelas yang sesuai.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'book', title: 'TPQ anak (4–12 tahun)', text: 'Mengenal huruf hijaiyah hingga lancar membaca Al-Qur’an.' },
          { icon: 'mic', title: 'Tahsin', text: 'Memperbaiki bacaan sesuai kaidah tajwid, untuk remaja dan dewasa.' },
          { icon: 'bookopen', title: 'Tahfidz', text: 'Menghafal dengan setoran harian dan murajaah terjadwal.' },
        ] }),
        b('about', { eyebrow: 'Metode kami', title: 'Bertahap, terukur, dan menyenangkan', text: 'Setiap santri memiliki buku kendali untuk mencatat setoran dan murajaah. Orang tua menerima laporan perkembangan bacaan dan hafalan setiap bulan.', bullets: 'Kelas kecil, maksimal 10 santri per pengajar\nUjian kenaikan jilid dan juz secara berkala\nKelas putra dan putri terpisah', image: img('1542816417-0983c9c9ad53', 1200), layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'yes', cta: '', ctaLink: '' }),
        styled(b('pricing', { title: 'Biaya', subtitle: 'Infak bulanan, tanpa uang pangkal.', badge: 'Paling banyak diikuti', note: '[Sesuaikan dengan biaya lembaga Anda]. Tersedia keringanan bagi santri yatim dan dhuafa.', items: [
          { name: 'TPQ anak', price: 'Rp100.000', period: '/bulan', features: 'Senin–Kamis, 15.30–17.00\nBuku jilid\nLaporan bulanan', cta: 'Daftar', link: '#form', highlight: 'no' },
          { name: 'Tahfidz anak & remaja', price: 'Rp200.000', period: '/bulan', features: 'Senin–Jumat ba’da Asar\nSetoran harian\nWisuda tahfidz', cta: 'Daftar', link: '#form', highlight: 'yes' },
          { name: 'Tahsin dewasa', price: 'Rp150.000', period: '/bulan', features: '2x sepekan, malam hari\nKelas putra & putri\nBisa online', cta: 'Daftar', link: '#form', highlight: 'no' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'Cara mendaftar', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'pencil', title: 'Isi formulir', text: 'Data santri dan program yang dipilih.' },
          { icon: 'mic', title: 'Tes bacaan', text: 'Untuk menentukan kelas yang sesuai.' },
          { icon: 'calendarcheck', title: 'Mulai belajar', text: 'Jadwal dikirim lewat WhatsApp.' },
        ] }),
        b('gallery', { title: 'Suasana belajar', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1576764402988-7143f9cca90a', 1000), caption: '' }, { image: img('1609599006353-e629aaabfeae', 1000), caption: '' }, { image: img('1590075865003-e48277faa558', 1000), caption: '' },
        ] }),
        sampleReviews('Kata wali santri', [
          { quote: 'Anak saya sekarang lancar membaca dan semangat setoran setiap hari.', name: 'Ibu Fatimah', role: 'Wali santri TPQ' },
          { quote: 'Ustadzahnya telaten membetulkan makhraj saya.', name: 'Rina', role: 'Santri tahsin dewasa' },
          { quote: 'Laporan bulanannya jelas, kami tahu perkembangan hafalan anak.', name: 'Pak Ahmad', role: 'Wali santri tahfidz' },
        ]),
        b('form', { title: 'Pendaftaran santri baru', text: 'Kami hubungi untuk jadwal tes bacaan.', layout: 'card', button: 'Daftar', success: 'Jazakumullahu khairan. Kami segera menghubungi Anda.', afterSubmit: 'wa', formFields: [
          { label: 'Nama santri', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Usia', type: 'number', options: '', required: 'yes', width: 'half' },
          { label: 'Program', type: 'select', options: 'TPQ anak\nTahfidz anak & remaja\nTahsin dewasa', required: 'yes', width: 'half' },
          { label: 'Kelas', type: 'radio', options: 'Putra\nPutri', required: 'yes', width: 'half' },
          { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'full' },
        ] }),
        styled(b('gift', { title: 'Wakaf & infak', subtitle: 'Dukung operasional rumah tahfidz, mushaf untuk santri, dan beasiswa santri dhuafa.', accounts: [
          { bank: 'Bank Syariah Indonesia', number: '0000000000', holder: 'a.n. [isi nama rekening lembaga]' },
        ], qris: '', addressLabel: '', address: '' }), { bg: 'muted' }),
        b('contact', { title: 'Lokasi', address: 'Jl. Contoh No. 3, Kota Anda', phone: '', email: '', hours: 'Senin–Jumat 15.00–21.00', map: 'Kota Anda', cta: 'Tanya via WhatsApp', ctaLink: 'wa', showMap: 'yes', mapHeight: 'sm', layout: 'side' }),
        foot('Rumah Tahfidz An-Nur', 'Dekat dengan Al-Qur’an, sejak hari ini.', { instagram: '@rumahtahfidzannur' }),
      ],
    },
  },
  // ---------------------------------------------------------------- Yayasan & donasi (baru)
  {
    id: 'yayasan-donasi', category: 'lembaga', name: 'Yayasan & Penggalangan Donasi',
    description: 'Hangat dan transparan: kisah program, cara berdonasi, rekening & QRIS, laporan, relawan.',
    keywords: 'yayasan panti asuhan donasi sedekah zakat wakaf amal sosial lsm komunitas galang dana',
    content: {
      theme: theme({
        primary: '#c2410c', font: 'DM Sans', headingFont: 'Fraunces', radius: 'lg', scale: 'lg', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'lg', shadow: true, uppercase: false }, card: 'shadow', spacing: 'airy', anim: 'up',
        colors: { bg: '#fffaf5', surface: '#fbeee2', text: '#2a1a10', muted: '#7a6555', border: '#f0dfcf', accent: '#15803d' },
      }),
      seo: { title: 'Yayasan Cahaya Harapan — Bersama untuk Anak Yatim & Dhuafa', description: 'Pendidikan, makanan bergizi, dan pendampingan untuk anak yatim & dhuafa. Donasi transparan dengan laporan rutin.', whatsapp: '' },
      blocks: [
        nav('Cahaya Harapan', [{ label: 'Program', link: '#fitur' }, { label: 'Cara donasi', link: '#langkah' }, { label: 'Laporan', link: '#faq' }], 'Donasi sekarang', '#kado'),
        styled(b('hero', { badge: 'Bersama, kita bisa', title: 'Satu kebaikan kecil,\nmasa depan yang lebih terang', subtitle: 'Kami mendampingi anak yatim dan dhuafa agar tetap sekolah, makan cukup, dan tumbuh percaya diri. Setiap rupiah dilaporkan secara terbuka.', cta: 'Donasi sekarang', ctaLink: '#kado', cta2: 'Lihat program', cta2Link: '#fitur', layout: 'left', minHeight: 'tall', titleSize: 'lg' }),
          { bg: 'image', bgImage: img('1529180979161-06b8b6d6f2be'), overlay: '55', text: 'light' }),
        sample(b('stats', { title: 'Dampak bersama donatur', subtitle: '', look: 'cards', columns: '4', valueSize: 'lg', items: [
          { value: '—', label: 'anak didampingi (isi data asli)' }, { value: '—', label: 'paket makanan tersalurkan' }, { value: '—', label: 'beasiswa sekolah' }, { value: '—', label: 'relawan aktif' },
        ] })),
        b('features', { title: 'Program kami', subtitle: 'Donasi dapat diarahkan ke program tertentu.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'graduationcap', title: 'Beasiswa sekolah', text: 'Biaya sekolah, seragam, dan perlengkapan belajar.' },
          { icon: 'utensils', title: 'Gizi anak', text: 'Makanan bergizi dan susu setiap pekan.' },
          { icon: 'bookopen', title: 'Bimbingan belajar & mengaji', text: 'Pendampingan belajar oleh relawan.' },
        ] }),
        b('about', { eyebrow: 'Kisah dari lapangan', title: '“Saya ingin jadi guru,” kata Dinda', text: 'Dinda (10 tahun) hampir berhenti sekolah setelah ayahnya wafat. Dengan beasiswa dari para donatur, kini ia kembali belajar dan rajin mengaji setiap sore. Masih banyak Dinda lain yang menunggu uluran tangan kita.\n\n[Ganti dengan kisah nyata penerima manfaat — dengan izin keluarga]', bullets: '', image: img('1606092195730-5d7b9af1efc5', 1200), layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'no', cta: 'Bantu sekarang', ctaLink: '#kado' }),
        styled(b('steps', { title: 'Cara berdonasi', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'creditcard', title: 'Transfer atau QRIS', text: 'Ke rekening resmi yayasan di bawah ini.' },
          { icon: 'messagecircle', title: 'Konfirmasi', text: 'Kirim bukti transfer lewat WhatsApp.' },
          { icon: 'filetext', title: 'Terima laporan', text: 'Laporan penyaluran dikirim setiap bulan.' },
        ] }), { bg: 'muted' }),
        b('gift', { title: 'Salurkan donasi', subtitle: 'Mohon tambahkan kode unik 001 di akhir nominal agar mudah kami catat. Konfirmasi lewat WhatsApp setelah transfer.', accounts: [
          { bank: 'Bank Syariah Indonesia', number: '0000000000', holder: 'a.n. [isi nama rekening yayasan]' },
          { bank: 'BCA', number: '0000000000', holder: 'a.n. [isi nama rekening yayasan]' },
        ], qris: '', addressLabel: '', address: '' }),
        b('gallery', { title: 'Kegiatan', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1614113036347-9f60df80730a', 1000), caption: '' }, { image: img('1502086223501-7ea6ecd79368', 1000), caption: '' }, { image: img('1761839259484-4741afbbdcbf', 1000), caption: '' },
        ] }),
        sampleReviews('Kata donatur', [
          { quote: 'Laporannya rutin dan rinci. Saya tenang berdonasi di sini.', name: 'Ibu Mira', role: 'Donatur tetap' },
          { quote: 'Bisa memilih program, jadi tahu donasi saya untuk apa.', name: 'Pak Yudi', role: 'Donatur' },
          { quote: 'Relawannya ramah dan kegiatannya nyata.', name: 'Salsa', role: 'Relawan' },
        ]),
        b('faq', { title: 'Transparansi & pertanyaan umum', layout: 'single', openFirst: 'yes', items: [
          { q: 'Bagaimana saya tahu donasi tersalurkan?', a: 'Laporan penyaluran dan keuangan dikirim setiap bulan ke donatur dan diumumkan di media sosial kami.' },
          { q: 'Apakah yayasan berbadan hukum?', a: '[Isi nomor SK Kemenkumham / izin yayasan]' },
          { q: 'Bisa berdonasi rutin?', a: 'Bisa. Hubungi kami untuk menjadi donatur tetap bulanan.' },
          { q: 'Bagaimana menjadi relawan?', a: 'Klik tombol WhatsApp dan sampaikan minat Anda.' },
        ] }),
        styled(b('cta', { title: 'Ingin jadi relawan?', text: 'Bantu mengajar, mendampingi kegiatan, atau berbagi keahlian Anda.', cta: 'Gabung relawan', link: 'wa', cta2: '', link2: '', tone: 'dark', align: 'center', size: 'md' }), {}),
        foot('Yayasan Cahaya Harapan', 'Bersama untuk anak yatim & dhuafa.', { instagram: '@cahayaharapan' }),
      ],
    },
  },
]
