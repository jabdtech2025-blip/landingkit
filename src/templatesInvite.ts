import { b, inDays, type Template } from './templateKit'
import type { Theme } from './types'

const serif = (primary: string, accent: string, bg: string, surface: string, head = 'Playfair Display', body = 'Lora'): Theme => ({
  primary, font: body, headingFont: head, radius: 'none', mode: 'light', scale: 'lg', headingWeight: '600', headingTracking: 'normal',
  button: { shape: 'square', style: 'solid', size: 'md' }, card: 'flat', container: 'narrow', spacing: 'airy', anim: 'fade', pattern: 'none',
  colors: { bg, surface, text: '#292524', muted: '#78716c', border: '#e7e0d6', accent },
})

export const inviteTemplates: Template[] = [
  {
    id: 'undangan-nikah',
    category: 'undangan',
    name: 'Undangan Pernikahan',
    description: 'Sampul "Buka Undangan", nama tamu, musik, amplop digital, ucapan.',
    content: {
      theme: serif('#9a6b4f', '#b08968', '#fbf7f2', '#f3ebe1'),
      seo: { title: 'The Wedding of Rina & Andi', description: 'Kami mengundang Anda untuk hadir di hari bahagia kami.', whatsapp: '' },
      blocks: [
        b('cover', { eyebrow: 'The Wedding of', title: 'Rina & Andi', subtitle: 'Sabtu, 20 Desember 2026', guestLabel: 'Kepada Yth. Bapak/Ibu/Saudara/i', guest: '{{tamu}}', note: 'Mohon maaf apabila ada kesalahan penulisan nama/gelar.', button: 'Buka Undangan' }),
        b('music', { url: '', title: 'Musik latar', autoplay: 'yes', position: 'right' }),
        b('hero', { badge: 'Kami menikah', title: 'Rina & Andi', subtitle: '"Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan dari jenismu sendiri, agar kamu merasa tenteram kepadanya." (QS. Ar-Rum: 21)', cta: 'Lihat detail acara', ctaLink: '#acara', cta2: '', layout: 'center', minHeight: 'screen' }),
        b('team', { title: 'Mempelai', subtitle: 'Dengan memohon rahmat dan ridho Allah SWT', columns: '2', photoStyle: 'circle', look: 'plain', items: [
          { image: '', name: 'Rina Maharani, S.Pd', role: 'Putri dari Bpk. Hasan & Ibu Fatimah', bio: '', link: '' },
          { image: '', name: 'Andi Pratama, S.T', role: 'Putra dari Bpk. Surya & Ibu Lestari', bio: '', link: '' },
        ] }),
        b('eventinfo', { title: 'Detail Acara', subtitle: 'Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.', items: [
          { name: 'Akad Nikah', date: inDays(60, '08:00'), endTime: '10:00', place: 'Masjid Al-Ikhlas', address: 'Jl. Melati No. 10, Bandung', map: '' },
          { name: 'Resepsi', date: inDays(60, '11:00'), endTime: '14:00', place: 'Gedung Serbaguna Mawar', address: 'Jl. Mawar No. 5, Bandung', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'cards' }),
        b('countdown', { title: 'Menuju Hari Bahagia', until: inDays(60, '08:00').replace('T', ' ') }),
        b('gallery', { title: 'Galeri Kami', columns: '3', items: [{ image: '', caption: '' }, { image: '', caption: '' }, { image: '', caption: '' }] }),
        b('gift', { title: 'Amplop Digital', subtitle: 'Doa restu Anda adalah hadiah terbaik. Bila ingin berbagi tanda kasih, dapat melalui:', accounts: [
          { bank: 'BCA', number: '1234567890', holder: 'a.n. Rina Maharani' },
          { bank: 'Mandiri', number: '9876543210', holder: 'a.n. Andi Pratama' },
        ], qris: '', addressLabel: 'Kirim kado ke alamat', address: 'Jl. Melati No. 10, Bandung 40111' }),
        b('wishes', { title: 'Ucapan & Doa', subtitle: 'Tuliskan ucapan dan doa terbaik untuk kedua mempelai.', button: 'Kirim Ucapan', success: 'Terima kasih atas ucapan dan doanya 🤍', limit: '20', showForm: 'yes' }),
        b('footer', { brand: 'Rina & Andi', text: 'Terima kasih atas doa dan kehadiran Anda.' }),
      ],
    },
  },
  {
    id: 'undangan-khitanan',
    category: 'undangan',
    name: 'Khitanan / Aqiqah / Syukuran',
    description: 'Undangan acara keluarga: nama tamu, jadwal, peta, ucapan.',
    content: {
      theme: serif('#0f766e', '#b45309', '#fbfaf5', '#eef5f1', 'Fraunces', 'Nunito'),
      seo: { title: 'Undangan Syukuran Khitanan Muhammad Fadil', description: 'Kami mengundang Bapak/Ibu/Saudara/i dalam acara syukuran khitanan putra kami.', whatsapp: '' },
      blocks: [
        b('cover', { eyebrow: 'Undangan Syukuran', title: 'Khitanan\nMuhammad Fadil', subtitle: 'Bersama keluarga besar Bpk. Ahmad & Ibu Aisyah', guestLabel: 'Kepada Yth.', guest: '{{tamu}}', note: '', button: 'Buka Undangan' }),
        b('music', { url: '', title: 'Musik latar', autoplay: 'yes', position: 'right' }),
        b('text', { eyebrow: 'Assalamu\'alaikum Wr. Wb.', title: 'Syukuran Khitanan', body: 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud mengadakan syukuran khitanan putra kami **Muhammad Fadil**. Kehadiran dan doa restu Bapak/Ibu/Saudara/i sangat kami harapkan.', align: 'center', size: 'lg', width: 'narrow' }),
        b('eventinfo', { title: 'Waktu & Tempat', subtitle: '', items: [
          { name: 'Syukuran & Doa Bersama', date: inDays(30, '10:00'), endTime: '13:00', place: 'Kediaman Keluarga Bpk. Ahmad', address: 'Jl. Kenanga No. 8, Yogyakarta', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'cards' }),
        b('wishes', { title: 'Ucapan & Doa', subtitle: 'Doa terbaik Anda untuk ananda Fadil.', button: 'Kirim Ucapan', success: 'Jazakumullahu khairan atas doanya 🤍', limit: '20', showForm: 'yes' }),
        b('footer', { brand: 'Keluarga Bpk. Ahmad', text: 'Wassalamu\'alaikum Wr. Wb.' }),
      ],
    },
  },
  {
    id: 'undangan-ultah',
    category: 'undangan',
    name: 'Undangan Ulang Tahun',
    description: 'Pesta ulang tahun / tasyakuran dengan RSVP dan peta.',
    content: {
      theme: { ...serif('#be185d', '#f59e0b', '#fff9f5', '#fdecef', 'DM Serif Display', 'Nunito'), radius: 'xl', button: { shape: 'pill', style: 'solid', size: 'md' }, card: 'shadow' },
      seo: { title: 'Ulang Tahun Aisyah ke-7', description: 'Yuk hadir di pesta ulang tahun Aisyah yang ke-7!', whatsapp: '' },
      blocks: [
        b('cover', { eyebrow: 'You\'re invited', title: 'Aisyah\nBerusia 7 Tahun!', subtitle: 'Pesta ulang tahun penuh keceriaan', guestLabel: 'Untuk', guest: '{{tamu}}', note: '', button: 'Buka Undangan' }),
        b('hero', { badge: '🎉 Birthday Party', title: 'Ulang Tahun Aisyah ke-7', subtitle: 'Datang dan rayakan bersama kami — ada games, kue, dan hadiah!', cta: 'Konfirmasi hadir', ctaLink: '#form', cta2: 'Lihat lokasi', cta2Link: '#acara', layout: 'center' }),
        b('eventinfo', { title: 'Kapan & Di Mana', subtitle: '', items: [
          { name: 'Pesta Ulang Tahun', date: inDays(21, '15:00'), endTime: '18:00', place: 'Taman Bermain Ceria', address: 'Jl. Pelangi No. 3, Surabaya', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'cards' }),
        b('countdown', { title: 'Hitung Mundur Pesta', until: inDays(21, '15:00').replace('T', ' ') }),
        b('form', { title: 'Konfirmasi Kehadiran (RSVP)', text: 'Mohon konfirmasi agar kami dapat menyiapkan tempat.', button: 'Kirim RSVP', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes' },
          { label: 'Jumlah yang hadir', type: 'select', options: '1, 2, 3, 4, 5+', required: 'yes' },
          { label: 'Ucapan', type: 'textarea', options: '', required: 'no' },
        ] }),
        b('wishes', { title: 'Ucapan untuk Aisyah', subtitle: '', button: 'Kirim Ucapan', success: 'Terima kasih! 🎂', limit: '20', showForm: 'yes' }),
        b('footer', { brand: 'Keluarga Aisyah', text: 'Sampai jumpa di pesta!' }),
      ],
    },
  },
]
