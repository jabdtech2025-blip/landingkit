import type { Block, BlockStyle, BlockType, PageContent, Theme } from './types'
import { BLOCKS } from './blocks/schema'

export const TEMPLATE_CATEGORIES = [
  { id: 'all', label: 'Semua' },
  { id: 'undangan', label: 'Undangan' },
  { id: 'bisnis', label: 'Bisnis lokal' },
  { id: 'lembaga', label: 'Lembaga & komunitas' },
  { id: 'personal', label: 'Personal & peluncuran' },
  { id: 'produk', label: 'Produk & jasa' },
  { id: 'english', label: 'English' },
] as const
export type TemplateCategory = Exclude<(typeof TEMPLATE_CATEGORIES)[number]['id'], 'all'>

export interface Template {
  id: string
  name: string
  description: string
  category: TemplateCategory
  /** kata kunci tambahan untuk pencarian */
  keywords?: string
  content: PageContent
}

let n = 0
export const b = (type: BlockType, props: Block['props'] = {}): Block => ({
  id: `t${++n}`,
  type,
  props: { ...structuredClone(BLOCKS[type].defaults), ...props },
})

/** Tanggal relatif (WIB, tanpa zona) untuk contoh isi template, format YYYY-MM-DDTHH:MM */
export const inDays = (days: number, hm = '09:00') => {
  const d = new Date(Date.now() + days * 864e5)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${hm}`
}

// ---------------------------------------------------------------------------
// Alat bantu menyusun template berkualitas
// ---------------------------------------------------------------------------

/** Foto Unsplash (lisensi gratis, boleh komersial). id = bagian setelah "photo-" */
export const img = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`

/**
 * Bagian contoh yang berisi klaim (testimoni, angka pencapaian) — DISEMBUNYIKAN secara bawaan
 * agar tidak ikut terbit sebagai klaim palsu. Pengguna mengisi data asli lalu menampilkannya.
 */
export const sample = (bl: Block): Block => ({ ...bl, hidden: true })

/** Pasang gaya bagian (latar, jarak, jangkar, dll.) */
export const styled = (bl: Block, style: BlockStyle): Block => ({ ...bl, style: { ...bl.style, ...style } })

/** Tema lengkap dengan bawaan yang rapi; tiap template menimpa sesuai arah desainnya */
export const theme = (t: Partial<Theme> & Pick<Theme, 'primary' | 'font'>): Theme => ({
  radius: 'lg', mode: 'light', scale: 'md', headingWeight: '700', headingTracking: 'tight', lineHeight: 'normal',
  card: 'bordered', container: 'normal', spacing: 'normal', anim: 'up', pattern: 'none',
  button: { shape: 'rounded', style: 'solid', size: 'md', shadow: false, uppercase: false },
  ...t,
})

/** Navbar standar: menempel, kaca, tombol utama ke WhatsApp */
export const nav = (brand: string, links: { label: string; link: string }[], cta = 'Hubungi kami', ctaLink = 'wa', extra: Block['props'] = {}) =>
  b('navbar', { brand, links, cta, ctaLink, cta2: '', look: 'glass', sticky: 'yes', border: 'yes', layout: 'spread', height: 'md', ...extra })

/** Footer standar: tautan kontak contoh (dibersihkan otomatis saat halaman dibuat dari template) */
export const foot = (brand: string, text: string, extra: Block['props'] = {}) =>
  b('footer', { brand, text, layout: 'simple', showWa: 'yes', socialStyle: 'icon', ...extra })

/** Testimoni contoh — selalu tersembunyi, peran diberi tanda CONTOH */
export const sampleReviews = (title: string, items: { quote: string; name: string; role: string }[], extra: Block['props'] = {}) =>
  sample(styled(b('testimonials', { title, columns: '3', stars: 'yes', items: items.map((x) => ({ ...x, role: `${x.role} · CONTOH, ganti dengan ulasan asli`, avatar: '' })), ...extra }), { bg: 'muted' }))
