import { b, type Template } from './templateKit'
import { inviteTemplates } from './templatesInvite'
import { bizTemplates } from './templatesBiz'
import { enTemplates } from './templatesEn'

export type { Template }
export { TEMPLATE_CATEGORIES } from './templateKit'

const base: Template[] = [
  {
    id: 'jasa',
    category: 'produk',
    name: 'Jasa / Agensi',
    description: 'Untuk penyedia jasa: website, desain, konsultan.',
    content: {
      theme: { primary: '#4f46e5', font: 'Plus Jakarta Sans', radius: 'xl', mode: 'light' },
      seo: { title: 'Jasa Pembuatan Website Profesional', description: 'Website cepat, rapi, dan siap jualan untuk bisnis Anda.', whatsapp: '6281234567890' },
      blocks: [
        b('navbar', { brand: 'Studio Web Anda', cta: 'Konsultasi', ctaLink: 'wa', links: [{ label: 'Layanan', link: '#fitur' }, { label: 'Portofolio', link: '#galeri' }, { label: 'Harga', link: '#harga' }, { label: 'FAQ', link: '#faq' }] }),
        b('hero', { badge: 'Gratis konsultasi', title: 'Website profesional\nyang mendatangkan pelanggan', subtitle: 'Kami bantu UMKM dan bisnis jasa tampil meyakinkan di internet — selesai dalam 7 hari kerja.', cta: 'Konsultasi gratis', ctaLink: 'wa', cta2: 'Lihat paket', cta2Link: '#harga', layout: 'split' }),
        { ...b('stats', { items: [{ value: '120+', label: 'Klien puas' }, { value: '7 hari', label: 'Rata-rata pengerjaan' }, { value: '4.9/5', label: 'Rating klien' }, { value: '24 jam', label: 'Respons chat' }] }), style: { bg: 'primary' } },
        b('features', { title: 'Yang Anda dapatkan', subtitle: 'Semua yang dibutuhkan website bisnis, tanpa ribet.', items: [
          { icon: 'rocket', title: 'Cepat & ringan', text: 'Dibuka dalam hitungan detik, bahkan di sinyal lemah.' },
          { icon: 'phone', title: 'Rapi di HP', text: 'Tampilan menyesuaikan semua ukuran layar.' },
          { icon: 'trending', title: 'Siap SEO', text: 'Struktur halaman yang mudah ditemukan di Google.' },
          { icon: 'shield', title: 'Aman', text: 'SSL gratis dan backup rutin.' },
          { icon: 'smile', title: 'Mudah diubah', text: 'Ganti teks dan gambar sendiri tanpa coding.' },
          { icon: 'users', title: 'Didampingi', text: 'Dukungan setelah website online.' },
        ] }),
        b('gallery', { title: 'Portofolio terbaru', columns: '3', items: [
          { image: '', caption: 'Toko kue — landing page' }, { image: '', caption: 'Klinik gigi — website + booking' }, { image: '', caption: 'Kontraktor — company profile' },
        ] }),
        b('pricing', { title: 'Paket harga', subtitle: 'Bayar sekali, tanpa biaya tersembunyi.', items: [
          { name: 'Starter', price: 'Rp1,5 jt', period: '', features: 'Landing page 1 halaman\nDomain .com 1 tahun\nForm kontak & WhatsApp', cta: 'Pilih Starter', link: 'wa', highlight: 'no' },
          { name: 'Bisnis', price: 'Rp3,5 jt', period: '', features: 'Hingga 5 halaman\nDomain + hosting 1 tahun\nSEO dasar\nRevisi 3x', cta: 'Pilih Bisnis', link: 'wa', highlight: 'yes' },
          { name: 'Custom', price: 'Hubungi', period: '', features: 'Sistem web khusus\nIntegrasi pembayaran\nDashboard admin', cta: 'Diskusikan', link: '#form', highlight: 'no' },
        ] }),
        { ...b('testimonials', { title: 'Kata klien kami', items: [
          { quote: 'Order dari website naik dua kali lipat di bulan pertama.', name: 'Rina', role: 'Pemilik toko kue, Bandung', avatar: '' },
          { quote: 'Prosesnya cepat dan komunikatif. Hasilnya rapi sekali.', name: 'Andi', role: 'Konsultan pajak, Jakarta', avatar: '' },
          { quote: 'Sekarang saya bisa ubah harga sendiri tanpa tanya developer.', name: 'Siti', role: 'Katering, Surabaya', avatar: '' },
        ] }), style: { bg: 'muted', anim: 'up' } },
        b('faq', { title: 'Pertanyaan umum', items: [
          { q: 'Berapa lama pengerjaannya?', a: 'Rata-rata 7 hari kerja setelah materi lengkap.' },
          { q: 'Apakah bisa dicicil?', a: 'Bisa, DP 50% di awal dan pelunasan saat website online.' },
          { q: 'Saya tidak punya foto dan teks, bagaimana?', a: 'Kami bantu tulis copywriting dan carikan foto yang sesuai.' },
        ] }),
        b('form', { title: 'Konsultasi gratis', text: 'Ceritakan kebutuhan Anda, kami balas dalam 1×24 jam.' }),
        b('footer', { brand: 'Studio Web Anda', text: 'Jakarta, Indonesia', instagram: '@studioanda', email: 'halo@studioanda.id' }),
      ],
    },
  },
  {
    id: 'produk',
    category: 'produk',
    name: 'Produk Digital',
    description: 'E-book, template, kelas online, aplikasi.',
    content: {
      theme: { primary: '#f97316', font: 'Poppins', radius: 'xl', mode: 'dark' },
      seo: { title: 'E-book: Jualan Online dari Nol', description: 'Panduan praktis mulai jualan online dalam 30 hari.', whatsapp: '' },
      blocks: [
        b('navbar', { brand: 'Nama Penulis', cta: 'Beli sekarang', ctaLink: '#form', links: [{ label: 'Isi buku', link: '#fitur' }, { label: 'Harga', link: '#harga' }, { label: 'FAQ', link: '#faq' }] }),
        b('hero', { badge: 'Diskon 50% minggu ini', title: 'Mulai jualan online dalam 30 hari', subtitle: 'E-book 120 halaman berisi langkah praktis, template konten, dan studi kasus nyata.', cta: 'Beli sekarang — Rp79.000', ctaLink: '#harga', cta2: 'Lihat isi buku', cta2Link: '#fitur', layout: 'center' }),
        b('features', { title: 'Isi e-book', items: [
          { icon: 'check', title: 'Riset produk', text: 'Cara menemukan produk yang dicari pembeli.' },
          { icon: 'check', title: 'Foto & konten', text: 'Template caption dan foto produk pakai HP.' },
          { icon: 'check', title: 'Iklan pertama', text: 'Setting iklan dengan modal Rp20 ribu per hari.' },
        ] }),
        b('pricing', { title: 'Harga spesial', items: [
          { name: 'E-book', price: 'Rp79.000', period: '', features: 'E-book PDF\nTemplate konten\nUpdate gratis selamanya', cta: 'Beli sekarang', link: '#form', highlight: 'yes' },
        ] }),
        b('testimonials'),
        b('faq'),
        b('countdown', { title: 'Harga diskon berakhir dalam', until: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 16).replace('T', ' '), cta: 'Amankan harga diskon', link: '#form' }),
        b('form', { title: 'Dapatkan e-book', text: 'Isi data Anda, lalu lanjut konfirmasi pembayaran via WhatsApp.', button: 'Kirim & lanjut ke WhatsApp', afterSubmit: 'wa', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes' },
          { label: 'WhatsApp', type: 'tel', options: '', required: 'yes' },
          { label: 'Metode bayar', type: 'select', options: 'Transfer bank, QRIS, E-wallet', required: 'yes' },
        ] }),
        b('footer', { brand: 'Nama Penulis' }),
      ],
    },
  },
  {
    id: 'event',
    category: 'produk',
    name: 'Event / Kelas',
    description: 'Webinar, workshop, kajian, pendaftaran.',
    content: {
      theme: { primary: '#059669', font: 'Inter', radius: 'md', mode: 'light' },
      seo: { title: 'Pendaftaran Workshop', description: 'Daftar workshop sekarang, kuota terbatas.', whatsapp: '' },
      blocks: [
        b('navbar', { brand: 'Penyelenggara', cta: 'Daftar', ctaLink: '#form', links: [{ label: 'Pemateri', link: '#tentang' }, { label: 'Materi', link: '#fitur' }] }),
        b('hero', { badge: 'Sabtu, 14 Desember · Online', title: 'Workshop: Belajar AI untuk Produktivitas', subtitle: '3 jam praktik langsung memakai AI untuk pekerjaan sehari-hari. Kuota 100 peserta.', cta: 'Daftar sekarang', ctaLink: '#form', cta2: '', layout: 'center' }),
        b('about', { title: 'Tentang pemateri', text: 'Tulis profil singkat pemateri: pengalaman, karya, dan kenapa peserta perlu belajar darinya.' }),
        b('features', { title: 'Yang akan dipelajari', items: [
          { icon: 'clock', title: 'Sesi 1', text: 'Dasar-dasar menulis prompt.' },
          { icon: 'clock', title: 'Sesi 2', text: 'Membuat dokumen dan presentasi.' },
          { icon: 'clock', title: 'Sesi 3', text: 'Otomasi pekerjaan rutin.' },
        ] }),
        b('form', { title: 'Formulir pendaftaran', text: 'Link Zoom dikirim ke email Anda H-1.', button: 'Daftar', formFields: [
          { label: 'Nama', type: 'text', options: '', required: 'yes' },
          { label: 'Email', type: 'email', options: '', required: 'yes' },
          { label: 'WhatsApp', type: 'tel', options: '', required: 'yes' },
          { label: 'Profesi', type: 'select', options: 'Pelajar/Mahasiswa, Karyawan, Wirausaha, Lainnya', required: 'no' },
        ] }),
        b('footer', { brand: 'Penyelenggara' }),
      ],
    },
  },
  {
    id: 'toko',
    category: 'bisnis',
    name: 'Toko / UMKM',
    description: 'Katalog produk dengan pesan via WhatsApp.',
    content: {
      theme: { primary: '#db2777', font: 'Poppins', radius: 'xl', mode: 'light' },
      seo: { title: 'Kue Rumahan Bu Rina', description: 'Kue homemade untuk acara dan hampers, pesan via WhatsApp.', whatsapp: '6281234567890' },
      blocks: [
        b('navbar', { brand: 'Kue Bu Rina', cta: 'Pesan via WA', ctaLink: 'wa', links: [{ label: 'Menu', link: '#produk' }, { label: 'Testimoni', link: '#testimoni' }, { label: 'Lokasi', link: '#kontak' }] }),
        b('hero', { badge: 'Gratis ongkir area kota', title: 'Kue rumahan,\nrasa bintang lima', subtitle: 'Dibuat fresh setiap hari dari bahan premium. Cocok untuk hampers, arisan, dan ulang tahun.', cta: 'Lihat menu', ctaLink: '#produk', cta2: 'Chat WhatsApp', cta2Link: 'wa', layout: 'split' }),
        b('products', { title: 'Menu favorit', subtitle: 'Klik "Pesan" untuk order langsung via WhatsApp.', button: 'Pesan', items: [
          { image: '', name: 'Brownies Fudgy', price: 'Rp85.000', oldPrice: 'Rp95.000', desc: 'Loyang 20×20, topping almond.', link: '' },
          { image: '', name: 'Bolu Pandan', price: 'Rp65.000', oldPrice: '', desc: 'Lembut, wangi pandan asli.', link: '' },
          { image: '', name: 'Hampers Lebaran', price: 'Rp250.000', oldPrice: '', desc: 'Isi 4 toples kue kering + kartu ucapan.', link: '' },
        ] }),
        b('testimonials', { title: 'Kata pelanggan', items: [
          { quote: 'Browniesnya lembut banget, keluarga suka semua!', name: 'Maya', role: 'Bekasi', avatar: '' },
          { quote: 'Hampersnya cantik, klien kantor senang.', name: 'Fajar', role: 'Jakarta', avatar: '' },
        ] }),
        b('contact', { title: 'Ambil langsung di toko', address: 'Jl. Melati No. 12, Bekasi', phone: '0812-3456-7890', hours: 'Setiap hari, 08.00–20.00', map: 'Bekasi' }),
        b('footer', { brand: 'Kue Bu Rina', text: 'Homemade sejak 2015', instagram: '@kueburina' }),
      ],
    },
  },
  {
    id: 'kosong',
    category: 'produk',
    name: 'Kosong',
    description: 'Mulai dari nol dan susun blok sendiri.',
    content: {
      theme: { primary: '#2563eb', font: 'Plus Jakarta Sans', radius: 'md', mode: 'light' },
      seo: { title: '', description: '', whatsapp: '' },
      blocks: [b('hero'), b('footer')],
    },
  },
]

export const templates: Template[] = [...inviteTemplates, ...bizTemplates, ...base.filter((x) => x.id !== 'kosong'), ...enTemplates, ...base.filter((x) => x.id === 'kosong')]
