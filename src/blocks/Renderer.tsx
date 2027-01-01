import { dateLocale } from '../i18n'
import type { LkEvent } from '../lib/tracking'
import type { SiteInfo } from '../types'
import { createElement, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight, ArrowUp, CalendarPlus, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, Download, FileText, Globe, Moon, Share2, Sun, Mail, MapPin, Menu, MessageCircle, Music, Pause, Phone, Play, Minus, Plus, Send, ShoppingBag, ShoppingCart, Star, X,
} from 'lucide-react'
import ErrorBoundary from '../components/ErrorBoundary'
import { normalizeContent } from '../lib/content'
import type { Block, BlockStyle, CollectionData, Entry, Item, PageContent, Widgets, Wish } from '../types'
import { APP_NAME, ROOT_DOMAIN } from '../config'
import { fieldKey, formFieldsOf, parseLinks } from './schema'
import { Markdown, stripMarkdown } from '../lib/markdown'
import { ensureFonts, fontStack, luminance, readableOn, resolvePalette } from '../lib/theme'
import { useFormGuard } from '../lib/antispam'
import { ICONS } from './icons'
import { htmlToMd, mdToHtml, safeHref } from '../lib/richtext'
import { inline as inlineMd } from '../lib/markdown'


export const ANCHORS: Partial<Record<Block['type'], string>> = {
  features: 'fitur', products: 'produk', collection: 'koleksi', gallery: 'galeri', contact: 'kontak', pricing: 'harga',
  faq: 'faq', form: 'form', about: 'tentang', testimonials: 'testimoni', steps: 'langkah', team: 'tim', logos: 'klien', embed: 'sematkan', eventinfo: 'acara', gift: 'kado', wishes: 'ucapan',
  compare: 'perbandingan', tabs: 'info', beforeafter: 'hasil', slider: 'sorotan', quiz: 'kuis', schedule: 'jadwal', table: 'tabel', downloads: 'unduhan', locations: 'cabang', calculator: 'simulasi',
}

export interface Ctx {
  content: PageContent
  preview: boolean
  collections: Record<string, CollectionData>
  onSubmitLead?: (data: Record<string, string>) => Promise<void>
  /** unggah berkas dari kolom formulir → rujukan yang disimpan di lead */
  onUploadFile?: (file: File) => Promise<string>
  onTrack?: (label: string) => void
  /** Edit langsung di kanvas (hanya di editor). typing=true: ketikan berjalan (digabung untuk undo) */
  onEdit?: (blockId: string, path: string, value: string, typing?: boolean) => void
  /** Varian A/B yang dilihat pengunjung */
  variant?: 'A' | 'B'
  /** Keranjang belanja (bila diaktifkan) */
  cart?: CartApi
  /** URL halaman detail entri */
  entryHref?: (collectionSlug: string, entrySlug: string) => string
  /** Di halaman detail: tautan #anchor diarahkan kembali ke halaman utama */
  homeHref?: string
  /** Ucapan tamu (halaman undangan) */
  wishes?: WishesApi
  /** Event piksel iklan (Meta/GA4/TikTok/GTM) — hanya di halaman publik */
  onEvent?: (e: LkEvent) => void
  /** Awalan tautan internal situs ("/tentang" → "/p/slug/tentang"); '' di domain sendiri */
  siteBase?: string
  /** Halaman situs multi-halaman (untuk menu otomatis) */
  site?: SiteInfo
  /** Di subhalaman: logo mengarah ke beranda situs */
  homeLink?: string
}

export interface CartItem { name: string; price: string; qty: number; image?: string }
export interface CartApi {
  items: CartItem[]
  add: (it: Omit<CartItem, 'qty'>) => void
  setQty: (name: string, qty: number) => void
  open: () => void
}

/** Angka dari teks harga: "Rp95.000" → 95000, "Rp1,5 jt" → 1500000, "25rb" → 25000 */
export function parsePrice(v: string): number {
  const t = (v || '').toLowerCase().replace(/\s/g, '')
  const m = t.match(/(\d[\d.,]*)/)
  if (!m) return 0
  if (/jt|juta/.test(t)) return Math.round(parseFloat(m[1].replace(/\./g, '').replace(',', '.')) * 1e6)
  if (/rb|ribu|k\b/.test(t)) return Math.round(parseFloat(m[1].replace(/\./g, '').replace(',', '.')) * 1e3)
  return Number(m[1].replace(/[.,]/g, '')) || 0
}
export const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString(dateLocale())

export interface WishesApi {
  list: Wish[]
  submit: (name: string, message: string) => Promise<void>
}

const s = (v: unknown) => (typeof v === 'string' ? v : '')
const items = (v: unknown) => (Array.isArray(v) ? (v as Item[]) : [])

const normWa = (v: string) => v.replace(/\D/g, '').replace(/^0/, '62')
/** Semua nomor admin: nomor utama + nomor tambahan (WhatsApp bergilir) */
function waPool(seo: { whatsapp: string; waTeam?: string }): string[] {
  const extra = String(seo.waTeam ?? '').split('\n').map((l) => normWa(l.includes('|') ? l.slice(l.lastIndexOf('|') + 1) : l)).filter((n) => n.length >= 9)
  return [...new Set([normWa(seo.whatsapp), ...extra].filter(Boolean))]
}
/** Nomor tujuan: bila ada beberapa admin, tiap pengunjung diarahkan acak ke satu admin dan tetap ke admin itu selama kunjungan */
const waNumber = (ctx: Ctx) => {
  const pool = waPool(ctx.content.seo)
  if (pool.length <= 1 || ctx.preview) return pool[0] ?? ''
  const key = `lk-wa-${pool.join('-').slice(-40)}`
  try {
    let i = Number(sessionStorage.getItem(key))
    if (!(i >= 0 && i < pool.length) || sessionStorage.getItem(key) === null) { i = Math.floor(Math.random() * pool.length); sessionStorage.setItem(key, String(i)) }
    return pool[i]
  } catch { return pool[Math.floor(Math.random() * pool.length)] }
}
export function waLink(ctx: Pick<Ctx, 'content'>, text?: string) {
  const n = waNumber(ctx as Ctx)
  return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}` : ''
}

/** Tampilkan nomor Indonesia yang ditulis polos (62812…/0812…) sebagai 0812-3456-7890; format lain dibiarkan apa adanya */
function fmtPhone(v: string) {
  const t = v.trim()
  if (!/^\+?\d{9,15}$/.test(t)) return t
  const d = t.replace(/^\+/, '').replace(/^62(?=8)/, '0')
  if (!/^08\d{7,12}$/.test(d)) return t
  return [d.slice(0, 4), d.slice(4, 8), d.slice(8)].filter(Boolean).join('-')
}

/** Scroll ke bagian halaman tanpa mengubah URL (aman untuk router berbasis hash) */
export function scrollToAnchor(e: React.MouseEvent, h: string) {
  if (!h.startsWith('#') || h.length < 2) return false
  e.preventDefault()
  const root = (e.currentTarget as HTMLElement).closest('[data-lk-root]') ?? document
  const target = root.querySelector<HTMLElement>(`[id="${h.slice(1)}"]`)
  if (!target) return true
  // tunggu menu HP menutup dulu, lalu beri jarak aman agar judul bagian tidak tertutup navbar/banner yang menempel
  requestAnimationFrame(() => requestAnimationFrame(() => {
    let offset = 0
    root.querySelectorAll<HTMLElement>('[data-lk-sticky]').forEach((el) => { offset = Math.max(offset, el.offsetHeight) })
    // gulir ke pembungkus terluar bagian: bagian itu sendiri bisa sedang bergeser oleh animasi "naik saat muncul"
    let el: HTMLElement = target
    while (el.parentElement && !el.parentElement.hasAttribute('data-lk-root')) el = el.parentElement
    if (getComputedStyle(el).display === 'contents') el = el.firstElementChild as HTMLElement ?? target
    el.style.scrollMarginTop = `${Math.round(offset) + 8}px`
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }))
  return true
}

function href(link: string, ctx: Ctx) {
  if (link === 'wa') return waLink(ctx) || '#form'
  if (ctx.homeHref !== undefined && link.startsWith('#')) return ctx.homeHref || '/'
  // tautan antar-halaman situs: "/tentang", "/blog", "/#kontak"
  if (ctx.siteBase !== undefined && link.startsWith('/') && !link.startsWith('//') && !link.startsWith('/p/')) {
    if (link === '/') return ctx.siteBase || '/'
    if (link.startsWith('/#')) return `${ctx.siteBase || ''}${ctx.siteBase ? '' : '/'}${link.slice(1)}`
    return `${ctx.siteBase}${link}`
  }
  return link || '#'
}

function linkProps(link: string, ctx: Ctx, label: string) {
  const h = href(link, ctx)
  return {
    href: h,
    target: h.startsWith('http') ? '_blank' : undefined,
    rel: 'noreferrer',
    onClick: (e: React.MouseEvent) => {
      if (ctx.preview) { if (!scrollToAnchor(e, h)) e.preventDefault(); return }
      ctx.onTrack?.(label)
      if (/wa\.me|whatsapp\.com/.test(h)) ctx.onEvent?.({ name: 'contact', label })
      scrollToAnchor(e, h)
    },
  }
}

/** Kelas tombol sesuai pengaturan tema (bentuk, gaya, ukuran, bayangan, kapital) */
export function btnClass(ctx: Pick<Ctx, 'content'>, variant: 'primary' | 'secondary' | 'light' = 'primary', block = false) {
  const b = ctx.content.theme.button ?? {}
  const size = { sm: 'px-4 py-2 text-xs', md: 'px-6 py-3 text-sm', lg: 'px-8 py-4 text-base' }[b.size ?? 'md']
  const base = `inline-flex items-center justify-center gap-2 font-semibold transition rounded-[var(--btn-r)] ${size} ${b.uppercase ? 'uppercase tracking-wider' : ''} ${block ? 'w-full' : ''}`
  if (variant === 'secondary') return `${base} border border-[var(--border)] text-[var(--fg)] hover:bg-[var(--card)]`
  if (variant === 'light') return `${base} bg-[var(--on-p)] text-[var(--p)] hover:opacity-90`
  const shadow = b.shadow ? 'shadow-lg shadow-[color-mix(in_srgb,var(--p)_35%,transparent)]' : ''
  const style = {
    solid: 'bg-[var(--p)] text-[var(--on-p)] hover:brightness-110',
    outline: 'border-2 border-[var(--p)] text-[var(--p)] hover:bg-[var(--p)] hover:text-[var(--on-p)]',
    soft: 'bg-[color-mix(in_srgb,var(--p)_15%,transparent)] text-[var(--p)] hover:bg-[color-mix(in_srgb,var(--p)_24%,transparent)]',
    gradient: 'bg-gradient-to-r from-[var(--p)] to-[var(--accent)] text-[var(--on-p)] hover:brightness-110',
  }[b.style ?? 'solid']
  return `${base} ${style} ${shadow}`
}

function Btn({ link, ctx, children, variant = 'solid' }: { link: string; ctx: Ctx; children: ReactNode; variant?: 'solid' | 'outline' | 'light' }) {
  return (
    <a {...linkProps(link, ctx, typeof children === 'string' ? children : link)}
      className={btnClass(ctx, variant === 'solid' ? 'primary' : variant === 'outline' ? 'secondary' : 'light')}>
      {children}
    </a>
  )
}

// ---------- teks yang bisa diedit langsung ----------
function getPath(props: Block['props'], path: string): string {
  const [k, i, f] = path.split('.')
  const v = props[k]
  if (i === undefined) return s(v)
  return s(items(v)[Number(i)]?.[f])
}

/** Toolbar kecil saat teks disorot di kolom teks panjang: tebal, miring, tautan */
function FormatBar({ target }: { target: HTMLElement }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  useEffect(() => {
    const upd = () => {
      const sel = document.getSelection()
      if (!sel || sel.isCollapsed || !sel.rangeCount || !target.contains(sel.anchorNode)) { setPos(null); return }
      const r = sel.getRangeAt(0).getBoundingClientRect()
      setPos({ x: r.left + r.width / 2, y: r.top })
    }
    document.addEventListener('selectionchange', upd)
    return () => document.removeEventListener('selectionchange', upd)
  }, [target])
  if (!pos) return null
  const cmd = (e: React.MouseEvent, c: 'bold' | 'italic' | 'link') => {
    e.preventDefault() // jangan hilangkan sorotan teks
    if (c === 'link') {
      const u = window.prompt('Alamat tautan (https://…, tel:…, atau #bagian):', 'https://')
      const href = u ? safeHref(u) : ''
      if (href) document.execCommand('createLink', false, href)
      else if (u !== null) window.alert('Alamat tidak valid. Gunakan https://, tel:, mailto:, atau #bagian.')
    } else document.execCommand(c)
    target.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const btn = 'rounded px-2 py-1 text-sm hover:bg-white/15'
  return createPortal(
    <div data-lk-tool onMouseDown={(e) => e.preventDefault()} style={{ position: 'fixed', left: pos.x, top: pos.y - 8, transform: 'translate(-50%, -100%)', zIndex: 1000 }}
      className="flex items-center gap-0.5 rounded-lg bg-neutral-900 p-1 text-white shadow-xl">
      <button type="button" className={`${btn} font-bold`} onMouseDown={(e) => cmd(e, 'bold')} title="Tebal (Ctrl+B)">B</button>
      <button type="button" className={`${btn} italic`} onMouseDown={(e) => cmd(e, 'italic')} title="Miring (Ctrl+I)">I</button>
      <button type="button" className={btn} onMouseDown={(e) => cmd(e, 'link')} title="Tautan (Ctrl+K)">Tautan</button>
    </div>,
    document.body,
  )
}

function EditableText({ tag, value, multiline, className, onCommit }: {
  tag: string; value: string; multiline?: boolean; className?: string; onCommit: (v: string, typing?: boolean) => void
}) {
  const ref = useRef<HTMLElement>(null)
  const [focused, setFocused] = useState<HTMLElement | null>(null)
  // teks panjang = teks kaya (tebal/miring/tautan); judul & teks pendek tetap teks polos
  const read = (el: HTMLElement) => {
    if (multiline) return htmlToMd(el)
    return el.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '').replace(/\n/g, ' ')
  }
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || document.activeElement === el) return
    if (multiline) { const h = mdToHtml(value); if (el.innerHTML !== h) el.innerHTML = h }
    else if (el.innerText !== value) el.innerText = value
  }, [value, multiline])
  return (
    <>
      {createElement(tag, {
        ref, className: `${className ?? ''} lk-editable`, contentEditable: true, suppressContentEditableWarning: true, spellCheck: false,
        'data-placeholder': 'Ketik di sini…',
        onFocus: (e: React.FocusEvent<HTMLElement>) => setFocused(e.currentTarget),
        onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
          e.stopPropagation() // jangan memicu pintasan editor saat mengetik
          if (multiline && (e.ctrlKey || e.metaKey) && ['b', 'i', 'k'].includes(e.key.toLowerCase())) {
            e.preventDefault()
            const k = e.key.toLowerCase()
            if (k === 'k') {
              const u = window.prompt('Alamat tautan (https://…, tel:…, atau #bagian):', 'https://')
              const href = u ? safeHref(u) : ''
              if (href) document.execCommand('createLink', false, href)
            } else document.execCommand(k === 'b' ? 'bold' : 'italic')
            onCommit(read(e.currentTarget), true)
            return
          }
          // Enter = selesai; Shift+Enter = baris baru (hanya teks multibaris)
          if (e.key === 'Enter' && multiline && e.shiftKey) { e.preventDefault(); document.execCommand('insertLineBreak'); return }
          if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.currentTarget.blur() }
        },
        onInput: (e: React.FormEvent<HTMLElement>) => onCommit(read(e.currentTarget), true), // sinkron ke panel kanan
        onPaste: (e: React.ClipboardEvent) => {
          e.preventDefault()
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
        },
        onClick: (e: React.MouseEvent) => e.preventDefault(),
        onBlur: (e: React.FocusEvent<HTMLElement>) => {
          setFocused(null)
          const v = multiline ? read(e.currentTarget) : read(e.currentTarget).trim()
          if (v !== value) onCommit(v)
        },
      })}
      {multiline && focused && <FormatBar target={focused} />}
    </>
  )
}

/** Teks dari props blok; di editor otomatis bisa diklik & diketik */
function T({ ctx, b, path, as = 'span', className, multiline }: { ctx: Ctx; b: Block; path: string; as?: string; className?: string; multiline?: boolean }) {
  const value = getPath(b.props, path)
  if (ctx.onEdit) return <EditableText tag={as} value={value} multiline={multiline} className={className} onCommit={(v, typing) => ctx.onEdit!(b.id, path, v, typing)} />
  if (!value) return null
  // teks panjang boleh berformat **tebal**, *miring*, [tautan](url)
  return createElement(as, { className }, multiline ? inlineMd(value, path) : value)
}

/** Titik fokus gambar disimpan di URL: …#fp=30,70 (persen x,y) */
export function focalOf(src: string): string | undefined {
  const m = src.match(/#fp=(\d{1,3}),(\d{1,3})$/)
  return m ? `${Math.min(100, +m[1])}% ${Math.min(100, +m[2])}%` : undefined
}
function Img({ src, alt, className, style }: { src: string; alt: string; className?: string; style?: CSSProperties }) {
  if (!src) return <div style={style} className={`bg-gradient-to-br from-[var(--p)] to-[var(--p2)] opacity-90 ${className}`} aria-label={alt} />
  const pos = focalOf(src)
  return <img src={src} alt={alt} style={pos ? { ...style, objectPosition: pos } : style} className={`object-cover ${className}`} loading="lazy" decoding="async" />
}

/** Kelas grid di HP: 1 kolom (bawaan), 2 kolom, atau geser horizontal */
function mobileCols(p: Block['props'], def: '1' | '2' = '1') {
  const m = s(p.mobileColumns) || def
  return m === '2' ? 'grid-cols-2' : m === 'scroll' ? 'lk-hscroll' : 'grid-cols-1'
}

function Section({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <section id={id} className={`px-5 py-[var(--py)] @3xl:py-[var(--py-lg)] ${className}`}>
      <div className="mx-auto max-w-[var(--maxw)]">{children}</div>
    </section>
  )
}

function Heading({ ctx, b, t = 'title', sub = 'subtitle' }: { ctx: Ctx; b: Block; t?: string; sub?: string }) {
  if (!ctx.onEdit && !s(b.props[t]) && !s(b.props[sub])) return null
  const hasSub = sub in b.props
  return (
    <div className="mb-12 max-w-2xl [margin-inline:var(--mx)] [text-align:var(--align)]">
      <T ctx={ctx} b={b} path={t} as="h2" className="lk-h2 block" />
      {hasSub && <T ctx={ctx} b={b} path={sub} as="p" multiline className="mt-3 block whitespace-pre-line text-[var(--muted)]" />}
    </div>
  )
}

// ---------- formulir ----------
/** Widget Cloudflare Turnstile (dimuat dari domain Lamankit lewat iframe). Tidak tampil bila Turnstile tidak dipasang. */
function GuardBox({ guard, className = '' }: { guard: ReturnType<typeof useFormGuard>; className?: string }) {
  if (!guard.enabled) return null
  return (
    <div className={className}>
      <iframe key={guard.frameSrc} src={guard.frameSrc} title="Verifikasi anti-spam" className="block h-[68px] w-full border-0 bg-transparent" />
      {guard.failed && <p className="mt-1 text-xs text-red-500">Verifikasi anti-spam gagal dimuat. Muat ulang halaman lalu coba lagi.</p>}
    </div>
  )
}

function LeadForm({ p, ctx }: { p: Block['props']; ctx: Ctx }) {
  const all = formFieldsOf(p)
  const fields = all.filter((f) => f.type !== 'step')
  // formulir bertahap: kolom jenis "step" memulai langkah baru; labelnya jadi judul langkah
  const stepOf: number[] = []
  const stepTitles: string[] = [s(p.firstStep) || 'Data diri']
  all.forEach((f) => { if (f.type === 'step') stepTitles.push(f.label || `Langkah ${stepTitles.length + 1}`); stepOf.push(stepTitles.length - 1) })
  const steps = stepTitles.length
  const [step, setStep] = useState(0)
  const boxRef = useRef<HTMLFormElement>(null)
  // kolom bersyarat: "Label = jawaban" (beberapa jawaban dipisah koma atau "/")
  const [vals, setVals] = useState<Record<string, string[]>>({})
  const readVals = () => {
    const box = boxRef.current; if (!box) return
    const fd = new FormData(box), out: Record<string, string[]> = {}
    for (const [k, v] of fd.entries()) if (typeof v === 'string') (out[k] ??= []).push(v)
    setVals(out)
  }
  const visible = (f: Item) => {
    const c = s(f.showIf); const i = c.indexOf('=')
    if (!c.trim() || i < 0) return true
    const want = c.slice(i + 1).split(/[,/]/).map((x) => x.trim().toLowerCase()).filter(Boolean)
    const got = (vals[fieldKey(c.slice(0, i).trim())] ?? []).map((x) => x.trim().toLowerCase())
    return want.some((w) => got.includes(w))
  }
  const closeAt = parseDate(s(p.closeAt))
  const [closed] = useState(() => !!closeAt && closeAt.getTime() < Date.now())
  // formulir bertahap memakai noValidate: kolom langkah lain tersembunyi, jadi validasi per langkah dilakukan di sini
  const stepValid = () => {
    const box = boxRef.current
    if (box) for (const el of box.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] :is(input, select, textarea), [data-final] input`)) {
      if (el.closest('[data-final]') && step < steps - 1) continue
      if (!el.reportValidity()) return false
    }
    return true
  }
  const next = () => {
    const box = boxRef.current
    if (!stepValid()) return
    setStep(Math.min(steps - 1, step + 1))
    box?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')
  const guard = useFormGuard(!ctx.preview && !ctx.onEdit)
  const input = 'w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--p)]'

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (step < steps - 1) { next(); return }
    if (steps > 1 && !stepValid()) return
    if (ctx.preview) { setState('done'); return }
    const form = e.currentTarget
    const fd = new FormData(form)
    if (fd.get('website')) return // honeypot anti-spam
    if (guard.pending) { setErr('Tunggu sebentar, verifikasi anti-spam belum selesai.'); setState('error'); return }
    const data: Record<string, string> = {}
    setState('sending')
    try {
      for (const f of fields.filter((x) => x.type === 'file' && visible(x))) {
        const k = fieldKey(f.label)
        const files = fd.getAll(k).filter((x): x is File => x instanceof File && x.size > 0)
        if (files.length && !ctx.onUploadFile) throw new Error('Unggah berkas belum tersedia di halaman ini.')
        const refs: string[] = []
        for (const file of files.slice(0, 3)) refs.push(await ctx.onUploadFile!(file))
        data[k] = refs.join('\n')
      }
    } catch (x) { setErr((x as Error).message); setState('error'); return }
    fields.forEach((f) => {
      const k = fieldKey(f.label)
      if (f.type === 'file' || !visible(f)) return
      data[k] = f.type === 'checkbox'
        ? fd.getAll(k).map(String).join(', ').slice(0, 1000)
        : String(fd.get(k) ?? (f.type === 'hidden' ? f.options ?? '' : '')).trim().slice(0, 1000)
    })
    Object.assign(data, utmData(), guard.stamp())
    if (ctx.variant) data._ab = ctx.variant
    setState('sending')
    try {
      await ctx.onSubmitLead?.(data)
      guard.reset()
      form.reset()
      setStep(0)
      const after = s(p.afterSubmit)
      if (after === 'wa') {
        const text = `Halo, saya mengisi formulir "${s(p.title)}":\n` + fields.filter((f) => f.type !== 'file').map((f) => `${f.label}: ${data[fieldKey(f.label)]}`).join('\n')
        const link = waLink(ctx, text)
        if (link) { location.href = link; return }
      }
      if (after === 'redirect' && s(p.redirect)) { location.href = s(p.redirect); return }
      setState('done')
    } catch (x) { guard.reset(); setErr((x as Error).message); setState('error') }
  }

  if (closed && !ctx.onEdit)
    return <div className="rounded-[var(--r)] lk-card p-8 text-center"><p className="font-semibold">{s(p.closedText) || 'Pendaftaran sudah ditutup. Terima kasih atas minat Anda.'}</p></div>
  if (state === 'done')
    return (
      <div className="rounded-[var(--r)] lk-card p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--p)] text-[var(--on-p)]"><Check /></div>
        <p className="font-semibold">{s(p.success)}</p>
        {ctx.preview && <button className="mt-3 text-xs underline" onClick={() => setState('idle')}>Tampilkan form lagi</button>}
      </div>
    )

  return (
    <form ref={boxRef} onSubmit={submit} onChange={readVals} noValidate={steps > 1} className={`grid grid-cols-2 gap-3 text-left ${s(p.layout) === 'plain' ? '' : 'rounded-[var(--r)] lk-card p-6'}`}>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {steps > 1 && (
        <div className="col-span-2 mb-1">
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><b>{stepTitles[step]}</b><span className="shrink-0 text-xs text-[var(--muted)]">Langkah {step + 1} dari {steps}</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border)]"><div className="h-full rounded-full bg-[var(--p)] transition-all" style={{ width: `${((step + 1) / steps) * 100}%` }} /></div>
        </div>
      )}
      {all.map((f, i) => {
        if (f.type === 'step' || !visible(f)) return null
        const here = stepOf[i] === step
        const span = `${f.width === 'half' ? 'col-span-2 @md:col-span-1' : 'col-span-2'}${here ? '' : ' hidden'}`
        const wrap = (node: ReactNode) => <div key={i} className={span} data-step={stepOf[i]}>{node}</div>
        const name = fieldKey(f.label)
        const req = f.required !== 'no'
        const ph = f.label + (req ? '' : ' (opsional)')
        if (f.type === 'hidden') return <input key={i} type="hidden" name={name} value={f.options ?? ''} />
        if (f.type === 'file')
          return wrap(
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">{ph}</span>
              <input type="file" name={name} required={req} multiple={s(f.options).includes('banyak')}
                accept={s(f.options).includes('foto') ? 'image/*' : s(f.options).includes('pdf') ? 'application/pdf' : 'image/*,application/pdf,.doc,.docx,.xls,.xlsx'}
                onChange={(e) => { const big = [...(e.currentTarget.files ?? [])].find((x) => x.size > 5 * 1024 * 1024); if (big) { e.currentTarget.setCustomValidity(`${big.name} lebih dari 5 MB`); e.currentTarget.reportValidity() } else e.currentTarget.setCustomValidity('') }}
                className={`${input} file:mr-3 file:rounded-[var(--r)] file:border-0 file:bg-[var(--p)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--on-p)]`} />
              <span className="mt-1 block text-xs text-[var(--muted)]">Foto, PDF, Word, atau Excel · maks. 5 MB</span>
            </label>,
          )
        if (f.type === 'textarea') return wrap(<textarea name={name} rows={4} placeholder={ph} className={input} required={req} />)
        const opts = (f.options || '').split(',').map((o) => o.trim()).filter(Boolean)
        if (f.type === 'radio' || f.type === 'checkbox')
          return wrap(
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">{f.label}{req ? '' : ' (opsional)'}</legend>
              <div className="flex flex-wrap gap-2">
                {opts.map((o) => (
                  <label key={o} className="flex cursor-pointer items-center gap-2 rounded-[var(--r)] border border-[var(--border)] px-3 py-2 text-sm has-[:checked]:border-[var(--p)]">
                    <input type={f.type} name={name} value={o} required={f.type === 'radio' && req} className="accent-[var(--p)]" />{o}
                  </label>
                ))}
              </div>
            </fieldset>,
          )
        if (f.type === 'select')
          return wrap(
            <select name={name} className={input} required={req} defaultValue="">
              <option value="" disabled>{ph}</option>
              {(f.options || '').split(',').map((o) => o.trim()).filter(Boolean).map((o) => <option key={o}>{o}</option>)}
            </select>,
          )
        return wrap(
          <>
            {f.type === 'date' && <label className="mb-1 block text-xs text-[var(--muted)]">{ph}</label>}
            <input name={name} type={f.type || 'text'} placeholder={ph} className={input} required={req} />
          </>,
        )
      })}
      {s(p.consent) && step === steps - 1 && (
        <label data-final className="col-span-2 flex items-start gap-2 text-xs text-[var(--muted)]">
          <input type="checkbox" required className="mt-0.5 accent-[var(--p)]" />{s(p.consent)}
        </label>
      )}
      {step === steps - 1 && <GuardBox guard={guard} className="col-span-2" />}
      {state === 'error' && <p className="col-span-2 text-sm text-red-500">{err}</p>}
      <div className="col-span-2 flex gap-2">
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className={`${btnClass(ctx, 'secondary')} shrink-0`}>Kembali</button>}
        <button disabled={state === 'sending'} className={`${btnClass(ctx, 'primary', true)} flex-1 disabled:opacity-60`}>
          {state === 'sending' ? 'Mengirim…' : step < steps - 1 ? s(p.nextButton) || 'Lanjut' : s(p.button) || 'Kirim'}
        </button>
      </div>
      {s(p.note) && <p className="col-span-2 text-center text-xs text-[var(--muted)]">{s(p.note)}</p>}
    </form>
  )
}

/** Data kampanye (UTM, rujukan) ikut tersimpan di lead */
function utmData(): Record<string, string> {
  const out: Record<string, string> = {}
  try {
    const q = new URLSearchParams(location.search || location.hash.split('?')[1] || '')
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      const v = q.get(k); if (v) out[`_${k}`] = v.slice(0, 120)
    }
    if (document.referrer && !document.referrer.includes(location.hostname)) out._referrer = document.referrer.slice(0, 200)
  } catch { /* abaikan */ }
  return out
}

function parseDate(v: string) {
  const d = new Date(v.trim().replace(' ', 'T'))
  return isNaN(d.getTime()) ? null : d
}

function Countdown({ b, ctx }: { b: Block; ctx: Ctx }) {
  const p = b.props
  const [fallback] = useState(() => Date.now() + 2 * 864e5) // contoh bila tanggal belum diisi
  const target = parseDate(s(p.until)) ?? new Date(fallback)
  const [nowMs, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const left = Math.max(0, target.getTime() - nowMs)
  const all = ([['Hari', 864e5], ['Jam', 36e5], ['Menit', 6e4], ['Detik', 1e3]] as const).map(([l, ms], i, arr) => {
    const prev = i === 0 ? Infinity : arr[i - 1][1]
    return [l, Math.floor((left % prev) / ms)] as const
  })
  const parts = s(p.showSeconds) === 'no' ? all.slice(0, 3) : all
  const look = s(p.look) || 'boxes'
  const tile = { boxes: 'rounded-[var(--r)] bg-[var(--p)] text-[var(--on-p)]', outline: 'rounded-[var(--r)] border-2 border-[var(--p)] text-[var(--p)]', plain: 'text-[var(--p)]' }[look] ?? ''
  return (
    <section className="px-5 py-[var(--py)]">
      <div className={`mx-auto max-w-3xl px-6 py-10 text-center ${s(p.card) === 'no' ? '' : 'rounded-[var(--r2)] lk-card'}`}>
        {left > 0
          ? <T ctx={ctx} b={b} path="title" as="h2" className="lk-h3 block" />
          : <h2 className="lk-h3">{s(p.expired)}</h2>}
        <T ctx={ctx} b={b} path="text" as="p" multiline className="mt-2 block text-[var(--muted)]" />
        {left > 0 && (
          <div className="mt-6 flex justify-center gap-3">
            {parts.map(([l, v]) => (
              <div key={l} className={`${look === 'plain' ? 'w-16 @md:w-24' : 'w-16 @md:w-20'} py-3 ${tile}`}>
                <div className={`font-extrabold tabular-nums ${look === 'plain' ? 'text-4xl @md:text-6xl' : 'text-2xl @md:text-3xl'}`}>{String(v).padStart(2, '0')}</div>
                <div className="text-[10px] uppercase tracking-wide opacity-80">{l}</div>
              </div>
            ))}
          </div>
        )}
        {left > 0 && s(p.cta) && <div className="mt-7"><Btn link={s(p.link)} ctx={ctx}>{s(p.cta)}</Btn></div>}
      </div>
    </section>
  )
}

function videoSrc(url: string, autoplay: boolean): string {
  const yt = youtubeId(url)
  const ap = autoplay ? '&autoplay=1&mute=1&playsinline=1' : ''
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt}?rel=0${ap}`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  return vm ? `https://player.vimeo.com/video/${vm[1]}?dnt=1${autoplay ? '&autoplay=1&muted=1' : ''}` : ''
}

function youtubeId(url: string) {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}

function FaqItem({ ctx, b, i, card, first }: { ctx: Ctx; b: Block; i: number; card?: boolean; first?: boolean }) {
  const [open, setOpen] = useState((!!ctx.onEdit && i === 0) || !!first)
  return (
    <div className={card ? 'rounded-[var(--r)] lk-card px-5' : 'border-b border-[var(--border)]'}>
      <div className="flex w-full items-center justify-between gap-4 py-5 text-left font-semibold">
        <T ctx={ctx} b={b} path={`items.${i}.q`} className="flex-1" />
        <button onClick={() => setOpen(!open)} aria-label="Buka jawaban"><ChevronDown className={`h-5 w-5 shrink-0 transition ${open ? 'rotate-180' : ''}`} /></button>
      </div>
      {open && <T ctx={ctx} b={b} path={`items.${i}.a`} as="p" multiline className="block whitespace-pre-line pb-5 text-[var(--muted)]" />}
    </div>
  )
}

function DropItem({ l, ctx }: { l: Item; ctx: Ctx }) {
  const [open, setOpen] = useState(false)
  const kids = parseLinks(l.children)
  if (!kids.length) return <a {...linkProps(l.link, ctx, l.label)} className="hover:text-[var(--fg)]">{l.label}</a>
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-1 hover:text-[var(--fg)]">
        {l.label}<ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 pt-2">
          <div className="min-w-48 rounded-[var(--r)] lk-card p-1.5 shadow-xl [background:var(--bg)]">
            {kids.map((k, i) => (
              <a key={i} {...linkProps(k.link, ctx, k.label)} onClick={(e) => { linkProps(k.link, ctx, k.label).onClick(e); setOpen(false) }}
                className="block rounded-[var(--r)] px-3 py-2 text-sm text-[var(--fg)] hover:bg-[var(--card)]">{k.label}</a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Navbar({ b, ctx }: { b: Block; ctx: Ctx }) {
  const p = b.props
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [closed, setClosed] = useState(false)
  const sticky = s(p.sticky) !== 'no'
  const layout = s(p.layout) || 'spread'
  const look = s(p.look) || 'glass'
  const h = { sm: 'h-12', md: 'h-16', lg: 'h-20' }[s(p.height) || 'md'] ?? 'h-16'
  const logoH = { sm: 'h-6', md: 'h-8', lg: 'h-11' }[s(p.logoSize) || 'md'] ?? 'h-8'
  const showBrand = s(p.showBrand) !== 'no'
  const line = s(p.border) !== 'no'
  const own = items(p.links)
  // subhalaman situs ditambahkan otomatis (kecuali sudah ada tautan manual ke alamat yang sama)
  const links = s(p.siteMenu) === 'no' || !ctx.site?.pages.length ? own : [
    ...own,
    ...ctx.site.pages.filter((sp) => !own.some((l) => s(l.link).replace(/\/$/, '') === `/${sp.path}`)).map((sp) => ({ label: sp.title, link: `/${sp.path}`, children: '' })),
  ]
  useEffect(() => {
    if (look !== 'transparent' || ctx.onEdit) return
    const on = () => setScrolled(window.scrollY > 8)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [look, ctx.onEdit])
  const bg = look === 'solid' ? 'bg-[var(--bg)]'
    : look === 'transparent' ? (scrolled ? 'bg-[var(--bg)] shadow-sm' : 'bg-transparent')
    : 'bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur'
  const border = line && !(look === 'transparent' && !scrolled) ? 'border-b border-[var(--border)]' : ''

  const brand = (
    <a href={ctx.homeLink ?? '#'} onClick={(e) => { if (ctx.homeLink && !ctx.preview) return; e.preventDefault(); (e.currentTarget.closest('[data-lk-root]') ?? document.body).scrollIntoView({ behavior: 'smooth' }) }} className="flex shrink-0 items-center gap-2 font-extrabold">
      {s(p.logo) && <img src={s(p.logo)} alt={s(p.brand)} className={`${logoH} w-auto`} />}
      {(showBrand || !s(p.logo)) && <T ctx={ctx} b={b} path="brand" />}
    </a>
  )
  const menu = (
    <div className="flex items-center gap-6 text-sm font-medium text-[var(--muted)]">
      {links.map((l, i) => <DropItem key={i} l={l} ctx={ctx} />)}
    </div>
  )
  const buttons = (s(p.cta) || s(p.cta2)) && (
    <div className="flex items-center gap-2">
      {s(p.cta2) && <Btn link={s(p.cta2Link)} ctx={ctx} variant="outline">{s(p.cta2)}</Btn>}
      {s(p.cta) && <Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn>}
    </div>
  )
  const ann = s(p.announceStyle) || 'primary'
  const annCls = { primary: 'bg-[var(--p)] text-[var(--on-p)]', dark: 'bg-neutral-900 text-white', accent: 'bg-[var(--accent)] text-white', light: 'bg-[var(--card)] text-[var(--fg)]' }[ann] ?? 'bg-[var(--p)] text-[var(--on-p)]'
  const annStart = parseDate(s(p.announceStart)), annEnd = parseDate(s(p.announceEnd))
  const [nowTs] = useState(() => Date.now())
  const annLive = (!annStart || annStart.getTime() <= nowTs) && (!annEnd || annEnd.getTime() > nowTs)
  const showAnn = (s(p.announce) || ctx.onEdit) && !closed && (annLive || !!ctx.onEdit)

  return (
    <>
      {showAnn && (
        <div className={`relative px-10 py-2 text-center text-xs font-medium ${annCls}`}>
          {s(p.announceLink)
            ? <a {...linkProps(s(p.announceLink), ctx, s(p.announce))} className="hover:underline"><T ctx={ctx} b={b} path="announce" /></a>
            : <T ctx={ctx} b={b} path="announce" />}
          {s(p.announceClose) !== 'no' && !ctx.onEdit && (
            <button onClick={() => setClosed(true)} aria-label="Tutup pengumuman" className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 opacity-80 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
          )}
        </div>
      )}
      <header className={`${sticky ? 'sticky top-0 z-40' : 'relative'} ${border} ${bg} px-5 transition-colors`}>
        {layout === 'stacked' ? (
          <div className="mx-auto max-w-[var(--maxw)]">
            <div className={`flex items-center justify-center ${h}`}>{brand}</div>
            <nav className="hidden items-center justify-center gap-8 pb-3 @3xl:flex">
              {menu}{buttons}
            </nav>
            <div className="absolute right-5 top-3 @3xl:hidden">
              <button onClick={() => setOpen(!open)} className="rounded-[var(--r)] p-2" aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
            </div>
          </div>
        ) : (
          <div className={`mx-auto flex max-w-[var(--maxw)] items-center justify-between gap-4 ${h}`}>
            {brand}
            <nav className={`hidden flex-1 items-center gap-6 @3xl:flex ${layout === 'center' ? 'justify-between' : 'justify-end'}`}>
              {layout === 'center' ? <><div className="flex-1" />{menu}<div className="flex flex-1 justify-end">{buttons}</div></> : <>{menu}{buttons}</>}
            </nav>
            <button onClick={() => setOpen(!open)} className="rounded-[var(--r)] p-2 @3xl:hidden" aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          </div>
        )}
        {open && (
          <nav className="flex flex-col gap-1 border-t border-[var(--border)] py-3 text-sm @3xl:hidden">
            {links.map((l, i) => (
              <div key={i}>
                <a {...linkProps(l.link, ctx, l.label)} onClick={(e) => { linkProps(l.link, ctx, l.label).onClick(e); setOpen(false) }} className="block rounded-[var(--r)] px-2 py-2 font-medium hover:bg-[var(--card)]">{l.label}</a>
                {parseLinks(l.children).map((k, j) => (
                  <a key={j} {...linkProps(k.link, ctx, k.label)} onClick={(e) => { linkProps(k.link, ctx, k.label).onClick(e); setOpen(false) }} className="block rounded-[var(--r)] py-1.5 pl-6 pr-2 text-[var(--muted)] hover:bg-[var(--card)]">{k.label}</a>
                ))}
              </div>
            ))}
            {buttons && <div className="pt-2">{buttons}</div>}
          </nav>
        )}
      </header>
    </>
  )
}

function Social({ kind, href: h, label, icon }: { kind: string; href: string; label: string; icon: boolean }) {
  const glyph: Record<string, ReactNode> = {
    instagram: <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>,
    youtube: <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2.5" y="5" width="19" height="14" rx="4" /><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none" /></svg>,
    whatsapp: <MessageCircle className="h-4 w-4" />,
    facebook: <span className="text-sm font-black leading-none">f</span>,
    tiktok: <span className="text-xs font-black leading-none">TT</span>,
    x: <span className="text-sm font-black leading-none">X</span>,
    linkedin: <span className="text-xs font-black leading-none">in</span>,
  }
  if (!icon) return <a href={h} target="_blank" rel="noreferrer" className="hover:text-[var(--p)]">{label}</a>
  return (
    <a href={h} target="_blank" rel="noreferrer" aria-label={label} title={label}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] text-[var(--muted)] transition hover:border-[var(--p)] hover:text-[var(--p)]">{glyph[kind]}</a>
  )
}

function socialUrl(kind: string, v: string) {
  const x = v.trim()
  if (!x) return ''
  if (/^https?:\/\//i.test(x)) return x
  const u = x.replace(/^@/, '')
  return ({ instagram: `https://instagram.com/${u}`, tiktok: `https://tiktok.com/@${u}`, x: `https://x.com/${u}`, facebook: `https://facebook.com/${u}`,
    youtube: `https://youtube.com/${u.startsWith('@') ? u : '@' + u}`, linkedin: `https://linkedin.com/in/${u}` } as Record<string, string>)[kind] ?? ''
}

function FooterBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const layout = s(p.layout) || 'simple'
  const centered = layout === 'centered'
  const icons = s(p.socialStyle) !== 'text'
  const socials = (['instagram', 'facebook', 'tiktok', 'youtube', 'x', 'linkedin'] as const)
    .map((k) => ({ kind: k, href: socialUrl(k, s(p[k])), label: { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', x: 'X', linkedin: 'LinkedIn' }[k] }))
    .filter((x) => x.href)
  const wa = s(p.showWa) === 'yes' ? waLink(ctx) : ''
  if (wa) socials.push({ kind: 'whatsapp' as never, href: wa, label: 'WhatsApp' })
  const cols = items(p.columns)
  const legal = items(p.legal)
  const year = new Date().getFullYear()
  const copyright = s(p.copyright) || `© ${year} ${s(p.brand)}. Hak cipta dilindungi.`
  const contact = (
    <div className={`space-y-1.5 text-[var(--muted)] ${centered ? 'flex flex-wrap justify-center gap-x-5' : ''}`}>
      {s(p.address) && <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span className="whitespace-pre-line">{s(p.address)}</span></div>}
      {s(p.phone) && <a href={`tel:${s(p.phone).replace(/[^\d+]/g, '')}`} className="flex items-center gap-2 hover:text-[var(--p)]"><Phone className="h-4 w-4 shrink-0" />{fmtPhone(s(p.phone))}</a>}
      {s(p.email) && <a href={`mailto:${s(p.email)}`} className="flex items-center gap-2 hover:text-[var(--p)]"><Mail className="h-4 w-4 shrink-0" />{s(p.email)}</a>}
    </div>
  )
  const socialRow = socials.length > 0 && (
    <div className={`flex flex-wrap items-center gap-2 ${icons ? '' : 'gap-x-4 text-[var(--muted)]'} ${centered ? 'justify-center' : ''}`}>
      {socials.map((x) => <Social key={x.kind} kind={x.kind} href={x.href} label={x.label} icon={icons} />)}
    </div>
  )
  const brandBlock = (
    <div className={centered ? 'mx-auto max-w-md' : 'max-w-xs'}>
      <div className={`flex items-center gap-2 font-bold ${centered ? 'justify-center' : ''}`}>
        {s(p.logo) && <img src={s(p.logo)} alt={s(p.brand)} className="h-8 w-auto" />}
        <T ctx={ctx} b={b} path="brand" as="span" />
      </div>
      <T ctx={ctx} b={b} path="text" as="div" multiline className="mt-2 whitespace-pre-line text-[var(--muted)]" />
    </div>
  )
  const bottom = (
    <div className={`mt-10 flex flex-col gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] @3xl:flex-row @3xl:items-center @3xl:justify-between ${centered ? 'items-center text-center @3xl:flex-col' : ''}`}>
      <span>{copyright}</span>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        {legal.map((l, i) => <a key={i} {...linkProps(l.link, ctx, l.label)} className="hover:text-[var(--fg)]">{l.label}</a>)}
        {s(p.backTop) === 'yes' && (
          <button type="button" onClick={(e) => (e.currentTarget.closest('[data-lk-root]') ?? document.body).scrollIntoView({ behavior: 'smooth' })} className="flex items-center gap-1 font-semibold hover:text-[var(--fg)]">
            <ArrowUp className="h-3.5 w-3.5" />Ke atas
          </button>
        )}
      </div>
    </div>
  )
  const showBottomSimple = !!s(p.copyright) || legal.length > 0 || s(p.backTop) === 'yes'

  // sederhana: kompatibel dengan footer lama
  if (layout === 'simple') {
    return (
      <footer id={anchor} className="border-t border-[var(--border)] px-5 py-10 text-sm">
        <div className="mx-auto max-w-[var(--maxw)]">
          <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            {brandBlock}
            <div className="flex flex-col gap-3 @3xl:items-end">{socialRow}{contact}</div>
          </div>
          {showBottomSimple ? bottom : null}
        </div>
      </footer>
    )
  }
  if (centered) {
    return (
      <footer id={anchor} className="border-t border-[var(--border)] px-5 py-12 text-center text-sm">
        <div className="mx-auto max-w-[var(--maxw)] space-y-5">
          {brandBlock}
          {cols.length > 0 && (
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-[var(--muted)]">
              {cols.flatMap((c) => parseLinks(c.links)).map((l, i) => <a key={i} {...linkProps(l.link, ctx, l.label)} className="hover:text-[var(--fg)]">{l.label}</a>)}
            </div>
          )}
          {socialRow}{contact}
          {bottom}
        </div>
      </footer>
    )
  }
  return (
    <footer id={anchor} className="border-t border-[var(--border)] px-5 py-12 text-sm">
      <div className="mx-auto max-w-[var(--maxw)]">
        <div className="grid gap-10 @3xl:grid-cols-[1.4fr_repeat(var(--fc),1fr)]" style={{ ['--fc' as string]: Math.min(Math.max(cols.length, 1), 4) } as CSSProperties}>
          <div className="space-y-5">{brandBlock}{socialRow}</div>
          {cols.slice(0, 4).map((c, i) => (
            <div key={i}>
              <T ctx={ctx} b={b} path={`columns.${i}.title`} as="div" className="mb-3 font-bold" />
              <ul className="space-y-2 text-[var(--muted)]">
                {parseLinks(c.links).map((l, j) => <li key={j}><a {...linkProps(l.link, ctx, l.label)} className="hover:text-[var(--fg)]">{l.label}</a></li>)}
              </ul>
            </div>
          ))}
          {cols.length === 0 && <div>{contact}</div>}
        </div>
        {cols.length > 0 && (s(p.address) || s(p.phone) || s(p.email)) && <div className="mt-8 border-t border-[var(--border)] pt-6">{contact}</div>}
        {bottom}
      </div>
    </footer>
  )
}

// ---------- koleksi ----------
export function entryView(data: CollectionData | undefined, e: Entry) {
  const f = data?.collection.fields ?? []
  const first = (t: string, skip = 0) => f.filter((x) => x.type === t)[skip]?.key
  const title = e.data[first('text') ?? ''] || e.slug
  const image = e.data[first('image') ?? ''] || ''
  const priceKey = first('price'), dateKey = first('date')
  const meta = priceKey && e.data[priceKey] ? e.data[priceKey]
    : dateKey && e.data[dateKey] ? new Date(e.data[dateKey]).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  const excerptRaw = e.data[first('text', 1) ?? ''] || stripMarkdown(e.data[first('longtext') ?? ''] || '')
  const excerpt = excerptRaw.length > 160 ? excerptRaw.slice(0, 157) + '…' : excerptRaw
  return { title, image, meta, excerpt, isDate: !priceKey && !!dateKey }
}

/** Tabel: "a | b | c" per baris, atau hasil tempel dari Excel (dipisah tab) */
function parseTable(v: unknown): string[][] {
  return String(v ?? '').split('\n').map((l) => l.trimEnd()).filter((l) => l.trim())
    .map((l) => (l.includes('\t') ? l.split('\t') : l.split('|')).map((c) => c.trim()))
}
function TableBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const rows = parseTable(p.data)
  const [head, ...body] = rows
  const n = Math.max(0, ...rows.map((r) => r.length))
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      {head ? (
        <div className="mx-auto max-w-4xl overflow-x-auto rounded-[var(--r)] lk-card">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead><tr className="bg-[var(--p)] text-[var(--on-p)]">{Array.from({ length: n }, (_, c) => <th key={c} scope="col" className="px-4 py-3 font-semibold">{head[c] ?? ''}</th>)}</tr></thead>
            <tbody>
              {body.map((r, i) => (
                <tr key={i} className={`border-t border-[var(--border)] ${s(p.striped) !== 'no' && i % 2 ? 'bg-[var(--card)]' : ''}`}>
                  {Array.from({ length: n }, (_, c) => c === 0 && s(p.firstCol) !== 'no'
                    ? <th key={c} scope="row" className="px-4 py-3 font-semibold">{r[c] ?? ''}</th>
                    : <td key={c} className="px-4 py-3">{r[c] ?? ''}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : ctx.onEdit && <p className="text-center text-sm text-[var(--muted)]">Isi tabel di panel kanan.</p>}
      {s(p.note) && <p className="mx-auto mt-3 max-w-4xl text-xs text-[var(--muted)]">{s(p.note)}</p>}
    </Section>
  )
}

function LocationsBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const list = items(p.items).map((it, i) => ({ it, i }))
  const cities = [...new Set(list.map((x) => s(x.it.city).trim()).filter(Boolean))]
  const [city, setCity] = useState('')
  const shown = list.filter((x) => !city || s(x.it.city).trim() === city)
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      {s(p.filter) !== 'no' && cities.length > 1 && <div className="mb-5 flex justify-center"><FilterChips cats={cities} value={city} onChange={setCity} /></div>}
      <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
        {shown.map(({ it, i }) => {
          const wa = s(it.phone).replace(/\D/g, '').replace(/^0/, '62')
          const map = s(it.map) || (s(it.address) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s(it.name)} ${s(it.address)}`)}` : '')
          return (
            <div key={i} className="flex flex-col rounded-[var(--r2)] lk-card p-5">
              <div className="flex items-start justify-between gap-2"><T ctx={ctx} b={b} path={`items.${i}.name`} as="h3" className="block font-bold" />{s(it.city) && <span className="shrink-0 rounded-full bg-[var(--card)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">{s(it.city)}</span>}</div>
              {s(it.address) && <div className="mt-2 flex gap-2 text-sm text-[var(--muted)]"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><T ctx={ctx} b={b} path={`items.${i}.address`} multiline className="whitespace-pre-line" /></div>}
              {s(it.hours) && <div className="mt-1.5 flex gap-2 text-sm text-[var(--muted)]"><Clock className="mt-0.5 h-4 w-4 shrink-0" /><T ctx={ctx} b={b} path={`items.${i}.hours`} /></div>}
              <div className="mt-4 flex flex-wrap gap-2 pt-1">
                {map && <a {...linkProps(map, ctx, `Peta: ${s(it.name)}`)} className={btnClass(ctx, 'secondary')}><MapPin className="h-4 w-4" />Petunjuk arah</a>}
                {(wa.length >= 9 || waLink(ctx)) && <a {...linkProps(wa.length >= 9 ? `https://wa.me/${wa}?text=${encodeURIComponent(`Halo ${s(it.name)}, saya mau bertanya.`)}` : waLink(ctx, `Halo, saya mau bertanya tentang ${s(it.name)}.`), ctx, `WA cabang: ${s(it.name)}`)} className={btnClass(ctx, 'primary')}><MessageCircle className="h-4 w-4" />WhatsApp</a>}
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

/** Simulasi cicilan/tabungan. Semua hitungan di peramban; hasilnya bisa dibawa ke chat WhatsApp */
function CalculatorBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const opts = parseVariants(p.options).filter((o) => parsePrice(o.price) > 0)
  const tenors = s(p.tenors).split(',').map((x) => Number(x.trim())).filter((x) => x > 0 && x <= 360)
  const minDp = Math.min(90, Math.max(0, Number(s(p.dp).replace(',', '.')) || 0))
  const rate = Math.max(0, Number(s(p.rate).replace(',', '.')) || 0)
  const saving = s(p.mode) === 'saving'
  const [oi, setOi] = useState(0)
  const [custom, setCustom] = useState('')
  const [dp, setDp] = useState(minDp)
  const [tenor, setTenor] = useState(tenors[Math.min(1, tenors.length - 1)] ?? 12)
  const base = opts.length ? parsePrice(opts[oi]?.price ?? '') : parsePrice(custom || s(p.price))
  const principal = saving ? base : base * (1 - dp / 100)
  const monthly = tenor > 0 ? (principal + (saving ? 0 : principal * (rate / 100) * (tenor / 12))) / tenor : 0
  const label = opts.length ? opts[oi]?.name : ''
  const msg = saving
    ? `Halo, saya mau menabung ${label ? `untuk ${label} ` : ''}target ${rp(base)} selama ${tenor} bulan (±${rp(monthly)}/bulan).`
    : `Halo, saya tertarik cicilan ${label ? `${label} ` : ''}harga ${rp(base)}, DP ${dp}% (${rp(base * dp / 100)}), tenor ${tenor} bulan (±${rp(monthly)}/bulan).`
  const link = waLink(ctx, msg) || '#form'
  const field = 'w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--p)]'
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className="mx-auto grid max-w-4xl gap-5 rounded-[var(--r2)] lk-card p-5 @2xl:grid-cols-2 @2xl:p-8">
        <div className="space-y-4">
          {opts.length ? (
            <label className="block text-sm font-medium">Pilihan
              <select className={`${field} mt-1`} value={oi} onChange={(e) => setOi(Number(e.target.value))}>{opts.map((o, k) => <option key={k} value={k}>{o.name} — {o.price}</option>)}</select>
            </label>
          ) : (
            <label className="block text-sm font-medium">{saving ? 'Target dana' : 'Harga'}
              <input inputMode="numeric" className={`${field} mt-1`} value={custom || s(p.price)} onChange={(e) => setCustom(e.target.value)} />
            </label>
          )}
          {!saving && (
            <label className="block text-sm font-medium">Uang muka (DP): <b>{dp}%</b> · {rp(base * dp / 100)}
              <input type="range" min={minDp} max={90} step={5} value={dp} onChange={(e) => setDp(Number(e.target.value))} className="mt-2 w-full accent-[var(--p)]" />
            </label>
          )}
          <div className="text-sm font-medium">{saving ? 'Lama menabung' : 'Tenor'}
            <div className="mt-1.5 flex flex-wrap gap-2">
              {(tenors.length ? tenors : [12]).map((t) => (
                <button key={t} type="button" onClick={() => setTenor(t)} aria-pressed={tenor === t}
                  className={`rounded-[var(--r)] border px-3 py-1.5 text-sm font-semibold ${tenor === t ? 'border-[var(--p)] bg-[var(--p)] text-[var(--on-p)]' : 'border-[var(--border)]'}`}>{t} bln</button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-center rounded-[var(--r)] bg-[var(--card)] p-5 text-center">
          <div className="text-sm text-[var(--muted)]">{saving ? 'Setoran per bulan' : 'Angsuran per bulan'}</div>
          <div className="mt-1 text-3xl font-extrabold text-[var(--p)] [font-family:var(--font-h)] @2xl:text-4xl" aria-live="polite">{rp(monthly)}</div>
          <div className="mt-1 text-xs text-[var(--muted)]">{tenor} bulan{!saving && rate > 0 ? ` · margin ${rate}%/tahun` : ''}</div>
          {s(p.button) && <a {...linkProps(link, ctx, `Simulasi: ${s(p.button)}`)} className={`${btnClass(ctx, 'primary', true)} mt-5`}>{s(p.button)}</a>}
          {s(p.note) && <p className="mt-3 text-xs text-[var(--muted)]">{s(p.note)}</p>}
        </div>
      </div>
    </Section>
  )
}

function ShareBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const [copied, setCopied] = useState(false)
  const [canNative, setCanNative] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setCanNative(typeof navigator !== 'undefined' && !!navigator.share), 0); return () => window.clearTimeout(t) }, [])
  const url = () => (typeof location === 'undefined' ? '' : location.href.split('#')[0])
  const text = s(p.text) || ctx.content.seo.title
  const go = (kind: string) => {
    if (ctx.preview) return
    ctx.onTrack?.(`Bagikan: ${kind}`)
    const u = encodeURIComponent(url()), t = encodeURIComponent(text)
    const href = { WhatsApp: `https://wa.me/?text=${t}%20${u}`, Facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`, X: `https://x.com/intent/post?text=${t}&url=${u}`, Telegram: `https://t.me/share/url?url=${u}&text=${t}` }[kind]
    if (href) window.open(href, '_blank', 'noopener')
  }
  const center = s(p.align) !== 'left'
  const btn = 'inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold transition hover:border-[var(--p)] hover:text-[var(--p)]'
  return (
    <Section id={anchor}>
      <div className={center ? 'text-center' : ''}>
        {s(p.title) && <T ctx={ctx} b={b} path="title" as="h2" className="mb-4 block text-xl font-bold [font-family:var(--font-h)]" />}
        <div className={`flex flex-wrap gap-2 ${center ? 'justify-center' : ''}`}>
          {canNative && <button type="button" className={btn} onClick={() => { if (!ctx.preview) navigator.share({ title: text, url: url() }).catch(() => {}) }}><Share2 className="h-4 w-4" />Bagikan…</button>}
          {['WhatsApp', 'Facebook', 'X', 'Telegram'].map((k) => <button key={k} type="button" className={btn} onClick={() => go(k)}>{k === 'WhatsApp' ? <MessageCircle className="h-4 w-4" /> : k === 'Telegram' ? <Send className="h-4 w-4" /> : null}{k}</button>)}
          <button type="button" className={btn} onClick={() => { if (ctx.preview) return; navigator.clipboard?.writeText(url()).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800) }, () => {}) }}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Tersalin' : 'Salin link'}</button>
        </div>
      </div>
    </Section>
  )
}

/** Kuis: satu pertanyaan per layar, umpan balik langsung, skor di akhir + tombol tindak lanjut */
function QuizBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const qs = items(p.items).map((it, idx) => ({ idx, question: s(it.question), answer: s(it.answer), explain: s(it.explain), opts: s(it.options).split('\n').map((o) => o.trim()).filter(Boolean) })).filter((x) => x.question && x.opts.length > 1)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const norm = (v: string) => v.trim().toLowerCase()
  if (!qs.length) return <Section id={anchor}><Heading ctx={ctx} b={b} />{ctx.onEdit && <p className="text-center text-sm text-[var(--muted)]">Tambahkan pertanyaan dengan minimal 2 pilihan.</p>}</Section>
  const q = qs[Math.min(i, qs.length - 1)]
  const pick = (o: string) => {
    if (picked) return
    setPicked(o)
    if (norm(o) === norm(q.answer)) setScore(score + 1)
  }
  const nextQ = () => {
    if (i + 1 >= qs.length) { setDone(true); if (!ctx.preview) ctx.onTrack?.(`Kuis selesai: ${score}/${qs.length}`) } else { setI(i + 1); setPicked(null) }
  }
  const pct = Math.round((score / qs.length) * 100)
  const link = s(p.link) || waLink(ctx, `Halo, saya baru mengerjakan kuis "${s(p.title)}" dan mendapat skor ${score}/${qs.length}.`)
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className="mx-auto max-w-xl rounded-[var(--r2)] lk-card p-6 @md:p-8" aria-live="polite">
        {done ? (
          <div className="text-center">
            <div className="text-5xl font-extrabold text-[var(--p)] [font-family:var(--font-h)]">{score}/{qs.length}</div>
            <p className="mt-2 font-semibold">{pct >= 70 ? s(p.resultHigh) : s(p.resultLow)}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {s(p.button) && link && <a {...linkProps(link, ctx, `Kuis: ${s(p.button)}`)} className={btnClass(ctx, 'primary')}>{s(p.button)}</a>}
              {s(p.retry) !== 'no' && <button type="button" onClick={() => { setI(0); setPicked(null); setScore(0); setDone(false) }} className={btnClass(ctx, 'secondary')}>Ulangi</button>}
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center gap-3 text-xs text-[var(--muted)]">
              <span className="shrink-0">Soal {i + 1}/{qs.length}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border)]"><div className="h-full bg-[var(--p)] transition-all" style={{ width: `${(i / qs.length) * 100}%` }} /></div>
            </div>
            <T ctx={ctx} b={b} path={`items.${q.idx}.question`} as="h3" className="block text-lg font-bold" />
            <div className="mt-4 grid gap-2">
              {q.opts.map((o) => {
                const right = norm(o) === norm(q.answer)
                const state = !picked ? '' : right ? 'border-emerald-500 bg-emerald-500/10' : o === picked ? 'border-red-500 bg-red-500/10' : 'opacity-60'
                return (
                  <button key={o} type="button" onClick={() => pick(o)} disabled={!!picked}
                    className={`flex items-center justify-between gap-3 rounded-[var(--r)] border border-[var(--border)] px-4 py-3 text-left text-sm font-medium transition ${!picked ? 'hover:border-[var(--p)]' : ''} ${state}`}>
                    {o}{picked && right && <Check className="h-4 w-4 shrink-0 text-emerald-600" />}{picked && o === picked && !right && <X className="h-4 w-4 shrink-0 text-red-500" />}
                  </button>
                )
              })}
            </div>
            {picked && q.explain && <p className="mt-3 whitespace-pre-line rounded-[var(--r)] bg-[var(--card)] p-3 text-sm text-[var(--muted)]">{q.explain}</p>}
            {picked && <button type="button" onClick={nextQ} className={`${btnClass(ctx, 'primary', true)} mt-4`}>{i + 1 >= qs.length ? 'Lihat skor' : 'Berikutnya'}</button>}
          </>
        )}
      </div>
    </Section>
  )
}

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
/** "08.00–10.00" → menit [480, 600]; null bila tidak terbaca */
function timeRange(t: string): [number, number] | null {
  const m = t.match(/(\d{1,2})[.:](\d{2})\s*[-–—s/d]+\s*(\d{1,2})[.:](\d{2})/)
  return m ? [Number(m[1]) * 60 + Number(m[2]), Number(m[3]) * 60 + Number(m[4])] : null
}

/** Jadwal mingguan: dikelompokkan per hari, hari ini ditandai, kegiatan yang sedang berlangsung diberi label */
function ScheduleBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    if (s(p.today) === 'no') return
    const tick = () => setNow(new Date())
    const first = window.setTimeout(tick, 0)
    const t = window.setInterval(tick, 60_000)
    return () => { window.clearTimeout(first); window.clearInterval(t) }
  }, [p.today])
  const list = items(p.items).map((it, i) => ({ it, i }))
  const order = ['1', '2', '3', '4', '5', '6', '0']
  const days = [...(list.some((x) => x.it.day === 'daily') ? ['daily'] : []), ...order.filter((d) => list.some((x) => x.it.day === d))]
  const today = now ? String(now.getDay()) : ''
  const mins = now ? now.getHours() * 60 + now.getMinutes() : -1
  const live = (it: Record<string, unknown>) => {
    if (!now || (it.day !== today && it.day !== 'daily')) return false
    const r = timeRange(String(it.time || '')); return !!r && mins >= r[0] && mins < r[1]
  }
  const label = (d: string) => (d === 'daily' ? 'Setiap hari' : DAY_NAMES[Number(d)])
  const row = ({ it, i }: { it: Record<string, unknown>; i: number }) => (
    <div key={i} className="flex gap-3 py-2.5">
      <span className="w-24 shrink-0 text-sm font-semibold tabular-nums text-[var(--p)]">{String(it.time || '')}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><T ctx={ctx} b={b} path={`items.${i}.title`} className="font-semibold" />
          {live(it) && <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Berlangsung</span>}</div>
        {!!it.detail && <T ctx={ctx} b={b} path={`items.${i}.detail`} as="div" className="text-sm text-[var(--muted)]" />}
      </div>
    </div>
  )
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      {s(p.look) === 'list' ? (
        <div className="mx-auto max-w-3xl divide-y divide-[var(--border)] rounded-[var(--r2)] lk-card px-5">
          {days.map((d) => (
            <div key={d} className="py-3">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{label(d)}{d === today && <span className="rounded bg-[var(--p)] px-1.5 py-0.5 text-[10px] text-[var(--on-p)]">Hari ini</span>}</div>
              {list.filter((x) => x.it.day === d).map(row)}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
          {days.map((d) => (
            <div key={d} className={`rounded-[var(--r2)] lk-card p-5 ${d === today ? 'ring-2 ring-[var(--p)]' : ''}`}>
              <div className="mb-1 flex items-center justify-between"><h3 className="font-bold">{label(d)}</h3>{d === today && <span className="rounded-full bg-[var(--p)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--on-p)]">Hari ini</span>}</div>
              <div className="divide-y divide-[var(--border)]">{list.filter((x) => x.it.day === d).map(row)}</div>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

/** Slider/carousel: geser dengan jari (scroll-snap), panah, titik, dan geser otomatis yang berhenti saat disentuh */
function SliderBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const list = items(p.items)
  const ref = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const per = Math.min(3, Math.max(1, Number(s(p.perView)) || 1))
  const pages = Math.max(1, list.length - per + 1)
  const go = (i: number) => {
    const el = ref.current; if (!el) return
    const n = ((i % pages) + pages) % pages
    const child = el.children[n] as HTMLElement | undefined
    if (child) el.scrollTo({ left: child.offsetLeft - el.offsetLeft, behavior: 'smooth' })
    setIdx(n)
  }
  const sec = Number(s(p.autoplay)) || 0
  useEffect(() => {
    if (!sec || paused || pages < 2 || noAnimEnv()) return
    const t = window.setInterval(() => go(idx + 1), sec * 1000)
    return () => window.clearInterval(t)
  })
  const onScroll = () => {
    const el = ref.current; if (!el) return
    const w = (el.children[0] as HTMLElement | undefined)?.offsetWidth || el.clientWidth
    const n = Math.round(el.scrollLeft / Math.max(1, w))
    if (n !== idx && n < pages) setIdx(n)
  }
  const ratio = (s(p.ratio) || '21/9')
  const mr = s(p.mobileRatio) || 'same'
  const basis = { 1: '@3xl:basis-full', 2: '@3xl:basis-1/2', 3: '@3xl:basis-1/3' }[per as 1 | 2 | 3]
  const center = s(p.textPos) === 'center'
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)}
        role="region" aria-roledescription="carousel" aria-label={s(p.title) || 'Slider'}>
        <div ref={ref} onScroll={onScroll} className={`flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] ${per > 1 ? 'gap-4' : ''}`}>
          {list.map((it, i) => {
            const inner = (
              <div className="relative overflow-hidden rounded-[var(--r2)]">
                <Img src={it.image} alt={it.title || `Slide ${i + 1}`} className="lk-slide w-full" style={{ ['--ar' as string]: ratio.replace('/', ' / '), ['--arm' as string]: (mr === 'same' ? ratio : mr).replace('/', ' / ') } as CSSProperties} />
                {(it.title || it.text || it.button) && (
                  <div className={`absolute inset-0 flex flex-col p-5 text-white @3xl:p-10 ${center ? 'items-center justify-center bg-black/40 text-center' : 'justify-end bg-gradient-to-t from-black/75 via-black/25 to-transparent'}`}>
                    {it.title && <T ctx={ctx} b={b} path={`items.${i}.title`} as="h3" className="block max-w-2xl text-xl font-extrabold leading-tight [font-family:var(--font-h)] @3xl:text-4xl" />}
                    {it.text && <T ctx={ctx} b={b} path={`items.${i}.text`} as="p" multiline className="mt-2 block max-w-xl text-sm text-white/90 @3xl:text-base" />}
                    {it.button && it.link && <a {...linkProps(it.link, ctx, `Slider: ${it.button}`)} className={`${btnClass(ctx, 'primary')} mt-4 self-start ${center ? 'self-center' : ''}`}>{it.button}</a>}
                  </div>
                )}
                {!it.button && it.link && <a {...linkProps(it.link, ctx, `Slider: ${it.title || i + 1}`)} className="absolute inset-0" aria-label={it.title || `Slide ${i + 1}`} />}
              </div>
            )
            return <div key={i} className={`shrink-0 grow-0 basis-full snap-start ${basis}`} aria-roledescription="slide" aria-label={`${i + 1} dari ${list.length}`}>{inner}</div>
          })}
        </div>
        {s(p.arrows) !== 'no' && pages > 1 && (
          <>
            <button type="button" aria-label="Sebelumnya" onClick={() => go(idx - 1)} className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-neutral-900 shadow @md:grid"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label="Berikutnya" onClick={() => go(idx + 1)} className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-neutral-900 shadow @md:grid"><ChevronRight className="h-5 w-5" /></button>
          </>
        )}
        {s(p.dots) !== 'no' && pages > 1 && (
          <div className="mt-3 flex justify-center gap-1.5">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} type="button" aria-label={`Ke slide ${i + 1}`} aria-current={i === idx} onClick={() => go(i)}
                className={`h-2 rounded-full transition-all ${i === idx ? 'w-6 bg-[var(--p)]' : 'w-2 bg-[var(--border)]'}`} />
            ))}
          </div>
        )}
      </div>
    </Section>
  )
}

/** Varian produk: satu per baris "Nama | Harga" (harga boleh kosong = ikut harga utama) */
function parseVariants(v: unknown): { name: string; price: string }[] {
  return String(v ?? '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.lastIndexOf('|')
    return i < 0 ? { name: l, price: '' } : { name: l.slice(0, i).trim(), price: l.slice(i + 1).trim() }
  }).filter((x) => x.name)
}

/** Pilihan chip kategori (dipakai katalog produk & koleksi) */
function FilterChips({ cats, value, onChange, all = 'Semua' }: { cats: string[]; value: string; onChange: (v: string) => void; all?: string }) {
  if (cats.length < 2) return null
  const chip = (v: string, label: string) => (
    <button key={v || '*'} type="button" onClick={() => onChange(v)} aria-pressed={value === v}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${value === v ? 'border-[var(--p)] bg-[var(--p)] text-[var(--on-p)]' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--p)]'}`}>{label}</button>
  )
  return <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">{chip('', all)}{cats.map((c) => chip(c, c))}</div>
}

function ProductCard({ it, i, b, ctx, center, ratio }: { it: Record<string, string>; i: number; b: Block; ctx: Ctx; center: boolean; ratio: string }) {
  const p = b.props
  const variants = parseVariants(it.variants)
  const [vi, setVi] = useState(0)
  const [qty, setQty] = useState(1)
  const showQty = s(p.quantity) === 'yes'
  const v = variants[vi]
  const price = v?.price || it.price
  // harga mata uang asing (USD, SAR, …) tidak dihitung sebagai rupiah: tanpa total & keranjang, pesan lewat WA
  const unit = /usd|us\$|\$|sar|riyal|eur|€|myr|rm\s?\d/i.test(price) ? 0 : parsePrice(price)
  const label = v ? `${it.name} — ${v.name}` : it.name
  const total = unit > 0 && qty > 1 ? rp(unit * qty) : ''
  const msg = `Halo, saya mau pesan ${qty > 1 ? `${qty}× ` : ''}${label} (${price})${total ? `, total ${total}` : ''}.`
  const link = it.link || waLink(ctx, msg) || '#form'
  const toCart = !!ctx.cart && !it.link && unit > 0
  return (
    <div className="relative flex flex-col overflow-hidden rounded-[var(--r2)] lk-card">
      {it.badge && <span className="absolute left-3 top-3 z-10 rounded-full bg-[var(--p)] px-2.5 py-1 text-[11px] font-bold text-[var(--on-p)]">{it.badge}</span>}
      <Img src={it.image} alt={it.name} style={{ aspectRatio: ratio }} className="w-full" />
      <div className={`flex flex-1 flex-col p-5 ${center ? 'text-center' : ''}`}>
        <T ctx={ctx} b={b} path={`items.${i}.name`} as="h3" className="block font-bold" />
        <div className={`mt-1 flex items-baseline gap-2 ${center ? 'justify-center' : ''}`}>
          {v?.price ? <span className="text-lg font-extrabold text-[var(--p)]">{v.price}</span> : <T ctx={ctx} b={b} path={`items.${i}.price`} className="text-lg font-extrabold text-[var(--p)]" />}
          {it.oldPrice && !v?.price && <span className="text-sm text-[var(--muted)] line-through">{it.oldPrice}</span>}
        </div>
        <T ctx={ctx} b={b} path={`items.${i}.desc`} as="p" multiline className="mt-2 block flex-1 whitespace-pre-line text-sm text-[var(--muted)]" />
        {variants.length > 0 && (
          <div className={`mt-3 flex flex-wrap gap-1.5 ${center ? 'justify-center' : ''}`} role="radiogroup" aria-label={s(p.variantLabel) || 'Pilihan'}>
            {variants.map((x, k) => (
              <button key={k} type="button" role="radio" aria-checked={vi === k} onClick={() => setVi(k)}
                className={`rounded-[var(--r)] border px-2.5 py-1 text-xs font-semibold ${vi === k ? 'border-[var(--p)] bg-[var(--p)]/10 text-[var(--p)]' : 'border-[var(--border)] hover:border-[var(--p)]'}`}>{x.name}</button>
            ))}
          </div>
        )}
        {showQty && unit > 0 && (
          <div className={`mt-3 flex items-center gap-3 text-sm ${center ? 'justify-center' : ''}`}>
            <div className="flex items-center rounded-[var(--r)] border border-[var(--border)]">
              <button type="button" aria-label="Kurangi" onClick={() => setQty(Math.max(1, qty - 1))} className="px-2.5 py-1 font-bold">−</button>
              <span className="min-w-7 text-center font-semibold tabular-nums">{qty}</span>
              <button type="button" aria-label="Tambah" onClick={() => setQty(Math.min(99, qty + 1))} className="px-2.5 py-1 font-bold">+</button>
            </div>
            {total && <span className="text-[var(--muted)]">Total <b className="text-[var(--fg)]">{total}</b></span>}
          </div>
        )}
        <div className="mt-4">
          {toCart ? (
            <button type="button" onClick={() => {
              if (!ctx.preview) ctx.onTrack?.(`Keranjang: ${label}`)
              ctx.cart!.add({ name: label, price, image: it.image })
              if (qty > 1) ctx.cart!.setQty(label, qty)
            }} className={btnClass(ctx, s(p.buttonStyle) === 'outline' ? 'secondary' : 'primary', true)}>
              {s(p.buttonIcon) !== 'no' && <ShoppingCart className="h-4 w-4" />}{s(p.cartButton) || 'Tambah ke keranjang'}
            </button>
          ) : (
            <a {...linkProps(link, ctx, `Pesan: ${label}`)} className={btnClass(ctx, s(p.buttonStyle) === 'outline' ? 'secondary' : 'primary', true)}>
              {s(p.buttonIcon) !== 'no' && <ShoppingBag className="h-4 w-4" />}{s(p.button) || 'Pesan'}
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

function ProductsBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const cols = { '2': '@xl:grid-cols-2', '3': '@xl:grid-cols-2 @4xl:grid-cols-3', '4': '@xl:grid-cols-2 @4xl:grid-cols-4' }[s(p.columns)] ?? '@xl:grid-cols-2 @4xl:grid-cols-3'
  const center = s(p.align) === 'center'
  const ratio = (s(p.imageRatio) || '1/1').replace('/', ' / ')
  const all = items(p.items)
  const cats = [...new Set(all.map((it) => (it.category || '').trim()).filter(Boolean))]
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const showFilter = s(p.filter) === 'yes' && cats.length > 1
  const showSearch = s(p.search) === 'yes'
  const needle = q.trim().toLowerCase()
  const shown = all.map((it, i) => ({ it, i })).filter(({ it }) =>
    (!cat || (it.category || '').trim() === cat) &&
    (!needle || `${it.name} ${it.desc} ${it.category} ${it.variants}`.toLowerCase().includes(needle)))
  const shownIdx = new Set(shown.map((x) => x.i))
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      {(showFilter || showSearch) && (
        <div className="mb-5 flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          {showFilter ? <FilterChips cats={cats} value={cat} onChange={setCat} /> : <span />}
          {showSearch && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={s(p.searchPlaceholder) || 'Cari produk…'} aria-label="Cari produk"
            className="w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm @2xl:w-64" />}
        </div>
      )}
      <div className={`grid gap-3 @md:gap-5 ${mobileCols(p)} ${cols}`}>
        {/* kartu yang tersaring hanya disembunyikan agar pilihan varian & jumlah pengunjung tidak hilang */}
        {all.map((it, i) => <div key={i} className={shownIdx.has(i) ? 'contents' : 'hidden'}><ProductCard it={it as Record<string, string>} i={i} b={b} ctx={ctx} center={center} ratio={ratio} /></div>)}
      </div>
      {shown.length === 0 && <p className="py-10 text-center text-sm text-[var(--muted)]">Tidak ada produk yang cocok.</p>}
    </Section>
  )
}

function CollectionBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const data = ctx.collections[s(p.collection)]
  // filter kartu: kolom koleksi yang dipilih (dicocokkan lewat nama atau kunci kolom)
  const ff = s(p.filterField).trim().toLowerCase()
  const fKey = ff ? data?.collection.fields.find((f) => f.label.toLowerCase() === ff || f.key.toLowerCase() === ff)?.key : undefined
  const pub = data?.entries ?? []
  const cats = fKey ? [...new Set(pub.map((e) => (e.data[fKey] || '').trim()).filter(Boolean))] : []
  const [cat, setCat] = useState('')
  const list = pub.filter((e) => !cat || !fKey || (e.data[fKey] || '').trim() === cat).slice(0, Number(s(p.limit)) || 6)
  const grid = s(p.layout) !== 'list'
  const cols = { '2': '@xl:grid-cols-2', '3': '@xl:grid-cols-2 @4xl:grid-cols-3', '4': '@xl:grid-cols-2 @4xl:grid-cols-4' }[s(p.columns)] ?? '@xl:grid-cols-3'
  const mode = s(p.link) || 'detail'

  const linkFor = (e: Entry, title: string) => {
    if (mode === 'wa') return waLink(ctx, `Halo, saya tertarik dengan "${title}".`) || '#form'
    if (mode === 'detail' && data && ctx.entryHref) return ctx.entryHref(data.collection.slug, e.slug)
    return ''
  }

  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      {cats.length > 1 && <div className="mb-5 flex justify-center"><FilterChips cats={cats} value={cat} onChange={setCat} /></div>}
      {!data ? (
        <div className="rounded-[var(--r)] border-2 border-dashed border-[var(--border)] p-10 text-center text-sm text-[var(--muted)]">
          {ctx.onEdit ? 'Pilih koleksi di panel kanan. Buat koleksi di menu Konten → Koleksi.' : ''}
        </div>
      ) : list.length === 0 ? (
        <p className="text-center text-sm text-[var(--muted)]">Belum ada entri yang diterbitkan.</p>
      ) : (
        <div className={grid ? `grid gap-5 ${cols}` : 'mx-auto max-w-3xl divide-y divide-[var(--border)]'}>
          {list.map((e) => {
            const v = entryView(data, e)
            const to = linkFor(e, v.title)
            const Wrapper = (props: { children: ReactNode; className: string }) => to
              ? <a href={to} target={to.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className={props.className}
                  onClick={(ev) => { if (ctx.preview) ev.preventDefault(); else ctx.onTrack?.(`Koleksi: ${v.title}`) }}>{props.children}</a>
              : <div className={props.className}>{props.children}</div>
            return grid ? (
              <Wrapper key={e.id} className="group flex flex-col overflow-hidden rounded-[var(--r2)] lk-card transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="overflow-hidden"><Img src={v.image} alt={v.title} className="aspect-[16/10] w-full transition duration-500 group-hover:scale-105" /></div>
                <div className="flex flex-1 flex-col p-5">
                  {v.meta && <div className={`mb-1 text-xs font-semibold ${v.isDate ? 'text-[var(--muted)]' : 'text-base text-[var(--p)]'}`}>{v.meta}</div>}
                  <h3 className="text-lg font-bold leading-snug">{v.title}</h3>
                  {v.excerpt && <p className="mt-2 flex-1 text-sm text-[var(--muted)]">{v.excerpt}</p>}
                  {to && s(p.button) && <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[var(--p)]">{s(p.button)}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>}
                </div>
              </Wrapper>
            ) : (
              <Wrapper key={e.id} className="group flex items-center gap-4 py-4">
                <Img src={v.image} alt={v.title} className="h-20 w-20 shrink-0 rounded-[var(--r)] @md:h-24 @md:w-32" />
                <div className="min-w-0 flex-1">
                  {v.meta && <div className="text-xs font-semibold text-[var(--muted)]">{v.meta}</div>}
                  <h3 className="font-bold group-hover:text-[var(--p)]">{v.title}</h3>
                  {v.excerpt && <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{v.excerpt}</p>}
                </div>
                {to && <ArrowRight className="h-5 w-5 shrink-0 text-[var(--muted)] transition group-hover:translate-x-1 group-hover:text-[var(--p)]" />}
              </Wrapper>
            )
          })}
        </div>
      )}
      {data && list.length > 0 && s(p.allButton) && (
        <div className="mt-8 text-center">
          <a {...linkProps(`/${data.collection.slug}`, ctx, s(p.allButton))} className={btnClass(ctx, 'secondary')}>{s(p.allButton)}<ArrowRight className="h-4 w-4" /></a>
        </div>
      )}
    </Section>
  )
}

function HeroBlock({ b: orig, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  // A/B test: varian B mengganti judul/subjudul/tombol
  const ab = ctx.content.abtest
  const b: Block = ab?.enabled && ab.blockId === orig.id && ctx.variant === 'B' && !ctx.onEdit
    ? { ...orig, props: { ...orig.props, ...(ab.title ? { title: ab.title } : {}), ...(ab.subtitle ? { subtitle: ab.subtitle } : {}), ...(ab.cta ? { cta: ab.cta } : {}) } }
    : orig
  const p = b.props
  const layout = s(p.layout) || 'center'
  const split = layout === 'split' || layout === 'split-reverse'
  const rev = layout === 'split-reverse'
  const left = layout === 'left'
  const ratioRaw = s(p.imageRatio)
  const ratio = (!ratioRaw || ratioRaw === 'auto' ? (split ? '4/3' : '16/9') : ratioRaw).replace('/', ' / ')
  const frame = { shadow: 'shadow-2xl', plain: '', border: 'ring-1 ring-[var(--border)] shadow-lg', tilt: 'shadow-2xl rotate-2 transition hover:rotate-0' }[s(p.imageStyle) || 'shadow'] ?? 'shadow-2xl'
  const minH = { auto: undefined, tall: '70vh', screen: '100vh' }[s(p.minHeight) || 'auto']
  const align = split || left ? '' : 'text-center'
  const justify = split || left ? '' : 'justify-center'
  const trust = s(p.trust).split('\n').map((x) => x.trim()).filter(Boolean)
  const logos = items(p.logos).filter((l) => l.image || l.name)
  const hasImage = split || !!s(p.image)
  return (
    <section id={anchor} className="relative flex items-center overflow-hidden px-5 pb-[var(--py-lg)] pt-[var(--py)] @3xl:pt-[var(--py-lg)]" style={{ minHeight: minH }}>
      {s(p.glow) !== 'no' && <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-[var(--p)] opacity-10 blur-3xl" />}
      <div className="relative mx-auto w-full max-w-[var(--maxw)]">
        <div className={split ? 'lk-split grid items-center gap-12 @3xl:grid-cols-2' : ''}>
          <div className={`${align} ${split ? (rev ? '@3xl:order-2' : '') : `${left ? '' : 'mx-auto'} ${s(p.titleSize) === 'xl' ? 'max-w-5xl' : 'max-w-3xl'}`}`}>
            {(s(p.badge) || ctx.onEdit) && <span className="mb-5 inline-block rounded-full lk-card px-3 py-1 text-xs font-semibold text-[var(--p)]"><T ctx={ctx} b={b} path="badge" /></span>}
            <h1 className="contents" data-size={s(p.titleSize) || undefined}><T ctx={ctx} b={b} path="title" as="span" multiline className="lk-h1 block whitespace-pre-line" /></h1>
            <T ctx={ctx} b={b} path="subtitle" as="p" multiline className="mt-5 block whitespace-pre-line text-lg text-[var(--muted)]" />
            {(s(p.cta) || s(p.cta2)) && (
              <div className={`mt-8 flex flex-wrap gap-3 ${justify}`}>
                {s(p.cta) && <Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn>}
                {s(p.cta2) && <Btn link={s(p.cta2Link)} ctx={ctx} variant="outline">{s(p.cta2)}</Btn>}
              </div>
            )}
            {s(p.ctaNote) && <p className="mt-3 text-xs text-[var(--muted)]"><T ctx={ctx} b={b} path="ctaNote" /></p>}
            {(s(p.rating) || trust.length > 0) && (
              <div className={`mt-6 flex flex-col gap-3 text-sm text-[var(--muted)] ${split || left ? 'items-start' : 'items-center'}`}>
                {s(p.rating) && (
                  <div className="flex items-center gap-2">
                    <span className="flex text-amber-500">{[0, 1, 2, 3, 4].map((i) => <Star key={i} className="h-4 w-4 fill-current" />)}</span>
                    <span className="font-medium text-[var(--fg)]">{s(p.rating)}</span>
                  </div>
                )}
                {trust.length > 0 && (
                  <ul className={`flex flex-wrap gap-x-5 gap-y-1.5 ${justify}`}>
                    {trust.map((t, i) => <li key={i} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[var(--p)]" />{t}</li>)}
                  </ul>
                )}
              </div>
            )}
          </div>
          {hasImage && (
            <Img src={s(p.image)} alt={s(p.title)} className={`w-full rounded-[var(--r2)] ${frame} ${split ? (rev ? '@3xl:order-1' : '') : 'mx-auto mt-14 max-w-4xl'}`} style={{ aspectRatio: ratio }} />
          )}
        </div>
        {logos.length > 0 && (
          <div className={`mt-14 ${align}`}>
            {s(p.logosTitle) && <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">{s(p.logosTitle)}</p>}
            <div className={`flex flex-wrap items-center gap-x-10 gap-y-4 opacity-70 ${justify}`}>
              {logos.map((l, i) => l.image
                ? <img key={i} src={l.image} alt={l.name} className="h-8 w-auto grayscale" loading="lazy" />
                : <span key={i} className="text-lg font-bold">{l.name}</span>)}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}


// ---------- undangan: nama tamu ----------
/** Nama tamu dari link, mis. …/p/andi-rina?to=Budi+Santoso (juga di dalam #hash) */
export function getGuest(): string {
  if (typeof location === 'undefined') return ''
  const q = location.search || (location.hash.includes('?') ? location.hash.slice(location.hash.indexOf('?')) : '')
  const v = new URLSearchParams(q).get('to') ?? ''
  return v.replace(/[<>{}]/g, '').trim().slice(0, 60)
}

const GUEST_RE = /\{\{\s*tamu\s*\}\}/gi
function personalizeBlock(b: Block, guest: string): Block {
  const name = guest || 'Tamu Undangan'
  const fix = (v: string) => v.replace(GUEST_RE, name)
  const props: Block['props'] = {}
  for (const [k, v] of Object.entries(b.props)) {
    props[k] = typeof v === 'string' ? fix(v) : v.map((it) => Object.fromEntries(Object.entries(it).map(([a, x]) => [a, fix(x)])))
  }
  return { ...b, props }
}

function CoverBlock({ b, ctx }: { b: Block; ctx: Ctx }) {
  const p = b.props
  const editing = !!ctx.onEdit || ctx.preview
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (editing || open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [editing, open])
  const light = s(p.tone) !== 'dark'
  const o = Math.min(90, Math.max(0, Number(s(p.overlay) || 45))) / 100
  const bg: CSSProperties = s(p.image)
    ? { backgroundImage: `linear-gradient(rgba(2,6,23,${o}),rgba(2,6,23,${o})), url("${s(p.image).replace(/"/g, '')}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: 'linear-gradient(160deg, var(--p), color-mix(in srgb, var(--p) 35%, #000))' }
  const fg = light ? '#ffffff' : '#0a0a0a'
  const inner = (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-6 py-10 text-center" style={{ ...bg, color: fg }}>
      {s(p.eyebrow) && <p className="text-xs font-semibold uppercase tracking-[0.3em] opacity-90"><T ctx={ctx} b={b} path="eyebrow" /></p>}
      <T ctx={ctx} b={b} path="title" as="h1" multiline className="lk-h1 mt-5 block whitespace-pre-line" />
      {s(p.subtitle) && <p className="mt-4 text-sm opacity-90 @md:text-base"><T ctx={ctx} b={b} path="subtitle" /></p>}
      <div className="mt-10 w-full max-w-sm rounded-[var(--r2)] border px-6 py-5" style={{ borderColor: light ? 'rgba(255,255,255,.35)' : 'rgba(10,10,10,.25)', background: light ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.35)' }}>
        <p className="text-xs opacity-80"><T ctx={ctx} b={b} path="guestLabel" /></p>
        <p className="mt-1 text-xl font-bold [font-family:var(--font-h)]"><T ctx={ctx} b={b} path="guest" /></p>
      </div>
      {s(p.note) && <p className="mt-3 text-[11px] opacity-70"><T ctx={ctx} b={b} path="note" /></p>}
      <button type="button"
        onClick={() => {
          if (editing) return
          window.dispatchEvent(new Event('lk-open')) // memicu musik latar (butuh sentuhan pengguna)
          window.scrollTo(0, 0)
          setOpen(true)
        }}
        className="mt-8 inline-flex items-center gap-2 rounded-[var(--btn-r)] px-7 py-3 text-sm font-semibold shadow-lg transition hover:opacity-90"
        style={{ background: light ? '#ffffff' : '#0a0a0a', color: light ? '#0a0a0a' : '#ffffff' }}>
        <Mail className="h-4 w-4" /><T ctx={ctx} b={b} path="button" />
      </button>
    </div>
  )
  if (editing) {
    return (
      <section className="px-5 py-6">
        <div className="relative mx-auto h-[30rem] max-w-5xl overflow-hidden rounded-[var(--r2)]">{inner}</div>
        <p className="mt-2 text-center text-[11px] text-[var(--muted)]">Di halaman terbit, sampul ini tampil layar penuh sampai tamu menekan tombol.</p>
      </section>
    )
  }
  if (gone || typeof document === 'undefined') return null
  return createPortal(
    <div data-lk-root className={`@container fixed inset-0 z-[100] transition-transform duration-[900ms] ease-in-out ${open ? '-translate-y-full' : ''}`}
      style={themeStyle(ctx.content)} onTransitionEnd={() => open && setGone(true)}>
      {inner}
    </div>,
    document.body,
  )
}

function MusicBlock({ b, ctx }: { b: Block; ctx: Ctx }) {
  const p = b.props
  const url = /^https:\/\//i.test(s(p.url)) ? s(p.url) : ''
  const editing = !!ctx.onEdit || ctx.preview
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const auto = s(p.autoplay) !== 'no'
  useEffect(() => {
    if (editing || !url) return
    const a = new Audio(url)
    a.loop = true; a.preload = 'none'
    a.onplay = () => setPlaying(true); a.onpause = () => setPlaying(false)
    audio.current = a
    const onOpen = () => { if (auto) a.play().catch(() => {}) }
    window.addEventListener('lk-open', onOpen)
    return () => { window.removeEventListener('lk-open', onOpen); a.pause(); audio.current = null }
  }, [editing, url, auto])
  if (editing) {
    return (
      <div className="px-5 py-3 text-center text-xs text-[var(--muted)]">
        <Music className="mr-1 inline h-3.5 w-3.5" />{url ? `Musik latar: ${s(p.title) || 'aktif'}` : 'Musik latar belum diisi (isi link audio di panel kanan)'} — tombol putar melayang tampil di halaman terbit.
      </div>
    )
  }
  if (!url || typeof document === 'undefined') return null
  return createPortal(
    <div data-lk-root className={`fixed bottom-5 z-[90] ${s(p.position) === 'left' ? 'left-5' : 'right-5'}`} style={{ ...themeStyle(ctx.content), background: 'transparent' }}>
      <button type="button" aria-label={playing ? 'Jeda musik' : 'Putar musik'} title={s(p.title) || 'Musik latar'}
        onClick={() => { const a = audio.current; if (!a) return; a.paused ? a.play().catch(() => {}) : a.pause() }}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--p)] text-[var(--on-p)] shadow-xl ring-2 ring-white/60 transition hover:scale-105">
        {playing ? <Pause className="h-5 w-5" /> : <Music className="h-5 w-5" />}
      </button>
    </div>,
    document.body,
  )
}

function CopyButton({ text, label = 'Salin' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false)
  async function copy() {
    try { await navigator.clipboard.writeText(text) } catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove()
    }
    setOk(true); setTimeout(() => setOk(false), 1600)
  }
  return (
    <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-[var(--btn-r)] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">
      {ok ? <Check className="h-3.5 w-3.5 text-[var(--p)]" /> : <Copy className="h-3.5 w-3.5" />}{ok ? 'Tersalin' : label}
    </button>
  )
}

function GiftBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const accounts = items(p.accounts)
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className="mx-auto grid max-w-3xl gap-4 text-left @xl:grid-cols-2">
        {accounts.map((a, i) => (
          <div key={i} className="rounded-[var(--r2)] lk-card p-5">
            <T ctx={ctx} b={b} path={`accounts.${i}.bank`} as="div" className="text-xs font-bold uppercase tracking-wider text-[var(--p)]" />
            <T ctx={ctx} b={b} path={`accounts.${i}.number`} as="div" className="mt-2 text-xl font-extrabold tracking-wide [font-family:var(--font-h)]" />
            <T ctx={ctx} b={b} path={`accounts.${i}.holder`} as="div" className="mt-0.5 text-sm text-[var(--muted)]" />
            {a.number && <div className="mt-3"><CopyButton text={a.number.replace(/\s/g, '')} label="Salin nomor" /></div>}
          </div>
        ))}
        {s(p.qris) && (
          <div className="rounded-[var(--r2)] lk-card p-5 text-center @xl:col-span-2">
            <img src={s(p.qris)} alt="QR pembayaran" className="mx-auto max-h-64 w-auto rounded-[var(--r)]" loading="lazy" />
          </div>
        )}
        {(s(p.address) || ctx.onEdit) && (
          <div className="rounded-[var(--r2)] lk-card p-5 @xl:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--p)]">{s(p.addressLabel) || 'Alamat'}</p>
            <T ctx={ctx} b={b} path="address" as="p" multiline className="mt-2 block whitespace-pre-line text-sm" />
            {s(p.address) && <div className="mt-3"><CopyButton text={s(p.address)} label="Salin alamat" /></div>}
          </div>
        )}
      </div>
    </Section>
  )
}

const dtParts = (v: string) => {
  const m = v.trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/)
  return m ? { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5] } : null
}
const pad2 = (n: number) => String(n).padStart(2, '0')
const calStamp = (y: number, mo: number, d: number, h: number, mi: number) => `${y}${pad2(mo)}${pad2(d)}T${pad2(h)}${pad2(mi)}00`

function eventTimes(it: Item) {
  const st = dtParts(it.date ?? '')
  if (!st) return null
  const em = (it.endTime ?? '').match(/^(\d{1,2})[:.](\d{2})/)
  let end = { ...st, h: em ? +em[1] : st.h + 2, mi: em ? +em[2] : st.mi }
  if (end.h > 23) end = { ...end, h: 23, mi: 59 }
  if (end.h * 60 + end.mi <= st.h * 60 + st.mi) end = { ...end, h: Math.min(23, st.h + 2) }
  return { st, end, startStamp: calStamp(st.y, st.mo, st.d, st.h, st.mi), endStamp: calStamp(end.y, end.mo, end.d, end.h, end.mi) }
}

function eventLinks(it: Item, pageTitle: string) {
  const t = eventTimes(it)
  const where = [it.place, it.address].filter(Boolean).join(', ')
  const title = `${it.name || 'Acara'}${pageTitle ? ` — ${pageTitle}` : ''}`
  const google = t ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${t.startStamp}/${t.endStamp}&location=${encodeURIComponent(where)}&ctz=Asia/Jakarta` : ''
  const ics = t ? 'data:text/calendar;charset=utf-8,' + encodeURIComponent([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lamankit//ID', 'BEGIN:VEVENT',
    `UID:${t.startStamp}-${Math.random().toString(36).slice(2, 8)}@lamankit`, `DTSTAMP:${calStamp(2026, 1, 1, 0, 0)}Z`,
    `DTSTART;TZID=Asia/Jakarta:${t.startStamp}`, `DTEND;TZID=Asia/Jakarta:${t.endStamp}`,
    `SUMMARY:${title.replace(/[,;]/g, ' ')}`, `LOCATION:${where.replace(/[,;]/g, ' ')}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')) : ''
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.map || where)}`
  return { google, ics, map, t }
}

function EventInfoBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const list = items(p.items)
  const cards = s(p.layout) !== 'list'
  const cols = cards ? { 1: '', 2: '@xl:grid-cols-2', 3: '@xl:grid-cols-2 @4xl:grid-cols-3' }[Math.min(Math.max(list.length, 1), 3) as 1 | 2 | 3] : ''
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className={`mx-auto grid max-w-5xl gap-5 ${cards ? '' : 'max-w-3xl'} ${cols}`}>
        {list.map((it, i) => {
          const L = eventLinks(it, ctx.content.seo.title)
          const date = L.t ? new Date(Date.UTC(L.t.st.y, L.t.st.mo - 1, L.t.st.d)).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''
          const time = L.t ? `${pad2(L.t.st.h)}.${pad2(L.t.st.mi)} – ${pad2(L.t.end.h)}.${pad2(L.t.end.mi)} WIB` : ''
          return (
            <div key={i} className={`rounded-[var(--r2)] lk-card p-6 text-center ${cards ? '' : '@xl:flex @xl:items-center @xl:gap-8 @xl:text-left'}`}>
              <div className={cards ? '' : '@xl:w-1/3'}>
                <T ctx={ctx} b={b} path={`items.${i}.name`} as="h3" className="lk-h3 block" />
                <p className="mt-3 font-semibold text-[var(--p)]">{date || (ctx.onEdit ? 'Isi tanggal di panel kanan' : '')}</p>
                {time && <p className="text-sm text-[var(--muted)]">{time}</p>}
              </div>
              <div className={cards ? 'mt-4' : '@xl:flex-1'}>
                <T ctx={ctx} b={b} path={`items.${i}.place`} as="div" className="font-bold" />
                <T ctx={ctx} b={b} path={`items.${i}.address`} as="p" multiline className="mt-1 block whitespace-pre-line text-sm text-[var(--muted)]" />
                <div className={`mt-4 flex flex-wrap gap-2 ${cards ? 'justify-center' : ''}`}>
                  {s(p.showMap) !== 'no' && <a href={L.map} target="_blank" rel="noreferrer" className={btnClass(ctx, 'secondary')}><MapPin className="h-4 w-4" />Lihat Peta</a>}
                  {s(p.showCalendar) !== 'no' && L.google && (
                    <a href={L.google} target="_blank" rel="noreferrer" className={btnClass(ctx, 'primary')}><CalendarPlus className="h-4 w-4" />Tambah ke Kalender</a>
                  )}
                </div>
                {s(p.showCalendar) !== 'no' && L.ics && <a href={L.ics} download={`${(it.name || 'acara').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`} className="mt-2 inline-block text-xs text-[var(--muted)] underline">Unduh file kalender (.ics)</a>}
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

const SAMPLE_WISHES: Wish[] = [
  { id: 's1', name: 'Budi Santoso', message: 'Selamat menempuh hidup baru, semoga sakinah mawaddah warahmah. 🤍', created_at: '' },
  { id: 's2', name: 'Siti Aminah', message: 'Barakallahu lakuma wa baraka alaikuma. Bahagia selalu!', created_at: '' },
]

function WishesBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const editing = !!ctx.onEdit || ctx.preview
  const [local, setLocal] = useState<Wish[]>([])
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')
  const base = editing || !ctx.wishes ? SAMPLE_WISHES : ctx.wishes.list
  const list = [...local, ...base].slice(0, Number(s(p.limit)) || 20)
  const input = 'w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--p)]'
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const n = name.trim(), m = msg.trim()
    if (!n || !m) return
    if (new FormData(e.currentTarget).get('website')) return // honeypot anti-spam
    setState('sending'); setErr('')
    try {
      if (!editing) await ctx.wishes?.submit(n, m)
      setLocal((l) => [{ id: `l${Date.now()}`, name: n, message: m, created_at: new Date().toISOString() }, ...l])
      setName(''); setMsg(''); setState('done')
    } catch (x) { setErr((x as Error).message); setState('error') }
  }
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className="mx-auto max-w-2xl space-y-6 text-left">
        {s(p.showForm) !== 'no' && (
          <form onSubmit={submit} className="space-y-3 rounded-[var(--r2)] lk-card p-5">
            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nama Anda" className={input} required />
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={400} rows={3} placeholder="Tulis ucapan & doa…" className={input} required />
            {state === 'error' && <p className="text-sm text-red-500">{err}</p>}
            {state === 'done' && <p className="text-sm text-[var(--p)]">{s(p.success)}</p>}
            <button disabled={state === 'sending'} className={`${btnClass(ctx, 'primary', true)} disabled:opacity-60`}><Send className="h-4 w-4" />{state === 'sending' ? 'Mengirim…' : s(p.button) || 'Kirim'}</button>
          </form>
        )}
        <div className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
          {list.map((w) => (
            <div key={w.id} className="rounded-[var(--r)] lk-card p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--p)] text-xs font-bold text-[var(--on-p)]">{(w.name || '?')[0].toUpperCase()}</span>
                <span className="text-sm font-semibold">{w.name}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-[var(--muted)]">{w.message}</p>
            </div>
          ))}
          {list.length === 0 && <p className="text-center text-sm text-[var(--muted)]">Jadilah yang pertama memberi ucapan.</p>}
        </div>
      </div>
    </Section>
  )
}

// ---------- tabel perbandingan, tab, sebelum–sesudah ----------
function CompareCell({ v }: { v: string }) {
  const t = v.trim().toLowerCase()
  if (['ya', 'yes', 'ada', '✓', 'v'].includes(t)) return <Check className="mx-auto h-5 w-5 text-[var(--p)]" aria-label="ya" />
  if (['tidak', 'no', 'tidak ada', '✗', 'x', '-'].includes(t)) return <X className="mx-auto h-5 w-5 opacity-35" aria-label="tidak" />
  return <span>{v}</span>
}

function CompareBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const cols = [s(p.col1), s(p.col2), s(p.col3)].map((c, i) => ({ c, i })).filter((x) => x.c || x.i < 2)
  const hl = Number(s(p.highlight) || '1') - 1
  const rows = items(p.items)
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className="mx-auto max-w-3xl overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-xs @md:text-sm">
          <thead>
            <tr>
              <th className="p-2 @md:p-3" />
              {cols.map(({ i }) => (
                <th key={i} className={`px-1.5 py-2 text-center text-xs font-bold leading-tight @md:p-3 @md:text-base ${i === hl ? 'rounded-t-[var(--r)] bg-[var(--p)] text-[var(--on-p)]' : ''}`}>
                  <T ctx={ctx} b={b} path={`col${i + 1}`} as="span" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri}>
                <td className="border-t border-[var(--border)] p-2 font-medium @md:p-3"><T ctx={ctx} b={b} path={`items.${ri}.label`} as="span" /></td>
                {cols.map(({ i }) => (
                  <td key={i} className={`border-t border-[var(--border)] px-1.5 py-2 text-center @md:p-3 ${i === hl ? 'bg-[color-mix(in_srgb,var(--p)_8%,transparent)] font-semibold' : 'text-[var(--muted)]'} ${i === hl && ri === rows.length - 1 ? 'rounded-b-[var(--r)]' : ''}`}>
                    {ctx.onEdit ? <T ctx={ctx} b={b} path={`items.${ri}.v${i + 1}`} as="span" /> : <CompareCell v={s(r[`v${i + 1}`])} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {s(p.note) && <p className="mt-3 text-center text-xs text-[var(--muted)]"><T ctx={ctx} b={b} path="note" as="span" /></p>}
      </div>
    </Section>
  )
}

function TabsBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const list = items(p.items)
  const [cur, setCur] = useState(0)
  const i = Math.min(cur, Math.max(list.length - 1, 0))
  const it = list[i]
  const underline = s(p.tabStyle) === 'underline'
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div role="tablist" className={`mb-8 flex gap-2 overflow-x-auto [justify-content:var(--align)] ${underline ? 'border-b border-[var(--border)]' : ''}`}>
        {list.map((t, k) => (
          <button key={k} type="button" role="tab" aria-selected={k === i} onClick={() => setCur(k)}
            className={underline
              ? `-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${k === i ? 'border-[var(--p)] text-[var(--fg)]' : 'border-transparent text-[var(--muted)]'}`
              : `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${k === i ? 'bg-[var(--p)] text-[var(--on-p)]' : 'bg-[var(--card)] text-[var(--muted)]'}`}>
            {s(t.label) || `Tab ${k + 1}`}
          </button>
        ))}
      </div>
      {it && (
        <div role="tabpanel" className={`grid items-center gap-8 ${s(it.image) ? '@3xl:grid-cols-2' : 'mx-auto max-w-2xl'}`}>
          <div>
            <T ctx={ctx} b={b} path={`items.${i}.title`} as="h3" className="lk-h3 block" />
            <T ctx={ctx} b={b} path={`items.${i}.text`} as="p" multiline className="mt-3 block whitespace-pre-line text-[var(--muted)]" />
            {s(it.cta) && <div className="mt-6"><Btn link={s(it.link)} ctx={ctx}>{s(it.cta)}</Btn></div>}
          </div>
          {s(it.image) && <Img src={s(it.image)} alt={s(it.title) || s(it.label)} className="aspect-[4/3] w-full rounded-[var(--r2)]" />}
        </div>
      )}
    </Section>
  )
}

function BeforeAfterBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const [pos, setPos] = useState(50)
  const ratio = (s(p.ratio) || '4/3').replace('/', ' / ')
  const before = s(p.before), after = s(p.after)
  const ph = (label: string) => <div className="flex h-full w-full items-center justify-center bg-[var(--card)] text-sm text-[var(--muted)]">{label}: pilih foto di panel kanan</div>
  return (
    <Section id={anchor}>
      <Heading ctx={ctx} b={b} />
      <div className="relative mx-auto max-w-3xl select-none overflow-hidden rounded-[var(--r2)]" style={{ aspectRatio: ratio }}>
        <div className="absolute inset-0">{after ? <Img src={after} alt={s(p.afterLabel) || 'Sesudah'} className="h-full w-full" /> : ph('Sesudah')}</div>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>{before ? <Img src={before} alt={s(p.beforeLabel) || 'Sebelum'} className="h-full w-full" /> : ph('Sebelum')}</div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,.4)]" style={{ left: `${pos}%` }}>
          <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-neutral-900 shadow-lg">⇆</span>
        </div>
        {s(p.beforeLabel) && <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">{s(p.beforeLabel)}</span>}
        {s(p.afterLabel) && <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">{s(p.afterLabel)}</span>}
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Geser untuk membandingkan sebelum dan sesudah"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
      </div>
      {s(p.caption) && <p className="mt-3 text-center text-sm text-[var(--muted)]"><T ctx={ctx} b={b} path="caption" as="span" /></p>}
    </Section>
  )
}

function renderBlock(b: Block, ctx: Ctx, anchor?: string) {
  const p = b.props
  switch (b.type) {
    case 'compare': return <CompareBlock b={b} ctx={ctx} anchor={anchor} />
    case 'tabs': return <TabsBlock b={b} ctx={ctx} anchor={anchor} />
    case 'beforeafter': return <BeforeAfterBlock b={b} ctx={ctx} anchor={anchor} />
    case 'navbar':
      return <Navbar b={b} ctx={ctx} />
    case 'hero':
      return <HeroBlock b={b} ctx={ctx} anchor={anchor} />
    case 'features': {
      const cols = { '2': '@xl:grid-cols-2', '3': '@xl:grid-cols-2 @4xl:grid-cols-3', '4': '@xl:grid-cols-2 @4xl:grid-cols-4' }[s(p.columns)] ?? '@xl:grid-cols-2 @4xl:grid-cols-3'
      const center = s(p.align) === 'center'
      const iconStyle = s(p.iconStyle) || 'soft'
      const iconCls = { soft: 'bg-[color-mix(in_srgb,var(--p)_12%,transparent)] text-[var(--p)]', solid: 'bg-[var(--p)] text-[var(--on-p)]', plain: 'text-[var(--p)]' }[iconStyle] ?? ''
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`grid gap-5 ${mobileCols(p)} ${cols}`}>
            {items(p.items).map((it, i) => {
              const Icon = ICONS[it.icon] ?? Star
              return (
                <div key={i} className={`rounded-[var(--r)] lk-card p-6 ${center ? 'text-center' : ''}`}>
                  {iconStyle !== 'none' && <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-[var(--r)] ${iconCls} ${center ? 'mx-auto' : ''}`}><Icon className="h-5 w-5" /></div>}
                  <T ctx={ctx} b={b} path={`items.${i}.title`} as="h3" className="block text-lg font-bold" />
                  <T ctx={ctx} b={b} path={`items.${i}.text`} as="p" multiline className="mt-2 block whitespace-pre-line text-sm text-[var(--muted)]" />
                </div>
              )
            })}
          </div>
        </Section>
      )
    }
    case 'about': {
      const rev = s(p.reverse) === 'yes'
      const stacked = s(p.layout) === 'stacked'
      const ratio = (s(p.imageRatio) || '4/3').replace('/', ' / ')
      const frame = { rounded: 'rounded-[var(--r2)]', circle: 'rounded-full', shadow: 'rounded-[var(--r2)] shadow-2xl', border: 'rounded-[var(--r2)] ring-1 ring-[var(--border)]' }[s(p.imageStyle) || 'rounded'] ?? 'rounded-[var(--r2)]'
      const bullets = s(p.bullets).split('\n').map((x) => x.trim()).filter(Boolean)
      return (
        <Section id={anchor}>
          <div className={stacked ? 'mx-auto max-w-3xl space-y-10 text-center' : `grid gap-10 @3xl:grid-cols-2 ${s(p.valign) === 'top' ? 'items-start' : 'items-center'}`}>
            <Img src={s(p.image)} alt={s(p.title)} style={{ aspectRatio: ratio }} className={`w-full ${frame} ${rev && !stacked ? '@3xl:order-2' : ''} ${stacked ? 'mx-auto' : ''}`} />
            <div className={stacked ? 'text-left' : ''}>
              {s(p.eyebrow) && <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--p)]">{s(p.eyebrow)}</p>}
              <T ctx={ctx} b={b} path="title" as="h2" className="lk-h2 block" />
              <T ctx={ctx} b={b} path="text" as="p" multiline className="mt-4 block whitespace-pre-line leading-relaxed text-[var(--muted)]" />
              {bullets.length > 0 && (
                <ul className="mt-5 space-y-2">
                  {bullets.map((x, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[var(--p)]" />{x}</li>)}
                </ul>
              )}
              {s(p.cta) && <div className="mt-7"><Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn></div>}
            </div>
          </div>
        </Section>
      )
    }
    case 'stats': {
      const look = s(p.look) || 'band'
      const n = items(p.items).length
      const num = Number(s(p.columns)) || Math.min(Math.max(n, 2), 4)
      const grid = { 2: 'grid-cols-2', 3: 'grid-cols-2 @3xl:grid-cols-3', 4: 'grid-cols-2 @3xl:grid-cols-4' }[Math.min(Math.max(num, 2), 4) as 2 | 3 | 4]
      const vs = { md: 'text-3xl @3xl:text-4xl', lg: 'text-4xl @3xl:text-5xl', xl: 'text-5xl @3xl:text-7xl' }[s(p.valueSize) || 'md'] ?? 'text-3xl @3xl:text-4xl'
      const body = (
        <>
          <Heading ctx={ctx} b={b} />
          <div className={`mx-auto grid max-w-5xl gap-8 text-center ${grid}`}>
            {items(p.items).map((_, i) => (
              <div key={i} className={look === 'cards' ? 'rounded-[var(--r)] lk-card p-6' : ''}>
                {ctx.preview || s(p.countUp) === 'no'
                  ? <T ctx={ctx} b={b} path={`items.${i}.value`} as="div" className={`${vs} font-extrabold text-[var(--p)] [font-family:var(--font-h)]`} />
                  : <CountUp value={s(items(p.items)[i]?.value)} className={`${vs} font-extrabold text-[var(--p)] [font-family:var(--font-h)]`} />}
                <T ctx={ctx} b={b} path={`items.${i}.label`} as="div" className="mt-1 text-sm text-[var(--muted)]" />
              </div>
            ))}
          </div>
        </>
      )
      if (look === 'band') return <section id={anchor} className="border-y border-[var(--border)] bg-[var(--card)] px-5 py-12"><div className="mx-auto max-w-5xl">{body}</div></section>
      return <Section id={anchor}>{body}</Section>
    }
    case 'products':
      return <ProductsBlock b={b} ctx={ctx} anchor={anchor} />
    case 'collection':
      return <CollectionBlock b={b} ctx={ctx} anchor={anchor} />
    case 'slider':
      return <SliderBlock b={b} ctx={ctx} anchor={anchor} />
    case 'gallery': {
      const cols = { '2': '@xl:grid-cols-2', '3': '@xl:grid-cols-2 @4xl:grid-cols-3', '4': '@xl:grid-cols-3 @4xl:grid-cols-4' }[s(p.columns)] ?? '@xl:grid-cols-3'
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`grid ${mobileCols(p, '2')} ${{ sm: 'gap-1.5', lg: 'gap-6' }[s(p.gap)] ?? 'gap-3'} ${cols}`}>
            {items(p.items).map((it, i) => (
              <figure key={i} className="group relative overflow-hidden rounded-[var(--r)]">
                <Img src={it.image} alt={it.caption} style={{ aspectRatio: (s(p.ratio) || '4/3').replace('/', ' / ') }} className={`w-full transition duration-500 ${s(p.zoom) === 'no' ? '' : 'group-hover:scale-105'}`} />
                {it.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-3 pt-10 text-xs font-semibold text-white @md:text-sm">{it.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </Section>
      )
    }
    case 'video': {
      const src = videoSrc(s(p.url), s(p.autoplay) === 'yes')
      const maxW = { narrow: 'max-w-2xl', normal: 'max-w-3xl', wide: 'max-w-4xl', full: 'max-w-6xl' }[s(p.width) || 'wide'] ?? 'max-w-4xl'
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`mx-auto ${maxW}`}>
            <div className="overflow-hidden rounded-[var(--r2)] bg-black shadow-xl" style={{ aspectRatio: (s(p.ratio) || '16/9').replace('/', ' / ') }}>
              {src && !ctx.preview ? (
                <iframe className="h-full w-full" src={src} title={s(p.title)} allow="autoplay; accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--p)] to-[var(--p2)] text-white">
                  <Play className="h-14 w-14 fill-current" />
                  <span className="text-xs opacity-90">{src ? 'Video tampil di halaman terbit' : 'Tempel link YouTube atau Vimeo di panel kanan'}</span>
                </div>
              )}
            </div>
            {s(p.caption) && <p className="mt-3 text-center text-sm text-[var(--muted)]">{s(p.caption)}</p>}
          </div>
        </Section>
      )
    }
    case 'countdown':
      return <Countdown b={b} ctx={ctx} />
    case 'contact': {
      const layout = s(p.layout) || 'side'
      const showMap = s(p.showMap) !== 'no'
      const mh = { sm: 'min-h-[200px]', md: 'min-h-[260px]', lg: 'min-h-[400px]' }[s(p.mapHeight) || 'md'] ?? 'min-h-[260px]'
      const info = (
        <div className="space-y-5 rounded-[var(--r2)] lk-card p-6 text-sm">
          {(s(p.address) || ctx.onEdit) && <div className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-[var(--p)]" /><T ctx={ctx} b={b} path="address" as="p" multiline className="flex-1 whitespace-pre-line" /></div>}
          {s(p.phone) && <div className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-[var(--p)]" /><a href={`tel:${s(p.phone).replace(/[^\d+]/g, '')}`}>{fmtPhone(s(p.phone))}</a></div>}
          {s(p.email) && <div className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-[var(--p)]" /><a href={`mailto:${s(p.email)}`}>{s(p.email)}</a></div>}
          {(s(p.hours) || ctx.onEdit) && <div className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-[var(--p)]" /><T ctx={ctx} b={b} path="hours" as="p" multiline className="flex-1 whitespace-pre-line" /></div>}
          {s(p.cta) && <div className="pt-1"><Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn></div>}
        </div>
      )
      const map = showMap && (
        <div className={`${mh} overflow-hidden rounded-[var(--r2)] border border-[var(--border)]`}>
          {s(p.map) && !ctx.preview ? (
            <iframe title="Peta" className={`h-full ${mh} w-full`} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(s(p.map))}&output=embed`} />
          ) : (
            <div className={`flex h-full ${mh} flex-col items-center justify-center gap-2 bg-[var(--card)] text-[var(--muted)]`}>
              <MapPin className="h-10 w-10 text-[var(--p)]" /><span className="text-xs">Peta: {s(p.map) || '—'}</span>
            </div>
          )}
        </div>
      )
      const grid = !showMap || layout === 'stacked' ? 'grid gap-6 text-left' : 'grid gap-6 text-left @3xl:grid-cols-[1fr_1.4fr]'
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={grid}>
            {layout === 'side-rev' && map}{info}{layout !== 'side-rev' && map}
          </div>
        </Section>
      )
    }
    case 'pricing':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="mx-auto grid max-w-5xl justify-center gap-6 text-left @3xl:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
            {items(p.items).map((it, i) => {
              const hl = it.highlight === 'yes'
              return (
                <div key={i} className={`relative flex flex-col rounded-[var(--r2)] border bg-[var(--card)] p-7 ${hl ? 'border-[var(--p)] shadow-xl ring-1 ring-[var(--p)]' : 'border-[var(--border)]'}`}>
                  {hl && <span className="absolute -top-3 left-7 rounded-full bg-[var(--p)] px-3 py-1 text-xs font-bold text-[var(--on-p)]">{s(p.badge) || 'Populer'}</span>}
                  <T ctx={ctx} b={b} path={`items.${i}.name`} as="h3" className="block font-bold" />
                  <div className="mt-3"><T ctx={ctx} b={b} path={`items.${i}.price`} className="text-4xl font-extrabold [font-family:var(--font-h)]" /><span className="text-[var(--muted)]">{it.period}</span></div>
                  <ul className="my-6 flex-1 space-y-2 text-sm">
                    {(it.features || '').split('\n').filter(Boolean).map((f, j) => (
                      <li key={j} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-[var(--p)]" />{f}</li>
                    ))}
                  </ul>
                  {it.cta && <Btn link={it.link} ctx={ctx} variant={hl ? 'solid' : 'outline'}>{it.cta}</Btn>}
                </div>
              )
            })}
          </div>
          {s(p.note) && <p className="mt-6 text-center text-xs text-[var(--muted)]">{s(p.note)}</p>}
        </Section>
      )
    case 'testimonials':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`grid gap-5 text-left ${mobileCols(p)} ${{ '1': 'mx-auto max-w-2xl', '2': '@3xl:grid-cols-2' }[s(p.columns)] ?? '@3xl:grid-cols-3'}`}>
            {items(p.items).map((it, i) => (
              <figure key={i} className="rounded-[var(--r)] lk-card p-6">
                {s(p.stars) !== 'no' && <div className="mb-3 flex gap-0.5 text-amber-400">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-4 w-4 fill-current" />)}</div>}
                <blockquote className="whitespace-pre-line text-sm leading-relaxed">“<T ctx={ctx} b={b} path={`items.${i}.quote`} multiline />”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  {it.avatar ? <img src={it.avatar} alt={it.name} className="h-10 w-10 rounded-full object-cover" />
                    : <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--p)] text-sm font-bold text-[var(--on-p)]">{(it.name || '?')[0]}</div>}
                  <div>
                    <T ctx={ctx} b={b} path={`items.${i}.name`} as="div" className="text-sm font-semibold" />
                    <T ctx={ctx} b={b} path={`items.${i}.role`} as="div" className="text-xs text-[var(--muted)]" />
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )
    case 'table':
      return <TableBlock b={b} ctx={ctx} anchor={anchor} />
    case 'downloads':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="mx-auto grid max-w-3xl gap-3">
            {items(p.items).map((it, i) => (
              <div key={i} className="flex items-center gap-4 rounded-[var(--r)] lk-card p-4">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--r)] bg-[var(--p)]/10 text-[var(--p)]"><FileText className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <T ctx={ctx} b={b} path={`items.${i}.title`} as="div" className="font-semibold" />
                  {it.desc && <T ctx={ctx} b={b} path={`items.${i}.desc`} as="div" className="text-xs text-[var(--muted)]" />}
                </div>
                {it.link ? <a {...linkProps(it.link, ctx, `Unduh: ${it.title}`)} download className={`${btnClass(ctx, 'secondary')} shrink-0`}><Download className="h-4 w-4" /><span className="hidden @md:inline">{s(p.button) || 'Unduh'}</span></a>
                  : ctx.onEdit && <span className="shrink-0 text-xs text-[var(--muted)]">Isi link berkas</span>}
              </div>
            ))}
          </div>
        </Section>
      )
    case 'locations':
      return <LocationsBlock b={b} ctx={ctx} anchor={anchor} />
    case 'calculator':
      return <CalculatorBlock b={b} ctx={ctx} anchor={anchor} />
    case 'share':
      return <ShareBlock b={b} ctx={ctx} anchor={anchor} />
    case 'quiz':
      return <QuizBlock b={b} ctx={ctx} anchor={anchor} />
    case 'schedule':
      return <ScheduleBlock b={b} ctx={ctx} anchor={anchor} />
    case 'faq':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`mx-auto text-left ${s(p.layout) === 'two' ? 'max-w-6xl @3xl:grid @3xl:grid-cols-2 @3xl:gap-x-10' : 'max-w-3xl'} ${s(p.layout) === 'cards' ? 'space-y-3' : ''}`}>
            {items(p.items).map((_, i) => <FaqItem key={i} ctx={ctx} b={b} i={i} card={s(p.layout) === 'cards'} first={i === 0 && s(p.openFirst) === 'yes'} />)}
          </div>
        </Section>
      )
    case 'cta': {
      const tone = s(p.tone) || 'primary'
      const left = s(p.align) === 'left'
      const box = {
        primary: 'bg-[var(--p)] text-[var(--on-p)]', dark: 'bg-neutral-900 text-white',
        soft: 'bg-[color-mix(in_srgb,var(--p)_10%,var(--bg))] text-[var(--fg)]', outline: 'border-2 border-[var(--p)] text-[var(--fg)]',
      }[tone] ?? 'bg-[var(--p)] text-[var(--on-p)]'
      const onColor = tone === 'primary' || tone === 'dark'
      return (
        <section id={anchor} className="px-5 py-[var(--py)]">
          <div className={`mx-auto max-w-5xl rounded-[var(--r2)] px-8 ${s(p.size) === 'lg' ? 'py-24' : 'py-14'} ${left ? 'text-left' : 'text-center'} ${box}`}>
            <T ctx={ctx} b={b} path="title" as="h2" className="lk-h2 block" />
            <T ctx={ctx} b={b} path="text" as="p" multiline className={`mt-3 block max-w-xl whitespace-pre-line opacity-90 ${left ? '' : 'mx-auto'}`} />
            {(s(p.cta) || s(p.cta2)) && (
              <div className={`mt-8 flex flex-wrap gap-3 ${left ? '' : 'justify-center'}`}>
                {s(p.cta) && <Btn link={s(p.link)} ctx={ctx} variant={onColor ? 'light' : 'solid'}>{s(p.cta)}</Btn>}
                {s(p.cta2) && <Btn link={s(p.link2)} ctx={ctx} variant="outline">{s(p.cta2)}</Btn>}
              </div>
            )}
          </div>
        </section>
      )
    }
    case 'form': {
      const split = s(p.layout) === 'split'
      if (split) return (
        <Section id={anchor}>
          <div className="mx-auto grid max-w-5xl items-center gap-8 @3xl:grid-cols-2">
            <Img src={s(p.image)} alt={s(p.title)} className="aspect-[4/3] w-full rounded-[var(--r2)] @3xl:aspect-auto @3xl:min-h-[26rem] @3xl:h-full" />
            <div><Heading ctx={ctx} b={b} sub="text" /><LeadForm p={p} ctx={ctx} /></div>
          </div>
        </Section>
      )
      return (
        <Section id={anchor}>
          <div className="mx-auto max-w-xl">
            <Heading ctx={ctx} b={b} sub="text" />
            <LeadForm p={p} ctx={ctx} />
          </div>
        </Section>
      )
    }
    case 'text': {
      const al = { left: 'text-left', center: 'text-center', right: 'text-right' }[s(p.align) || 'left'] ?? 'text-left'
      const mx = { left: '', center: 'mx-auto', right: 'ml-auto' }[s(p.align) || 'left'] ?? ''
      const w = { narrow: 'max-w-xl', normal: 'max-w-3xl', wide: 'max-w-5xl' }[s(p.width) || 'normal'] ?? 'max-w-3xl'
      const sz = { sm: 'text-sm', md: 'text-base', lg: 'text-lg' }[s(p.size) || 'md'] ?? 'text-base'
      const two = s(p.columns) === '2'
      const just = { left: '', center: 'justify-center', right: 'justify-end' }[s(p.align) || 'left'] ?? ''
      return (
        <Section id={anchor}>
          <div className={`${w} ${mx} ${al}`}>
            {s(p.eyebrow) && <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--p)]">{s(p.eyebrow)}</p>}
            <T ctx={ctx} b={b} path="title" as="h2" className="lk-h2 mb-5 block" />
            {s(p.body) && <div className={`${sz} text-[var(--muted)] ${two ? '@3xl:columns-2 @3xl:gap-10 [&>*]:break-inside-avoid' : ''}`}><Markdown text={s(p.body)} /></div>}
            {(s(p.cta) || s(p.cta2)) && (
              <div className={`mt-7 flex flex-wrap gap-3 ${just}`}>
                {s(p.cta) && <Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn>}
                {s(p.cta2) && <Btn link={s(p.cta2Link)} ctx={ctx} variant="outline">{s(p.cta2)}</Btn>}
              </div>
            )}
          </div>
        </Section>
      )
    }
    case 'steps': {
      const layout = s(p.layout) || 'horizontal'
      const marker = s(p.marker) || 'number'
      const list = items(p.items)
      const mk = (it: Item, i: number) => {
        if (marker === 'none') return null
        const Icon = ICONS[it.icon] ?? Check
        return (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--p)] text-sm font-extrabold text-[var(--on-p)]">
            {marker === 'icon' ? <Icon className="h-5 w-5" /> : i + 1}
          </div>
        )
      }
      if (layout === 'vertical') return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <ol className="mx-auto max-w-2xl">
            {list.map((it, i) => (
              <li key={i} className="relative flex gap-5 pb-10 last:pb-0">
                {marker !== 'none' && i < list.length - 1 && <span className="absolute bottom-0 left-[1.3rem] top-12 w-px bg-[var(--border)]" />}
                {mk(it, i)}
                <div className="pt-1.5">
                  <T ctx={ctx} b={b} path={`items.${i}.title`} as="h3" className="block text-lg font-bold" />
                  <T ctx={ctx} b={b} path={`items.${i}.text`} as="p" multiline className="mt-1 block whitespace-pre-line text-[var(--muted)]" />
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )
      const cols = { 1: '', 2: '@xl:grid-cols-2', 3: '@xl:grid-cols-3', 4: '@xl:grid-cols-2 @4xl:grid-cols-4' }[Math.min(Math.max(list.length, 1), 4) as 1 | 2 | 3 | 4]
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <ol className={`grid gap-6 ${cols}`}>
            {list.map((it, i) => (
              <li key={i} className={layout === 'cards' ? 'rounded-[var(--r)] lk-card p-6' : 'text-center'}>
                <div className={layout === 'cards' ? 'mb-4' : 'mb-4 flex justify-center'}>{mk(it, i)}</div>
                <T ctx={ctx} b={b} path={`items.${i}.title`} as="h3" className="block text-lg font-bold" />
                <T ctx={ctx} b={b} path={`items.${i}.text`} as="p" multiline className="mt-2 block whitespace-pre-line text-sm text-[var(--muted)]" />
              </li>
            ))}
          </ol>
        </Section>
      )
    }
    case 'logos': {
      const list = items(p.items).filter((l) => l.image || l.name)
      const look = s(p.look) || 'row'
      const h = { sm: 'h-6', md: 'h-9', lg: 'h-12' }[s(p.size) || 'md'] ?? 'h-9'
      const gray = s(p.gray) !== 'no' ? 'grayscale opacity-70 transition hover:grayscale-0 hover:opacity-100' : ''
      const node = (l: Item, i: number) => {
        const inner = l.image ? <img src={l.image} alt={l.name} loading="lazy" className={`${h} w-auto max-w-[10rem] object-contain ${gray}`} /> : <span className={`text-lg font-bold text-[var(--muted)] ${gray}`}>{l.name}</span>
        return l.link ? <a key={i} href={l.link} target="_blank" rel="noreferrer">{inner}</a> : <span key={i}>{inner}</span>
      }
      return (
        <section id={anchor} className="px-5 py-12">
          <div className="mx-auto max-w-[var(--maxw)] text-center">
            {(s(p.title) || ctx.onEdit) && <T ctx={ctx} b={b} path="title" as="p" className="mb-6 block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]" />}
            {look === 'marquee' ? (
              <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
                <div className="lk-marquee flex w-max items-center">
                  {[...list, ...list].map((l, i) => <div key={i} className="px-7">{node(l, i)}</div>)}
                </div>
              </div>
            ) : look === 'grid' ? (
              <div className="grid grid-cols-2 items-center justify-items-center gap-8 @xl:grid-cols-3 @4xl:grid-cols-4">{list.map(node)}</div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">{list.map(node)}</div>
            )}
          </div>
        </section>
      )
    }
    case 'team': {
      const cols = { '2': '@xl:grid-cols-2', '3': '@xl:grid-cols-2 @4xl:grid-cols-3', '4': '@xl:grid-cols-2 @4xl:grid-cols-4' }[s(p.columns)] ?? '@xl:grid-cols-2 @4xl:grid-cols-3'
      const shape = { circle: 'rounded-full', rounded: 'rounded-[var(--r2)]', square: 'rounded-none' }[s(p.photoStyle) || 'circle'] ?? 'rounded-full'
      const card = s(p.look) === 'plain' ? '' : 'rounded-[var(--r2)] lk-card p-6'
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`grid gap-6 ${mobileCols(p)} ${cols}`}>
            {items(p.items).map((it, i) => (
              <div key={i} className={`text-center ${card}`}>
                <Img src={it.image} alt={it.name} className={`mx-auto mb-4 aspect-square w-32 ${shape}`} />
                <T ctx={ctx} b={b} path={`items.${i}.name`} as="h3" className="block text-lg font-bold" />
                <T ctx={ctx} b={b} path={`items.${i}.role`} as="div" className="block text-sm font-medium text-[var(--p)]" />
                <T ctx={ctx} b={b} path={`items.${i}.bio`} as="p" multiline className="mt-2 block whitespace-pre-line text-sm text-[var(--muted)]" />
                {it.link && <a {...linkProps(it.link, ctx, `Profil: ${it.name}`)} className="mt-3 inline-block text-sm font-semibold text-[var(--p)] hover:underline">Lihat profil →</a>}
              </div>
            ))}
          </div>
        </Section>
      )
    }
    case 'embed': {
      const h = { sm: 300, md: 500, lg: 700, xl: 900 }[s(p.height) || 'md'] ?? 500
      const maxW = { narrow: 'max-w-2xl', normal: 'max-w-3xl', wide: 'max-w-5xl', full: 'max-w-full' }[s(p.width) || 'wide'] ?? 'max-w-5xl'
      const isHtml = s(p.mode) === 'html'
      const url = /^https:\/\//i.test(s(p.url)) ? s(p.url) : ''
      const ready = isHtml ? !!s(p.html).trim() : !!url
      const frame = s(p.frame) !== 'no' ? 'rounded-[var(--r2)] border border-[var(--border)]' : ''
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`mx-auto overflow-hidden ${maxW} ${frame}`} style={{ height: h }}>
            {ready && !ctx.preview ? (
              isHtml
                // sandbox tanpa allow-same-origin: kode pelanggan terisolasi dari aplikasi ini
                ? <iframe title={s(p.title) || 'Sematan'} className="h-full w-full bg-white" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" srcDoc={s(p.html)} loading="lazy" />
                : <iframe title={s(p.title) || 'Sematan'} className="h-full w-full bg-white" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" src={url} loading="lazy" referrerPolicy="no-referrer" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 bg-[var(--card)] text-center text-[var(--muted)]">
                <Globe className="h-10 w-10 text-[var(--p)]" />
                <span className="px-6 text-xs">{ready ? 'Sematan tampil di halaman terbit' : isHtml ? 'Tempel kode HTML di panel kanan' : 'Isi URL https di panel kanan (peta, Calendly, Google Form, dll.)'}</span>
              </div>
            )}
          </div>
        </Section>
      )
    }
    case 'spacer': {
      const hh = { xs: '1rem', sm: '2rem', md: '4rem', lg: '6rem', xl: '9rem' }[s(p.height) || 'md'] ?? '4rem'
      const line = s(p.line) || 'none'
      const lw = { narrow: 'max-w-xs', normal: 'max-w-3xl', full: 'max-w-full' }[s(p.lineWidth) || 'normal'] ?? 'max-w-3xl'
      return (
        <div id={anchor} className="flex items-center px-5" style={{ height: hh }} aria-hidden>
          {line === 'dots'
            ? <div className="mx-auto flex gap-2 text-[var(--border)]">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-current" />)}</div>
            : line !== 'none' && <div className={`mx-auto w-full ${lw} border-t ${line === 'dashed' ? 'border-dashed' : ''} border-[var(--border)]`} />}
        </div>
      )
    }
    case 'cover':
      return <CoverBlock b={b} ctx={ctx} />
    case 'music':
      return <MusicBlock b={b} ctx={ctx} />
    case 'gift':
      return <GiftBlock b={b} ctx={ctx} anchor={anchor} />
    case 'eventinfo':
      return <EventInfoBlock b={b} ctx={ctx} anchor={anchor} />
    case 'wishes':
      return <WishesBlock b={b} ctx={ctx} anchor={anchor} />
    case 'footer':
      return <FooterBlock b={b} ctx={ctx} anchor={anchor} />
  }
}

// ---------- tema & gaya ----------
const RADIUS = { none: ['0px', '0px'], sm: ['0.25rem', '0.5rem'], md: ['0.5rem', '0.75rem'], lg: ['0.75rem', '1.125rem'], xl: ['1rem', '1.5rem'] } as const

export function themeStyle(content: PageContent): CSSProperties {
  const t = content.theme
  const dark = t.mode === 'dark'
  const c = resolvePalette(t)
  const r = RADIUS[t.radius] ?? RADIUS.md
  const accent = c.accent || `color-mix(in srgb, ${t.primary} 55%, ${dark ? '#000' : '#fff'})`
  const scale = { sm: 0.88, md: 1, lg: 1.12, xl: 1.25 }[t.scale ?? 'md']
  const sp = { compact: ['3rem', '4rem'], normal: ['4rem', '6rem'], airy: ['5.5rem', '8rem'] }[t.spacing ?? 'normal']
  const card = {
    flat: { bg: c.surface, bw: '0px', sh: 'none', blur: 'none' },
    bordered: { bg: c.surface, bw: '1px', sh: 'none', blur: 'none' },
    shadow: { bg: dark ? c.surface : '#ffffff', bw: '0px', sh: dark ? '0 10px 30px -12px rgba(0,0,0,.6)' : '0 12px 32px -14px rgba(15,23,42,.18), 0 2px 6px -2px rgba(15,23,42,.06)', blur: 'none' },
    glass: { bg: dark ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.6)', bw: '1px', sh: '0 8px 30px -12px rgba(0,0,0,.15)', blur: 'blur(12px)' },
  }[t.card ?? 'bordered']
  const pattern = {
    none: {},
    dots: { backgroundImage: `radial-gradient(${c.border} 1px, transparent 1px)`, backgroundSize: '22px 22px' },
    grid: { backgroundImage: `linear-gradient(to right, ${c.border} 1px, transparent 1px), linear-gradient(to bottom, ${c.border} 1px, transparent 1px)`, backgroundSize: '48px 48px' },
    glow: { backgroundImage: `radial-gradient(ellipse 80% 50% at 50% -10%, color-mix(in srgb, ${t.primary} 18%, transparent), transparent)`, backgroundRepeat: 'no-repeat' },
  }[t.pattern ?? 'none']
  return {
    '--brand': t.primary,
    '--p': t.primary,
    '--on-p': readableOn(t.primary),
    '--accent': accent,
    '--p2': accent,
    '--bg': c.bg, '--fg': c.text, '--muted': c.muted, '--card': c.surface, '--border': c.border,
    '--r': r[0], '--r2': r[1],
    '--btn-r': { square: '0px', rounded: r[0] === '0px' ? '0.375rem' : r[0], pill: '999px' }[t.button?.shape ?? 'rounded'],
    '--card-bg': card.bg, '--card-bw': card.bw, '--card-sh': card.sh, '--card-blur': card.blur,
    '--py': sp[0], '--py-lg': sp[1], '--align': 'center', '--mx': 'auto',
    '--maxw': { narrow: '60rem', normal: '72rem', wide: '84rem', full: '100%' }[t.container ?? 'normal'],
    '--hs': String(scale),
    '--font-h': fontStack(t.headingFont || t.font),
    '--hw': t.headingWeight ?? '800',
    '--ht': { tight: '-0.025em', normal: '0em', wide: '0.02em' }[t.headingTracking ?? 'tight'],
    '--htt': t.headingCase === 'upper' ? 'uppercase' : 'none',
    lineHeight: { tight: '1.45', normal: '1.6', relaxed: '1.8' }[t.lineHeight ?? 'normal'],
    fontFamily: fontStack(t.font),
    backgroundColor: 'var(--bg)',
    color: 'var(--fg)',
    ...pattern,
  } as unknown as CSSProperties
}

const LIGHT_TEXT = { '--fg': '#ffffff', '--muted': 'rgba(255,255,255,.82)', '--card': 'rgba(255,255,255,.1)', '--card-bg': 'rgba(255,255,255,.08)', '--border': 'rgba(255,255,255,.22)' }
const DARK_TEXT = { '--fg': '#0a0a0a', '--muted': 'rgba(10,10,10,.65)', '--card': 'rgba(10,10,10,.05)', '--card-bg': 'rgba(10,10,10,.04)', '--border': 'rgba(10,10,10,.14)' }

function sectionStyle(st: BlockStyle | undefined, content: PageContent): { style: CSSProperties; cls: string } {
  const style: Record<string, string> = {}
  let cls = ''
  const c = resolvePalette(content.theme)
  let tone: 'light' | 'dark' | null = null
  switch (st?.bg) {
    case 'muted':
      Object.assign(style, { '--bg': c.surface, '--card': c.bg, background: c.surface })
      // kartu di bagian berlatar lembut harus kontras dengan latarnya
      if (content.theme.card !== 'glass') style['--card-bg'] = c.bg
      break
    case 'dark':
      Object.assign(style, { '--bg': '#020617', '--card': '#0f172a', '--card-bg': '#0f172a', '--border': '#1e293b', '--muted': '#94a3b8', '--fg': '#f1f5f9', background: '#020617' }); tone = 'light'; break
    case 'primary':
      Object.assign(style, { '--bg': 'var(--brand)', background: 'var(--brand)', '--p': readableOn(content.theme.primary), '--on-p': 'var(--brand)' })
      tone = readableOn(content.theme.primary) === '#ffffff' ? 'light' : 'dark'; break
    case 'custom': {
      const col = st.bgColor || '#f1f5f9'
      Object.assign(style, { '--bg': col, background: col }); tone = luminance(col) < 0.4 ? 'light' : 'dark'; break
    }
    case 'gradient': {
      const a = st.gradFrom || content.theme.primary, b = st.gradTo || c.accent || '#0f172a'
      Object.assign(style, { '--bg': a, background: `linear-gradient(${st.gradAngle || '135'}deg, ${a}, ${b})` })
      tone = (luminance(a) + luminance(b)) / 2 < 0.4 ? 'light' : 'dark'; break
    }
    case 'image': {
      const o = Math.min(90, Math.max(0, Number(st.overlay ?? 55))) / 100
      Object.assign(style, {
        backgroundImage: `linear-gradient(rgba(2,6,23,${o}),rgba(2,6,23,${o})), url("${(st.bgImage ?? '').replace(/"/g, '')}")`,
        backgroundSize: 'cover', backgroundPosition: 'center',
      }); tone = 'light'; break
    }
  }
  if (st?.text === 'light') tone = 'light'
  if (st?.text === 'dark') tone = 'dark'
  if (tone && (st?.bg && st.bg !== 'default' && st.bg !== 'muted' || st?.text && st.text !== 'auto')) {
    Object.assign(style, tone === 'light' ? LIGHT_TEXT : DARK_TEXT, { color: tone === 'light' ? '#ffffff' : '#0a0a0a' })
    if (st?.bg === 'primary') Object.assign(style, { '--muted': tone === 'light' ? 'rgba(255,255,255,.82)' : 'rgba(10,10,10,.7)' })
  }
  if (st?.textColor && /^#[0-9a-f]{3,8}$/i.test(st.textColor)) {
    Object.assign(style, { '--fg': st.textColor, '--muted': `color-mix(in srgb, ${st.textColor} 70%, transparent)`, color: st.textColor })
  }
  if (st?.minH && st.minH !== 'auto') {
    style.minHeight = { sm: '40vh', md: '60vh', lg: '80vh', screen: '100vh' }[st.minH]
    cls += ' flex flex-col justify-center [&>*]:w-full'
  }
  if (st?.parallax === 'yes' && st.bg === 'image') style.backgroundAttachment = 'fixed'
  if (st?.rounded === 'md' || st?.rounded === 'xl') {
    Object.assign(style, { margin: st.rounded === 'xl' ? '1.25rem' : '0.75rem', borderRadius: st.rounded === 'xl' ? '2.5rem' : '1.25rem', overflow: 'hidden' })
  }
  const pad = { none: ['0rem', '0rem'], sm: ['2.5rem', '3.5rem'], md: null, lg: ['6rem', '9rem'], xl: ['8rem', '12rem'] }[st?.padding ?? 'md']
  if (pad) Object.assign(style, { '--py': pad[0], '--py-lg': pad[1] })
  const padM = (({ none: '0rem', sm: '2rem', md: '3.5rem', lg: '5rem' }) as Record<string, string>)[st?.paddingMobile ?? 'auto']
  if (padM) style['--py'] = padM
  if (st?.headingColor && /^#[0-9a-f]{3,8}$/i.test(st.headingColor)) style['--hc'] = st.headingColor
  if (st?.btnColor && /^#[0-9a-f]{3,8}$/i.test(st.btnColor)) Object.assign(style, { '--p': st.btnColor, '--on-p': readableOn(st.btnColor) })
  const ts = (({ sm: 0.85, md: 1, lg: 1.15, xl: 1.3 }) as Record<string, number>)[st?.titleScale ?? 'auto']
  if (ts) style['--hs'] = `calc(${ts} * ${{ sm: 0.88, md: 1, lg: 1.12, xl: 1.25 }[content.theme.scale ?? 'md'] ?? 1})`
  if (st?.width && st.width !== 'auto') style['--maxw'] = { narrow: '48rem', normal: '72rem', wide: '84rem', full: '100%' }[st.width]
  if (st?.align === 'left') Object.assign(style, { '--align': 'left', '--mx': '0' })
  if (st?.divider === 'top' || st?.divider === 'both') cls += ' border-t border-[var(--border)]'
  if (st?.divider === 'bottom' || st?.divider === 'both') cls += ' border-b border-[var(--border)]'
  if (st?.titleScaleMobile && st.titleScaleMobile !== 'auto') cls += ` lk-tsm-${st.titleScaleMobile}`
  if (st?.alignMobile && st.alignMobile !== 'auto') cls += ` lk-am-${st.alignMobile}`
  if (st?.show === 'desktop') cls += ' hidden @3xl:block'
  if (st?.show === 'mobile') cls += ' @3xl:hidden'
  return { style: style as CSSProperties, cls }
}

/** Tanpa animasi masuk untuk bot/alat tangkapan layar (perambanan otomatis), supaya seluruh isi terbaca */
const noAnimEnv = () => typeof navigator !== 'undefined' && (navigator.webdriver || /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|lighthouse|headless/i.test(navigator.userAgent))

/**
 * Angka yang berjalan naik saat terlihat. Teks aslinya ("1.200+", "98%", "Rp500rb") selalu ada di halaman
 * (dibaca mesin pencari & pratinjau tautan); animasi hanya mengganti tampilan sementara.
 */
function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(value)
  useEffect(() => {
    const m = value.match(/\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?/)
    const el = ref.current
    if (!m || !el || noAnimEnv() || typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const raw = m[0]
    const grouped = /^\d{1,3}(?:[.,]\d{3})+$/.test(raw)
    const sep = grouped ? raw.replace(/\d/g, '')[0] : ''
    const dec = !grouped && /[.,]/.test(raw) ? raw.match(/[.,]/)![0] : ''
    const decimals = dec ? raw.split(dec)[1].length : 0
    const target = grouped ? Number(raw.split(sep).join('')) : Number(raw.replace(',', '.'))
    if (!isFinite(target) || target <= 0) return
    const fmt = (n: number) => {
      let t = decimals ? n.toFixed(decimals).replace('.', dec) : String(Math.round(n))
      if (sep) t = t.replace(/\B(?=(\d{3})+(?!\d))/g, sep)
      return value.slice(0, m.index) + t + value.slice((m.index ?? 0) + raw.length)
    }
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now(), dur = 1200
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - k, 3)
        setShown(k < 1 ? fmt(target * eased) : value)
        if (k < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [value])
  return <div ref={ref} className={className} aria-label={value}><span aria-hidden>{shown}</span></div>
}

/** Animasi saat bagian masuk layar */
function Reveal({ anim, children, disabled }: { anim?: BlockStyle['anim']; children: ReactNode; disabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(disabled || !anim || anim === 'none' || noAnimEnv())
  useEffect(() => {
    if (shown || !ref.current) return
    if (typeof IntersectionObserver === 'undefined') { setShown(true); return }
    // bagian yang sudah terlihat/terlewati saat dimuat (mis. buka lewat #anchor) langsung tampil
    const r = ref.current.getBoundingClientRect()
    if (r.top < window.innerHeight * 0.92) { setShown(true); return }
    // threshold 0 + margin: bagian yang sangat tinggi tetap terpicu (rasio 0.12 tak pernah tercapai)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect() } }, { threshold: 0, rootMargin: '0px 0px -8% 0px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [shown])
  if (disabled || !anim || anim === 'none') return <>{children}</>
  return <div ref={ref} className={`lk-anim lk-${anim} ${shown ? 'lk-in' : ''}`}>{children}</div>
}

/** CSS kustom: cegah keluar dari tag <style> & muatan eksternal berbahaya */
export const sanitizeCss = (css: string) =>
  css.slice(0, 20000).replace(/<\/?\s*style/gi, '').replace(/</g, '').replace(/@import[^;]*;?/gi, '').replace(/expression\s*\(/gi, '')

/** Ganti blok yang terhubung ke bagian global dengan isi terbaru */
export function resolveBlocks(blocks: Block[], globals?: Record<string, Block>): Block[] {
  if (!globals) return blocks
  return blocks.map((b) => {
    const g = b.globalId && globals[b.globalId]
    return g ? { ...g, id: b.id, globalId: b.globalId, hidden: b.hidden } : b
  })
}

interface Props {
  content: PageContent
  globals?: Record<string, Block>
  collections?: Record<string, CollectionData>
  onTrack?: (label: string) => void
  preview?: boolean
  showBadge?: boolean
  selectedId?: string | null
  onSelect?: (id: string) => void
  onEdit?: Ctx['onEdit']
  onSubmitLead?: (data: Record<string, string>) => Promise<void>
  onUploadFile?: (file: File) => Promise<string>
  entryHref?: Ctx['entryHref']
  /** Hanya tampilkan blok tertentu (dipakai halaman detail) */
  filter?: (b: Block) => boolean
  /** Konten tambahan yang disisipkan setelah navigasi */
  slot?: ReactNode
  homeHref?: string
  wishes?: WishesApi
  onEvent?: Ctx['onEvent']
  siteBase?: string
  site?: SiteInfo
  homeLink?: string
  /** Varian A/B pengunjung */
  variant?: 'A' | 'B'
  /** Tampilkan widget (WA melayang, bar menempel, keranjang). Bawaan: ya, kecuali halaman detail */
  widgets?: boolean
  /** Tautan "Laporkan halaman" (halaman publik) */
  onReport?: () => void
  /** Editor: toolbar melayang untuk blok terpilih (indeks = posisi di content.blocks) */
  tools?: (b: Block, index: number) => ReactNode
  /** Editor: tombol "+ Tambah bagian" di batas bawah blok; index = posisi sisip */
  inserter?: (index: number) => ReactNode
  /** Editor: lencana kecil di pojok kiri atas blok (mis. jumlah komentar) */
  badge?: (b: Block) => ReactNode
}

// ---------- widget konversi ----------
function WaFloat({ w, ctx }: { w: NonNullable<Widgets['wa']>; ctx: Ctx }) {
  const link = waLink(ctx, w.text || undefined)
  if (!link) return null
  return (
    <a href={ctx.preview ? '#' : link} target="_blank" rel="noreferrer" onClick={(e) => { if (ctx.preview) e.preventDefault(); else ctx.onTrack?.('WA melayang') }}
      className={`pointer-events-auto flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:scale-105 ${w.position === 'left' ? 'mr-auto' : 'ml-auto'}`}
      aria-label="Chat WhatsApp">
      <MessageCircle className="h-5 w-5" />{w.label && <span className="hidden @md:inline">{w.label}</span>}
    </a>
  )
}

function StickyBar({ w, ctx }: { w: NonNullable<Widgets['stickyBar']>; ctx: Ctx }) {
  const [shown, setShown] = useState(!!ctx.onEdit || !w.after || w.after === '0')
  useEffect(() => {
    if (shown) return
    const px = Number(w.after) || 0
    const on = () => { if (window.scrollY > px) setShown(true) }
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [shown, w.after])
  if (!shown || !w.cta) return null
  return (
    <div className={`pointer-events-auto flex items-center gap-3 border-t border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_94%,transparent)] px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,.25)] backdrop-blur ${w.show === 'all' ? '' : '@3xl:hidden'}`}>
      {w.text && <span className="min-w-0 flex-1 truncate text-sm font-semibold">{w.text}</span>}
      <a {...linkProps(w.link || 'wa', ctx, `Bar: ${w.cta}`)} className={`${btnClass(ctx)} ${w.text ? '' : 'w-full'} shrink-0`}>{w.cta}</a>
    </div>
  )
}

function Popup({ w, ctx }: { w: NonNullable<Widgets['popup']>; ctx: Ctx }) {
  const [open, setOpen] = useState(false)
  const key = `lk-popup-${(ctx.content.seo.title + (w.title ?? '')).replace(/\W/g, '').slice(0, 40)}`
  useEffect(() => {
    const nowMs = Date.now()
    const st = parseDate(w.start ?? ''), en = parseDate(w.end ?? '')
    if ((st && st.getTime() > nowMs) || (en && en.getTime() < nowMs)) return
    try {
      const last = Number(localStorage.getItem(key) || sessionStorage.getItem(key) || 0)
      if (w.frequency !== 'always' && last) {
        if (w.frequency === 'day' && nowMs - last < 864e5) return
        if (w.frequency !== 'day' && sessionStorage.getItem(key)) return
      }
    } catch { /* abaikan */ }
    const show = () => {
      setOpen(true)
      try { localStorage.setItem(key, String(Date.now())); sessionStorage.setItem(key, '1') } catch { /* abaikan */ }
    }
    if (w.trigger === 'exit') {
      const onLeave = (e: MouseEvent) => { if (e.clientY <= 0) { show(); document.removeEventListener('mouseout', onLeave) } }
      document.addEventListener('mouseout', onLeave)
      // HP tidak punya "exit intent": tampilkan setelah 25 detik
      const t = window.matchMedia?.('(pointer: coarse)').matches ? setTimeout(show, 25000) : undefined
      return () => { document.removeEventListener('mouseout', onLeave); clearTimeout(t) }
    }
    if (w.trigger === 'scroll') {
      const pct = Math.min(95, Math.max(5, Number(w.scroll) || 50))
      const on = () => {
        const h = document.documentElement.scrollHeight - innerHeight
        if (h > 0 && (scrollY / h) * 100 >= pct) { show(); window.removeEventListener('scroll', on) }
      }
      window.addEventListener('scroll', on, { passive: true })
      return () => window.removeEventListener('scroll', on)
    }
    const t = setTimeout(show, Math.max(1, Number(w.delay) || 8) * 1000)
    return () => clearTimeout(t)
  }, [key, w.trigger, w.delay, w.scroll, w.frequency, w.start, w.end])
  if (!open) return null
  return (
    <div className="pointer-events-auto fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={() => setOpen(false)} role="dialog" aria-modal="true">
      <div className="relative w-full max-w-md overflow-hidden rounded-[var(--r2)] bg-[var(--bg)] text-[var(--fg)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={() => setOpen(false)} aria-label="Tutup" className="absolute right-3 top-3 z-10 rounded-full bg-black/40 p-1.5 text-white"><X className="h-4 w-4" /></button>
        {w.image && <Img src={w.image} alt={w.title ?? ''} className="aspect-[16/9] w-full" />}
        <div className="p-6 text-center">
          {w.title && <h3 className="lk-h3 text-2xl">{w.title}</h3>}
          {w.text && <p className="mt-2 whitespace-pre-line text-sm text-[var(--muted)]">{w.text}</p>}
          {w.cta && <a {...linkProps(w.link || 'wa', ctx, `Popup: ${w.cta}`)} onClick={(e) => { linkProps(w.link || 'wa', ctx, `Popup: ${w.cta}`).onClick(e); setOpen(false) }} className={`${btnClass(ctx, 'primary', true)} mt-5`}>{w.cta}</a>}
        </div>
      </div>
    </div>
  )
}

/** Kupon keranjang: "KODE | 10%" atau "KODE | Rp25.000 | min 200000" */
function parseCoupons(v: unknown): { code: string; pct: number; amount: number; min: number }[] {
  return String(v ?? '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((x) => x[0] && x[1]).map(([code, off, min]) => {
    const pct = /%/.test(off) ? Math.min(100, Number(off.replace(/[^\d.,]/g, '').replace(',', '.')) || 0) : 0
    return { code: code.toUpperCase(), pct, amount: pct ? 0 : parsePrice(off), min: min ? parsePrice(min) : 0 }
  }).filter((x) => x.pct > 0 || x.amount > 0)
}

function CartPanel({ ctx, items: list, onClose, setQty, onDone }: {
  ctx: Ctx; items: CartItem[]; onClose: () => void; setQty: (n: string, q: number) => void; onDone: () => void
}) {
  const c = ctx.content.cart ?? {}
  const sub = list.reduce((a, it) => a + parsePrice(it.price) * it.qty, 0)
  const fee = c.shipping === 'flat' ? (Number(c.minFree) && sub >= Number(c.minFree) ? 0 : Number(c.flatFee) || 0) : 0
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState('')
  const coupon = applied ? parseCoupons(c.coupons).find((x) => x.code === applied) : undefined
  const couponErr = coupon && sub < coupon.min ? `Kupon ${coupon.code} berlaku untuk belanja minimal ${rp(coupon.min)}.` : ''
  const disc = coupon && !couponErr ? Math.min(sub, coupon.pct ? Math.round(sub * coupon.pct / 100) : coupon.amount) : 0
  const total = sub - disc + fee
  const methods = (c.methods || 'Transfer bank, QRIS, COD').split(',').map((x) => x.trim()).filter(Boolean)
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle')
  const [err, setErr] = useState('')
  const guard = useFormGuard(!ctx.preview && !ctx.onEdit)
  const begun = useRef(false)
  const begin = () => { if (!begun.current && list.length) { begun.current = true; ctx.onEvent?.({ name: 'begin_checkout', value: total, items: list.reduce((a, x) => a + x.qty, 0) }) } }
  const input = 'w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--p)]'
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!list.length) return
    const fd = new FormData(e.currentTarget)
    if (fd.get('website')) return
    if (guard.pending) { setErr('Tunggu sebentar, verifikasi anti-spam belum selesai.'); setState('error'); return }
    const g = (k: string) => String(fd.get(k) ?? '').trim().slice(0, 500)
    const lines = list.map((it) => `${it.qty}× ${it.name} @ ${it.price} = ${rp(parsePrice(it.price) * it.qty)}`)
    const ship = c.shipping === 'flat' ? (fee ? rp(fee) : 'Gratis') : c.shipping === 'free' ? 'Gratis' : c.shipping === 'none' ? '-' : 'Dihitung via WhatsApp'
    const data: Record<string, string> = {
      _type: 'order', nama: g('nama'), whatsapp: g('whatsapp'), ...(c.askAddress !== 'no' ? { alamat: g('alamat') } : {}),
      catatan: g('catatan'), metode_bayar: g('metode'), pesanan: lines.join('\n'), subtotal: rp(sub), ...(disc ? { kupon: `${coupon!.code} (−${rp(disc)})` } : {}), ongkir: ship, total: rp(total), ...utmData(), ...guard.stamp(),
    }
    if (ctx.variant) data._ab = ctx.variant
    setState('sending'); setErr('')
    try {
      if (!ctx.preview) await ctx.onSubmitLead?.(data)
      ctx.onEvent?.({ name: 'purchase', value: total, items: list.reduce((a, x) => a + x.qty, 0) })
      const text = `Halo, saya mau pesan:\n${lines.join('\n')}\n\nSubtotal: ${rp(sub)}${disc ? `\nKupon ${coupon!.code}: −${rp(disc)}` : ''}\nOngkir: ${ship}\nTotal: ${rp(total)}\n\nNama: ${data.nama}\nWA: ${data.whatsapp}${data.alamat ? `\nAlamat: ${data.alamat}` : ''}\nBayar: ${data.metode_bayar}${data.catatan ? `\nCatatan: ${data.catatan}` : ''}`
      onDone()
      const link = waLink(ctx, text)
      if (link && !ctx.preview) location.href = link
    } catch (x) { guard.reset(); setErr((x as Error).message); setState('error') }
  }
  return (
    <div className="pointer-events-auto fixed inset-0 z-[70] flex justify-end bg-black/40" onClick={onClose}>
      <form onSubmit={submit} onFocus={begin} onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-[var(--bg)] text-[var(--fg)] shadow-2xl">
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <div className="flex items-center justify-between border-b border-[var(--border)] p-4">
          <h3 className="text-lg font-bold">Keranjang</h3>
          <button type="button" onClick={onClose} aria-label="Tutup"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {list.length === 0 && <p className="py-10 text-center text-sm text-[var(--muted)]">Keranjang masih kosong.</p>}
          {list.map((it) => (
            <div key={it.name} className="flex items-center gap-3">
              {it.image ? <img src={it.image} alt="" className="h-14 w-14 shrink-0 rounded-[var(--r)] object-cover" /> : <div className="h-14 w-14 shrink-0 rounded-[var(--r)] bg-[var(--card)]" />}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{it.name}</div>
                <div className="text-xs text-[var(--muted)]">{it.price}</div>
              </div>
              <div className="flex items-center gap-1 rounded-full border border-[var(--border)]">
                <button type="button" onClick={() => setQty(it.name, it.qty - 1)} className="p-1.5" aria-label="Kurangi"><Minus className="h-3.5 w-3.5" /></button>
                <span className="w-6 text-center text-sm tabular-nums">{it.qty}</span>
                <button type="button" onClick={() => setQty(it.name, it.qty + 1)} className="p-1.5" aria-label="Tambah"><Plus className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
          {list.length > 0 && (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <input name="nama" required placeholder="Nama lengkap" className={input} />
              <input name="whatsapp" type="tel" required placeholder="Nomor WhatsApp" className={input} />
              {c.askAddress !== 'no' && <textarea name="alamat" required rows={2} placeholder="Alamat pengiriman" className={input} />}
              <select name="metode" required defaultValue="" className={input}>
                <option value="" disabled>Metode pembayaran</option>
                {methods.map((m) => <option key={m}>{m}</option>)}
              </select>
              <input name="catatan" placeholder="Catatan (opsional)" className={input} />
              {c.note && <p className="text-xs text-[var(--muted)]">{c.note}</p>}
            </div>
          )}
        </div>
        {list.length > 0 && (
          <div className="space-y-1 border-t border-[var(--border)] p-4 text-sm">
            <div className="flex justify-between"><span className="text-[var(--muted)]">Subtotal</span><span>{rp(sub)}</span></div>
            {s(c.coupons).trim() && (
              <div className="flex gap-2 py-1">
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Kode kupon" aria-label="Kode kupon" className={`${input} py-2 uppercase`}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.currentTarget.nextElementSibling as HTMLButtonElement | null)?.click() } }} />
                <button type="button" className={`${btnClass(ctx, 'secondary')} shrink-0`} onClick={() => {
                  const k = code.trim().toUpperCase()
                  if (!k) { setApplied(''); return }
                  if (parseCoupons(c.coupons).some((x) => x.code === k)) { setApplied(k); setErr(''); if (state === 'error') setState('idle') } else { setApplied(''); setErr('Kode kupon tidak dikenal.'); setState('error') }
                }}>Pakai</button>
              </div>
            )}
            {couponErr && <p className="text-xs text-amber-600">{couponErr}</p>}
            {disc > 0 && <div className="flex justify-between text-emerald-600"><span>Kupon {coupon!.code}</span><span>−{rp(disc)}</span></div>}
            <div className="flex justify-between"><span className="text-[var(--muted)]">Ongkir</span><span>{c.shipping === 'flat' ? (fee ? rp(fee) : 'Gratis') : c.shipping === 'free' ? 'Gratis' : c.shipping === 'none' ? '-' : 'via WhatsApp'}</span></div>
            <div className="flex justify-between text-base font-bold"><span>Total</span><span>{rp(total)}</span></div>
            <GuardBox guard={guard} className="pt-2" />
            {state === 'error' && <p className="text-xs text-red-500">{err}</p>}
            <button disabled={state === 'sending'} className={`${btnClass(ctx, 'primary', true)} mt-3 disabled:opacity-60`}>{state === 'sending' ? 'Memproses…' : 'Pesan via WhatsApp'}</button>
          </div>
        )}
      </form>
    </div>
  )
}

/** Video latar bagian: hanya tautan https langsung ke berkas video */
function bgVideoOf(st?: BlockStyle) {
  const v = st?.bg === 'image' ? (st.bgVideo ?? '').trim() : ''
  return /^https:\/\/\S+$/i.test(v) ? v : ''
}
function BgVideo({ src, poster, overlay, mobile = true }: { src: string; poster?: string; overlay?: string; mobile?: boolean }) {
  const o = Math.min(90, Math.max(0, Number(overlay ?? 55))) / 100
  // "di HP gambar saja": video tidak dipasang sama sekali di layar sempit, jadi tidak ikut diunduh
  const [wide, setWide] = useState(mobile)
  useEffect(() => {
    if (mobile || typeof window === 'undefined') return
    const mq = window.matchMedia('(min-width: 768px)')
    const on = () => setWide(mq.matches)
    on(); mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [mobile])
  // hemat data: pengunjung dengan mode hemat data / koneksi lambat hanya melihat gambar latar
  const save = typeof navigator !== 'undefined' && ((navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection?.saveData
    || /2g/.test((navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType ?? ''))
  return (
    <>
      {!save && wide && <video className="absolute inset-0 -z-10 h-full w-full object-cover" src={src} poster={poster || undefined} autoPlay muted loop playsInline preload="metadata" aria-hidden />}
      <div className="absolute inset-0 -z-10" style={{ background: save ? 'transparent' : `rgba(2,6,23,${o})` }} aria-hidden />
    </>
  )
}

/** Satu blok rusak tidak boleh membuat seluruh halaman putih */
function BlockGuard({ b, editing, children }: { b: Block; editing: boolean; children: ReactNode }) {
  return (
    <ErrorBoundary resetKey={JSON.stringify(b)} fallback={(e) => editing ? (
      <div className="m-4 rounded-lg border border-dashed border-red-300 bg-red-50 p-4 text-sm text-red-700">
        Blok <b>{b.type}</b> gagal ditampilkan: {e.message}. Periksa isiannya di panel kanan, atau hapus blok ini.
      </div>
    ) : null}>{children}</ErrorBoundary>
  )
}

export default function Renderer({ content: rawContent, globals, collections, preview = false, showBadge, selectedId, onSelect, onEdit, onSubmitLead, onUploadFile, onTrack, entryHref, filter, slot, homeHref, wishes, variant, onEvent, siteBase, site, homeLink, widgets: showWidgets = true, onReport, tools, inserter, badge }: Props) {
  const baseContent = useMemo(() => normalizeContent(rawContent), [rawContent])
  // mode terang/gelap pilihan pengunjung (hanya di halaman publik)
  const allowDark = !!baseContent.theme.visitorDark && !onSelect && !filter
  const [dark, setDark] = useState<boolean | null>(null)
  useEffect(() => {
    if (!allowDark) return
    let saved: string | null = null
    try { saved = localStorage.getItem('lk-dark') } catch { /* abaikan */ }
    const t = window.setTimeout(() => setDark(saved ? saved === '1' : !!window.matchMedia?.('(prefers-color-scheme: dark)').matches), 0)
    return () => window.clearTimeout(t)
  }, [allowDark])
  const content = useMemo(() => {
    const isDark = baseContent.theme.mode === 'dark'
    if (!allowDark || dark === null || dark === isDark) return baseContent
    return { ...baseContent, theme: { ...baseContent.theme, mode: dark ? 'dark' as const : 'light' as const, colors: { accent: baseContent.theme.colors?.accent } } }
  }, [baseContent, allowDark, dark])
  const cartOn = !!content.cart?.enabled && !filter
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const cartApi: CartApi | undefined = cartOn ? {
    items: cart,
    add: (it) => { onEvent?.({ name: 'add_to_cart', item: it.name, value: parsePrice(it.price) }); setCart((c) => c.some((x) => x.name === it.name) ? c.map((x) => (x.name === it.name ? { ...x, qty: x.qty + 1 } : x)) : [...c, { ...it, qty: 1 }]); setCartOpen(true) },
    setQty: (n, q) => setCart((c) => (q <= 0 ? c.filter((x) => x.name !== n) : c.map((x) => (x.name === n ? { ...x, qty: q } : x)))),
    open: () => setCartOpen(true),
  } : undefined
  const ctx: Ctx = { content, preview, collections: collections ?? {}, onSubmitLead, onUploadFile, onTrack, onEdit, entryHref, homeHref, wishes, variant, cart: cartApi, onEvent, siteBase, site, homeLink }
  useEffect(() => { ensureFonts([content.theme.font, content.theme.headingFont]) }, [content.theme.font, content.theme.headingFont])
  const used = new Set<string>()
  let blocks = resolveBlocks(content.blocks, globals)
  if (filter) blocks = blocks.filter(filter)
  if (!onEdit) { const guest = getGuest(); blocks = blocks.map((x) => personalizeBlock(x, guest)) }
  const slotAt = slot ? Math.max(0, blocks.map((b) => b.type).lastIndexOf('navbar') + 1) : -1

  // A/B test per bagian: versi B (style.abOf) menggantikan versi A untuk separuh pengunjung
  const abA = new Set(blocks.map((x) => x.style?.abOf).filter(Boolean) as string[])
  const nodes = blocks.map((b, idx) => {
    if (b.hidden && !onSelect) return null
    if (!onSelect && !onEdit) {
      if (b.style?.abOf && abA.has(b.style.abOf) && blocks.some((x) => x.id === b.style!.abOf) && variant !== 'B') return null
      if (abA.has(b.id) && variant === 'B' && blocks.some((x) => x.style?.abOf === b.id && !x.hidden)) return null
    }
    let anchor = b.style?.anchor?.trim().replace(/[^a-z0-9-]/gi, '') || ANCHORS[b.type]
    if (anchor && used.has(anchor)) anchor = undefined
    if (anchor) used.add(anchor)
    const { style, cls } = sectionStyle(b.style, content)
    const inner = <BlockGuard b={b} editing={!!onEdit}><Reveal anim={b.style?.anim ?? content.theme.anim} disabled={!!onSelect}>{renderBlock(b, ctx, anchor)}</Reveal></BlockGuard>
    const isNav = b.type === 'navbar' && b.props.sticky !== 'no'
    const bgv = bgVideoOf(b.style)
    const media = bgv ? <BgVideo src={bgv} poster={b.style?.bgImage} overlay={b.style?.overlay} mobile={b.style?.bgVideoMobile !== 'no'} /> : null
    const node = <div style={style} className={`${cls} ${isNav ? 'sticky top-0 z-40' : ''} ${media ? 'relative isolate overflow-hidden' : ''}`} data-lk-sticky={isNav || undefined} data-block-id={b.id}>{media}{inner}</div>
    if (!onSelect) return <div key={b.id} className={isNav ? 'contents' : undefined}>{node}</div>
    const badges = [b.hidden && 'DISEMBUNYIKAN', b.globalId && 'GLOBAL', abA.has(b.id) && 'A/B · VERSI A', b.style?.abOf && 'A/B · VERSI B', b.style?.show === 'desktop' && 'DESKTOP SAJA', b.style?.show === 'mobile' && 'HP SAJA'].filter(Boolean)
    return (
      <div key={b.id} data-block-id={b.id} onClickCapture={(e) => { if (!(e.target as HTMLElement).closest('[data-lk-tool]')) onSelect(b.id) }}
        className={`group/blk relative cursor-pointer outline-offset-[-2px] ${b.hidden ? 'opacity-35' : ''} ${selectedId === b.id ? 'z-[1] outline outline-2 outline-indigo-500' : 'hover:outline hover:outline-1 hover:outline-indigo-300'}`}>
        {selectedId === b.id && tools && <div data-lk-tool className="absolute right-2 top-2 z-[60]">{tools(b, idx)}</div>}
        {badge && (() => { const n = badge(b); return n ? <div className="pointer-events-none absolute left-2 top-2 z-[60]">{n}</div> : null })()}
        {inserter && b.type !== 'footer' && (
          <div data-lk-tool className={`absolute bottom-0 left-1/2 z-[60] -translate-x-1/2 translate-y-1/2 transition-opacity ${selectedId === b.id ? 'opacity-100' : 'opacity-0 group-hover/blk:opacity-100'}`}>{inserter(idx + 1)}</div>
        )}
        {badges.length > 0 && (
          <div className="pointer-events-none absolute left-2 top-2 z-50 flex gap-1">
            {badges.map((t) => <span key={String(t)} className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${t === 'GLOBAL' ? 'bg-violet-600' : 'bg-slate-900'}`}>{t}</span>)}
          </div>
        )}
        {/* di editor, "hanya desktop/HP" tetap terlihat agar bisa diedit */}
        <div style={style} className={`${cls.replace(/hidden @3xl:block|@3xl:hidden/g, '')} ${media ? 'relative isolate overflow-hidden' : ''}`}>{media}{inner}</div>
      </div>
    )
  })
  if (slotAt >= 0) nodes.splice(slotAt, 0, <div key="__slot">{slot}</div>)

  const w = content.widgets ?? {}
  const cartCount = cart.reduce((a, x) => a + x.qty, 0)
  const dock = showWidgets && !filter && (w.wa?.enabled || w.stickyBar?.enabled || cartOn)

  return (
    <div data-lk-root className="@container min-h-full" style={themeStyle(content)}>
      {content.customCss && !onSelect && <style>{sanitizeCss(content.customCss)}</style>}
      {nodes}
      {blocks.length === 0 && !slot && (
        <div className="flex min-h-[60vh] items-center justify-center p-10 text-center text-[var(--muted)]">Belum ada blok. Tambahkan blok dari panel kiri.</div>
      )}
      {onReport && !onSelect && (
        <div className="px-5 pb-24 pt-6 text-center text-[11px] text-[var(--muted)] opacity-70">
          <button type="button" onClick={onReport} className="hover:underline">Laporkan halaman ini</button>
        </div>
      )}
      {dock && (
        // menempel di bawah layar (publik) atau di bawah kanvas (editor)
        <div className="pointer-events-none sticky bottom-0 z-50 flex flex-col gap-3">
          <div className={`flex gap-2 px-4 ${w.wa?.position === 'left' ? 'justify-start' : 'justify-end'}`}>
            {cartOn && cartCount > 0 && (
              <button type="button" onClick={() => setCartOpen(true)} className="pointer-events-auto relative flex items-center gap-2 rounded-full bg-[var(--p)] px-4 py-3 text-sm font-semibold text-[var(--on-p)] shadow-xl">
                <ShoppingCart className="h-5 w-5" /><span>{cartCount}</span>
              </button>
            )}
            {w.wa?.enabled && <WaFloat w={w.wa} ctx={ctx} />}
          </div>
          {w.stickyBar?.enabled && <StickyBar w={w.stickyBar} ctx={ctx} />}
          {!w.stickyBar?.enabled && <div className="h-1" />}
        </div>
      )}
      {showWidgets && !onSelect && !filter && w.popup?.enabled && <Popup w={w.popup} ctx={ctx} />}
      {allowDark && dark !== null && (
        <button type="button" onClick={() => { const v = !dark; setDark(v); try { localStorage.setItem('lk-dark', v ? '1' : '0') } catch { /* abaikan */ } }}
          aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'} title={dark ? 'Mode terang' : 'Mode gelap'}
          className={`fixed z-50 grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] shadow-lg ${w.wa?.position === 'left' ? 'right-4' : 'left-4'} ${dock ? 'bottom-24' : 'bottom-4'}`}>
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      )}
      {cartOn && cartOpen && <CartPanel ctx={ctx} items={cart} onClose={() => setCartOpen(false)} setQty={cartApi!.setQty} onDone={() => { setCart([]); setCartOpen(false) }} />}
      {showBadge && (
        <a href={`https://${ROOT_DOMAIN}/galeri?utm_source=badge`} target="_blank" rel="noopener" className={`fixed right-4 z-50 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-lg ${dock ? 'bottom-24' : 'bottom-4'}`}>
          ⚡ Dibuat dengan {APP_NAME}
        </a>
      )}
    </div>
  )
}
