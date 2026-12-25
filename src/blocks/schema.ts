import type { Block, BlockType, Item } from '../types'

export type FieldType = 'text' | 'textarea' | 'image' | 'url' | 'select' | 'items' | 'datetime' | 'collection' | 'heading' | 'color' | 'icon'

export interface Field {
  key: string
  label: string
  type: FieldType
  options?: { value: string; label: string }[]
  itemFields?: Field[]
  itemLabel?: string
  /** teks bantuan kecil di bawah isian */
  hint?: string
}

export interface BlockDef {
  type: BlockType
  name: string
  description: string
  fields: Field[]
  defaults: Record<string, string | Item[]>
}

const H = (label: string): Field => ({ key: `_h_${label}`, label, type: 'heading' })
const YN = [{ value: 'yes', label: 'Ya' }, { value: 'no', label: 'Tidak' }]
const LINKS_HINT = 'Satu tautan per baris, format: Label | link. Contoh: Tentang kami | #tentang'

/** Ubah teks "Label | link" per baris menjadi daftar tautan */
export function parseLinks(text: unknown): { label: string; link: string }[] {
  return String(text ?? '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.lastIndexOf('|')
    return i < 0 ? { label: l, link: '#' } : { label: l.slice(0, i).trim(), link: l.slice(i + 1).trim() || '#' }
  }).filter((x) => x.label)
}

export const BLOCKS: Record<BlockType, BlockDef> = {
  navbar: {
    type: 'navbar', name: 'Navigasi', description: 'Menu atas dengan logo, dropdown & tombol',
    fields: [
      H('Identitas'),
      { key: 'brand', label: 'Nama brand', type: 'text' },
      { key: 'logo', label: 'Logo', type: 'image' },
      { key: 'logoSize', label: 'Ukuran logo', type: 'select', options: [{ value: 'sm', label: 'Kecil' }, { value: 'md', label: 'Sedang' }, { value: 'lg', label: 'Besar' }] },
      { key: 'showBrand', label: 'Tampilkan nama brand di samping logo', type: 'select', options: YN },
      H('Menu'),
      { key: 'links', label: 'Menu', type: 'items', itemLabel: 'Menu', itemFields: [
        { key: 'label', label: 'Label', type: 'text' },
        { key: 'link', label: 'Link', type: 'url' },
        { key: 'children', label: 'Submenu (opsional, jadi dropdown)', type: 'textarea', hint: LINKS_HINT },
      ] },
      { key: 'siteMenu', label: 'Tambahkan subhalaman situs ke menu otomatis', type: 'select', options: YN, hint: 'Subhalaman yang sudah terbit (mis. /tentang, /layanan) langsung muncul di menu. Untuk tautan manual, isi Link dengan /alamat.' },
      H('Tombol'),
      { key: 'cta', label: 'Teks tombol utama', type: 'text' },
      { key: 'ctaLink', label: 'Link tombol utama', type: 'url' },
      { key: 'cta2', label: 'Teks tombol kedua (opsional)', type: 'text' },
      { key: 'cta2Link', label: 'Link tombol kedua', type: 'url' },
      H('Tampilan'),
      { key: 'layout', label: 'Tata letak', type: 'select', options: [
        { value: 'spread', label: 'Logo kiri · menu & tombol kanan' },
        { value: 'center', label: 'Logo kiri · menu tengah · tombol kanan' },
        { value: 'stacked', label: 'Logo di tengah · menu di bawahnya' },
      ] },
      { key: 'look', label: 'Gaya latar', type: 'select', options: [
        { value: 'glass', label: 'Kaca (blur)' }, { value: 'solid', label: 'Solid' }, { value: 'transparent', label: 'Transparan (solid saat scroll)' },
      ] },
      { key: 'height', label: 'Tinggi bar', type: 'select', options: [{ value: 'sm', label: 'Ramping' }, { value: 'md', label: 'Normal' }, { value: 'lg', label: 'Tinggi' }] },
      { key: 'border', label: 'Garis bawah', type: 'select', options: YN },
      { key: 'sticky', label: 'Menempel saat scroll', type: 'select', options: YN },
      H('Banner pengumuman'),
      { key: 'announce', label: 'Teks banner (kosongkan untuk menyembunyikan)', type: 'text' },
      { key: 'announceLink', label: 'Link banner', type: 'url' },
      { key: 'announceStyle', label: 'Warna banner', type: 'select', options: [
        { value: 'primary', label: 'Warna utama' }, { value: 'dark', label: 'Gelap' }, { value: 'accent', label: 'Aksen' }, { value: 'light', label: 'Terang' },
      ] },
      { key: 'announceClose', label: 'Bisa ditutup pengunjung', type: 'select', options: YN },
      { key: 'announceStart', label: 'Tampil mulai (opsional)', type: 'datetime' },
      { key: 'announceEnd', label: 'Tampil sampai (opsional)', type: 'datetime', hint: 'Kosongkan bila banner selalu tampil.' },
    ],
    defaults: { brand: 'Brand Anda', logo: '', logoSize: 'md', showBrand: 'yes', cta: 'Hubungi kami', ctaLink: 'wa', cta2: '', cta2Link: '#fitur',
      layout: 'spread', look: 'glass', height: 'md', border: 'yes', sticky: 'yes',
      announce: '', announceLink: '', announceStyle: 'primary', announceClose: 'yes',
      links: [
        { label: 'Fitur', link: '#fitur', children: '' }, { label: 'Harga', link: '#harga', children: '' }, { label: 'FAQ', link: '#faq', children: '' },
      ] },
  },
  hero: {
    type: 'hero', name: 'Hero', description: 'Judul utama, tombol, gambar & bukti sosial',
    fields: [
      H('Teks'),
      { key: 'badge', label: 'Label kecil', type: 'text' },
      { key: 'title', label: 'Judul', type: 'textarea' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'titleSize', label: 'Ukuran judul', type: 'select', options: [
        { value: 'sm', label: 'Kecil' }, { value: 'md', label: 'Normal' }, { value: 'lg', label: 'Besar' }, { value: 'xl', label: 'Sangat besar' },
      ] },
      H('Tombol'),
      { key: 'cta', label: 'Teks tombol utama', type: 'text' },
      { key: 'ctaLink', label: 'Link tombol utama', type: 'url' },
      { key: 'cta2', label: 'Teks tombol kedua', type: 'text' },
      { key: 'cta2Link', label: 'Link tombol kedua', type: 'url' },
      { key: 'ctaNote', label: 'Catatan kecil di bawah tombol', type: 'text', hint: 'Contoh: Tanpa kartu kredit · Batal kapan saja' },
      H('Gambar & tata letak'),
      { key: 'layout', label: 'Tata letak', type: 'select', options: [
        { value: 'center', label: 'Di tengah' }, { value: 'left', label: 'Rata kiri (tanpa gambar samping)' },
        { value: 'split', label: 'Teks kiri · gambar kanan' }, { value: 'split-reverse', label: 'Gambar kiri · teks kanan' },
      ] },
      { key: 'image', label: 'Gambar', type: 'image' },
      { key: 'imageRatio', label: 'Rasio gambar', type: 'select', options: [
        { value: 'auto', label: 'Otomatis' }, { value: '4/3', label: '4:3' }, { value: '1/1', label: 'Persegi 1:1' }, { value: '16/9', label: 'Lebar 16:9' }, { value: '3/4', label: 'Potret 3:4' },
      ] },
      { key: 'imageStyle', label: 'Bingkai gambar', type: 'select', options: [
        { value: 'shadow', label: 'Bayangan' }, { value: 'plain', label: 'Polos' }, { value: 'border', label: 'Garis tepi' }, { value: 'tilt', label: 'Miring sedikit' },
      ] },
      H('Bukti sosial'),
      { key: 'rating', label: 'Teks rating (tampil dengan 5 bintang)', type: 'text', hint: 'Contoh: 4.9/5 dari 200+ pelanggan' },
      { key: 'trust', label: 'Poin kepercayaan', type: 'textarea', hint: 'Satu poin per baris, tampil dengan centang.' },
      { key: 'logosTitle', label: 'Judul logo klien', type: 'text' },
      { key: 'logos', label: 'Logo klien / media', type: 'items', itemLabel: 'Logo', itemFields: [
        { key: 'image', label: 'Gambar logo', type: 'image' }, { key: 'name', label: 'Nama', type: 'text' },
      ] },
      H('Tampilan'),
      { key: 'glow', label: 'Cahaya latar', type: 'select', options: YN },
      { key: 'minHeight', label: 'Tinggi bagian', type: 'select', options: [
        { value: 'auto', label: 'Mengikuti isi' }, { value: 'tall', label: 'Tinggi (±70% layar)' }, { value: 'screen', label: 'Penuh layar' },
      ] },
    ],
    defaults: {
      badge: 'Baru', title: 'Judul yang menjelaskan manfaat utama Anda', subtitle: 'Satu kalimat yang menjelaskan untuk siapa produk ini dan masalah apa yang diselesaikan.',
      titleSize: 'md', cta: 'Mulai sekarang', ctaLink: '#form', cta2: 'Pelajari dulu', cta2Link: '#fitur', ctaNote: '',
      layout: 'center', image: '', imageRatio: 'auto', imageStyle: 'shadow',
      rating: '', trust: '', logosTitle: '', logos: [], glow: 'yes', minHeight: 'auto',
    },
  },
  features: {
    type: 'features', name: 'Fitur / Keunggulan', description: 'Grid manfaat dengan ikon',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Daftar', type: 'items', itemLabel: 'Fitur', itemFields: [
        { key: 'icon', label: 'Ikon', type: 'icon' },
        { key: 'title', label: 'Judul', type: 'text' },
        { key: 'text', label: 'Deskripsi', type: 'textarea' },
      ] },
      H('Tampilan'),
      { key: 'columns', label: 'Jumlah kolom', type: 'select', options: [{ value: '2', label: '2 kolom' }, { value: '3', label: '3 kolom' }, { value: '4', label: '4 kolom' }] },
      { key: 'mobileColumns', label: 'Tampilan di HP', type: 'select', options: [{ value: '1', label: '1 kolom' }, { value: '2', label: '2 kolom' }, { value: 'scroll', label: 'Geser ke samping' }] },
      { key: 'iconStyle', label: 'Gaya ikon', type: 'select', options: [{ value: 'soft', label: 'Latar lembut' }, { value: 'solid', label: 'Latar solid' }, { value: 'plain', label: 'Tanpa latar' }, { value: 'none', label: 'Tanpa ikon' }] },
      { key: 'align', label: 'Rata teks kartu', type: 'select', options: [{ value: 'left', label: 'Kiri' }, { value: 'center', label: 'Tengah' }] },
    ],
    defaults: { columns: '3', iconStyle: 'soft', align: 'left',
      title: 'Kenapa memilih kami?', subtitle: '',
      items: [
        { icon: 'zap', title: 'Cepat', text: 'Jelaskan keunggulan pertama.' },
        { icon: 'shield', title: 'Terpercaya', text: 'Jelaskan keunggulan kedua.' },
        { icon: 'heart', title: 'Ramah', text: 'Jelaskan keunggulan ketiga.' },
      ],
    },
  },
  about: {
    type: 'about', name: 'Tentang', description: 'Gambar dengan teks cerita',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'text', label: 'Isi', type: 'textarea' },
      { key: 'image', label: 'Gambar (URL)', type: 'image' },
      { key: 'reverse', label: 'Posisi gambar', type: 'select', options: [
        { value: 'no', label: 'Kiri' }, { value: 'yes', label: 'Kanan' },
      ] },
      H('Konten tambahan'),
      { key: 'eyebrow', label: 'Label kecil di atas judul', type: 'text' },
      { key: 'bullets', label: 'Poin-poin', type: 'textarea', hint: 'Satu poin per baris, tampil dengan centang.' },
      { key: 'cta', label: 'Teks tombol', type: 'text' },
      { key: 'ctaLink', label: 'Link tombol', type: 'url' },
      H('Tampilan'),
      { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'split', label: 'Gambar di samping' }, { value: 'stacked', label: 'Gambar di atas teks' }] },
      { key: 'imageRatio', label: 'Rasio gambar', type: 'select', options: [{ value: '4/3', label: '4:3' }, { value: '1/1', label: 'Persegi' }, { value: '16/9', label: '16:9' }, { value: '3/4', label: 'Potret' }] },
      { key: 'imageStyle', label: 'Bingkai gambar', type: 'select', options: [{ value: 'rounded', label: 'Membulat' }, { value: 'circle', label: 'Lingkaran' }, { value: 'shadow', label: 'Bayangan' }, { value: 'border', label: 'Garis tepi' }] },
      { key: 'valign', label: 'Rata vertikal', type: 'select', options: [{ value: 'center', label: 'Tengah' }, { value: 'top', label: 'Atas' }] },
    ],
    defaults: { eyebrow: '', bullets: '', cta: '', ctaLink: '#form', layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', title: 'Tentang kami', text: 'Ceritakan siapa Anda, sejak kapan, dan apa yang membuat Anda berbeda.', image: '', reverse: 'no' },
  },
  stats: {
    type: 'stats', name: 'Angka', description: 'Bukti dalam angka',
    fields: [
      { key: 'title', label: 'Judul (opsional)', type: 'text' },
      { key: 'subtitle', label: 'Subjudul (opsional)', type: 'textarea' },
      { key: 'items', label: 'Angka', type: 'items', itemLabel: 'Angka', itemFields: [
        { key: 'value', label: 'Nilai', type: 'text' }, { key: 'label', label: 'Keterangan', type: 'text' },
      ] },
      H('Tampilan'),
      { key: 'look', label: 'Gaya', type: 'select', options: [{ value: 'band', label: 'Pita (latar penuh)' }, { value: 'cards', label: 'Kartu terpisah' }, { value: 'plain', label: 'Polos' }] },
      { key: 'columns', label: 'Jumlah kolom (desktop)', type: 'select', options: [{ value: 'auto', label: 'Otomatis' }, { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }] },
      { key: 'valueSize', label: 'Ukuran angka', type: 'select', options: [{ value: 'md', label: 'Normal' }, { value: 'lg', label: 'Besar' }, { value: 'xl', label: 'Sangat besar' }] },
      { key: 'countUp', label: 'Angka berjalan naik saat terlihat', type: 'select', options: YN },
    ],
    defaults: { title: '', subtitle: '', look: 'band', columns: 'auto', valueSize: 'md', countUp: 'yes', items: [
      { value: '500+', label: 'Pelanggan' }, { value: '4.9/5', label: 'Rating' }, { value: '24 jam', label: 'Respons' },
    ] },
  },
  pricing: {
    type: 'pricing', name: 'Harga', description: 'Paket & harga',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Paket', type: 'items', itemLabel: 'Paket', itemFields: [
        { key: 'name', label: 'Nama paket', type: 'text' },
        { key: 'price', label: 'Harga', type: 'text' },
        { key: 'period', label: 'Periode', type: 'text' },
        { key: 'features', label: 'Fitur (satu per baris)', type: 'textarea' },
        { key: 'cta', label: 'Teks tombol', type: 'text' },
        { key: 'link', label: 'Link tombol', type: 'url' },
        { key: 'highlight', label: 'Tandai populer', type: 'select', options: [{ value: 'no', label: 'Tidak' }, { value: 'yes', label: 'Ya' }] },
      ] },
      H('Tampilan'),
      { key: 'badge', label: 'Teks label paket unggulan', type: 'text' },
      { key: 'note', label: 'Catatan di bawah harga', type: 'text', hint: 'Contoh: Semua harga belum termasuk PPN.' },
    ],
    defaults: { badge: 'Populer', note: '',
      title: 'Pilih paket', subtitle: '',
      items: [
        { name: 'Basic', price: 'Rp99.000', period: '/bulan', features: 'Fitur satu\nFitur dua', cta: 'Pilih', link: '#form', highlight: 'no' },
        { name: 'Pro', price: 'Rp199.000', period: '/bulan', features: 'Semua Basic\nFitur tiga\nFitur empat', cta: 'Pilih', link: '#form', highlight: 'yes' },
      ],
    },
  },
  testimonials: {
    type: 'testimonials', name: 'Testimoni', description: 'Ulasan pelanggan',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'items', label: 'Testimoni', type: 'items', itemLabel: 'Testimoni', itemFields: [
        { key: 'quote', label: 'Ulasan', type: 'textarea' },
        { key: 'name', label: 'Nama', type: 'text' },
        { key: 'role', label: 'Peran / kota', type: 'text' },
        { key: 'avatar', label: 'Foto (URL)', type: 'image' },
      ] },
      H('Tampilan'),
      { key: 'columns', label: 'Jumlah kolom', type: 'select', options: [{ value: '1', label: '1 (satu per baris)' }, { value: '2', label: '2 kolom' }, { value: '3', label: '3 kolom' }] },
      { key: 'mobileColumns', label: 'Tampilan di HP', type: 'select', options: [{ value: '1', label: '1 kolom' }, { value: '2', label: '2 kolom' }, { value: 'scroll', label: 'Geser ke samping' }] },
      { key: 'stars', label: 'Tampilkan bintang', type: 'select', options: YN },
    ],
    defaults: { columns: '3', stars: 'yes', title: 'Kata mereka', items: [
      { quote: 'Tulis ulasan nyata dari pelanggan Anda.', name: 'Nama Pelanggan', role: 'Kota', avatar: '' },
    ] },
  },
  quiz: {
    type: 'quiz', name: 'Kuis', description: 'Kuis interaktif dengan skor & ajakan bertindak',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Pertanyaan', type: 'items', itemLabel: 'Pertanyaan', itemFields: [
        { key: 'question', label: 'Pertanyaan', type: 'text' },
        { key: 'options', label: 'Pilihan jawaban (satu per baris)', type: 'textarea' },
        { key: 'answer', label: 'Jawaban benar (tulis persis salah satu pilihan)', type: 'text' },
        { key: 'explain', label: 'Penjelasan setelah menjawab (opsional)', type: 'textarea' },
      ] },
      H('Hasil'),
      { key: 'resultHigh', label: 'Pesan bila skor ≥ 70%', type: 'text' },
      { key: 'resultLow', label: 'Pesan bila skor < 70%', type: 'text' },
      { key: 'button', label: 'Teks tombol di hasil', type: 'text' },
      { key: 'link', label: 'Link tombol (kosong = chat WhatsApp membawa skor)', type: 'url' },
      { key: 'retry', label: 'Tombol ulangi kuis', type: 'select', options: YN },
    ],
    defaults: { title: 'Uji pemahaman Anda', subtitle: 'Jawab 3 pertanyaan singkat, lihat skornya.', retry: 'yes',
      resultHigh: 'Mantap! Pemahaman Anda sudah baik.', resultLow: 'Masih bisa ditingkatkan — kami siap membantu.',
      button: 'Konsultasi gratis', link: '',
      items: [
        { question: 'Pertanyaan pertama?', options: 'Pilihan A\nPilihan B\nPilihan C', answer: 'Pilihan A', explain: '' },
        { question: 'Pertanyaan kedua?', options: 'Benar\nSalah', answer: 'Benar', explain: '' },
        { question: 'Pertanyaan ketiga?', options: 'Pilihan A\nPilihan B\nPilihan C', answer: 'Pilihan C', explain: '' },
      ] },
  },
  schedule: {
    type: 'schedule', name: 'Jadwal Mingguan', description: 'Jadwal kelas, kajian, praktik, atau buka per hari',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Jadwal', type: 'items', itemLabel: 'Jadwal', itemFields: [
        { key: 'day', label: 'Hari', type: 'select', options: [{ value: '1', label: 'Senin' }, { value: '2', label: 'Selasa' }, { value: '3', label: 'Rabu' }, { value: '4', label: 'Kamis' }, { value: '5', label: 'Jumat' }, { value: '6', label: 'Sabtu' }, { value: '0', label: 'Minggu' }, { value: 'daily', label: 'Setiap hari' }] },
        { key: 'time', label: 'Jam (mis. 08.00–10.00)', type: 'text' },
        { key: 'title', label: 'Kegiatan', type: 'text' },
        { key: 'detail', label: 'Keterangan (pengajar, ruang, dll.)', type: 'text' },
      ] },
      H('Tampilan'),
      { key: 'look', label: 'Gaya', type: 'select', options: [{ value: 'days', label: 'Kartu per hari' }, { value: 'list', label: 'Daftar' }] },
      { key: 'today', label: 'Tandai hari ini & yang sedang berlangsung', type: 'select', options: YN },
    ],
    defaults: { title: 'Jadwal mingguan', subtitle: '', look: 'days', today: 'yes', items: [
      { day: '1', time: '08.00–10.00', title: 'Kelas pagi', detail: 'Ruang 1' },
      { day: '3', time: '16.00–17.30', title: 'Kelas sore', detail: 'Ruang 2' },
      { day: '6', time: '09.00–11.00', title: 'Kelas akhir pekan', detail: 'Online via Zoom' },
    ] },
  },
  faq: {
    type: 'faq', name: 'FAQ', description: 'Pertanyaan umum',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'items', label: 'Pertanyaan', type: 'items', itemLabel: 'Pertanyaan', itemFields: [
        { key: 'q', label: 'Pertanyaan', type: 'text' }, { key: 'a', label: 'Jawaban', type: 'textarea' },
      ] },
      H('Tampilan'),
      { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'single', label: 'Satu kolom' }, { value: 'two', label: 'Dua kolom' }, { value: 'cards', label: 'Kartu' }] },
      { key: 'openFirst', label: 'Buka pertanyaan pertama', type: 'select', options: YN },
    ],
    defaults: { layout: 'single', openFirst: 'no', title: 'Pertanyaan umum', items: [
      { q: 'Bagaimana cara memesan?', a: 'Isi formulir di bawah, kami akan menghubungi Anda.' },
    ] },
  },
  cta: {
    type: 'cta', name: 'Ajakan (CTA)', description: 'Banner ajakan bertindak',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'text', label: 'Teks', type: 'textarea' },
      { key: 'cta', label: 'Teks tombol', type: 'text' },
      { key: 'link', label: 'Link tombol', type: 'url' },
      { key: 'cta2', label: 'Teks tombol kedua (opsional)', type: 'text' },
      { key: 'link2', label: 'Link tombol kedua', type: 'url' },
      H('Tampilan'),
      { key: 'tone', label: 'Warna kartu', type: 'select', options: [{ value: 'primary', label: 'Warna utama' }, { value: 'dark', label: 'Gelap' }, { value: 'soft', label: 'Lembut' }, { value: 'outline', label: 'Garis tepi' }] },
      { key: 'align', label: 'Perataan', type: 'select', options: [{ value: 'center', label: 'Tengah' }, { value: 'left', label: 'Kiri' }] },
      { key: 'size', label: 'Tinggi kartu', type: 'select', options: [{ value: 'md', label: 'Normal' }, { value: 'lg', label: 'Tinggi' }] },
    ],
    defaults: { cta2: '', link2: '#fitur', tone: 'primary', align: 'center', size: 'md', title: 'Siap memulai?', text: 'Hubungi kami hari ini dan dapatkan konsultasi gratis.', cta: 'Chat WhatsApp', link: 'wa' },
  },
  form: {
    type: 'form', name: 'Formulir Leads', description: 'Form builder: kumpulkan kontak & data',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'text', label: 'Teks', type: 'textarea' },
      { key: 'formFields', label: 'Kolom formulir', type: 'items', itemLabel: 'Kolom', itemFields: [
        { key: 'label', label: 'Label', type: 'text' },
        { key: 'type', label: 'Jenis', type: 'select', options: [
          { value: 'text', label: 'Teks singkat' }, { value: 'textarea', label: 'Teks panjang' },
          { value: 'email', label: 'Email' }, { value: 'tel', label: 'Nomor HP/WA' },
          { value: 'number', label: 'Angka' }, { value: 'date', label: 'Tanggal' },
          { value: 'select', label: 'Pilihan (dropdown)' }, { value: 'radio', label: 'Pilih satu (tombol)' },
          { value: 'checkbox', label: 'Pilih beberapa (centang)' }, { value: 'file', label: 'Unggah berkas (foto/PDF/dokumen)' },
          { value: 'hidden', label: 'Tersembunyi (nilai tetap)' }, { value: 'step', label: '— Langkah baru (formulir bertahap) —' },
        ] },
        { key: 'options', label: 'Pilihan, pisahkan koma · nilai tetap (tersembunyi) · untuk unggah: "foto", "pdf", "banyak"', type: 'text' },
        { key: 'required', label: 'Wajib diisi', type: 'select', options: [{ value: 'yes', label: 'Ya' }, { value: 'no', label: 'Tidak' }] },
        { key: 'width', label: 'Lebar kolom', type: 'select', options: [{ value: 'full', label: 'Penuh' }, { value: 'half', label: 'Setengah (2 kolom berdampingan)' }] },
        { key: 'showIf', label: 'Tampilkan hanya jika (opsional)', type: 'text', hint: 'Format "Label kolom = jawaban", mis. "Sudah punya paspor? = Belum". Kosongkan agar selalu tampil.' },
      ] },
      { key: 'button', label: 'Teks tombol', type: 'text' },
      { key: 'closeAt', label: 'Tutup formulir pada (opsional)', type: 'datetime', hint: 'Setelah waktu ini formulir diganti pesan "ditutup".' },
      { key: 'closedText', label: 'Pesan saat formulir ditutup', type: 'text' },
      { key: 'firstStep', label: 'Judul langkah pertama (formulir bertahap)', type: 'text', hint: 'Dipakai bila ada kolom "Langkah baru". Label kolom itu jadi judul langkah berikutnya.' },
      { key: 'nextButton', label: 'Teks tombol lanjut (formulir bertahap)', type: 'text' },
      { key: 'success', label: 'Pesan sukses', type: 'text' },
      { key: 'afterSubmit', label: 'Setelah kirim', type: 'select', options: [
        { value: 'message', label: 'Tampilkan pesan sukses' },
        { value: 'wa', label: 'Lanjut chat WhatsApp (bawa data form)' },
        { value: 'redirect', label: 'Arahkan ke URL' },
      ] },
      { key: 'redirect', label: 'URL tujuan (jika "Arahkan ke URL")', type: 'url' },
      H('Tampilan'),
      { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'card', label: 'Kartu' }, { value: 'plain', label: 'Polos (tanpa kartu)' }, { value: 'split', label: 'Gambar di samping' }] },
      { key: 'image', label: 'Gambar (untuk tata letak samping)', type: 'image' },
      { key: 'consent', label: 'Teks persetujuan (opsional, jadi kotak centang wajib)', type: 'text', hint: 'Contoh: Saya setuju dihubungi melalui WhatsApp.' },
      { key: 'note', label: 'Catatan kecil di bawah tombol', type: 'text' },
    ],
    defaults: { layout: 'card', image: '', consent: '', note: '',
      title: 'Hubungi kami', text: 'Tinggalkan kontak Anda, kami balas secepatnya.',
      formFields: [
        { label: 'Nama', type: 'text', options: '', required: 'yes' },
        { label: 'Email', type: 'email', options: '', required: 'yes' },
        { label: 'WhatsApp', type: 'tel', options: '', required: 'yes' },
        { label: 'Pesan', type: 'textarea', options: '', required: 'no' },
      ],
      button: 'Kirim', success: 'Terima kasih! Kami akan segera menghubungi Anda.', afterSubmit: 'message', redirect: '',
    },
  },
  products: {
    type: 'products', name: 'Katalog Produk', description: 'Produk dengan tombol pesan via WhatsApp',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'button', label: 'Teks tombol', type: 'text' },
      { key: 'items', label: 'Produk', type: 'items', itemLabel: 'Produk', itemFields: [
        { key: 'image', label: 'Foto', type: 'image' },
        { key: 'badge', label: 'Label (mis. Terlaris, Baru)', type: 'text' },
        { key: 'name', label: 'Nama', type: 'text' },
        { key: 'price', label: 'Harga', type: 'text' },
        { key: 'oldPrice', label: 'Harga coret (opsional)', type: 'text' },
        { key: 'desc', label: 'Deskripsi', type: 'textarea' },
        { key: 'category', label: 'Kategori (untuk filter)', type: 'text' },
        { key: 'variants', label: 'Varian (opsional)', type: 'textarea', hint: 'Satu per baris: "Ukuran M | Rp85.000". Harga boleh dikosongkan bila sama.' },
        { key: 'link', label: 'Link khusus (kosong = pesan via WA)', type: 'url' },
      ] },
      H('Belanja'),
      { key: 'quantity', label: 'Pilihan jumlah + total otomatis', type: 'select', options: YN },
      { key: 'filter', label: 'Tombol filter kategori', type: 'select', options: YN, hint: 'Muncul bila ada minimal 2 kategori.' },
      { key: 'search', label: 'Kotak pencarian produk', type: 'select', options: YN },
      H('Tampilan'),
      { key: 'columns', label: 'Jumlah kolom', type: 'select', options: [{ value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }] },
      { key: 'mobileColumns', label: 'Tampilan di HP', type: 'select', options: [{ value: '1', label: '1 kolom' }, { value: '2', label: '2 kolom' }, { value: 'scroll', label: 'Geser ke samping' }] },
      { key: 'imageRatio', label: 'Rasio foto', type: 'select', options: [{ value: '1/1', label: 'Persegi' }, { value: '4/3', label: '4:3' }, { value: '3/4', label: 'Potret' }, { value: '16/9', label: '16:9' }] },
      { key: 'align', label: 'Rata teks kartu', type: 'select', options: [{ value: 'left', label: 'Kiri' }, { value: 'center', label: 'Tengah' }] },
      { key: 'buttonStyle', label: 'Gaya tombol', type: 'select', options: [{ value: 'solid', label: 'Solid' }, { value: 'outline', label: 'Garis tepi' }] },
      { key: 'buttonIcon', label: 'Ikon keranjang di tombol', type: 'select', options: YN },
      { key: 'cartButton', label: 'Teks tombol saat keranjang aktif', type: 'text', hint: 'Aktifkan keranjang di tab Konversi.' },
    ],
    defaults: { columns: '3', imageRatio: '1/1', align: 'left', buttonStyle: 'solid', buttonIcon: 'yes',
      title: 'Produk kami', subtitle: '', button: 'Pesan sekarang',
      items: [
        { image: '', name: 'Produk A', price: 'Rp75.000', oldPrice: 'Rp99.000', desc: 'Deskripsi singkat produk.', link: '' },
        { image: '', name: 'Produk B', price: 'Rp120.000', oldPrice: '', desc: 'Deskripsi singkat produk.', link: '' },
        { image: '', name: 'Produk C', price: 'Rp150.000', oldPrice: '', desc: 'Deskripsi singkat produk.', link: '' },
      ],
    },
  },
  collection: {
    type: 'collection', name: 'Daftar Koleksi', description: 'Tampilkan entri koleksi: artikel, produk, tim…',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'collection', label: 'Koleksi', type: 'collection' },
      { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'grid', label: 'Kartu (grid)' }, { value: 'list', label: 'Daftar' }] },
      { key: 'columns', label: 'Kolom', type: 'select', options: [{ value: '3', label: '3 kolom' }, { value: '2', label: '2 kolom' }, { value: '4', label: '4 kolom' }] },
      { key: 'limit', label: 'Jumlah maksimal', type: 'select', options: ['3', '6', '9', '12', '24'].map((v) => ({ value: v, label: v })) },
      { key: 'link', label: 'Saat kartu diklik', type: 'select', options: [
        { value: 'detail', label: 'Buka halaman detail' }, { value: 'wa', label: 'Chat WhatsApp' }, { value: 'none', label: 'Tidak ada' },
      ] },
      { key: 'button', label: 'Teks tombol', type: 'text' },
      { key: 'filterField', label: 'Filter kartu berdasarkan kolom (opsional)', type: 'text', hint: 'Tulis nama kolom koleksi, mis. "Kategori" — pengunjung bisa memilih chip Semua · Umrah · Haji.' },
      { key: 'allButton', label: 'Tombol ke halaman semua entri', type: 'text', hint: 'Mis. "Lihat semua artikel" — membuka /nama-koleksi berisi semua entri, pencarian & halaman 1·2·3. Kosongkan untuk menyembunyikan.' },
    ],
    defaults: { title: 'Terbaru dari kami', subtitle: '', collection: '', layout: 'grid', columns: '3', limit: '6', link: 'detail', button: 'Selengkapnya', allButton: 'Lihat semua' },
  },
  slider: {
    type: 'slider', name: 'Slider', description: 'Foto/banner bergeser otomatis (carousel)',
    fields: [
      { key: 'title', label: 'Judul (opsional)', type: 'text' },
      { key: 'items', label: 'Slide', type: 'items', itemLabel: 'Slide', itemFields: [
        { key: 'image', label: 'Foto', type: 'image' },
        { key: 'title', label: 'Judul di atas foto (opsional)', type: 'text' },
        { key: 'text', label: 'Teks (opsional)', type: 'textarea' },
        { key: 'button', label: 'Teks tombol (opsional)', type: 'text' },
        { key: 'link', label: 'Link tombol / foto', type: 'url' },
      ] },
      H('Tampilan'),
      { key: 'ratio', label: 'Rasio', type: 'select', options: [{ value: '21/9', label: 'Banner lebar 21:9' }, { value: '16/9', label: '16:9' }, { value: '4/3', label: '4:3' }, { value: '1/1', label: 'Persegi' }] },
      { key: 'mobileRatio', label: 'Rasio di HP', type: 'select', options: [{ value: 'same', label: 'Sama' }, { value: '4/3', label: '4:3' }, { value: '1/1', label: 'Persegi' }, { value: '4/5', label: 'Potret 4:5' }] },
      { key: 'perView', label: 'Slide per tampilan (desktop)', type: 'select', options: [{ value: '1', label: '1 (penuh)' }, { value: '2', label: '2' }, { value: '3', label: '3' }] },
      { key: 'autoplay', label: 'Geser otomatis', type: 'select', options: [{ value: '0', label: 'Tidak' }, { value: '3', label: 'Tiap 3 detik' }, { value: '5', label: 'Tiap 5 detik' }, { value: '8', label: 'Tiap 8 detik' }] },
      { key: 'arrows', label: 'Tombol panah', type: 'select', options: YN },
      { key: 'dots', label: 'Titik penanda', type: 'select', options: YN },
      { key: 'textPos', label: 'Posisi teks', type: 'select', options: [{ value: 'bottom', label: 'Bawah' }, { value: 'center', label: 'Tengah' }] },
    ],
    defaults: { title: '', ratio: '21/9', mobileRatio: '4/3', perView: '1', autoplay: '5', arrows: 'yes', dots: 'yes', textPos: 'bottom', items: [
      { image: '', title: 'Promo spesial bulan ini', text: 'Diskon hingga 30% untuk semua paket.', button: 'Lihat promo', link: '#harga' },
      { image: '', title: 'Produk terbaru', text: '', button: '', link: '' },
      { image: '', title: '', text: '', button: '', link: '' },
    ] },
  },
  gallery: {
    type: 'gallery', name: 'Galeri', description: 'Kumpulan foto / portofolio',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'columns', label: 'Kolom', type: 'select', options: [{ value: '3', label: '3 kolom' }, { value: '2', label: '2 kolom' }, { value: '4', label: '4 kolom' }] },
      { key: 'mobileColumns', label: 'Tampilan di HP', type: 'select', options: [{ value: '2', label: '2 kolom' }, { value: '1', label: '1 kolom' }, { value: 'scroll', label: 'Geser ke samping' }] },
      { key: 'items', label: 'Foto', type: 'items', itemLabel: 'Foto', itemFields: [
        { key: 'image', label: 'Foto', type: 'image' }, { key: 'caption', label: 'Keterangan', type: 'text' },
      ] },
      H('Tampilan'),
      { key: 'ratio', label: 'Rasio foto', type: 'select', options: [{ value: '4/3', label: '4:3' }, { value: '1/1', label: 'Persegi' }, { value: '16/9', label: '16:9' }, { value: '3/4', label: 'Potret' }] },
      { key: 'gap', label: 'Jarak antar foto', type: 'select', options: [{ value: 'sm', label: 'Rapat' }, { value: 'md', label: 'Normal' }, { value: 'lg', label: 'Lebar' }] },
      { key: 'zoom', label: 'Zoom saat disentuh kursor', type: 'select', options: YN },
    ],
    defaults: { ratio: '4/3', gap: 'md', zoom: 'yes', title: 'Portofolio', columns: '3', items: [
      { image: '', caption: 'Proyek 1' }, { image: '', caption: 'Proyek 2' }, { image: '', caption: 'Proyek 3' },
    ] },
  },
  video: {
    type: 'video', name: 'Video', description: 'Sematkan video YouTube / Vimeo',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'url', label: 'Link YouTube atau Vimeo', type: 'url' },
      { key: 'caption', label: 'Keterangan di bawah video', type: 'text' },
      H('Tampilan'),
      { key: 'ratio', label: 'Rasio video', type: 'select', options: [{ value: '16/9', label: '16:9' }, { value: '4/3', label: '4:3' }, { value: '21/9', label: 'Sinematik 21:9' }, { value: '1/1', label: 'Persegi' }] },
      { key: 'width', label: 'Lebar', type: 'select', options: [{ value: 'narrow', label: 'Sempit' }, { value: 'normal', label: 'Sedang' }, { value: 'wide', label: 'Lebar' }, { value: 'full', label: 'Penuh' }] },
      { key: 'autoplay', label: 'Putar otomatis (tanpa suara)', type: 'select', options: YN },
    ],
    defaults: { caption: '', ratio: '16/9', width: 'wide', autoplay: 'no', title: 'Lihat cara kerjanya', subtitle: '', url: '' },
  },
  countdown: {
    type: 'countdown', name: 'Hitung Mundur', description: 'Timer promo / pendaftaran',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'text', label: 'Teks', type: 'textarea' },
      { key: 'until', label: 'Berakhir pada', type: 'datetime' },
      { key: 'expired', label: 'Teks setelah berakhir', type: 'text' },
      { key: 'cta', label: 'Teks tombol', type: 'text' },
      { key: 'link', label: 'Link tombol', type: 'url' },
      H('Tampilan'),
      { key: 'look', label: 'Gaya angka', type: 'select', options: [{ value: 'boxes', label: 'Kotak solid' }, { value: 'outline', label: 'Kotak garis tepi' }, { value: 'plain', label: 'Polos besar' }] },
      { key: 'showSeconds', label: 'Tampilkan detik', type: 'select', options: YN },
      { key: 'card', label: 'Bingkai kartu', type: 'select', options: YN },
    ],
    defaults: { look: 'boxes', showSeconds: 'yes', card: 'yes', title: 'Promo berakhir dalam', text: '', until: '', expired: 'Promo telah berakhir.', cta: 'Ambil promo', link: '#form' },
  },
  table: {
    type: 'table', name: 'Tabel', description: 'Tabel bebas: jadwal, spesifikasi, daftar harga, rincian biaya',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'data', label: 'Isi tabel', type: 'textarea', hint: 'Satu baris per baris tabel, pisahkan kolom dengan | (garis tegak). Baris pertama jadi judul kolom. Bisa juga tempel langsung dari Excel/Google Sheets.' },
      { key: 'note', label: 'Catatan di bawah tabel', type: 'text' },
      H('Tampilan'),
      { key: 'striped', label: 'Baris belang', type: 'select', options: YN },
      { key: 'firstCol', label: 'Tebalkan kolom pertama', type: 'select', options: YN },
    ],
    defaults: { title: 'Rincian biaya', subtitle: '', note: '', striped: 'yes', firstCol: 'yes',
      data: 'Komponen | Reguler | Plus\nBiaya pendaftaran | Rp250.000 | Rp250.000\nBiaya per bulan | Rp400.000 | Rp650.000\nSeragam & buku | Rp350.000 | Termasuk' },
  },
  downloads: {
    type: 'downloads', name: 'Unduhan', description: 'Daftar berkas: brosur, katalog PDF, formulir, materi',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Berkas', type: 'items', itemLabel: 'Berkas', itemFields: [
        { key: 'title', label: 'Nama berkas', type: 'text' },
        { key: 'desc', label: 'Keterangan (mis. PDF · 2 MB)', type: 'text' },
        { key: 'link', label: 'Link berkas (PDF dari Pustaka, Google Drive, dll.)', type: 'url' },
      ] },
      { key: 'button', label: 'Teks tombol', type: 'text' },
    ],
    defaults: { title: 'Unduh dokumen', subtitle: '', button: 'Unduh', items: [
      { title: 'Brosur lengkap', desc: 'PDF', link: '' }, { title: 'Formulir pendaftaran', desc: 'PDF', link: '' },
    ] },
  },
  locations: {
    type: 'locations', name: 'Daftar Cabang', description: 'Banyak lokasi/cabang dengan alamat, jam, peta & WhatsApp masing-masing',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Cabang', type: 'items', itemLabel: 'Cabang', itemFields: [
        { key: 'name', label: 'Nama cabang', type: 'text' },
        { key: 'city', label: 'Kota (untuk filter)', type: 'text' },
        { key: 'address', label: 'Alamat', type: 'textarea' },
        { key: 'hours', label: 'Jam buka', type: 'text' },
        { key: 'phone', label: 'WhatsApp cabang (opsional)', type: 'text' },
        { key: 'map', label: 'Link Google Maps (opsional)', type: 'url' },
      ] },
      { key: 'filter', label: 'Filter per kota', type: 'select', options: YN },
    ],
    defaults: { title: 'Cabang kami', subtitle: 'Kunjungi cabang terdekat.', filter: 'yes', items: [
      { name: 'Cabang Pusat', city: 'Purwokerto', address: 'Alamat lengkap cabang', hours: 'Setiap hari 08.00–21.00', phone: '', map: '' },
      { name: 'Cabang Kedua', city: 'Purbalingga', address: 'Alamat lengkap cabang', hours: 'Senin–Sabtu 09.00–20.00', phone: '', map: '' },
    ] },
  },
  calculator: {
    type: 'calculator', name: 'Kalkulator Cicilan', description: 'Simulasi cicilan/tabungan: harga, DP, tenor → angsuran per bulan',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'mode', label: 'Jenis', type: 'select', options: [{ value: 'loan', label: 'Cicilan (harga − DP, dibagi tenor)' }, { value: 'saving', label: 'Tabungan (target ÷ bulan)' }] },
      { key: 'price', label: 'Harga / target awal', type: 'text' },
      { key: 'options', label: 'Pilihan harga (opsional, satu per baris "Nama | Harga")', type: 'textarea' },
      { key: 'dp', label: 'DP minimal (%)', type: 'text' },
      { key: 'tenors', label: 'Pilihan tenor (bulan, pisahkan koma)', type: 'text' },
      { key: 'rate', label: 'Margin/bunga flat per tahun (%) — 0 bila tanpa bunga', type: 'text' },
      { key: 'note', label: 'Catatan', type: 'text' },
      { key: 'button', label: 'Teks tombol', type: 'text' },
    ],
    defaults: { title: 'Simulasi cicilan', subtitle: 'Hitung angsuran per bulan sesuai kemampuan Anda.', mode: 'loan', price: 'Rp30.000.000', options: '', dp: '20', tenors: '6, 12, 18, 24', rate: '0', note: 'Simulasi ini perkiraan. Angka final dikonfirmasi admin.', button: 'Ajukan via WhatsApp' },
  },
  share: {
    type: 'share', name: 'Tombol Bagikan', description: 'Ajak pengunjung membagikan halaman ke WhatsApp, Facebook, X, Telegram',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'text', label: 'Teks yang ikut dibagikan', type: 'text' },
      { key: 'align', label: 'Rata', type: 'select', options: [{ value: 'center', label: 'Tengah' }, { value: 'left', label: 'Kiri' }] },
    ],
    defaults: { title: 'Bagikan ke teman & keluarga', text: '', align: 'center' },
  },
  contact: {
    type: 'contact', name: 'Kontak & Peta', description: 'Alamat, jam buka, dan Google Maps',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'address', label: 'Alamat', type: 'textarea' },
      { key: 'phone', label: 'Telepon / WA', type: 'text' },
      { key: 'email', label: 'Email', type: 'text' },
      { key: 'hours', label: 'Jam buka', type: 'textarea' },
      { key: 'map', label: 'Lokasi untuk peta (alamat / nama tempat)', type: 'text' },
      H('Tombol & tampilan'),
      { key: 'cta', label: 'Teks tombol (opsional)', type: 'text' },
      { key: 'ctaLink', label: 'Link tombol', type: 'url' },
      { key: 'showMap', label: 'Tampilkan peta', type: 'select', options: YN },
      { key: 'mapHeight', label: 'Tinggi peta', type: 'select', options: [{ value: 'sm', label: 'Pendek' }, { value: 'md', label: 'Sedang' }, { value: 'lg', label: 'Tinggi' }] },
      { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'side', label: 'Info kiri · peta kanan' }, { value: 'side-rev', label: 'Peta kiri · info kanan' }, { value: 'stacked', label: 'Info di atas peta' }] },
    ],
    defaults: { cta: '', ctaLink: 'wa', showMap: 'yes', mapHeight: 'md', layout: 'side', title: 'Kunjungi kami', address: 'Jl. Contoh No. 1, Jakarta', phone: '', email: '', hours: 'Senin–Sabtu, 08.00–17.00', map: 'Monas Jakarta' },
  },
  text: {
    type: 'text', name: 'Teks bebas', description: 'Judul + paragraf (mendukung Markdown) + tombol',
    fields: [
      H('Konten'),
      { key: 'eyebrow', label: 'Label kecil', type: 'text' },
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'body', label: 'Isi (Markdown: **tebal**, *miring*, ## judul, - daftar, > kutipan, [teks](url))', type: 'textarea' },
      H('Tombol'),
      { key: 'cta', label: 'Teks tombol', type: 'text' },
      { key: 'ctaLink', label: 'Link tombol', type: 'url' },
      { key: 'cta2', label: 'Teks tombol kedua', type: 'text' },
      { key: 'cta2Link', label: 'Link tombol kedua', type: 'url' },
      H('Tampilan'),
      { key: 'align', label: 'Perataan', type: 'select', options: [{ value: 'left', label: 'Kiri' }, { value: 'center', label: 'Tengah' }, { value: 'right', label: 'Kanan' }] },
      { key: 'size', label: 'Ukuran teks', type: 'select', options: [{ value: 'sm', label: 'Kecil' }, { value: 'md', label: 'Normal' }, { value: 'lg', label: 'Besar' }] },
      { key: 'width', label: 'Lebar teks', type: 'select', options: [{ value: 'narrow', label: 'Sempit' }, { value: 'normal', label: 'Sedang' }, { value: 'wide', label: 'Lebar' }] },
      { key: 'columns', label: 'Kolom teks', type: 'select', options: [{ value: '1', label: '1 kolom' }, { value: '2', label: '2 kolom' }] },
    ],
    defaults: { eyebrow: '', title: 'Judul bagian', body: 'Tulis cerita, penjelasan, atau pengumuman Anda di sini.\n\n- Poin pertama\n- Poin kedua', cta: '', ctaLink: '#form', cta2: '', cta2Link: '#fitur', align: 'left', size: 'md', width: 'normal', columns: '1' },
  },
  steps: {
    type: 'steps', name: 'Langkah / Alur', description: 'Cara kerja, tahapan, atau timeline',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Langkah', type: 'items', itemLabel: 'Langkah', itemFields: [
        { key: 'icon', label: 'Ikon (dipakai bila penanda = ikon)', type: 'icon' },
        { key: 'title', label: 'Judul', type: 'text' },
        { key: 'text', label: 'Deskripsi', type: 'textarea' },
      ] },
      H('Tampilan'),
      { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'horizontal', label: 'Berjajar (kolom)' }, { value: 'vertical', label: 'Garis waktu vertikal' }, { value: 'cards', label: 'Kartu' }] },
      { key: 'marker', label: 'Penanda', type: 'select', options: [{ value: 'number', label: 'Nomor' }, { value: 'icon', label: 'Ikon' }, { value: 'none', label: 'Tanpa penanda' }] },
    ],
    defaults: { title: 'Cara kerjanya', subtitle: 'Tiga langkah sederhana.', layout: 'horizontal', marker: 'number', items: [
      { icon: 'check', title: 'Konsultasi', text: 'Ceritakan kebutuhan Anda.' },
      { icon: 'rocket', title: 'Pengerjaan', text: 'Kami kerjakan sesuai kesepakatan.' },
      { icon: 'smile', title: 'Selesai', text: 'Anda terima hasil dan dukungan purnajual.' },
    ] },
  },
  compare: {
    type: 'compare', name: 'Tabel perbandingan', description: 'Bandingkan paket, produk, atau Anda vs pilihan lain',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      H('Kolom'),
      { key: 'col1', label: 'Nama kolom 1', type: 'text' },
      { key: 'col2', label: 'Nama kolom 2', type: 'text' },
      { key: 'col3', label: 'Nama kolom 3 (kosongkan bila 2 kolom)', type: 'text' },
      { key: 'highlight', label: 'Kolom yang ditonjolkan', type: 'select', options: [{ value: '1', label: 'Kolom 1' }, { value: '2', label: 'Kolom 2' }, { value: '3', label: 'Kolom 3' }, { value: 'none', label: 'Tidak ada' }] },
      { key: 'items', label: 'Baris', type: 'items', itemLabel: 'Baris', itemFields: [
        { key: 'label', label: 'Yang dibandingkan', type: 'text' },
        { key: 'v1', label: 'Isi kolom 1', type: 'text', hint: 'Tulis "ya" atau "tidak" untuk tanda ✓ / ✗, atau teks bebas' },
        { key: 'v2', label: 'Isi kolom 2', type: 'text' },
        { key: 'v3', label: 'Isi kolom 3', type: 'text' },
      ] },
      { key: 'note', label: 'Catatan kecil di bawah tabel', type: 'text' },
    ],
    defaults: { title: 'Kenapa memilih kami?', subtitle: 'Perbandingan jujur dengan pilihan lain.', col1: 'Kami', col2: 'Pilihan lain', col3: '', highlight: '1', items: [
      { label: 'Bahan baku pilihan', v1: 'ya', v2: 'tidak', v3: '' },
      { label: 'Gratis ongkir dalam kota', v1: 'ya', v2: 'tidak', v3: '' },
      { label: 'Garansi', v1: '30 hari', v2: '7 hari', v3: '' },
    ], note: '' },
  },
  tabs: {
    type: 'tabs', name: 'Tab', description: 'Isi berlapis dalam tab: layanan, menu per kategori, jadwal per hari',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Tab', type: 'items', itemLabel: 'Tab', itemFields: [
        { key: 'label', label: 'Nama tab', type: 'text' },
        { key: 'title', label: 'Judul isi', type: 'text' },
        { key: 'text', label: 'Isi', type: 'textarea' },
        { key: 'image', label: 'Gambar (opsional)', type: 'image' },
        { key: 'cta', label: 'Teks tombol (opsional)', type: 'text' },
        { key: 'link', label: 'Link tombol', type: 'url' },
      ] },
      { key: 'tabStyle', label: 'Gaya tab', type: 'select', options: [{ value: 'pills', label: 'Kapsul' }, { value: 'underline', label: 'Garis bawah' }] },
    ],
    defaults: { title: 'Layanan kami', subtitle: '', tabStyle: 'pills', items: [
      { label: 'Harian', title: 'Paket harian', text: 'Jelaskan isi paket harian di sini.', image: '', cta: '', link: '' },
      { label: 'Mingguan', title: 'Paket mingguan', text: 'Jelaskan isi paket mingguan di sini.', image: '', cta: '', link: '' },
      { label: 'Bulanan', title: 'Paket bulanan', text: 'Jelaskan isi paket bulanan di sini.', image: '', cta: '', link: '' },
    ] },
  },
  beforeafter: {
    type: 'beforeafter', name: 'Sebelum–sesudah', description: 'Geser untuk membandingkan dua foto (renovasi, salon, servis)',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'before', label: 'Foto sebelum', type: 'image' },
      { key: 'after', label: 'Foto sesudah', type: 'image' },
      { key: 'beforeLabel', label: 'Label sebelum', type: 'text' },
      { key: 'afterLabel', label: 'Label sesudah', type: 'text' },
      { key: 'ratio', label: 'Rasio foto', type: 'select', options: [{ value: '16/9', label: 'Lebar 16:9' }, { value: '4/3', label: '4:3' }, { value: '1/1', label: 'Persegi' }, { value: '3/4', label: 'Potret 3:4' }] },
      { key: 'caption', label: 'Keterangan', type: 'text' },
    ],
    defaults: { title: 'Hasil kerja kami', subtitle: 'Geser garis di tengah foto untuk membandingkan.', before: '', after: '', beforeLabel: 'Sebelum', afterLabel: 'Sesudah', ratio: '4/3', caption: '' },
  },
  logos: {
    type: 'logos', name: 'Logo klien', description: 'Barisan logo klien / media / mitra',
    fields: [
      { key: 'title', label: 'Judul kecil', type: 'text' },
      { key: 'items', label: 'Logo', type: 'items', itemLabel: 'Logo', itemFields: [
        { key: 'image', label: 'Gambar logo (kosong = teks nama)', type: 'image' },
        { key: 'name', label: 'Nama', type: 'text' },
        { key: 'link', label: 'Link (opsional)', type: 'url' },
      ] },
      H('Tampilan'),
      { key: 'look', label: 'Gaya', type: 'select', options: [{ value: 'row', label: 'Satu baris' }, { value: 'grid', label: 'Grid' }, { value: 'marquee', label: 'Bergulir otomatis' }] },
      { key: 'size', label: 'Ukuran logo', type: 'select', options: [{ value: 'sm', label: 'Kecil' }, { value: 'md', label: 'Sedang' }, { value: 'lg', label: 'Besar' }] },
      { key: 'gray', label: 'Hitam-putih (warna saat disentuh)', type: 'select', options: YN },
    ],
    defaults: { title: 'Dipercaya oleh', look: 'row', size: 'md', gray: 'yes', items: [
      { image: '', name: 'Klien A', link: '' }, { image: '', name: 'Klien B', link: '' }, { image: '', name: 'Klien C', link: '' }, { image: '', name: 'Klien D', link: '' },
    ] },
  },
  team: {
    type: 'team', name: 'Tim', description: 'Foto, nama, jabatan & bio anggota tim',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Anggota', type: 'items', itemLabel: 'Anggota', itemFields: [
        { key: 'image', label: 'Foto', type: 'image' },
        { key: 'name', label: 'Nama', type: 'text' },
        { key: 'role', label: 'Jabatan', type: 'text' },
        { key: 'bio', label: 'Bio singkat', type: 'textarea' },
        { key: 'link', label: 'Link profil (opsional)', type: 'url' },
      ] },
      H('Tampilan'),
      { key: 'columns', label: 'Jumlah kolom', type: 'select', options: [{ value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }] },
      { key: 'mobileColumns', label: 'Tampilan di HP', type: 'select', options: [{ value: '1', label: '1 kolom' }, { value: '2', label: '2 kolom' }, { value: 'scroll', label: 'Geser ke samping' }] },
      { key: 'photoStyle', label: 'Bentuk foto', type: 'select', options: [{ value: 'circle', label: 'Lingkaran' }, { value: 'rounded', label: 'Membulat' }, { value: 'square', label: 'Persegi' }] },
      { key: 'look', label: 'Gaya', type: 'select', options: [{ value: 'card', label: 'Kartu' }, { value: 'plain', label: 'Polos' }] },
    ],
    defaults: { title: 'Kenalan dengan tim kami', subtitle: '', columns: '3', photoStyle: 'circle', look: 'card', items: [
      { image: '', name: 'Nama Anggota', role: 'Pendiri', bio: 'Satu kalimat tentang peran dan keahlian.', link: '' },
      { image: '', name: 'Nama Anggota', role: 'Desainer', bio: 'Satu kalimat tentang peran dan keahlian.', link: '' },
      { image: '', name: 'Nama Anggota', role: 'Developer', bio: 'Satu kalimat tentang peran dan keahlian.', link: '' },
    ] },
  },
  embed: {
    type: 'embed', name: 'Sematkan', description: 'Peta, kalender, Google Form, Calendly, atau kode HTML',
    fields: [
      { key: 'title', label: 'Judul (opsional)', type: 'text' },
      { key: 'subtitle', label: 'Subjudul (opsional)', type: 'textarea' },
      { key: 'mode', label: 'Jenis', type: 'select', options: [{ value: 'url', label: 'Tautan halaman (URL https)' }, { value: 'html', label: 'Kode HTML / widget' }], hint: 'Kode HTML dijalankan di kotak terisolasi (sandbox) sehingga aman bagi pengunjung.' },
      { key: 'url', label: 'URL (untuk jenis tautan)', type: 'url' },
      { key: 'html', label: 'Kode HTML (untuk jenis kode)', type: 'textarea' },
      { key: 'height', label: 'Tinggi', type: 'select', options: [{ value: 'sm', label: 'Pendek (300px)' }, { value: 'md', label: 'Sedang (500px)' }, { value: 'lg', label: 'Tinggi (700px)' }, { value: 'xl', label: 'Sangat tinggi (900px)' }] },
      { key: 'width', label: 'Lebar', type: 'select', options: [{ value: 'narrow', label: 'Sempit' }, { value: 'normal', label: 'Sedang' }, { value: 'wide', label: 'Lebar' }, { value: 'full', label: 'Penuh' }] },
      { key: 'frame', label: 'Bingkai membulat', type: 'select', options: YN },
    ],
    defaults: { title: '', subtitle: '', mode: 'url', url: '', html: '', height: 'md', width: 'wide', frame: 'yes' },
  },
  spacer: {
    type: 'spacer', name: 'Jarak / Pemisah', description: 'Ruang kosong atau garis pemisah',
    fields: [
      { key: 'height', label: 'Tinggi', type: 'select', options: [{ value: 'xs', label: 'Sangat kecil' }, { value: 'sm', label: 'Kecil' }, { value: 'md', label: 'Sedang' }, { value: 'lg', label: 'Besar' }, { value: 'xl', label: 'Sangat besar' }] },
      { key: 'line', label: 'Garis', type: 'select', options: [{ value: 'none', label: 'Tanpa garis' }, { value: 'solid', label: 'Garis' }, { value: 'dashed', label: 'Putus-putus' }, { value: 'dots', label: 'Titik-titik' }] },
      { key: 'lineWidth', label: 'Lebar garis', type: 'select', options: [{ value: 'narrow', label: 'Pendek' }, { value: 'normal', label: 'Sedang' }, { value: 'full', label: 'Penuh' }] },
    ],
    defaults: { height: 'md', line: 'none', lineWidth: 'normal' },
  },

  cover: {
    type: 'cover', name: 'Sampul pembuka', description: 'Layar penuh “Buka Undangan” dengan nama tamu',
    fields: [
      H('Teks'),
      { key: 'eyebrow', label: 'Label atas', type: 'text' },
      { key: 'title', label: 'Judul / nama mempelai', type: 'textarea' },
      { key: 'subtitle', label: 'Tanggal / keterangan', type: 'text' },
      H('Nama tamu'),
      { key: 'guestLabel', label: 'Teks sebelum nama tamu', type: 'text' },
      { key: 'guest', label: 'Nama tamu', type: 'text', hint: 'Biarkan {{tamu}}: otomatis diganti nama dari link (…?to=Budi). Tanpa link, tampil “Tamu Undangan”.' },
      { key: 'note', label: 'Catatan kecil', type: 'text' },
      H('Tombol & latar'),
      { key: 'button', label: 'Teks tombol', type: 'text' },
      { key: 'image', label: 'Gambar latar', type: 'image' },
      { key: 'overlay', label: 'Gelapkan gambar (0–90 %)', type: 'text' },
      { key: 'tone', label: 'Warna teks', type: 'select', options: [{ value: 'light', label: 'Terang' }, { value: 'dark', label: 'Gelap' }] },
    ],
    defaults: { eyebrow: 'The Wedding of', title: 'Andi & Rina', subtitle: 'Sabtu, 14 Desember 2026', guestLabel: 'Kepada Yth. Bapak/Ibu/Saudara/i', guest: '{{tamu}}',
      note: 'Mohon maaf bila ada kesalahan penulisan nama atau gelar.', button: 'Buka Undangan', image: '', overlay: '45', tone: 'light' },
  },
  music: {
    type: 'music', name: 'Musik latar', description: 'Lagu latar dengan tombol putar melayang',
    fields: [
      { key: 'url', label: 'Link file audio (.mp3 / .m4a, https)', type: 'url', hint: 'Unggah ke hosting audio/Google Drive publik lalu tempel link langsung ke file.' },
      { key: 'title', label: 'Judul lagu (opsional)', type: 'text' },
      { key: 'autoplay', label: 'Putar saat tombol “Buka Undangan” ditekan', type: 'select', options: YN },
      { key: 'position', label: 'Posisi tombol', type: 'select', options: [{ value: 'right', label: 'Kanan bawah' }, { value: 'left', label: 'Kiri bawah' }] },
    ],
    defaults: { url: '', title: '', autoplay: 'yes', position: 'right' },
  },
  gift: {
    type: 'gift', name: 'Amplop digital / donasi', description: 'Rekening, e-wallet, QRIS & alamat kado dengan tombol salin',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'accounts', label: 'Rekening / e-wallet', type: 'items', itemLabel: 'Rekening', itemFields: [
        { key: 'bank', label: 'Bank / e-wallet', type: 'text' },
        { key: 'number', label: 'Nomor', type: 'text' },
        { key: 'holder', label: 'Atas nama', type: 'text' },
      ] },
      { key: 'qris', label: 'Gambar QRIS / QR (opsional)', type: 'image' },
      { key: 'addressLabel', label: 'Judul alamat kado (opsional)', type: 'text' },
      { key: 'address', label: 'Alamat pengiriman kado', type: 'textarea' },
    ],
    defaults: { title: 'Amplop Digital', subtitle: 'Doa restu Anda sudah sangat berarti. Bila ingin memberi tanda kasih, dapat melalui:',
      qris: '', addressLabel: 'Kirim kado', address: '',
      accounts: [{ bank: 'BCA', number: '1234567890', holder: 'Nama Pemilik' }, { bank: 'DANA', number: '081234567890', holder: 'Nama Pemilik' }] },
  },
  eventinfo: {
    type: 'eventinfo', name: 'Detail acara', description: 'Tanggal, jam, lokasi, peta & Tambah ke Kalender',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'items', label: 'Acara', type: 'items', itemLabel: 'Acara', itemFields: [
        { key: 'name', label: 'Nama acara', type: 'text' },
        { key: 'date', label: 'Mulai', type: 'datetime' },
        { key: 'endTime', label: 'Selesai (jam, mis. 12:00 — opsional)', type: 'text' },
        { key: 'place', label: 'Nama tempat', type: 'text' },
        { key: 'address', label: 'Alamat', type: 'textarea' },
        { key: 'map', label: 'Kata kunci peta (kosong = pakai alamat)', type: 'text' },
      ] },
      H('Tampilan'),
      { key: 'showMap', label: 'Tombol “Lihat Peta”', type: 'select', options: YN },
      { key: 'showCalendar', label: 'Tombol “Tambah ke Kalender”', type: 'select', options: YN },
      { key: 'layout', label: 'Tata letak', type: 'select', options: [{ value: 'cards', label: 'Kartu berdampingan' }, { value: 'list', label: 'Daftar' }] },
    ],
    defaults: { title: 'Waktu & Tempat', subtitle: '', showMap: 'yes', showCalendar: 'yes', layout: 'cards', items: [
      { name: 'Akad Nikah', date: '', endTime: '10:00', place: 'Nama Gedung / Masjid', address: 'Jl. Contoh No. 1, Jakarta', map: '' },
      { name: 'Resepsi', date: '', endTime: '14:00', place: 'Nama Gedung / Aula', address: 'Jl. Contoh No. 1, Jakarta', map: '' },
    ] },
  },
  wishes: {
    type: 'wishes', name: 'Ucapan & doa tamu', description: 'Tamu menulis ucapan, tampil sebagai dinding ucapan',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'button', label: 'Teks tombol kirim', type: 'text' },
      { key: 'success', label: 'Pesan setelah terkirim', type: 'text' },
      { key: 'limit', label: 'Jumlah ucapan ditampilkan', type: 'select', options: [{ value: '10', label: '10' }, { value: '20', label: '20' }, { value: '50', label: '50' }] },
      { key: 'showForm', label: 'Tampilkan formulir', type: 'select', options: YN },
    ],
    defaults: { title: 'Ucapan & Doa', subtitle: 'Tinggalkan ucapan dan doa terbaik Anda.', button: 'Kirim Ucapan', success: 'Terima kasih atas ucapan dan doanya 🤍', limit: '20', showForm: 'yes' },
  },

  footer: {
    type: 'footer', name: 'Footer', description: 'Kolom tautan, kontak, sosial media & hak cipta',
    fields: [
      H('Identitas'),
      { key: 'brand', label: 'Nama brand', type: 'text' },
      { key: 'logo', label: 'Logo (opsional)', type: 'image' },
      { key: 'text', label: 'Slogan / deskripsi singkat', type: 'textarea' },
      H('Kolom tautan'),
      { key: 'columns', label: 'Kolom', type: 'items', itemLabel: 'Kolom', itemFields: [
        { key: 'title', label: 'Judul kolom', type: 'text' },
        { key: 'links', label: 'Tautan', type: 'textarea', hint: LINKS_HINT },
      ] },
      H('Kontak'),
      { key: 'address', label: 'Alamat', type: 'textarea' },
      { key: 'phone', label: 'Telepon', type: 'text' },
      { key: 'email', label: 'Email', type: 'text' },
      H('Sosial media'),
      { key: 'instagram', label: 'Instagram (username)', type: 'text' },
      { key: 'facebook', label: 'Facebook (URL atau nama halaman)', type: 'text' },
      { key: 'tiktok', label: 'TikTok (username)', type: 'text' },
      { key: 'youtube', label: 'YouTube (URL channel)', type: 'text' },
      { key: 'x', label: 'X / Twitter (username)', type: 'text' },
      { key: 'linkedin', label: 'LinkedIn (URL)', type: 'text' },
      { key: 'showWa', label: 'Tampilkan ikon WhatsApp (nomor dari pengaturan SEO)', type: 'select', options: YN },
      H('Hak cipta & legal'),
      { key: 'legal', label: 'Tautan legal', type: 'items', itemLabel: 'Tautan', itemFields: [
        { key: 'label', label: 'Label', type: 'text' }, { key: 'link', label: 'Link', type: 'url' },
      ] },
      { key: 'copyright', label: 'Teks hak cipta', type: 'text', hint: 'Kosongkan untuk otomatis: © tahun berjalan + nama brand.' },
      H('Tampilan'),
      { key: 'layout', label: 'Tata letak', type: 'select', options: [
        { value: 'columns', label: 'Kolom lengkap' }, { value: 'simple', label: 'Sederhana (satu baris)' }, { value: 'centered', label: 'Di tengah' },
      ] },
      { key: 'socialStyle', label: 'Gaya ikon sosial', type: 'select', options: [{ value: 'icon', label: 'Ikon bulat' }, { value: 'text', label: 'Teks' }] },
      { key: 'backTop', label: 'Tombol kembali ke atas', type: 'select', options: YN },
    ],
    defaults: {
      brand: 'Brand Anda', logo: '', text: 'Alamat atau slogan singkat.', columns: [], address: '', phone: '', email: '',
      instagram: '', facebook: '', tiktok: '', youtube: '', x: '', linkedin: '', showWa: 'no',
      legal: [], copyright: '', layout: 'simple', socialStyle: 'icon', backTop: 'no',
    },
  },
}

export const BLOCK_ORDER: BlockType[] = ['cover', 'music', 'navbar', 'hero', 'logos', 'features', 'steps', 'text', 'about', 'stats', 'team', 'products', 'collection', 'gallery', 'video', 'embed', 'countdown', 'pricing', 'compare', 'tabs', 'beforeafter', 'testimonials', 'faq', 'cta', 'form', 'contact', 'eventinfo', 'gift', 'wishes', 'spacer', 'footer']

export const newId = () => Math.random().toString(36).slice(2, 10)

export function makeBlock(type: BlockType, props?: Block['props']): Block {
  return { id: newId(), type, props: structuredClone(props ?? BLOCKS[type].defaults) }
}

/** Nama kunci data dari label kolom, mis. "Nomor WA" -> "nomor_wa" */
export const fieldKey = (label: string) =>
  label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'kolom'

/** Kolom form, mendukung format lama v1 (props.fields = "nama,email,...") */
export function formFieldsOf(props: Block['props']): Item[] {
  if (Array.isArray(props.formFields)) return props.formFields
  const legacy: Record<string, Item> = {
    nama: { label: 'Nama', type: 'text', required: 'yes' }, email: { label: 'Email', type: 'email', required: 'yes' },
    whatsapp: { label: 'WhatsApp', type: 'tel', required: 'yes' }, pesan: { label: 'Pesan', type: 'textarea', required: 'yes' },
  }
  return String(props.fields ?? '').split(',').filter(Boolean).map((k) => legacy[k] ?? { label: k, type: 'text', required: 'no' })
}
