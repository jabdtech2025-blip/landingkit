import type { Brand, PageContent, Theme } from '../types'

const has = (v?: string) => !!v && v.trim() !== ''

export function applyBrandToTheme(t: Theme, b: Brand): Theme {
  const next: Theme = { ...t }
  if (has(b.primary)) next.primary = b.primary!
  if (has(b.accent)) next.colors = { ...(t.colors ?? {}), accent: b.accent }
  if (has(b.font)) next.font = b.font!
  if (has(b.headingFont)) next.headingFont = b.headingFont
  return next
}

/** Isi identitas merek ke halaman: warna, font, nomor WA, logo/nama di navbar & footer, kontak */
export function applyBrandToContent(c: PageContent, b: Brand): PageContent {
  if (!b || Object.values(b).every((v) => !has(v))) return c
  const seo = { ...c.seo }
  if (has(b.whatsapp)) seo.whatsapp = b.whatsapp!
  if (has(b.favicon)) seo.favicon = b.favicon
  const blocks = c.blocks.map((bl) => {
    const p = { ...bl.props }
    if (bl.type === 'navbar' || bl.type === 'footer') {
      if (has(b.name)) p.brand = b.name!
      if (has(b.logo)) p.logo = b.logo!
    }
    if (bl.type === 'footer') {
      if (has(b.instagram)) p.instagram = b.instagram!
      if (has(b.email)) p.email = b.email!
      if (has(b.address)) p.address = b.address!
      if (has(b.whatsapp)) p.phone = b.whatsapp!
    }
    if (bl.type === 'contact') {
      if (has(b.address)) { p.address = b.address!; p.map = b.address! }
      if (has(b.email)) p.email = b.email!
      if (has(b.whatsapp)) p.phone = b.whatsapp!
    }
    return { ...bl, props: p }
  })
  return { ...c, theme: applyBrandToTheme(c.theme, b), seo, blocks }
}
