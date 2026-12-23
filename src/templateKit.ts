import type { Block, BlockType, PageContent } from './types'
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
