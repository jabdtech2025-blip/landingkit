import type { Block, BlockType, Item } from '../types'

export type FieldType = 'text' | 'textarea' | 'image' | 'url' | 'select' | 'items' | 'datetime' | 'collection'

export interface Field {
  key: string
  label: string
  type: FieldType
  options?: { value: string; label: string }[]
  itemFields?: Field[]
  itemLabel?: string
}

export interface BlockDef {
  type: BlockType
  name: string
  description: string
  fields: Field[]
  defaults: Record<string, string | Item[]>
}

const icons = [
  'zap', 'shield', 'heart', 'star', 'rocket', 'clock', 'smile', 'check', 'globe', 'phone', 'gift', 'truck', 'award', 'users', 'trending',
].map((v) => ({ value: v, label: v }))

export const BLOCKS: Record<BlockType, BlockDef> = {
  navbar: {
    type: 'navbar', name: 'Navigasi', description: 'Menu atas dengan logo & tombol',
    fields: [
      { key: 'brand', label: 'Nama brand', type: 'text' },
      { key: 'logo', label: 'Logo', type: 'image' },
      { key: 'links', label: 'Menu', type: 'items', itemLabel: 'Menu', itemFields: [
        { key: 'label', label: 'Label', type: 'text' }, { key: 'link', label: 'Link', type: 'url' },
      ] },
      { key: 'cta', label: 'Teks tombol', type: 'text' },
      { key: 'ctaLink', label: 'Link tombol', type: 'url' },
      { key: 'sticky', label: 'Menempel saat scroll', type: 'select', options: [{ value: 'yes', label: 'Ya' }, { value: 'no', label: 'Tidak' }] },
    ],
    defaults: { brand: 'Brand Anda', logo: '', cta: 'Hubungi kami', ctaLink: 'wa', sticky: 'yes', links: [
      { label: 'Fitur', link: '#fitur' }, { label: 'Harga', link: '#harga' }, { label: 'FAQ', link: '#faq' },
    ] },
  },
  hero: {
    type: 'hero', name: 'Hero', description: 'Judul utama & tombol aksi',
    fields: [
      { key: 'badge', label: 'Label kecil', type: 'text' },
      { key: 'title', label: 'Judul', type: 'textarea' },
      { key: 'subtitle', label: 'Subjudul', type: 'textarea' },
      { key: 'cta', label: 'Teks tombol utama', type: 'text' },
      { key: 'ctaLink', label: 'Link tombol utama', type: 'url' },
      { key: 'cta2', label: 'Teks tombol kedua', type: 'text' },
      { key: 'cta2Link', label: 'Link tombol kedua', type: 'url' },
      { key: 'image', label: 'Gambar (URL)', type: 'image' },
      { key: 'layout', label: 'Tata letak', type: 'select', options: [
        { value: 'split', label: 'Teks + gambar' }, { value: 'center', label: 'Tengah' },
      ] },
    ],
    defaults: {
      badge: 'Baru', title: 'Judul yang menjelaskan manfaat utama Anda', subtitle: 'Satu kalimat yang menjelaskan untuk siapa produk ini dan masalah apa yang diselesaikan.',
      cta: 'Mulai sekarang', ctaLink: '#form', cta2: 'Pelajari dulu', cta2Link: '#fitur', image: '', layout: 'center',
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
    ],
    defaults: {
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
    ],
    defaults: {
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
    ],
    defaults: { title: 'Kata mereka', items: [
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
    ],
    defaults: { title: 'Pertanyaan umum', items: [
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
    ],
    defaults: { title: 'Siap memulai?', text: 'Hubungi kami hari ini dan dapatkan konsultasi gratis.', cta: 'Chat WhatsApp', link: 'wa' },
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
    ],
    defaults: { title: 'Portofolio', columns: '3', items: [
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
    type: 'footer', name: 'Footer', description: 'Kaki halaman',
    fields: [
      { key: 'brand', label: 'Nama brand', type: 'text' },
      { key: 'text', label: 'Teks', type: 'textarea' },
      { key: 'instagram', label: 'Instagram (username)', type: 'text' },
      { key: 'email', label: 'Email', type: 'text' },
    ],
    defaults: { brand: 'Brand Anda', text: 'Alamat atau slogan singkat.', instagram: '', email: '' },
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
