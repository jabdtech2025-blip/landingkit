import { b, inDays, type Template } from './templateKit'
import type { Theme } from './types'

const th = (primary: string, font: string, headingFont: string, extra: Partial<Theme> = {}): Theme => ({
  primary, font, headingFont, radius: 'xl', mode: 'light', scale: 'md', headingWeight: '700', headingTracking: 'normal',
  button: { shape: 'rounded', style: 'solid', size: 'md' }, card: 'shadow', container: 'normal', spacing: 'normal', anim: 'up', pattern: 'none',
  ...extra,
})
const wa = (n = '6281234567890') => n
const nav = (brand: string, cta: string, links: { label: string; link: string }[]) => b('navbar', { brand, cta, ctaLink: 'wa', links })
const form = (title: string, text: string, fields: [string, string, string?][], button = 'Kirim') =>
  b('form', { title, text, button, formFields: fields.map(([label, type, options]) => ({ label, type, options: options ?? '', required: label === 'Nama' || type === 'tel' ? 'yes' : 'no' })) })

export const bizTemplates: Template[] = [
  {
    id: 'resto-kafe', category: 'bisnis', name: 'Restoran / Kafe', description: 'Menu andalan, jam buka, lokasi, reservasi via WhatsApp.',
    content: {
      theme: th('#b45309', 'Nunito', 'Playfair Display', { mode: 'dark', colors: { bg: '#1c1410', surface: '#2a1f18', text: '#fdf6ec', muted: '#c9b8a6', border: '#3d2e22', accent: '#f59e0b' } }),
      seo: { title: 'Kopi Senja — Kafe & Resto', description: 'Kopi spesial dan hidangan rumahan di pusat kota. Reservasi via WhatsApp.', whatsapp: wa() },
      blocks: [
        nav('Kopi Senja', 'Reservasi', [{ label: 'Menu', link: '#produk' }, { label: 'Tentang', link: '#tentang' }, { label: 'Lokasi', link: '#kontak' }]),
        b('hero', { badge: 'Buka setiap hari 08.00–22.00', title: 'Kopi hangat,\nhidangan rumahan', subtitle: 'Tempat nyaman untuk bekerja, bertemu teman, dan menikmati makan malam.', cta: 'Reservasi meja', ctaLink: 'wa', cta2: 'Lihat menu', cta2Link: '#produk', layout: 'split', rating: '4.8/5 dari 600+ ulasan' }),
        b('products', { title: 'Menu andalan', subtitle: 'Dibuat segar setiap hari.', button: 'Pesan', items: [
          { image: '', name: 'Kopi Susu Gula Aren', price: 'Rp24.000', oldPrice: '', desc: 'Espresso, susu segar, gula aren.', link: '' },
          { image: '', name: 'Nasi Ayam Bakar Madu', price: 'Rp38.000', oldPrice: '', desc: 'Dengan sambal matah dan lalapan.', link: '' },
          { image: '', name: 'Croffle Karamel', price: 'Rp28.000', oldPrice: '', desc: 'Renyah di luar, lembut di dalam.', link: '' },
        ] }),
        b('about', { eyebrow: 'Cerita kami', title: 'Dari dapur kecil, untuk Anda', text: 'Kami memulai dari kecintaan pada kopi dan masakan rumah. Setiap menu dibuat dengan bahan pilihan dari petani dan pemasok lokal.', bullets: 'Biji kopi lokal pilihan\nWi-Fi cepat & colokan di setiap meja\nRuang non-rokok dan area outdoor' }),
        b('gallery', { title: 'Suasana', columns: '3', items: [{ image: '', caption: '' }, { image: '', caption: '' }, { image: '', caption: '' }] }),
        b('testimonials', { title: 'Kata pengunjung', items: [{ quote: 'Tempat favorit untuk kerja remote, kopinya enak.', name: 'Dimas', role: 'Pelanggan', avatar: '' }, { quote: 'Ayam bakarnya juara, porsi pas.', name: 'Nina', role: 'Pelanggan', avatar: '' }] }),
        b('contact', { title: 'Kunjungi kami', address: 'Jl. Merdeka No. 21, Bandung', phone: '0812-3456-7890', hours: 'Setiap hari, 08.00–22.00', map: 'Jl. Merdeka Bandung' }),
        b('footer', { brand: 'Kopi Senja', text: 'Kopi & hidangan rumahan', instagram: '@kopisenja' }),
      ],
    },
  },
  {
    id: 'salon-barber', category: 'bisnis', name: 'Salon / Barbershop', description: 'Layanan & harga, galeri hasil, booking via WhatsApp.',
    content: {
      theme: th('#111827', 'Inter', 'Bricolage Grotesque', { radius: 'md', headingWeight: '800', headingTracking: 'tight', colors: { accent: '#d4a373' } }),
      seo: { title: 'Gentleman Cut — Barbershop', description: 'Potong rambut, cukur, dan perawatan pria. Booking mudah via WhatsApp.', whatsapp: wa() },
      blocks: [
        nav('Gentleman Cut', 'Booking', [{ label: 'Layanan', link: '#harga' }, { label: 'Galeri', link: '#galeri' }, { label: 'Lokasi', link: '#kontak' }]),
        b('hero', { badge: 'Walk-in & booking', title: 'Tampil rapi,\npercaya diri', subtitle: 'Barber berpengalaman, alat steril, suasana santai.', cta: 'Booking sekarang', ctaLink: 'wa', cta2: 'Lihat harga', cta2Link: '#harga', layout: 'center' }),
        b('pricing', { title: 'Layanan & harga', subtitle: '', items: [
          { name: 'Haircut', price: 'Rp50.000', period: '', features: 'Konsultasi gaya\nCuci & styling', cta: 'Booking', link: 'wa', highlight: 'no' },
          { name: 'Haircut + Shave', price: 'Rp80.000', period: '', features: 'Haircut\nCukur kumis & jenggot\nHot towel', cta: 'Booking', link: 'wa', highlight: 'yes' },
          { name: 'Premium', price: 'Rp150.000', period: '', features: 'Haircut + shave\nCreambath\nPijat kepala', cta: 'Booking', link: 'wa', highlight: 'no' },
        ] }),
        b('gallery', { title: 'Hasil karya', columns: '3', items: [{ image: '', caption: '' }, { image: '', caption: '' }, { image: '', caption: '' }] }),
        b('team', { title: 'Barber kami', subtitle: '', columns: '3', photoStyle: 'circle', look: 'plain', items: [{ image: '', name: 'Rizky', role: 'Head Barber', bio: '8 tahun pengalaman', link: '' }, { image: '', name: 'Bayu', role: 'Barber', bio: 'Spesialis fade', link: '' }] }),
        b('faq', { title: 'Pertanyaan umum', items: [{ q: 'Apakah harus booking?', a: 'Walk-in diterima, tapi booking lebih pasti dapat jam.' }, { q: 'Metode bayar?', a: 'Tunai, transfer, dan QRIS.' }] }),
        b('contact', { title: 'Lokasi & jam buka', address: 'Jl. Sudirman No. 5, Jakarta', phone: '0812-3456-7890', hours: 'Senin–Minggu, 10.00–21.00', map: 'Jl. Sudirman Jakarta' }),
        b('footer', { brand: 'Gentleman Cut', instagram: '@gentlemancut' }),
      ],
    },
  },
  {
    id: 'klinik', category: 'bisnis', name: 'Klinik / Praktik Dokter', description: 'Layanan, dokter, jam praktik, buat janji.',
    content: {
      theme: th('#0891b2', 'Nunito', 'Nunito', { headingWeight: '800', colors: { surface: '#f0f9ff', accent: '#10b981' } }),
      seo: { title: 'Klinik Sehat Sentosa', description: 'Layanan kesehatan keluarga, dokter berpengalaman, buat janji online.', whatsapp: wa() },
      blocks: [
        nav('Klinik Sehat Sentosa', 'Buat janji', [{ label: 'Layanan', link: '#fitur' }, { label: 'Dokter', link: '#tim' }, { label: 'Kontak', link: '#kontak' }]),
        b('hero', { badge: 'Pendaftaran online', title: 'Kesehatan keluarga\ndalam perawatan terbaik', subtitle: 'Dokter ramah, pelayanan cepat, dan fasilitas nyaman.', cta: 'Buat janji via WhatsApp', ctaLink: 'wa', cta2: 'Lihat layanan', cta2Link: '#fitur', layout: 'split', trust: 'Dokter berizin resmi\nTanpa antre panjang\nMenerima BPJS & asuransi' }),
        b('features', { title: 'Layanan kami', items: [
          { icon: 'heart', title: 'Dokter umum', text: 'Pemeriksaan dan konsultasi kesehatan harian.' },
          { icon: 'smile', title: 'Dokter gigi', text: 'Scaling, tambal, dan perawatan gigi anak.' },
          { icon: 'shield', title: 'Imunisasi & vaksin', text: 'Jadwal lengkap untuk anak dan dewasa.' },
        ] }),
        b('steps', { title: 'Cara berobat', subtitle: '', items: [{ icon: 'phone', title: 'Buat janji', text: 'Chat WhatsApp atau isi formulir.' }, { icon: 'clock', title: 'Datang sesuai jadwal', text: 'Tanpa antre lama.' }, { icon: 'check', title: 'Pemeriksaan', text: 'Ditangani dokter dan tim medis.' }], layout: 'horizontal', marker: 'number' }),
        b('team', { title: 'Dokter kami', subtitle: '', columns: '3', photoStyle: 'circle', look: 'card', items: [{ image: '', name: 'dr. Ayu Lestari', role: 'Dokter Umum', bio: 'Praktik Senin–Sabtu', link: '' }, { image: '', name: 'drg. Bima', role: 'Dokter Gigi', bio: 'Praktik Selasa–Jumat', link: '' }] }),
        b('faq', { title: 'Pertanyaan umum', items: [{ q: 'Apakah menerima BPJS?', a: 'Ya, untuk faskes tingkat pertama. Bawa kartu dan KTP.' }, { q: 'Apakah ada layanan darurat?', a: 'Untuk kondisi darurat, segera ke IGD terdekat.' }] }),
        b('contact', { title: 'Jam praktik & lokasi', address: 'Jl. Kesehatan No. 7, Semarang', phone: '0812-3456-7890', hours: 'Senin–Sabtu, 08.00–20.00', map: 'Semarang' }),
        b('footer', { brand: 'Klinik Sehat Sentosa', text: 'Izin praktik No. ………' }),
      ],
    },
  },
  {
    id: 'katering', category: 'bisnis', name: 'Katering / Nasi Box', description: 'Paket menu, harga per porsi, form pesanan.',
    content: {
      theme: th('#16a34a', 'Poppins', 'Bricolage Grotesque', { headingWeight: '800', headingTracking: 'tight', colors: { surface: '#f7fee7', accent: '#f97316' } }),
      seo: { title: 'Katering Bu Wati — Nasi Box & Prasmanan', description: 'Katering untuk kantor, arisan, dan hajatan. Pesan via WhatsApp.', whatsapp: wa() },
      blocks: [
        nav('Katering Bu Wati', 'Pesan', [{ label: 'Paket', link: '#harga' }, { label: 'Testimoni', link: '#testimoni' }, { label: 'Pesan', link: '#form' }]),
        b('hero', { badge: 'Min. order 20 porsi', title: 'Katering enak,\ntepat waktu, harga bersahabat', subtitle: 'Nasi box, tumpeng, dan prasmanan untuk acara kantor, pengajian, dan hajatan.', cta: 'Pesan sekarang', ctaLink: 'wa', cta2: 'Lihat paket', cta2Link: '#harga', layout: 'split' }),
        b('stats', { items: [{ value: '5.000+', label: 'Porsi per bulan' }, { value: '8 tahun', label: 'Berpengalaman' }, { value: '100%', label: 'Bahan segar' }] }),
        b('pricing', { title: 'Paket menu', subtitle: 'Harga per porsi, sudah termasuk kemasan.', items: [
          { name: 'Nasi Box Hemat', price: 'Rp25.000', period: '/porsi', features: 'Nasi, ayam, sayur, kerupuk', cta: 'Pesan', link: 'wa', highlight: 'no' },
          { name: 'Nasi Box Spesial', price: 'Rp38.000', period: '/porsi', features: 'Nasi, ayam/ikan, 2 lauk, buah, air mineral', cta: 'Pesan', link: 'wa', highlight: 'yes' },
          { name: 'Prasmanan', price: 'Rp55.000', period: '/porsi', features: 'Menu lengkap\nTim saji & peralatan\nMin. 50 porsi', cta: 'Pesan', link: 'wa', highlight: 'no' },
        ] }),
        b('steps', { title: 'Cara pesan', subtitle: '', items: [{ icon: 'phone', title: 'Hubungi kami', text: 'Sebutkan tanggal, jumlah, dan menu.' }, { icon: 'check', title: 'Konfirmasi & DP', text: 'DP 50% untuk mengunci jadwal.' }, { icon: 'truck', title: 'Antar tepat waktu', text: 'Diantar ke lokasi acara.' }], layout: 'horizontal', marker: 'number' }),
        b('testimonials', { title: 'Kata pelanggan', items: [{ quote: 'Rasanya enak, tamu banyak yang tambah.', name: 'Pak Hendra', role: 'Panitia pengajian', avatar: '' }, { quote: 'Selalu tepat waktu untuk acara kantor.', name: 'Ibu Rini', role: 'HRD', avatar: '' }] }),
        form('Form pesanan', 'Kami balas dalam 1 jam pada jam kerja.', [['Nama', 'text'], ['WhatsApp', 'tel'], ['Tanggal acara', 'date'], ['Jumlah porsi', 'number'], ['Catatan', 'textarea']], 'Kirim pesanan'),
        b('footer', { brand: 'Katering Bu Wati', text: 'Melayani Jabodetabek', instagram: '@kateringbuwati' }),
      ],
    },
  },
  {
    id: 'properti', category: 'bisnis', name: 'Properti / Perumahan', description: 'Unit, fasilitas, simulasi harga, lokasi, form minat.',
    content: {
      theme: th('#1d4ed8', 'Inter', 'Plus Jakarta Sans', { radius: 'md', headingWeight: '800', colors: { accent: '#f59e0b' } }),
      seo: { title: 'Griya Asri Residence — Rumah Cluster Modern', description: 'Rumah cluster dengan cicilan ringan, lokasi strategis, dan lingkungan asri.', whatsapp: wa() },
      blocks: [
        nav('Griya Asri', 'Hubungi', [{ label: 'Tipe', link: '#harga' }, { label: 'Fasilitas', link: '#fitur' }, { label: 'Lokasi', link: '#kontak' }]),
        b('hero', { badge: 'Promo DP 0% bulan ini', title: 'Hunian nyaman\ndi lokasi strategis', subtitle: 'Cluster modern 5 menit dari tol dan stasiun, dengan lingkungan asri dan keamanan 24 jam.', cta: 'Jadwalkan survei', ctaLink: 'wa', cta2: 'Lihat tipe', cta2Link: '#harga', layout: 'split' }),
        b('features', { title: 'Fasilitas', items: [
          { icon: 'shield', title: 'Keamanan 24 jam', text: 'One gate system dan CCTV.' },
          { icon: 'smile', title: 'Taman & playground', text: 'Area bermain anak dan jogging track.' },
          { icon: 'truck', title: 'Akses mudah', text: 'Dekat tol, stasiun, dan pusat belanja.' },
        ] }),
        b('pricing', { title: 'Pilihan tipe', subtitle: 'Harga mulai dari, belum termasuk biaya KPR.', items: [
          { name: 'Tipe 36/72', price: 'Rp650 jt', period: '', features: '2 kamar tidur\n1 kamar mandi\nCarport 1 mobil', cta: 'Tanya unit', link: 'wa', highlight: 'no' },
          { name: 'Tipe 45/84', price: 'Rp820 jt', period: '', features: '3 kamar tidur\n2 kamar mandi\nCarport 1 mobil', cta: 'Tanya unit', link: 'wa', highlight: 'yes' },
        ] }),
        b('gallery', { title: 'Galeri', columns: '3', items: [{ image: '', caption: 'Tampak depan' }, { image: '', caption: 'Ruang keluarga' }, { image: '', caption: 'Taman cluster' }] }),
        b('faq', { title: 'Pertanyaan umum', items: [{ q: 'Apakah bisa KPR?', a: 'Bisa, bekerja sama dengan beberapa bank. Kami bantu proses pengajuan.' }, { q: 'Apakah sertifikat SHM?', a: 'Ya, SHM per unit.' }] }),
        form('Minat unit? Tinggalkan data Anda', 'Tim marketing akan menghubungi untuk jadwal survei.', [['Nama', 'text'], ['WhatsApp', 'tel'], ['Tipe diminati', 'select', 'Tipe 36/72, Tipe 45/84'], ['Rencana pembelian', 'select', 'KPR, Tunai bertahap, Tunai keras']], 'Kirim'),
        b('contact', { title: 'Lokasi & kantor pemasaran', address: 'Jl. Raya Asri No. 1, Depok', phone: '0812-3456-7890', hours: 'Setiap hari, 09.00–17.00', map: 'Depok' }),
        b('footer', { brand: 'Griya Asri Residence', text: 'Ilustrasi hanya contoh; harga dapat berubah.' }),
      ],
    },
  },
  {
    id: 'kursus-bimbel', category: 'bisnis', name: 'Kursus / Bimbel', description: 'Program, jadwal, pengajar, pendaftaran siswa.',
    content: {
      theme: th('#7c3aed', 'Nunito', 'Nunito', { headingWeight: '800', button: { shape: 'pill', style: 'solid', size: 'md' }, colors: { surface: '#f5f3ff', accent: '#f59e0b' } }),
      seo: { title: 'Cerdas Belajar — Bimbel & Kursus', description: 'Bimbel SD–SMA dan kursus bahasa Inggris. Daftar kelas percobaan gratis.', whatsapp: wa() },
      blocks: [
        nav('Cerdas Belajar', 'Daftar', [{ label: 'Program', link: '#harga' }, { label: 'Pengajar', link: '#tim' }, { label: 'Daftar', link: '#form' }]),
        b('hero', { badge: 'Kelas percobaan gratis', title: 'Belajar jadi\nlebih menyenangkan', subtitle: 'Kelas kecil maksimal 8 siswa, pengajar berpengalaman, dan laporan perkembangan tiap bulan.', cta: 'Daftar kelas percobaan', ctaLink: '#form', cta2: 'Lihat program', cta2Link: '#harga', layout: 'split', rating: '4.9/5 dari 300+ orang tua' }),
        b('stats', { items: [{ value: '1.200+', label: 'Siswa alumni' }, { value: '8 siswa', label: 'Maks. per kelas' }, { value: '95%', label: 'Nilai naik' }] }),
        b('pricing', { title: 'Program belajar', subtitle: '', items: [
          { name: 'SD', price: 'Rp250 rb', period: '/bulan', features: 'Matematika & IPA\n2x seminggu', cta: 'Daftar', link: '#form', highlight: 'no' },
          { name: 'SMP/SMA', price: 'Rp350 rb', period: '/bulan', features: 'Mapel pilihan\n3x seminggu\nTryout bulanan', cta: 'Daftar', link: '#form', highlight: 'yes' },
          { name: 'English', price: 'Rp300 rb', period: '/bulan', features: 'Speaking & grammar\n2x seminggu', cta: 'Daftar', link: '#form', highlight: 'no' },
        ] }),
        b('team', { title: 'Pengajar', subtitle: '', columns: '3', photoStyle: 'circle', look: 'plain', items: [{ image: '', name: 'Kak Dewi', role: 'Matematika', bio: 'S1 Pendidikan Matematika', link: '' }, { image: '', name: 'Kak Rama', role: 'IPA', bio: 'S1 Fisika', link: '' }, { image: '', name: 'Miss Tia', role: 'English', bio: 'TOEFL 600', link: '' }] }),
        b('testimonials', { title: 'Kata orang tua', items: [{ quote: 'Anak saya jadi semangat belajar, nilai matematikanya naik.', name: 'Ibu Sari', role: 'Orang tua kelas 5', avatar: '' }] }),
        form('Pendaftaran', 'Isi data berikut, tim kami akan menghubungi untuk jadwal.', [['Nama', 'text'], ['WhatsApp', 'tel'], ['Jenjang', 'select', 'SD, SMP, SMA, Umum'], ['Program', 'select', 'Matematika, IPA, English, Lainnya']], 'Daftar'),
        b('footer', { brand: 'Cerdas Belajar', instagram: '@cerdasbelajar' }),
      ],
    },
  },
  {
    id: 'travel-umrah', category: 'bisnis', name: 'Travel Umrah & Haji', description: 'Paket keberangkatan, fasilitas, jadwal, pendaftaran jamaah.',
    content: {
      theme: th('#047857', 'Lora', 'Playfair Display', { radius: 'md', headingWeight: '600', colors: { bg: '#fdfbf6', surface: '#f2f7f3', accent: '#b45309' } }),
      seo: { title: 'Al-Hidayah Travel — Umrah & Haji', description: 'Paket umrah nyaman, pembimbing berpengalaman, dan keberangkatan terjadwal.', whatsapp: wa() },
      blocks: [
        nav('Al-Hidayah Travel', 'Tanya paket', [{ label: 'Paket', link: '#harga' }, { label: 'Fasilitas', link: '#fitur' }, { label: 'Daftar', link: '#form' }]),
        b('hero', { badge: 'Izin PPIU resmi', title: 'Wujudkan perjalanan\nke Tanah Suci', subtitle: 'Pembimbing berpengalaman, hotel dekat Masjidil Haram, dan pelayanan penuh dari berangkat hingga pulang.', cta: 'Konsultasi paket', ctaLink: 'wa', cta2: 'Lihat paket', cta2Link: '#harga', layout: 'center' }),
        b('features', { title: 'Fasilitas', items: [
          { icon: 'shield', title: 'Resmi & terdaftar', text: 'Berizin PPIU dan bekerja sama dengan maskapai resmi.' },
          { icon: 'users', title: 'Pembimbing ibadah', text: 'Dibimbing ustadz berpengalaman.' },
          { icon: 'heart', title: 'Hotel dekat Masjid', text: 'Jarak jalan kaki ke Masjidil Haram.' },
        ] }),
        b('pricing', { title: 'Paket umrah', subtitle: 'Harga dapat berubah mengikuti kurs dan musim.', items: [
          { name: 'Reguler 9 hari', price: 'Rp32 jt', period: '', features: 'Tiket PP\nHotel bintang 4\nVisa & asuransi\nMakan 3x', cta: 'Tanya paket', link: 'wa', highlight: 'no' },
          { name: 'Plus Turki 12 hari', price: 'Rp42 jt', period: '', features: 'Umrah + wisata Turki\nHotel bintang 4–5\nGuide berbahasa Indonesia', cta: 'Tanya paket', link: 'wa', highlight: 'yes' },
        ] }),
        b('countdown', { title: 'Keberangkatan terdekat', until: inDays(45, '07:00').replace('T', ' '), cta: 'Amankan seat', link: '#form' }),
        b('faq', { title: 'Pertanyaan umum', items: [{ q: 'Apakah bisa dicicil?', a: 'Bisa, skema tabungan umrah tersedia.' }, { q: 'Dokumen apa yang diperlukan?', a: 'Paspor (masa berlaku 8 bulan lebih), KTP, KK, buku nikah, dan pas foto.' }] }),
        form('Pendaftaran jamaah', 'Tim kami akan menghubungi untuk konsultasi dan jadwal.', [['Nama', 'text'], ['WhatsApp', 'tel'], ['Paket diminati', 'select', 'Reguler 9 hari, Plus Turki 12 hari'], ['Jumlah jamaah', 'number']], 'Daftar'),
        b('footer', { brand: 'Al-Hidayah Travel', text: 'PPIU No. ………' }),
      ],
    },
  },
  {
    id: 'masjid-lembaga', category: 'lembaga', name: 'Masjid / Lembaga & Donasi', description: 'Profil, jadwal kajian, program, rekening donasi & QRIS.',
    content: {
      theme: th('#0f766e', 'Nunito', 'Fraunces', { radius: 'lg', headingWeight: '700', colors: { bg: '#fbfaf5', surface: '#eef5f1', accent: '#b45309' } }),
      seo: { title: 'Masjid Al-Falah — Kajian & Donasi', description: 'Jadwal kajian, program sosial, dan donasi pembangunan Masjid Al-Falah.', whatsapp: wa() },
      blocks: [
        nav('Masjid Al-Falah', 'Donasi', [{ label: 'Kajian', link: '#acara' }, { label: 'Program', link: '#fitur' }, { label: 'Donasi', link: '#kado' }]),
        b('hero', { badge: 'Mari berbagi kebaikan', title: 'Memakmurkan masjid,\nmenebar manfaat', subtitle: 'Kajian rutin, TPA anak, santunan yatim, dan program pembangunan untuk jamaah.', cta: 'Donasi sekarang', ctaLink: '#kado', cta2: 'Jadwal kajian', cta2Link: '#acara', layout: 'center' }),
        b('eventinfo', { title: 'Jadwal Kajian', subtitle: 'Terbuka untuk umum.', items: [
          { name: 'Kajian Subuh', date: inDays(3, '05:00'), endTime: '06:00', place: 'Masjid Al-Falah', address: 'Jl. Masjid No. 1', map: '' },
          { name: 'Kajian Muslimah', date: inDays(5, '09:00'), endTime: '11:00', place: 'Aula Masjid Al-Falah', address: 'Jl. Masjid No. 1', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'cards' }),
        b('features', { title: 'Program kami', items: [
          { icon: 'heart', title: 'Santunan yatim', text: 'Bantuan bulanan untuk anak yatim dan dhuafa.' },
          { icon: 'users', title: 'TPA anak', text: 'Belajar Al-Qur\'an untuk anak usia 5–12 tahun.' },
          { icon: 'rocket', title: 'Pembangunan', text: 'Perluasan area shalat dan fasilitas wudhu.' },
        ] }),
        b('gift', { title: 'Donasi & Infaq', subtitle: 'Semoga Allah membalas kebaikan Anda berlipat ganda.', accounts: [{ bank: 'BSI', number: '1234567890', holder: 'a.n. Masjid Al-Falah' }, { bank: 'Muamalat', number: '9876543210', holder: 'a.n. Masjid Al-Falah' }], qris: '', addressLabel: 'Konfirmasi donasi', address: 'Kirim bukti transfer ke WhatsApp pengurus: 0812-3456-7890' }),
        b('team', { title: 'Pengurus', subtitle: '', columns: '3', photoStyle: 'circle', look: 'plain', items: [{ image: '', name: 'H. Abdullah', role: 'Ketua DKM', bio: '', link: '' }, { image: '', name: 'Ust. Hasan', role: 'Sekretaris', bio: '', link: '' }, { image: '', name: 'Bpk. Yusuf', role: 'Bendahara', bio: '', link: '' }] }),
        b('contact', { title: 'Lokasi masjid', address: 'Jl. Masjid No. 1, Malang', phone: '0812-3456-7890', hours: 'Buka 24 jam', map: 'Malang' }),
        b('footer', { brand: 'Masjid Al-Falah', text: 'Laporan donasi diumumkan setiap Jumat.' }),
      ],
    },
  },
  {
    id: 'portofolio', category: 'personal', name: 'Portofolio / Freelancer', description: 'Profil, karya, layanan, testimoni, kontak.',
    content: {
      theme: th('#0f172a', 'Inter', 'Bricolage Grotesque', { radius: 'md', headingWeight: '800', headingTracking: 'tight', colors: { accent: '#6366f1' } }),
      seo: { title: 'Dimas Pratama — Desainer & Developer', description: 'Portofolio desainer UI/UX dan web developer freelance.', whatsapp: wa() },
      blocks: [
        nav('Dimas P.', 'Hire me', [{ label: 'Karya', link: '#galeri' }, { label: 'Layanan', link: '#fitur' }, { label: 'Kontak', link: '#form' }]),
        b('hero', { badge: 'Tersedia untuk proyek baru', title: 'Saya membuat produk digital\nyang rapi dan berguna', subtitle: 'Desainer UI/UX & web developer freelance dengan pengalaman 6 tahun bersama startup dan UMKM.', cta: 'Diskusi proyek', ctaLink: 'wa', cta2: 'Lihat karya', cta2Link: '#galeri', layout: 'split' }),
        b('logos', { title: 'Pernah bekerja dengan', items: [{ image: '', name: 'Startup A', link: '' }, { image: '', name: 'Toko B', link: '' }, { image: '', name: 'Agensi C', link: '' }, { image: '', name: 'Kampus D', link: '' }], look: 'row', size: 'md', gray: 'yes' }),
        b('gallery', { title: 'Karya pilihan', columns: '3', items: [{ image: '', caption: 'Aplikasi kasir UMKM' }, { image: '', caption: 'Website klinik' }, { image: '', caption: 'Dashboard analitik' }] }),
        b('features', { title: 'Layanan', items: [
          { icon: 'smile', title: 'Desain UI/UX', text: 'Riset, wireframe, dan desain antarmuka.' },
          { icon: 'rocket', title: 'Website & landing page', text: 'Cepat, responsif, siap SEO.' },
          { icon: 'trending', title: 'Optimasi konversi', text: 'Perbaikan alur dan tampilan agar lebih laku.' },
        ] }),
        b('testimonials', { title: 'Kata klien', items: [{ quote: 'Komunikatif dan hasilnya melebihi ekspektasi.', name: 'Rani', role: 'Founder Startup A', avatar: '' }] }),
        form('Mulai proyek', 'Ceritakan kebutuhan Anda, saya balas dalam 24 jam.', [['Nama', 'text'], ['Email', 'email'], ['Anggaran', 'select', '< Rp5 jt, Rp5–15 jt, > Rp15 jt'], ['Ceritakan proyek', 'textarea']], 'Kirim'),
        b('footer', { brand: 'Dimas Pratama', instagram: '@dimasp', email: 'halo@dimas.id' }),
      ],
    },
  },
  {
    id: 'coming-soon', category: 'personal', name: 'Coming Soon / Waiting List', description: 'Hitung mundur peluncuran dan pendaftaran daftar tunggu.',
    content: {
      theme: th('#6366f1', 'Plus Jakarta Sans', 'Plus Jakarta Sans', { mode: 'dark', headingWeight: '800', headingTracking: 'tight', pattern: 'glow', colors: { accent: '#22d3ee' } }),
      seo: { title: 'Segera Hadir — Produk Baru Kami', description: 'Daftar waiting list dan jadilah yang pertama mencoba.', whatsapp: '' },
      blocks: [
        b('hero', { badge: 'Segera hadir', title: 'Sesuatu yang besar\nsedang kami siapkan', subtitle: 'Daftar waiting list dan dapatkan akses awal serta harga peluncuran khusus.', cta: 'Gabung waiting list', ctaLink: '#form', cta2: '', layout: 'center', ctaNote: 'Tanpa spam. Hanya kabar peluncuran.', minHeight: 'screen' }),
        b('countdown', { title: 'Peluncuran dalam', until: inDays(30, '09:00').replace('T', ' '), cta: '', link: '' }),
        b('features', { title: 'Apa yang akan Anda dapatkan', items: [
          { icon: 'zap', title: 'Akses awal', text: 'Coba lebih dulu sebelum dibuka untuk umum.' },
          { icon: 'star', title: 'Harga peluncuran', text: 'Diskon eksklusif untuk anggota waiting list.' },
          { icon: 'users', title: 'Komunitas', text: 'Bergabung dengan pengguna pertama dan beri masukan.' },
        ] }),
        form('Gabung waiting list', 'Masukkan email atau WhatsApp Anda.', [['Nama', 'text'], ['Email', 'email'], ['WhatsApp', 'tel']], 'Daftar sekarang'),
        b('footer', { brand: 'Nama Produk', instagram: '@namaproduk' }),
      ],
    },
  },
]
