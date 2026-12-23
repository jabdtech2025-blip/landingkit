import { makeBlock } from '../blocks/schema'
import type { Page, PageContent } from '../types'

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
export function subpageContent(root: PageContent, title: string, rootTitle = ''): PageContent {
  const keep = root.blocks.filter((b) => b.type === 'navbar' || b.type === 'footer')
  const nav = keep.filter((b) => b.type === 'navbar').map((b) => ({ ...structuredClone(b), id: crypto.randomUUID() }))
  const foot = keep.filter((b) => b.type === 'footer').map((b) => ({ ...structuredClone(b), id: crypto.randomUUID() }))
  const hero = makeBlock('hero', { title, subtitle: '', image: '' })
  const text = makeBlock('text')
  return {
    ...structuredClone(root),
    blocks: [...nav, hero, text, ...foot],
    seo: { ...root.seo, title: `${title} — ${root.seo?.title || rootTitle}`.replace(/ — $/, '').slice(0, 70), ogImage: root.seo?.ogImage },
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
