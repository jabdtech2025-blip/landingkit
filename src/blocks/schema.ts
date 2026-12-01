import type { Block, BlockType, Item } from '../types'

export type FieldType = 'text' | 'textarea' | 'image' | 'url' | 'select' | 'items' | 'datetime' | 'collection' | 'heading' | 'color'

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

const icons = [
  'zap', 'shield', 'heart', 'star', 'rocket', 'clock', 'smile', 'check', 'globe', 'phone', 'gift', 'truck', 'award', 'users', 'trending',
].map((v) => ({ value: v, label: v }))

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
        { key: 'icon', label: 'Ikon', type: 'select', options: icons },
        { key: 'title', label: 'Judul', type: 'text' },
        { key: 'text', label: 'Deskripsi', type: 'textarea' },
      ] },
      H('Tampilan'),
      { key: 'columns', label: 'Jumlah kolom', type: 'select', options: [{ value: '2', label: '2 kolom' }, { value: '3', label: '3 kolom' }, { value: '4', label: '4 kolom' }] },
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
    ],
    defaults: { title: 'Tentang kami', text: 'Ceritakan siapa Anda, sejak kapan, dan apa yang membuat Anda berbeda.', image: '', reverse: 'no' },
  },
  stats: {
    type: 'stats', name: 'Angka', description: 'Bukti dalam angka',
    fields: [
      { key: 'items', label: 'Angka', type: 'items', itemLabel: 'Angka', itemFields: [
        { key: 'value', label: 'Nilai', type: 'text' }, { key: 'label', label: 'Keterangan', type: 'text' },
      ] },
    ],
    defaults: { items: [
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
      { key: 'stars', label: 'Tampilkan bintang', type: 'select', options: YN },
    ],
    defaults: { columns: '3', stars: 'yes', title: 'Kata mereka', items: [
      { quote: 'Tulis ulasan nyata dari pelanggan Anda.', name: 'Nama Pelanggan', role: 'Kota', avatar: '' },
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
          { value: 'select', label: 'Pilihan (dropdown)' },
        ] },
        { key: 'options', label: 'Pilihan (pisahkan koma, untuk dropdown)', type: 'text' },
        { key: 'required', label: 'Wajib diisi', type: 'select', options: [{ value: 'yes', label: 'Ya' }, { value: 'no', label: 'Tidak' }] },
      ] },
      { key: 'button', label: 'Teks tombol', type: 'text' },
      { key: 'success', label: 'Pesan sukses', type: 'text' },
      { key: 'afterSubmit', label: 'Setelah kirim', type: 'select', options: [
        { value: 'message', label: 'Tampilkan pesan sukses' },
        { value: 'wa', label: 'Lanjut chat WhatsApp (bawa data form)' },
        { value: 'redirect', label: 'Arahkan ke URL' },
      ] },
      { key: 'redirect', label: 'URL tujuan (jika "Arahkan ke URL")', type: 'url' },
    ],
    defaults: {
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
        { key: 'name', label: 'Nama', type: 'text' },
        { key: 'price', label: 'Harga', type: 'text' },
        { key: 'oldPrice', label: 'Harga coret (opsional)', type: 'text' },
        { key: 'desc', label: 'Deskripsi', type: 'textarea' },
        { key: 'link', label: 'Link khusus (kosong = pesan via WA)', type: 'url' },
      ] },
    ],
    defaults: {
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
    ],
    defaults: { title: 'Terbaru dari kami', subtitle: '', collection: '', layout: 'grid', columns: '3', limit: '6', link: 'detail', button: 'Selengkapnya' },
  },
  gallery: {
    type: 'gallery', name: 'Galeri', description: 'Kumpulan foto / portofolio',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'columns', label: 'Kolom', type: 'select', options: [{ value: '3', label: '3 kolom' }, { value: '2', label: '2 kolom' }, { value: '4', label: '4 kolom' }] },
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
    type: 'video', name: 'Video', description: 'Sematkan video YouTube',
    fields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'url', label: 'Link YouTube', type: 'url' },
    ],
    defaults: { title: 'Lihat cara kerjanya', subtitle: '', url: '' },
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
    ],
    defaults: { title: 'Promo berakhir dalam', text: '', until: '', expired: 'Promo telah berakhir.', cta: 'Ambil promo', link: '#form' },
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
    ],
    defaults: { title: 'Kunjungi kami', address: 'Jl. Contoh No. 1, Jakarta', phone: '', email: '', hours: 'Senin–Sabtu, 08.00–17.00', map: 'Monas Jakarta' },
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

export const BLOCK_ORDER: BlockType[] = ['navbar', 'hero', 'features', 'about', 'stats', 'products', 'collection', 'gallery', 'video', 'countdown', 'pricing', 'testimonials', 'faq', 'cta', 'form', 'contact', 'footer']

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
