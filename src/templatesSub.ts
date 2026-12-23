import { b, foot, img, nav, sampleReviews, styled, theme, type Template } from './templateKit'

/**
 * Template subhalaman. Saat dipakai, navbar, footer, dan tema diambil dari halaman utama situs;
 * yang disalin hanya bagian di antaranya. Navbar/footer di sini hanya untuk pratinjau.
 */
export interface SubpageTemplate extends Template {
  /** judul & alamat yang disarankan */
  title: string
  path: string
}

const T = theme({
  primary: '#0f172a', font: 'Inter', headingFont: 'Plus Jakarta Sans', radius: 'lg', headingWeight: '800',
  button: { shape: 'rounded', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'bordered', spacing: 'normal',
  colors: { bg: '#ffffff', surface: '#f6f7f9', text: '#0f172a', muted: '#64748b', border: '#e5e7eb', accent: '#2563eb' },
})
const LINKS = [{ label: 'Layanan', link: '/layanan' }, { label: 'Portofolio', link: '/portofolio' }, { label: 'Tentang', link: '/tentang' }, { label: 'Kontak', link: '/kontak' }]
const frame = (title: string, description: string, blocks: Template['content']['blocks']): Template['content'] => ({
  theme: T,
  seo: { title, description, whatsapp: '' },
  blocks: [nav('Nama Usaha', LINKS, 'Hubungi kami', 'wa'), ...blocks, foot('Nama Usaha', 'Slogan singkat usaha Anda.')],
})
const pageHero = (badge: string, title: string, subtitle: string, cta2 = '', cta2Link = '') =>
  b('hero', { badge, title, subtitle, cta: 'Konsultasi via WhatsApp', ctaLink: 'wa', cta2, cta2Link, layout: 'left', minHeight: 'auto', titleSize: 'md', image: '' })
const closing = (title: string, text: string) => b('cta', { title, text, cta: 'Chat WhatsApp', link: 'wa', cta2: '', link2: '', tone: 'dark', align: 'center', size: 'md' })

export const subpageTemplates: SubpageTemplate[] = [
  {
    id: 'layanan', title: 'Layanan', path: 'layanan', category: 'produk', name: 'Layanan',
    description: 'Rincian tiap layanan, perbandingan paket, harga, dan tanya jawab.',
    content: frame('Layanan', 'Rincian layanan dan paket.', [
      pageHero('Layanan', 'Layanan kami', 'Pilih layanan yang paling sesuai dengan kebutuhan Anda. Semua bisa dikonsultasikan gratis lebih dulu.', 'Bandingkan paket', '#perbandingan'),
      b('features', { title: 'Rincian layanan', subtitle: 'Untuk siapa tiap layanan, dan apa yang Anda dapatkan.', columns: '2', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
        { icon: 'rocket', title: 'Layanan pertama', text: 'Cocok untuk siapa, apa yang didapat, dan berapa lama prosesnya.' },
        { icon: 'star', title: 'Layanan kedua', text: 'Cocok untuk siapa, apa yang didapat, dan berapa lama prosesnya.' },
        { icon: 'briefcase', title: 'Layanan ketiga', text: 'Cocok untuk siapa, apa yang didapat, dan berapa lama prosesnya.' },
        { icon: 'wrench', title: 'Layanan keempat', text: 'Cocok untuk siapa, apa yang didapat, dan berapa lama prosesnya.' },
      ] }),
      styled(b('compare', { title: 'Perbandingan paket', subtitle: '', col1: 'Dasar', col2: 'Standar', col3: 'Lengkap', highlight: '2', items: [
        { label: 'Fitur pertama', v1: 'ya', v2: 'ya', v3: 'ya' },
        { label: 'Fitur kedua', v1: 'tidak', v2: 'ya', v3: 'ya' },
        { label: 'Fitur ketiga', v1: 'tidak', v2: 'tidak', v3: 'ya' },
        { label: 'Waktu pengerjaan', v1: '3 hari', v2: '7 hari', v3: '14 hari' },
      ], note: '' }), { bg: 'muted' }),
      b('pricing', { title: 'Harga', subtitle: 'Harga final disesuaikan setelah konsultasi.', badge: 'Paling dipilih', note: '', items: [
        { name: 'Dasar', price: 'Rp…', period: '', features: 'Isi fitur paket', cta: 'Pilih', link: 'wa', highlight: 'no' },
        { name: 'Standar', price: 'Rp…', period: '', features: 'Isi fitur paket', cta: 'Pilih', link: 'wa', highlight: 'yes' },
        { name: 'Lengkap', price: 'Rp…', period: '', features: 'Isi fitur paket', cta: 'Pilih', link: 'wa', highlight: 'no' },
      ] }),
      b('faq', { title: 'Pertanyaan seputar layanan', layout: 'single', openFirst: 'no', items: [
        { q: 'Paket mana yang cocok untuk saya?', a: 'Ceritakan kebutuhan Anda lewat WhatsApp, kami bantu pilihkan yang paling sesuai.' },
        { q: 'Bagaimana cara pembayarannya?', a: '[Isi ketentuan pembayaran]' },
      ] }),
      closing('Belum yakin pilih yang mana?', 'Konsultasi gratis — kami beri saran dan perkiraan biaya.'),
    ]),
  },
  {
    id: 'portofolio', title: 'Portofolio', path: 'portofolio', category: 'produk', name: 'Portofolio / Studi Kasus',
    description: 'Studi kasus proyek: masalah, solusi, hasil, dan galeri karya.',
    content: frame('Portofolio', 'Proyek dan studi kasus kami.', [
      pageHero('Portofolio', 'Hasil kerja kami', 'Beberapa proyek yang pernah kami kerjakan, lengkap dengan cerita di baliknya.', 'Lihat layanan', '/layanan'),
      b('about', { eyebrow: 'Studi kasus', title: 'Nama proyek pertama', text: 'Masalah apa yang dihadapi klien, apa solusi yang Anda berikan, dan hasil apa yang dicapai.', bullets: 'Poin hasil pertama\nPoin hasil kedua\nPoin hasil ketiga', image: img('1460925895917-afdab827c52f', 1200), cta: '', ctaLink: '', layout: 'split', imageRatio: '16/9', imageStyle: 'shadow', valign: 'center', reverse: 'no' }),
      styled(b('about', { eyebrow: 'Studi kasus', title: 'Nama proyek kedua', text: 'Masalah apa yang dihadapi klien, apa solusi yang Anda berikan, dan hasil apa yang dicapai.', bullets: 'Poin hasil pertama\nPoin hasil kedua', image: img('1551434678-e076c223a692', 1200), cta: '', ctaLink: '', layout: 'split', imageRatio: '16/9', imageStyle: 'shadow', valign: 'center', reverse: 'yes' }), { bg: 'muted' }),
      b('gallery', { title: 'Galeri karya', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
        { image: img('1497366216548-37526070297c', 900), caption: 'Keterangan karya' }, { image: img('1556761175-b413da4baf72', 900), caption: 'Keterangan karya' }, { image: img('1542744173-8e7e53415bb0', 900), caption: 'Keterangan karya' },
      ] }),
      sampleReviews('Kata klien', [
        { quote: 'Ganti dengan ulasan klien yang sebenarnya.', name: 'Nama klien', role: 'Jabatan, perusahaan' },
        { quote: 'Ganti dengan ulasan klien yang sebenarnya.', name: 'Nama klien', role: 'Jabatan, perusahaan' },
      ]),
      closing('Punya kebutuhan serupa?', 'Ceritakan proyek Anda — kami bantu merancang solusinya.'),
    ]),
  },
  {
    id: 'tentang', title: 'Tentang Kami', path: 'tentang', category: 'produk', name: 'Tentang Kami',
    description: 'Cerita usaha, nilai yang dipegang, tim, dan cara kerja.',
    content: frame('Tentang kami', 'Cerita dan tim di balik usaha kami.', [
      pageHero('Tentang kami', 'Cerita di balik\nusaha kami', 'Siapa kami, kenapa kami memulai, dan bagaimana kami bekerja untuk pelanggan.', 'Lihat layanan', '/layanan'),
      b('about', { eyebrow: 'Cerita kami', title: 'Berawal dari satu tujuan sederhana', text: 'Ceritakan bagaimana usaha ini dimulai, masalah apa yang ingin Anda selesaikan, dan untuk siapa Anda bekerja.', bullets: 'Tahun berdiri dan lokasi\nPelanggan yang paling sering Anda bantu\nHal yang membuat Anda berbeda', image: img('1522202176988-66273c2fd55f', 1200), cta: '', ctaLink: '', layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'no' }),
      styled(b('features', { title: 'Nilai yang kami pegang', subtitle: '', columns: '4', mobileColumns: '2', iconStyle: 'soft', align: 'left', items: [
        { icon: 'shield', title: 'Amanah', text: 'Menepati janji dan jadwal.' },
        { icon: 'messagecircle', title: 'Terbuka', text: 'Harga dan proses dijelaskan di awal.' },
        { icon: 'sparkles', title: 'Rapi', text: 'Detail kecil diperhatikan.' },
        { icon: 'heart', title: 'Peduli', text: 'Didampingi sampai tuntas.' },
      ] }), { bg: 'muted' }),
      b('team', { title: 'Tim kami', subtitle: '', columns: '3', mobileColumns: '1', photoStyle: 'rounded', look: 'plain', items: [
        { image: img('1758691737543-09a1b2b715fa', 800), name: 'Nama anggota tim', role: 'Peran', bio: '', link: '' },
        { image: img('1606836591695-4d58a73eba1e', 800), name: 'Nama anggota tim', role: 'Peran', bio: '', link: '' },
        { image: img('1573164574572-cb89e39749b4', 800), name: 'Nama anggota tim', role: 'Peran', bio: '', link: '' },
      ] }),
      b('steps', { title: 'Cara kami bekerja', subtitle: '', layout: 'horizontal', marker: 'number', items: [
        { icon: 'messagecircle', title: 'Konsultasi', text: 'Memahami kebutuhan Anda.' },
        { icon: 'filetext', title: 'Penawaran', text: 'Rincian biaya dan jadwal.' },
        { icon: 'hammer', title: 'Pengerjaan', text: 'Progres dilaporkan rutin.' },
        { icon: 'badgecheck', title: 'Selesai', text: 'Serah terima dan pendampingan.' },
      ] }),
      closing('Mari mulai dari obrolan', 'Konsultasi gratis, tanpa kewajiban memesan.'),
    ]),
  },
  {
    id: 'kontak', title: 'Kontak', path: 'kontak', category: 'produk', name: 'Kontak',
    description: 'Alamat & peta, jam buka, formulir, dan tanya jawab singkat.',
    content: frame('Kontak', 'Hubungi kami.', [
      pageHero('Kontak', 'Ada yang bisa\nkami bantu?', 'Hubungi kami lewat WhatsApp, email, atau isi formulir. Kami balas secepatnya pada jam kerja.', 'Isi formulir', '#form'),
      b('contact', { title: 'Hubungi kami', address: 'Jl. Contoh No. 1, Kota Anda', phone: '', email: '', hours: 'Senin–Jumat 09.00–17.00', map: 'Kota Anda', cta: 'Chat WhatsApp', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side' }),
      styled(b('form', { title: 'Kirim pesan', text: 'Kami balas dalam 1×24 jam pada hari kerja.', layout: 'card', button: 'Kirim', success: 'Terima kasih! Kami segera membalas.', afterSubmit: 'wa', formFields: [
        { label: 'Nama', type: 'text', options: '', required: 'yes', width: 'half' },
        { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
        { label: 'Pesan', type: 'textarea', options: '', required: 'yes', width: 'full' },
      ] }), { bg: 'muted' }),
      b('faq', { title: 'Sebelum menghubungi', layout: 'single', openFirst: 'no', items: [
        { q: 'Berapa lama balasannya?', a: 'Biasanya di hari yang sama pada jam kerja.' },
        { q: 'Bisa bertemu langsung?', a: 'Bisa, dengan membuat janji terlebih dahulu.' },
      ] }),
    ]),
  },
  {
    id: 'faq', title: 'Tanya Jawab', path: 'faq', category: 'produk', name: 'Tanya Jawab (FAQ)',
    description: 'Kumpulan pertanyaan umum per topik dan ajakan menghubungi.',
    content: frame('Tanya jawab', 'Pertanyaan yang sering diajukan.', [
      pageHero('Bantuan', 'Pertanyaan yang\nsering diajukan', 'Belum menemukan jawabannya? Hubungi kami lewat WhatsApp.'),
      b('faq', { title: 'Pemesanan', layout: 'single', openFirst: 'yes', items: [
        { q: 'Bagaimana cara memesan?', a: '[Isi langkah pemesanan]' },
        { q: 'Berapa lama prosesnya?', a: '[Isi perkiraan waktu]' },
      ] }),
      styled(b('faq', { title: 'Pembayaran', layout: 'single', openFirst: 'no', items: [
        { q: 'Metode pembayaran apa saja?', a: '[Isi metode pembayaran]' },
        { q: 'Bisa dicicil?', a: '[Isi ketentuan cicilan]' },
      ] }), { bg: 'muted', anchor: 'pembayaran' }),
      styled(b('faq', { title: 'Pengiriman & garansi', layout: 'single', openFirst: 'no', items: [
        { q: 'Ke mana saja pengirimannya?', a: '[Isi wilayah pengiriman]' },
        { q: 'Bagaimana jika ada masalah?', a: '[Isi kebijakan garansi/pengembalian]' },
      ] }), { anchor: 'garansi' }),
      closing('Masih ada pertanyaan?', 'Tim kami siap membantu lewat WhatsApp.'),
    ]),
  },
]
