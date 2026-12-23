import { makeBlock } from '../blocks/schema'
import type { Block, Page, PageContent } from '../types'

/** Ubah judul menjadi alamat subhalaman: "Tentang Kami" → "tentang-kami" */
export const toSubPath = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '')

export const SUB_PATH_RE = /^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$/
export const RESERVED_SUB = ['p', 'api', 'admin', 'dashboard', 'editor', 'masuk', 'daftar', 'sitemap', 'robots', 'feed', 'rss', 'assets', 'static']

/** Slug internal subhalaman (unik global, maks. 40 karakter) — tidak pernah terlihat pengunjung */
export function subpageSlug(rootSlug: string, path: string) {
  const rnd = Math.random().toString(36).slice(2, 6)
  return `${rootSlug.slice(0, 22).replace(/-+$/, '')}-${path.slice(0, 11).replace(/-+$/, '')}-${rnd}`.replace(/-{2,}/g, '-')
}

/**
 * Isi awal subhalaman: tema, SEO ikon, navigasi & kaki halaman disalin dari halaman utama
 * (bila memakai bagian global, otomatis tetap tersambung), ditambah judul halaman.
 */
/**
 * Isi awal subhalaman: navbar, footer, dan tema dari halaman utama.
 * `middle` = bagian dari template subhalaman (bila dipilih); tanpa itu, hero + teks bebas.
 */
export function subpageContent(root: PageContent, title: string, rootTitle = '', middle?: Block[]): PageContent {
  const keep = root.blocks.filter((b) => b.type === 'navbar' || b.type === 'footer')
  const nav = keep.filter((b) => b.type === 'navbar').map((b) => ({ ...structuredClone(b), id: crypto.randomUUID() }))
  const foot = keep.filter((b) => b.type === 'footer').map((b) => ({ ...structuredClone(b), id: crypto.randomUUID() }))
  const body = middle?.length
    ? middle.filter((b) => b.type !== 'navbar' && b.type !== 'footer').map((b) => ({ ...makeBlock(b.type, structuredClone(b.props)), hidden: b.hidden, style: b.style ? structuredClone(b.style) : undefined }))
    : [makeBlock('hero', { title, subtitle: '', image: '' }), makeBlock('text')]
  // judul hero mengikuti judul subhalaman yang diketik
  const hero = body.find((b) => b.type === 'hero'); if (hero && middle?.length) hero.props = { ...hero.props, title }
  // judul SEO: "Judul — Nama situs", dipotong di batas kata (maks. 70 karakter)
  const site = rootTitle || root.seo?.title || ''
  let seoTitle = site ? `${title} — ${site}` : title
  if (seoTitle.length > 70) seoTitle = seoTitle.slice(0, 70).replace(/\s+\S*$/, '').replace(/[\s—–-]+$/, '')
  return {
    ...structuredClone(root),
    blocks: [...nav, ...body, ...foot],
    seo: { ...root.seo, title: seoTitle, ogImage: root.seo?.ogImage },
    abtest: undefined,
  }
}

/** Kelompokkan halaman: halaman utama diikuti subhalamannya */
export function groupSites(pages: Page[]): { root: Page; subs: Page[] }[] {
  const subs = new Map<string, Page[]>()
  for (const p of pages) if (p.parent_id) subs.set(p.parent_id, [...(subs.get(p.parent_id) ?? []), p])
  return pages.filter((p) => !p.parent_id).map((root) => ({
    root, subs: (subs.get(root.id) ?? []).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.created_at.localeCompare(b.created_at)),
  }))
}
