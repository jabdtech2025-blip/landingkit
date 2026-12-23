import type { Block, BlockStyle, PageContent, Theme } from '../types'
import { BLOCKS } from '../blocks/schema'

/**
 * Normalisasi & validasi konten halaman.
 * Data lama, hasil impor, atau isian yang rusak tidak boleh membuat editor / halaman publik crash.
 * Nilai yang tidak dikenal dibuang sehingga nilai bawaan dipakai.
 */

const THEME_ENUMS: Partial<Record<keyof Theme, readonly string[]>> = {
  radius: ['none', 'sm', 'md', 'lg', 'xl'],
  mode: ['light', 'dark'],
  scale: ['sm', 'md', 'lg', 'xl'],
  headingWeight: ['500', '600', '700', '800', '900'],
  headingTracking: ['tight', 'normal', 'wide'],
  headingCase: ['normal', 'upper'],
  lineHeight: ['tight', 'normal', 'relaxed'],
  card: ['flat', 'bordered', 'shadow', 'glass'],
  container: ['narrow', 'normal', 'wide', 'full'],
  spacing: ['compact', 'normal', 'airy'],
  anim: ['none', 'fade', 'up', 'zoom'],
  pattern: ['none', 'dots', 'grid', 'glow'],
}
const BUTTON_ENUMS = { shape: ['square', 'rounded', 'pill'], style: ['solid', 'outline', 'soft', 'gradient'], size: ['sm', 'md', 'lg'] } as const

const STYLE_ENUMS: Partial<Record<keyof BlockStyle, readonly string[]>> = {
  bg: ['default', 'muted', 'primary', 'dark', 'image', 'custom', 'gradient'],
  text: ['auto', 'light', 'dark'],
  width: ['auto', 'narrow', 'normal', 'wide', 'full'],
  divider: ['none', 'top', 'bottom', 'both'],
  padding: ['none', 'sm', 'md', 'lg', 'xl'],
  paddingMobile: ['auto', 'none', 'sm', 'md', 'lg'],
  align: ['auto', 'left', 'center'],
  anim: ['none', 'fade', 'up', 'zoom'],
  show: ['all', 'desktop', 'mobile'],
  minH: ['auto', 'sm', 'md', 'lg', 'screen'],
  rounded: ['none', 'md', 'xl'],
  parallax: ['yes', 'no'],
  titleScale: ['auto', 'sm', 'md', 'lg', 'xl'],
  titleScaleMobile: ['auto', 'sm', 'md', 'lg'],
  alignMobile: ['auto', 'left', 'center'],
}

const HEX = /^#[0-9a-f]{3,8}$/i
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : d)

function pickEnums<T extends object>(src: Record<string, unknown>, enums: Partial<Record<string, readonly string[]>>): Partial<T> {
  const out: Record<string, unknown> = { ...src }
  for (const [k, allowed] of Object.entries(enums)) {
    if (!(k in out)) continue
    if (out[k] === undefined || out[k] === null || !allowed!.includes(String(out[k]))) delete out[k]
  }
  return out as Partial<T>
}

export function normalizeTheme(raw: unknown): Theme {
  const t = isObj(raw) ? raw : {}
  const out = pickEnums<Theme>(t, THEME_ENUMS) as Theme
  out.primary = typeof t.primary === 'string' && HEX.test(t.primary) ? t.primary : '#4f46e5'
  out.font = str(t.font, 'Plus Jakarta Sans') || 'Plus Jakarta Sans'
  if (out.headingFont !== undefined && typeof out.headingFont !== 'string') delete out.headingFont
  if (!out.radius) out.radius = 'md'
  if (!out.mode) out.mode = 'light'
  if (isObj(t.button)) {
    const b = pickEnums<NonNullable<Theme['button']>>(t.button, BUTTON_ENUMS) as NonNullable<Theme['button']>
    b.shadow = !!t.button.shadow
    b.uppercase = !!t.button.uppercase
    out.button = b
  } else delete out.button
  if (isObj(t.colors)) {
    const c: Record<string, string> = {}
    for (const [k, v] of Object.entries(t.colors)) if (typeof v === 'string' && HEX.test(v)) c[k] = v
    out.colors = c
  } else delete out.colors
  return out
}

function normalizeStyle(raw: unknown): BlockStyle | undefined {
  if (!isObj(raw)) return undefined
  const st = pickEnums<BlockStyle>(raw, STYLE_ENUMS) as BlockStyle & Record<string, unknown>
  for (const k of ['bgImage', 'bgVideo', 'overlay', 'bgColor', 'gradFrom', 'gradTo', 'gradAngle', 'anchor', 'textColor', 'headingColor', 'btnColor'] as const) {
    if (st[k] !== undefined && typeof st[k] !== 'string') delete st[k]
  }
  return st
}

let seq = 0
const freshId = () => `b${Date.now().toString(36)}${(seq++).toString(36)}`

export function normalizeBlock(raw: unknown): Block | null {
  if (!isObj(raw) || typeof raw.type !== 'string' || !(raw.type in BLOCKS)) return null
  const props: Block['props'] = {}
  if (isObj(raw.props)) {
    for (const [k, v] of Object.entries(raw.props)) {
      if (typeof v === 'string') props[k] = v
      else if (typeof v === 'number' || typeof v === 'boolean') props[k] = String(v)
      else if (Array.isArray(v)) props[k] = v.filter(isObj).map((it) => Object.fromEntries(Object.entries(it).map(([a, b]) => [a, str(b)])))
    }
  }
  const b: Block = { id: typeof raw.id === 'string' && raw.id ? raw.id : freshId(), type: raw.type as Block['type'], props }
  if (raw.hidden === true) b.hidden = true
  if (typeof raw.globalId === 'string' && raw.globalId) b.globalId = raw.globalId
  if (raw.locked === true) b.locked = true
  const st = normalizeStyle(raw.style)
  if (st) b.style = st
  return b
}

export function normalizeContent(raw: unknown): PageContent {
  const c = isObj(raw) ? raw : {}
  const seo = isObj(c.seo) ? c.seo : {}
  const seen = new Set<string>()
  const blocks = (Array.isArray(c.blocks) ? c.blocks : []).map(normalizeBlock).filter((b): b is Block => !!b).map((b) => {
    if (seen.has(b.id)) b = { ...b, id: freshId() } // id ganda membuat seret & pilih kacau
    seen.add(b.id)
    return b
  })
  const out: PageContent = {
    ...(c as Partial<PageContent>),
    theme: normalizeTheme(c.theme),
    seo: {
      ...(seo as object),
      title: str(seo.title), description: str(seo.description), whatsapp: str(seo.whatsapp),
      ...(typeof seo.ogImage === 'string' ? { ogImage: seo.ogImage } : {}),
    },
    blocks,
  }
  if (out.customCss !== undefined && typeof out.customCss !== 'string') delete out.customCss
  if (out.headCode !== undefined && typeof out.headCode !== 'string') delete out.headCode
  return out
}

/** JSON kanonik: kunci diurutkan, undefined dibuang — sama seperti hasil simpan jsonb Postgres */
export function canonical(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null'
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : canonical(x))).join(',')}]`
  const keys = Object.keys(v as object).filter((k) => (v as Record<string, unknown>)[k] !== undefined).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(',')}}`
}

/** Bandingkan dua konten tanpa terpengaruh urutan kunci objek */
export const sameContent = (a: unknown, b: unknown) => canonical(a) === canonical(b)
