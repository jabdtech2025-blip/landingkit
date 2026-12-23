import { b, foot, img, inDays, styled, theme, type Template } from './templateKit'

export const inviteTemplates: Template[] = [
  {
    id: 'undangan-nikah',
    category: 'undangan',
    name: 'Undangan Pernikahan',
    description: 'Elegan bernuansa krem & perunggu: sampul "Buka Undangan", nama tamu, kisah, acara, amplop digital, ucapan.',
    keywords: 'nikah walimah resepsi akad wedding',
    content: {
      theme: theme({
        primary: '#8a5a3c', font: 'Lora', headingFont: 'Playfair Display', radius: 'none', scale: 'lg', headingWeight: '600', headingTracking: 'normal', lineHeight: 'relaxed',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'flat', container: 'narrow', spacing: 'airy', anim: 'fade',
        colors: { bg: '#fbf7f2', surface: '#f3eadf', text: '#3b2f28', muted: '#7d6b5f', border: '#e6d9c8', accent: '#b08968' },
      }),
      seo: { title: 'The Wedding of Rina & Andi', description: 'Dengan penuh syukur, kami mengundang Anda untuk hadir di hari bahagia kami.', whatsapp: '' },
      blocks: [
        b('cover', { eyebrow: 'The Wedding of', title: 'Rina & Andi', subtitle: 'Sabtu, 20 Juni 2027', guestLabel: 'Kepada Yth. Bapak/Ibu/Saudara/i', guest: '{{tamu}}', note: 'Mohon maaf apabila ada kesalahan penulisan nama atau gelar.', button: 'Buka Undangan', image: img('1519741497674-611481863552'), overlay: '45', tone: 'light' }),
        b('music', { url: '', title: 'Musik latar', autoplay: 'yes', position: 'right' }),
        styled(b('hero', { badge: 'Kami menikah', title: 'Rina & Andi', subtitle: '“Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya.” — QS. Ar-Rum: 21', cta: 'Lihat detail acara', ctaLink: '#acara', cta2: '', layout: 'center', minHeight: 'screen', titleSize: 'xl' }),
          { bg: 'image', bgImage: img('1465495976277-4387d4b0b4c6'), overlay: '55', text: 'light' }),
        b('team', { title: 'Kedua Mempelai', subtitle: 'Dengan memohon rahmat dan rida Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:', columns: '2', photoStyle: 'circle', look: 'plain', items: [
          { image: img('1599142296733-1c1f2073e6de', 800), name: 'Rina Maharani, S.Pd.', role: 'Putri kedua Bapak Hasan & Ibu Fatimah', bio: '', link: '' },
          { image: img('1606800052052-a08af7148866', 800), name: 'Andi Pratama, S.T.', role: 'Putra pertama Bapak Surya & Ibu Lestari', bio: '', link: '' },
        ] }),
        styled(b('steps', { title: 'Kisah Kami', subtitle: 'Perjalanan singkat hingga hari ini.', layout: 'vertical', marker: 'icon', items: [
          { icon: 'heart', title: '2022 — Pertama bertemu', text: 'Dipertemukan dalam kegiatan kampus. Berawal dari obrolan sederhana yang tak pernah terasa cukup.' },
          { icon: 'gift', title: '2026 — Lamaran', text: 'Dengan restu kedua keluarga, kami memutuskan melangkah ke jenjang yang lebih serius.' },
          { icon: 'calendar', title: '2027 — Hari bahagia', text: 'Insya Allah kami akan mengucap janji suci. Kehadiran dan doa Anda sangat berarti bagi kami.' },
        ] }), { bg: 'muted' }),
        b('eventinfo', { title: 'Waktu & Tempat', subtitle: 'Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.', items: [
          { name: 'Akad Nikah', date: inDays(180, '08:00'), endTime: '10:00', place: 'Masjid Al-Ikhlas', address: 'Jl. Melati No. 10, Kota Anda', map: '' },
          { name: 'Resepsi', date: inDays(180, '11:00'), endTime: '14:00', place: 'Gedung Serbaguna Mawar', address: 'Jl. Mawar No. 5, Kota Anda', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'cards' }),
        styled(b('countdown', { title: 'Menuju Hari Bahagia', text: 'Simpan tanggalnya, ya.', until: inDays(180, '08:00').replace('T', ' '), look: 'outline', showSeconds: 'no', card: 'no', cta: '', link: '' }),
          { bg: 'image', bgImage: img('1519225421980-715cb0215aed'), overlay: '60', text: 'light' }),
        b('gallery', { title: 'Momen Kami', columns: '3', ratio: '3/4', gap: 'sm', zoom: 'yes', items: [
          { image: img('1511285560929-80b456fea0bc', 900), caption: '' }, { image: img('1520854221256-17451cc331bf', 900), caption: '' }, { image: img('1532712938310-34cb3982ef74', 900), caption: '' },
          { image: img('1469371670807-013ccf25f16a', 900), caption: '' }, { image: img('1757589227072-0dd17af42433', 900), caption: '' }, { image: img('1769812343353-ae6ca1250bc2', 900), caption: '' },
        ] }),
        styled(b('gift', { title: 'Amplop Digital', subtitle: 'Doa restu Anda adalah karunia yang sangat berarti. Namun jika ingin memberi tanda kasih, Anda dapat mengirimkannya melalui:', accounts: [
          { bank: 'BCA', number: '0000000000', holder: 'a.n. Nama Mempelai Wanita' },
          { bank: 'Bank Syariah Indonesia', number: '0000000000', holder: 'a.n. Nama Mempelai Pria' },
        ], qris: '', addressLabel: 'Kirim kado ke alamat', address: 'Alamat penerima kado' }), { bg: 'muted' }),
        b('wishes', { title: 'Ucapan & Doa', subtitle: 'Tuliskan ucapan dan doa terbaik untuk kedua mempelai.', button: 'Kirim Ucapan', success: 'Terima kasih atas ucapan dan doanya 🤍', limit: '20', showForm: 'yes' }),
        styled(b('text', { eyebrow: 'Wassalamu’alaikum Warahmatullahi Wabarakatuh', title: 'Terima kasih', body: 'Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami ucapkan terima kasih.\n\nKami yang berbahagia,\n**Rina & Andi** beserta keluarga besar', align: 'center', size: 'md', width: 'narrow' }),
          { bg: 'image', bgImage: img('1511285560929-80b456fea0bc'), overlay: '60', text: 'light', padding: 'xl' }),
        foot('Rina & Andi', 'Terima kasih atas doa dan kehadiran Anda.', { layout: 'centered', showWa: 'no' }),
      ],
    },
  },
  {
    id: 'undangan-khitanan',
    category: 'undangan',
    name: 'Undangan Khitanan / Aqiqah',
    description: 'Hangat dan ceria: sampul bernama tamu, doa, profil anak, acara, hitung mundur, kado, dan doa tamu.',
    keywords: 'sunatan khitan tasyakuran aqiqah syukuran anak',
    content: {
      theme: theme({
        primary: '#0f766e', font: 'Nunito', headingFont: 'Fraunces', radius: 'xl', scale: 'md', headingWeight: '700', headingTracking: 'normal',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'shadow', container: 'narrow', spacing: 'airy', anim: 'up', pattern: 'dots',
        colors: { bg: '#f7fbf9', surface: '#e6f4ef', text: '#17332e', muted: '#55716b', border: '#d3e8e1', accent: '#f59e0b' },
      }),
      seo: { title: 'Tasyakuran Khitanan Muhammad Fatih', description: 'Kami mengundang Anda untuk hadir dan mendoakan putra kami.', whatsapp: '' },
      blocks: [
        b('cover', { eyebrow: 'Undangan Tasyakuran Khitanan', title: 'Muhammad Fatih', subtitle: 'Ahad, 14 Februari 2027', guestLabel: 'Kepada Yth.', guest: '{{tamu}}', note: '', button: 'Buka Undangan', image: img('1542037104857-ffbb0b9155fb'), overlay: '45', tone: 'light' }),
        b('music', { url: '', title: 'Musik latar', autoplay: 'yes', position: 'right' }),
        styled(b('hero', { badge: 'Bismillahirrahmanirrahim', title: 'Tasyakuran Khitanan', subtitle: 'Dengan memohon rahmat Allah SWT, kami bermaksud menyelenggarakan tasyakuran khitanan putra kami. Semoga menjadi anak yang saleh, sehat, dan berbakti.', cta: 'Lihat waktu & tempat', ctaLink: '#acara', cta2: '', layout: 'center', minHeight: 'tall', titleSize: 'lg' }),
          { bg: 'image', bgImage: img('1529180979161-06b8b6d6f2be'), overlay: '55', text: 'light' }),
        b('about', { eyebrow: 'Putra kami', title: 'Muhammad Fatih Al-Fatah', text: 'Putra pertama dari Bapak Ahmad Fauzi & Ibu Siti Aisyah. Kami memohon doa agar ananda tumbuh menjadi anak yang saleh, berilmu, dan menyejukkan hati orang tua.', image: img('1502086223501-7ea6ecd79368', 1000), layout: 'split', imageRatio: '1/1', imageStyle: 'circle', valign: 'center', reverse: 'no', bullets: '', cta: '', ctaLink: '' }),
        styled(b('text', { eyebrow: 'Doa untuk ananda', title: '“Rabbi hab lī minaṣ-ṣāliḥīn”', body: 'Ya Tuhanku, anugerahkanlah kepadaku (seorang anak) yang termasuk orang-orang yang saleh. — QS. As-Saffat: 100', align: 'center', size: 'md', width: 'narrow' }), { bg: 'muted' }),
        b('eventinfo', { title: 'Waktu & Tempat', subtitle: 'Kehadiran dan doa Bapak/Ibu/Saudara/i merupakan kebahagiaan bagi kami.', items: [
          { name: 'Tasyakuran', date: inDays(90, '10:00'), endTime: '13:00', place: 'Kediaman Keluarga', address: 'Jl. Kenanga No. 7, Kota Anda', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'cards' }),
        b('countdown', { title: 'Hitung mundur', text: '', until: inDays(90, '10:00').replace('T', ' '), look: 'boxes', showSeconds: 'no', card: 'yes', cta: '', link: '' }),
        b('gallery', { title: 'Galeri keluarga', columns: '3', ratio: '1/1', gap: 'sm', zoom: 'yes', items: [
          { image: img('1588979355313-6711a095465f', 900), caption: '' }, { image: img('1761839258657-457dda39b5cc', 900), caption: '' }, { image: img('1614113036347-9f60df80730a', 900), caption: '' },
        ] }),
        styled(b('gift', { title: 'Tanda kasih', subtitle: 'Doa Anda adalah hadiah terbaik. Bagi yang ingin berbagi tanda kasih, dapat melalui:', accounts: [{ bank: 'Bank Syariah Indonesia', number: '0000000000', holder: 'a.n. Nama Orang Tua' }], qris: '', addressLabel: '', address: '' }), { bg: 'muted' }),
        b('wishes', { title: 'Doa untuk Fatih', subtitle: 'Tuliskan doa dan harapan terbaik untuk ananda.', button: 'Kirim doa', success: 'Jazakumullahu khairan atas doanya 🤲', limit: '20', showForm: 'yes' }),
        foot('Keluarga Bapak Ahmad Fauzi', 'Jazakumullahu khairan atas doa dan kehadiran Anda.', { layout: 'centered', showWa: 'no' }),
      ],
    },
  },
  {
    id: 'undangan-ultah',
    category: 'undangan',
    name: 'Undangan Ulang Tahun',
    description: 'Meriah dan penuh warna: sampul, profil yang berulang tahun, acara, hitung mundur, konfirmasi hadir, ucapan.',
    keywords: 'ulang tahun birthday pesta anak party',
    content: {
      theme: theme({
        primary: '#db2777', font: 'Nunito', headingFont: 'Bricolage Grotesque', radius: 'xl', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'gradient', size: 'lg', shadow: true, uppercase: false }, card: 'shadow', container: 'narrow', spacing: 'normal', anim: 'zoom', pattern: 'dots',
        colors: { bg: '#fff7fb', surface: '#fde7f2', text: '#3b1d2e', muted: '#8a5a75', border: '#f7d0e3', accent: '#f59e0b' },
      }),
      seo: { title: 'Pesta Ulang Tahun Alya ke-7', description: 'Ayo datang ke pesta ulang tahun Alya!', whatsapp: '' },
      blocks: [
        b('cover', { eyebrow: 'You’re invited!', title: 'Alya’s 7th Birthday', subtitle: 'Sabtu, 6 Maret 2027', guestLabel: 'Untuk', guest: '{{tamu}}', note: '', button: 'Buka Undangan', image: img('1530103862676-de8c9debad1d'), overlay: '35', tone: 'light' }),
        b('hero', { badge: '🎈 Pesta ulang tahun', title: 'Alya genap\n7 tahun!', subtitle: 'Ayo rayakan bersama dengan permainan, kue, dan banyak keseruan. Kehadiranmu bikin pestanya makin seru!', cta: 'Konfirmasi hadir', ctaLink: '#form', cta2: 'Lihat lokasi', cta2Link: '#acara', layout: 'split', image: img('1741969494307-55394e3e4071', 1200), imageRatio: '4/3', imageStyle: 'tilt', titleSize: 'lg' }),
        b('features', { title: 'Yang seru di pesta', subtitle: '', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'center', items: [
          { icon: 'gift', title: 'Tiup lilin & kue', text: 'Kue ulang tahun spesial dan doa bersama.' },
          { icon: 'sparkles', title: 'Permainan & hadiah', text: 'Lomba seru untuk anak-anak, ada hadiah untuk semua.' },
          { icon: 'camera', title: 'Photo booth', text: 'Pojok foto lucu untuk kenang-kenangan.' },
        ] }),
        b('eventinfo', { title: 'Kapan & di mana', subtitle: 'Jangan sampai ketinggalan, ya!', items: [
          { name: 'Pesta ulang tahun', date: inDays(75, '15:00'), endTime: '18:00', place: 'Rumah Alya', address: 'Jl. Anggrek No. 3, Kota Anda', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'cards' }),
        styled(b('countdown', { title: 'Pesta dimulai dalam', text: '', until: inDays(75, '15:00').replace('T', ' '), look: 'boxes', showSeconds: 'yes', card: 'yes', cta: '', link: '' }), { bg: 'muted' }),
        b('gallery', { title: 'Alya dari tahun ke tahun', columns: '3', ratio: '1/1', gap: 'md', zoom: 'yes', items: [
          { image: img('1617331140180-e8262094733a', 900), caption: 'Tahun pertama' }, { image: img('1606092195730-5d7b9af1efc5', 900), caption: 'Main bersama teman' }, { image: img('1531956531700-dc0ee0f1f9a5', 900), caption: 'Pesta tahun lalu' },
        ] }),
        b('form', { title: 'Konfirmasi kehadiran', text: 'Bantu kami menyiapkan kue dan bingkisan secukupnya 🎁', layout: 'card', button: 'Kirim konfirmasi', success: 'Terima kasih! Sampai jumpa di pesta 🎉', afterSubmit: 'message', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'full' },
          { label: 'Hadir?', type: 'radio', options: 'Ya, hadir\nMaaf, tidak bisa', required: 'yes', width: 'full' },
          { label: 'Jumlah anak yang ikut', type: 'number', options: '', required: 'no', width: 'half' },
          { label: 'Jumlah orang dewasa', type: 'number', options: '', required: 'no', width: 'half' },
        ] }),
        b('wishes', { title: 'Ucapan untuk Alya', subtitle: 'Kirim doa dan ucapan selamat ulang tahun.', button: 'Kirim ucapan', success: 'Terima kasih atas ucapannya! 💖', limit: '20', showForm: 'yes' }),
        foot('Alya’s Birthday', 'Sampai jumpa di pesta!', { layout: 'centered', showWa: 'no' }),
      ],
    },
  },
]
