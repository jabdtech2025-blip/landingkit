import type { Brand, PageContent, Theme } from '../types'

const has = (v?: string) => !!v && v.trim() !== ''

export function applyBrandToTheme(t: Theme, b: Brand): Theme {
  const next: Theme = { ...t }
  if (has(b.primary)) next.primary = b.primary!
  if (has(b.accent)) next.colors = { ...(t.colors ?? {}), accent: b.accent }
  if (has(b.font)) next.font = b.font!
  if (has(b.headingFont)) next.headingFont = b.headingFont
  if (b.radius) next.radius = b.radius
  if (b.headingWeight) next.headingWeight = b.headingWeight
  if (b.card) next.card = b.card
  if (b.buttonShape || b.buttonStyle) next.button = { ...(t.button ?? {}), ...(b.buttonShape ? { shape: b.buttonShape } : {}), ...(b.buttonStyle ? { style: b.buttonStyle } : {}) }
  return next
}

/** Kunci tema yang diatur oleh gaya merek (mengubahnya di halaman memutus ikatan "ikuti gaya merek") */
export function touchesBrandStyle(before: Theme, after: Theme): boolean {
  const pick = (t: Theme) => JSON.stringify([t.primary, t.colors?.accent, t.font, t.headingFont, t.radius, t.headingWeight, t.card, t.button?.shape, t.button?.style])
  return pick(before) !== pick(after)
}

/** Apakah merek punya pengaturan gaya (bukan hanya kontak) */
export const brandHasStyle = (b?: Brand | null) =>
  !!b && [b.primary, b.accent, b.font, b.headingFont, b.radius, b.buttonShape, b.buttonStyle, b.headingWeight, b.card].some((v) => !!v && String(v).trim() !== '')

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

/**
 * Halaman baru dari template: buang data kontak contoh milik template (mis. "@studioanda",
 * "halo@studioanda.id", "Jakarta, Indonesia") yang tidak diganti oleh isi cepat/merek,
 * supaya tidak ikut terbit sebagai kontak palsu. Slogan footer diganti tagline bila ada.
 */
export function clearTemplateSamples(c: PageContent, b: Brand, tagline?: string): PageContent {
  const blocks = c.blocks.map((bl) => {
    if (bl.type !== 'footer' && bl.type !== 'contact') return bl
    const p = { ...bl.props }
    if (!has(b.email)) p.email = ''
    if (!has(b.whatsapp)) p.phone = ''
    if (!has(b.address)) { p.address = ''; if (bl.type === 'contact') p.map = '' }
    if (bl.type === 'footer') {
      if (!has(b.instagram)) p.instagram = ''
      for (const k of ['facebook', 'tiktok', 'youtube'] as const) p[k] = ''
      p.text = has(tagline) ? tagline!.trim() : ''
    }
    return { ...bl, props: p }
  })
  return { ...c, blocks }
}
