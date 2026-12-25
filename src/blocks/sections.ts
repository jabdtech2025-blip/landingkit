import type { Block, BlockStyle, BlockType } from '../types'
import { BLOCKS, makeBlock } from './schema'
import { stockOf } from '../lib/stock'

/** Variasi desain siap pakai per jenis blok (dipratinjau langsung dengan tema halaman) */
export interface SectionPreset {
  id: string
  type: BlockType
  name: string
  make: () => Block
}

const mk = (type: BlockType, over: Block['props'], style?: BlockStyle) => () => {
  const b = makeBlock(type, { ...structuredClone(BLOCKS[type].defaults), ...structuredClone(over) })
  return style ? { ...b, style: { ...style } } : b
}

export const SECTION_PRESETS: SectionPreset[] = [
  // ---------- HERO ----------
  { id: 'hero-center', type: 'hero', name: 'Hero tengah', make: mk('hero', { layout: 'center', titleSize: 'lg', badge: 'Baru', title: 'Judul utama yang menjelaskan manfaat', subtitle: 'Satu kalimat yang membuat pengunjung ingin tahu lebih banyak.', cta: 'Mulai sekarang', ctaLink: 'wa', cta2: 'Pelajari dulu', cta2Link: '#fitur', glow: 'yes' }) },
  { id: 'hero-split', type: 'hero', name: 'Hero + gambar samping', make: mk('hero', { layout: 'split', titleSize: 'lg', title: 'Tampilkan produk Anda\ndengan percaya diri', subtitle: 'Jelaskan penawaran utama dalam satu-dua kalimat singkat.', cta: 'Pesan sekarang', ctaLink: 'wa', cta2: 'Lihat katalog', cta2Link: '#produk', image: stockOf('Kantor & teknologi', 0), imageRatio: '4/3', trust: 'Respon cepat\nGaransi puas' }) },
  { id: 'hero-photo', type: 'hero', name: 'Hero foto layar penuh', make: mk('hero', { layout: 'center', titleSize: 'xl', title: 'Kalimat besar yang menggugah', subtitle: 'Foto latar penuh untuk kesan premium.', cta: 'Lihat penawaran', ctaLink: '#produk', cta2: 'Hubungi kami', cta2Link: 'wa', minHeight: 'screen', glow: 'no' }, { bg: 'image', bgImage: stockOf('Alam', 0, 1920), overlay: '55', text: 'light', anim: 'fade' }) },
  { id: 'hero-left', type: 'hero', name: 'Hero rata kiri minimalis', make: mk('hero', { layout: 'left', titleSize: 'lg', badge: 'Konsultasi gratis', title: 'Solusi jelas untuk masalah pelanggan Anda', subtitle: 'Gaya minimalis yang fokus pada pesan.', cta: 'Konsultasi', ctaLink: 'wa', cta2: '', rating: '4.9/5 dari ulasan pelanggan', glow: 'no' }) },
  { id: 'hero-gradient', type: 'hero', name: 'Hero latar gradien', make: mk('hero', { layout: 'split-reverse', titleSize: 'lg', title: 'Penawaran spesial bulan ini', subtitle: 'Gradien warna merek membuat bagian ini menonjol.', cta: 'Ambil promo', ctaLink: 'wa', cta2: '', image: stockOf('Fashion & toko', 1), imageStyle: 'tilt', glow: 'no' }, { bg: 'gradient', gradAngle: '135' }) },
  // ---------- FITUR ----------
  { id: 'features-cards', type: 'features', name: 'Keunggulan — kartu 3 kolom', make: mk('features', { columns: '3', iconStyle: 'soft' }) },
  { id: 'features-center', type: 'features', name: 'Keunggulan — ikon tengah', make: mk('features', { columns: '3', iconStyle: 'solid', align: 'center' }, { bg: 'muted' }) },
  { id: 'features-two', type: 'features', name: 'Keunggulan — 2 kolom, 4 poin', make: mk('features', { columns: '2', iconStyle: 'plain', items: [
    { icon: 'zap', title: 'Cepat', text: 'Jelaskan keunggulan pertama.' }, { icon: 'shield', title: 'Aman', text: 'Jelaskan keunggulan kedua.' },
    { icon: 'heart', title: 'Ramah', text: 'Jelaskan keunggulan ketiga.' }, { icon: 'award', title: 'Berpengalaman', text: 'Jelaskan keunggulan keempat.' },
  ] }) },
  // ---------- TENTANG ----------
  { id: 'about-split', type: 'about', name: 'Tentang — gambar samping', make: mk('about', { image: stockOf('Kantor & teknologi', 1), layout: 'split', eyebrow: 'Cerita kami' }) },
  { id: 'about-dark', type: 'about', name: 'Tentang — latar gelap', make: mk('about', { image: stockOf('Kopi & kafe', 3), layout: 'split', reverse: 'yes', eyebrow: 'Tentang kami' }, { bg: 'dark' }) },
  // ---------- ANGKA ----------
  { id: 'stats-band', type: 'stats', name: 'Angka — pita', make: mk('stats', { look: 'band' }) },
  { id: 'stats-cards', type: 'stats', name: 'Angka — kartu besar', make: mk('stats', { look: 'cards', valueSize: 'lg', title: 'Bukti dalam angka' }) },
  // ---------- LANGKAH ----------
  { id: 'steps-row', type: 'steps', name: 'Langkah — berjajar', make: mk('steps', { layout: 'horizontal', marker: 'number' }) },
  { id: 'steps-timeline', type: 'steps', name: 'Langkah — garis waktu', make: mk('steps', { layout: 'vertical', marker: 'number' }, { bg: 'muted' }) },
  // ---------- KATALOG ----------
  { id: 'products-3', type: 'products', name: 'Katalog — 3 kolom', make: mk('products', { columns: '3', mobileColumns: '2' }) },
  { id: 'products-scroll', type: 'products', name: 'Katalog — geser di HP', make: mk('products', { columns: '4', mobileColumns: 'scroll', imageRatio: '3/4' }) },
  { id: 'products-shop', type: 'products', name: 'Katalog — varian, jumlah & filter', make: mk('products', { columns: '3', mobileColumns: '1', quantity: 'yes', filter: 'yes', search: 'yes', items: [
    { image: stockOf('Fashion & toko', 0, 800), badge: 'Terlaris', name: 'Kaos Katun Premium', price: 'Rp89.000', oldPrice: '', category: 'Atasan', desc: 'Bahan adem, jahitan rapi.', variants: 'S\nM\nL\nXL | Rp95.000', link: '' },
    { image: stockOf('Fashion & toko', 1, 800), badge: '', name: 'Kemeja Linen', price: 'Rp159.000', oldPrice: 'Rp189.000', category: 'Atasan', desc: 'Ringan untuk dipakai harian.', variants: 'M\nL\nXL', link: '' },
    { image: stockOf('Fashion & toko', 2, 800), badge: 'Baru', name: 'Celana Chino', price: 'Rp179.000', oldPrice: '', category: 'Bawahan', desc: 'Potongan slim, tersedia 4 warna.', variants: 'Krem\nHitam\nNavy\nZaitun', link: '' },
  ] }) },
  // ---------- SLIDER ----------
  { id: 'slider-banner', type: 'slider', name: 'Slider — banner promo lebar', make: mk('slider', { items: [
    { image: stockOf('Fashion & toko', 3, 1600), title: 'Promo spesial bulan ini', text: 'Diskon hingga 30% untuk semua koleksi.', button: 'Lihat promo', link: '#produk' },
    { image: stockOf('Kopi & kafe', 2, 1600), title: 'Menu baru telah hadir', text: '', button: 'Pesan sekarang', link: 'wa' },
    { image: stockOf('Alam', 1, 1600), title: '', text: '', button: '', link: '' },
  ] }) },
  { id: 'slider-cards', type: 'slider', name: 'Slider — 3 foto per tampilan', make: mk('slider', { title: 'Sorotan', ratio: '4/3', mobileRatio: '4/3', perView: '3', autoplay: '0', textPos: 'bottom', items: [0, 1, 2, 3, 4].map((i) => ({ image: stockOf('Kreatif & fotografi', i, 900), title: `Proyek ${i + 1}`, text: '', button: '', link: '' })) }) },
  // ---------- JADWAL & TABEL ----------
  { id: 'schedule-days', type: 'schedule', name: 'Jadwal mingguan — kartu per hari', make: mk('schedule', {}) },
  { id: 'schedule-list', type: 'schedule', name: 'Jadwal mingguan — daftar', make: mk('schedule', { look: 'list' }, { bg: 'muted' }) },
  { id: 'table-default', type: 'table', name: 'Tabel — rincian biaya', make: mk('table', {}) },
  { id: 'table-spec', type: 'table', name: 'Tabel — spesifikasi', make: mk('table', { title: 'Spesifikasi', data: 'Spesifikasi | Keterangan\nUkuran | 30 × 20 × 10 cm\nBerat | 1,2 kg\nBahan | Kayu jati\nGaransi | 1 tahun', firstCol: 'yes' }, { bg: 'muted', width: 'narrow' }) },
  { id: 'downloads-default', type: 'downloads', name: 'Unduhan — brosur & formulir', make: mk('downloads', {}) },
  // ---------- INTERAKTIF ----------
  { id: 'quiz-default', type: 'quiz', name: 'Kuis — skor + tombol WhatsApp', make: mk('quiz', {}, { bg: 'muted' }) },
  { id: 'calculator-loan', type: 'calculator', name: 'Kalkulator cicilan (DP + tenor)', make: mk('calculator', {}) },
  { id: 'calculator-saving', type: 'calculator', name: 'Kalkulator tabungan (target ÷ bulan)', make: mk('calculator', { title: 'Simulasi tabungan', subtitle: 'Tentukan target, lihat setoran per bulan.', mode: 'saving', price: 'Rp35.000.000', tenors: '12, 24, 36', button: 'Mulai menabung' }, { bg: 'muted' }) },
  // ---------- HARGA ----------
  { id: 'pricing-default', type: 'pricing', name: 'Paket harga', make: mk('pricing', {}) },
  { id: 'pricing-muted', type: 'pricing', name: 'Paket harga — latar lembut', make: mk('pricing', {}, { bg: 'muted' }) },
  // ---------- PERBANDINGAN, TAB, SEBELUM–SESUDAH ----------
  { id: 'compare-us', type: 'compare', name: 'Perbandingan — kami vs lainnya', make: mk('compare', {}) },
  { id: 'compare-plans', type: 'compare', name: 'Perbandingan — 3 paket', make: mk('compare', { title: 'Bandingkan paket', subtitle: 'Pilih yang paling sesuai kebutuhan Anda.', col1: 'Hemat', col2: 'Populer', col3: 'Lengkap', highlight: '2', items: [
    { label: 'Jumlah porsi', v1: '10', v2: '25', v3: '50' }, { label: 'Gratis ongkir', v1: 'tidak', v2: 'ya', v3: 'ya' }, { label: 'Kemasan premium', v1: 'tidak', v2: 'tidak', v3: 'ya' },
  ] }, { bg: 'muted' }) },
  { id: 'tabs-pills', type: 'tabs', name: 'Tab — kapsul dengan gambar', make: mk('tabs', { items: [
    { label: 'Pagi', title: 'Menu sarapan', text: 'Ceritakan menu andalan pagi hari.', image: stockOf('Makanan', 0), cta: 'Pesan', link: 'wa' },
    { label: 'Siang', title: 'Menu makan siang', text: 'Ceritakan menu andalan siang hari.', image: stockOf('Makanan', 1), cta: 'Pesan', link: 'wa' },
    { label: 'Malam', title: 'Menu makan malam', text: 'Ceritakan menu andalan malam hari.', image: stockOf('Makanan', 2), cta: 'Pesan', link: 'wa' },
  ] }) },
  { id: 'tabs-underline', type: 'tabs', name: 'Tab — garis bawah, tanpa gambar', make: mk('tabs', { tabStyle: 'underline' }, { bg: 'muted' }) },
  { id: 'beforeafter-default', type: 'beforeafter', name: 'Sebelum–sesudah', make: mk('beforeafter', { before: stockOf('Properti & interior', 0), after: stockOf('Properti & interior', 1) }) },
  // ---------- CTA ----------
  { id: 'cta-primary', type: 'cta', name: 'Ajakan — warna utama', make: mk('cta', { tone: 'primary' }) },
  { id: 'cta-dark', type: 'cta', name: 'Ajakan — gelap, tinggi', make: mk('cta', { tone: 'dark', size: 'lg' }) },
  { id: 'cta-soft', type: 'cta', name: 'Ajakan — lembut rata kiri', make: mk('cta', { tone: 'soft', align: 'left' }) },
  { id: 'cta-photo', type: 'text', name: 'Ajakan — foto latar penuh', make: mk('text', { title: 'Siap melangkah bersama kami?', body: 'Hubungi kami hari ini untuk konsultasi gratis.', align: 'center', cta: 'Chat WhatsApp', ctaLink: 'wa' }, { bg: 'image', bgImage: stockOf('Kantor & teknologi', 5, 1920), overlay: '60', text: 'light', padding: 'lg' }) },
  // ---------- KEPERCAYAAN ----------
  { id: 'testimonials-3', type: 'testimonials', name: 'Testimoni — 3 kolom', make: mk('testimonials', {}) },
  { id: 'testimonials-scroll', type: 'testimonials', name: 'Testimoni — geser di HP', make: mk('testimonials', { mobileColumns: 'scroll' }, { bg: 'muted' }) },
  { id: 'faq-single', type: 'faq', name: 'FAQ — satu kolom', make: mk('faq', { layout: 'single', openFirst: 'yes' }) },
  { id: 'faq-cards', type: 'faq', name: 'FAQ — kartu', make: mk('faq', { layout: 'cards' }, { bg: 'muted', width: 'narrow' }) },
  { id: 'logos-marquee', type: 'logos', name: 'Logo klien — bergulir', make: mk('logos', { look: 'marquee' }) },
  // ---------- GALERI ----------
  { id: 'gallery-3', type: 'gallery', name: 'Galeri — 3 kolom', make: mk('gallery', { columns: '3', items: [0, 1, 2].map((i) => ({ image: stockOf('Kopi & kafe', 12 + i, 900), caption: '' })) }) },
  { id: 'gallery-square', type: 'gallery', name: 'Galeri — persegi rapat', make: mk('gallery', { columns: '4', ratio: '1/1', gap: 'sm', items: [0, 1, 2, 3].map((i) => ({ image: stockOf('Makanan', i, 700), caption: '' })) }) },
  // ---------- KONTAK ----------
  { id: 'form-card', type: 'form', name: 'Formulir — kartu', make: mk('form', { layout: 'card' }) },
  { id: 'form-split', type: 'form', name: 'Formulir — gambar samping', make: mk('form', { layout: 'split', image: stockOf('Kantor & teknologi', 3) }) },
  { id: 'form-steps', type: 'form', name: 'Formulir — bertahap + unggah berkas', make: mk('form', { title: 'Pendaftaran', text: 'Dua langkah singkat, kurang dari 2 menit.', firstStep: 'Data diri', button: 'Kirim pendaftaran', formFields: [
    { label: 'Nama lengkap', type: 'text', options: '', required: 'yes', width: 'full' },
    { label: 'Nomor WhatsApp', type: 'tel', options: '', required: 'yes', width: 'half' },
    { label: 'Email', type: 'email', options: '', required: 'no', width: 'half' },
    { label: 'Detail', type: 'step', options: '', required: 'no', width: 'full' },
    { label: 'Pilihan program', type: 'select', options: 'Reguler, Intensif, Privat', required: 'yes', width: 'full' },
    { label: 'Dokumen pendukung', type: 'file', options: '', required: 'no', width: 'full' },
    { label: 'Catatan', type: 'textarea', options: '', required: 'no', width: 'full' },
  ] }) },
  { id: 'contact-map', type: 'contact', name: 'Kontak + peta', make: mk('contact', {}) },
  { id: 'locations-default', type: 'locations', name: 'Daftar cabang + filter kota', make: mk('locations', {}, { bg: 'muted' }) },
  { id: 'share-default', type: 'share', name: 'Tombol bagikan', make: mk('share', {}) },
]

export const presetsFor = (t: BlockType) => SECTION_PRESETS.filter((p) => p.type === t)
