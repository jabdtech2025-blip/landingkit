import { createElement, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowRight, AtSign, Award, Check, ChevronDown, Clock, Gift, Globe, Heart, Mail, MapPin, Menu, Phone, Play, Rocket,
  Shield, ShoppingBag, Smile, Star, TrendingUp, Truck, Users, X, Zap, type LucideIcon,
} from 'lucide-react'
import type { Block, BlockStyle, CollectionData, Entry, Item, PageContent } from '../types'
import { APP_NAME } from '../config'
import { fieldKey, formFieldsOf } from './schema'
import { stripMarkdown } from '../lib/markdown'
import { ensureFonts, fontStack, luminance, readableOn, resolvePalette } from '../lib/theme'

const ICONS: Record<string, LucideIcon> = {
  zap: Zap, shield: Shield, heart: Heart, star: Star, rocket: Rocket, clock: Clock, smile: Smile, check: Check,
  globe: Globe, phone: Phone, gift: Gift, truck: Truck, award: Award, users: Users, trending: TrendingUp,
}

const ANCHORS: Partial<Record<Block['type'], string>> = {
  features: 'fitur', products: 'produk', collection: 'koleksi', gallery: 'galeri', contact: 'kontak', pricing: 'harga',
  faq: 'faq', form: 'form', about: 'tentang', testimonials: 'testimoni',
}

export interface Ctx {
  content: PageContent
  preview: boolean
  collections: Record<string, CollectionData>
  onSubmitLead?: (data: Record<string, string>) => Promise<void>
  onTrack?: (label: string) => void
  /** Edit langsung di kanvas (hanya di editor) */
  onEdit?: (blockId: string, path: string, value: string) => void
  /** URL halaman detail entri */
  entryHref?: (collectionSlug: string, entrySlug: string) => string
  /** Di halaman detail: tautan #anchor diarahkan kembali ke halaman utama */
  homeHref?: string
}

const s = (v: unknown) => (typeof v === 'string' ? v : '')
const items = (v: unknown) => (Array.isArray(v) ? (v as Item[]) : [])

const waNumber = (ctx: Ctx) => ctx.content.seo.whatsapp.replace(/\D/g, '').replace(/^0/, '62')
export function waLink(ctx: Pick<Ctx, 'content'>, text?: string) {
  const n = waNumber(ctx as Ctx)
  return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}` : ''
}

/** Scroll ke bagian halaman tanpa mengubah URL (aman untuk router berbasis hash) */
export function scrollToAnchor(e: React.MouseEvent, h: string) {
  if (!h.startsWith('#') || h.length < 2) return false
  e.preventDefault()
  const root = (e.currentTarget as HTMLElement).closest('[data-lk-root]') ?? document
  root.querySelector(`[id="${h.slice(1)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return true
}

function href(link: string, ctx: Ctx) {
  if (link === 'wa') return waLink(ctx) || '#form'
  if (ctx.homeHref !== undefined && link.startsWith('#')) return ctx.homeHref || '/'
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

function EditableText({ tag, value, multiline, className, onCommit }: {
  tag: string; value: string; multiline?: boolean; className?: string; onCommit: (v: string) => void
}) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && document.activeElement !== el && el.innerText !== value) el.innerText = value
  }, [value])
  return createElement(tag, {
    ref, className: `${className ?? ''} lk-editable`, contentEditable: true, suppressContentEditableWarning: true, spellCheck: false,
    'data-placeholder': 'Ketik di sini…',
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      e.stopPropagation() // jangan memicu pintasan editor saat mengetik
      if ((e.key === 'Enter' && !multiline) || e.key === 'Escape') { e.preventDefault(); e.currentTarget.blur() }
    },
    onPaste: (e: React.ClipboardEvent) => {
      e.preventDefault()
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
    },
    onClick: (e: React.MouseEvent) => e.preventDefault(),
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      let v = e.currentTarget.innerText.replace(/ /g, ' ').replace(/\n+$/, '')
      if (!multiline) v = v.replace(/\n/g, ' ').trim()
      if (v !== value) onCommit(v)
    },
  })
}

/** Teks dari props blok; di editor otomatis bisa diklik & diketik */
function T({ ctx, b, path, as = 'span', className, multiline }: { ctx: Ctx; b: Block; path: string; as?: string; className?: string; multiline?: boolean }) {
  const value = getPath(b.props, path)
  if (ctx.onEdit) return <EditableText tag={as} value={value} multiline={multiline} className={className} onCommit={(v) => ctx.onEdit!(b.id, path, v)} />
  if (!value) return null
  return createElement(as, { className }, value)
}

function Img({ src, alt, className }: { src: string; alt: string; className?: string }) {
  if (!src) return <div className={`bg-gradient-to-br from-[var(--p)] to-[var(--p2)] opacity-90 ${className}`} aria-label={alt} />
  return <img src={src} alt={alt} className={`object-cover ${className}`} loading="lazy" />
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
function LeadForm({ p, ctx }: { p: Block['props']; ctx: Ctx }) {
  const fields = formFieldsOf(p)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')
  const input = 'w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--p)]'

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (ctx.preview) { setState('done'); return }
    const form = e.currentTarget
    const fd = new FormData(form)
    if (fd.get('website')) return // honeypot anti-spam
    const data: Record<string, string> = {}
    fields.forEach((f) => (data[fieldKey(f.label)] = String(fd.get(fieldKey(f.label)) ?? '').trim().slice(0, 1000)))
    setState('sending')
    try {
      await ctx.onSubmitLead?.(data)
      form.reset()
      const after = s(p.afterSubmit)
      if (after === 'wa') {
        const text = `Halo, saya mengisi formulir "${s(p.title)}":\n` + fields.map((f) => `${f.label}: ${data[fieldKey(f.label)]}`).join('\n')
        const link = waLink(ctx, text)
        if (link) { location.href = link; return }
      }
      if (after === 'redirect' && s(p.redirect)) { location.href = s(p.redirect); return }
      setState('done')
    } catch (x) { setErr((x as Error).message); setState('error') }
  }

  if (state === 'done')
    return (
      <div className="rounded-[var(--r)] lk-card p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--p)] text-[var(--on-p)]"><Check /></div>
        <p className="font-semibold">{s(p.success)}</p>
        {ctx.preview && <button className="mt-3 text-xs underline" onClick={() => setState('idle')}>Tampilkan form lagi</button>}
      </div>
    )

  return (
    <form onSubmit={submit} className="space-y-3 rounded-[var(--r)] lk-card p-6 text-left">
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {fields.map((f, i) => {
        const name = fieldKey(f.label)
        const req = f.required !== 'no'
        const ph = f.label + (req ? '' : ' (opsional)')
        if (f.type === 'textarea') return <textarea key={i} name={name} rows={4} placeholder={ph} className={input} required={req} />
        if (f.type === 'select')
          return (
            <select key={i} name={name} className={input} required={req} defaultValue="">
              <option value="" disabled>{ph}</option>
              {(f.options || '').split(',').map((o) => o.trim()).filter(Boolean).map((o) => <option key={o}>{o}</option>)}
            </select>
          )
        return (
          <div key={i}>
            {f.type === 'date' && <label className="mb-1 block text-xs text-[var(--muted)]">{ph}</label>}
            <input name={name} type={f.type || 'text'} placeholder={ph} className={input} required={req} />
          </div>
        )
      })}
      {state === 'error' && <p className="text-sm text-red-500">{err}</p>}
      <button disabled={state === 'sending'} className={`${btnClass(ctx, 'primary', true)} disabled:opacity-60`}>
        {state === 'sending' ? 'Mengirim…' : s(p.button) || 'Kirim'}
      </button>
    </form>
  )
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
  const parts = ([['Hari', 864e5], ['Jam', 36e5], ['Menit', 6e4], ['Detik', 1e3]] as const).map(([l, ms], i, arr) => {
    const prev = i === 0 ? Infinity : arr[i - 1][1]
    return [l, Math.floor((left % prev) / ms)] as const
  })
  return (
    <section className="px-5 py-[var(--py)]">
      <div className="mx-auto max-w-3xl rounded-[var(--r2)] lk-card px-6 py-10 text-center">
        {left > 0
          ? <T ctx={ctx} b={b} path="title" as="h2" className="lk-h3 block" />
          : <h2 className="lk-h3">{s(p.expired)}</h2>}
        <T ctx={ctx} b={b} path="text" as="p" multiline className="mt-2 block text-[var(--muted)]" />
        {left > 0 && (
          <div className="mt-6 flex justify-center gap-3">
            {parts.map(([l, v]) => (
              <div key={l} className="w-16 rounded-[var(--r)] bg-[var(--p)] py-3 text-[var(--on-p)] @md:w-20">
                <div className="text-2xl font-extrabold tabular-nums @md:text-3xl">{String(v).padStart(2, '0')}</div>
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

function youtubeId(url: string) {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}

function FaqItem({ ctx, b, i }: { ctx: Ctx; b: Block; i: number }) {
  const [open, setOpen] = useState(!!ctx.onEdit && i === 0)
  return (
    <div className="border-b border-[var(--border)]">
      <div className="flex w-full items-center justify-between gap-4 py-5 text-left font-semibold">
        <T ctx={ctx} b={b} path={`items.${i}.q`} className="flex-1" />
        <button onClick={() => setOpen(!open)} aria-label="Buka jawaban"><ChevronDown className={`h-5 w-5 shrink-0 transition ${open ? 'rotate-180' : ''}`} /></button>
      </div>
      {open && <T ctx={ctx} b={b} path={`items.${i}.a`} as="p" multiline className="block whitespace-pre-line pb-5 text-[var(--muted)]" />}
    </div>
  )
}

function Navbar({ b, ctx }: { b: Block; ctx: Ctx }) {
  const p = b.props
  const [open, setOpen] = useState(false)
  const sticky = s(p.sticky) !== 'no'
  return (
    <header className={`${sticky ? 'sticky top-0 z-40' : 'relative'} border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-5 backdrop-blur`}>
      <div className="mx-auto flex h-16 max-w-[var(--maxw)] items-center justify-between gap-4">
        <a href="#" onClick={(e) => { e.preventDefault(); (e.currentTarget.closest('[data-lk-root]') ?? document.body).scrollIntoView({ behavior: 'smooth' }) }} className="flex items-center gap-2 font-extrabold">
          {s(p.logo) && <img src={s(p.logo)} alt={s(p.brand)} className="h-8 w-auto" />}
          <T ctx={ctx} b={b} path="brand" />
        </a>
        <nav className="hidden items-center gap-6 text-sm font-medium text-[var(--muted)] @3xl:flex">
          {items(p.links).map((l, i) => <a key={i} {...linkProps(l.link, ctx, l.label)} className="hover:text-[var(--fg)]">{l.label}</a>)}
          {s(p.cta) && <Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn>}
        </nav>
        <button onClick={() => setOpen(!open)} className="rounded-[var(--r)] p-2 @3xl:hidden" aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t border-[var(--border)] py-3 text-sm @3xl:hidden">
          {items(p.links).map((l, i) => (
            <a key={i} {...linkProps(l.link, ctx, l.label)} onClick={(e) => { linkProps(l.link, ctx, l.label).onClick(e); setOpen(false) }} className="rounded-[var(--r)] px-2 py-2 font-medium hover:bg-[var(--card)]">{l.label}</a>
          ))}
          {s(p.cta) && <div className="pt-2"><Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn></div>}
        </nav>
      )}
    </header>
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
    : dateKey && e.data[dateKey] ? new Date(e.data[dateKey]).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  const excerptRaw = e.data[first('text', 1) ?? ''] || stripMarkdown(e.data[first('longtext') ?? ''] || '')
  const excerpt = excerptRaw.length > 160 ? excerptRaw.slice(0, 157) + '…' : excerptRaw
  return { title, image, meta, excerpt, isDate: !priceKey && !!dateKey }
}

function CollectionBlock({ b, ctx, anchor }: { b: Block; ctx: Ctx; anchor?: string }) {
  const p = b.props
  const data = ctx.collections[s(p.collection)]
  const list = (data?.entries ?? []).slice(0, Number(s(p.limit)) || 6)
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
    </Section>
  )
}

function renderBlock(b: Block, ctx: Ctx, anchor?: string) {
  const p = b.props
  switch (b.type) {
    case 'navbar':
      return <Navbar b={b} ctx={ctx} />
    case 'hero': {
      const split = s(p.layout) === 'split'
      return (
        <section id={anchor} className="relative overflow-hidden px-5 pb-[var(--py-lg)] pt-[var(--py)] @3xl:pt-[var(--py-lg)]">
          <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-[var(--p)] opacity-10 blur-3xl" />
          <div className={`relative mx-auto max-w-[var(--maxw)] ${split ? 'grid items-center gap-12 @3xl:grid-cols-2' : 'text-center'}`}>
            <div className={split ? '' : 'mx-auto max-w-3xl'}>
              {(s(p.badge) || ctx.onEdit) && <span className="mb-5 inline-block rounded-full lk-card px-3 py-1 text-xs font-semibold text-[var(--p)]"><T ctx={ctx} b={b} path="badge" /></span>}
              <T ctx={ctx} b={b} path="title" as="h1" multiline className="lk-h1 block whitespace-pre-line" />
              <T ctx={ctx} b={b} path="subtitle" as="p" multiline className="mt-5 block whitespace-pre-line text-lg text-[var(--muted)]" />
              <div className={`mt-8 flex flex-wrap gap-3 ${split ? '' : 'justify-center'}`}>
                {s(p.cta) && <Btn link={s(p.ctaLink)} ctx={ctx}>{s(p.cta)}</Btn>}
                {s(p.cta2) && <Btn link={s(p.cta2Link)} ctx={ctx} variant="outline">{s(p.cta2)}</Btn>}
              </div>
            </div>
            {(split || s(p.image)) && (
              <Img src={s(p.image)} alt={s(p.title)} className={`w-full rounded-[var(--r2)] shadow-2xl ${split ? 'aspect-[4/3]' : 'mx-auto mt-14 aspect-video max-w-4xl'}`} />
            )}
          </div>
        </section>
      )
    }
    case 'features':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="grid gap-5 @xl:grid-cols-2 @4xl:grid-cols-3">
            {items(p.items).map((it, i) => {
              const Icon = ICONS[it.icon] ?? Star
              return (
                <div key={i} className="rounded-[var(--r)] lk-card p-6">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[var(--r)] bg-[color-mix(in_srgb,var(--p)_12%,transparent)] text-[var(--p)]"><Icon className="h-5 w-5" /></div>
                  <T ctx={ctx} b={b} path={`items.${i}.title`} as="h3" className="block text-lg font-bold" />
                  <T ctx={ctx} b={b} path={`items.${i}.text`} as="p" multiline className="mt-2 block whitespace-pre-line text-sm text-[var(--muted)]" />
                </div>
              )
            })}
          </div>
        </Section>
      )
    case 'about': {
      const rev = s(p.reverse) === 'yes'
      return (
        <Section id={anchor}>
          <div className="grid items-center gap-10 @3xl:grid-cols-2">
            <Img src={s(p.image)} alt={s(p.title)} className={`aspect-[4/3] w-full rounded-[var(--r2)] ${rev ? '@3xl:order-2' : ''}`} />
            <div>
              <T ctx={ctx} b={b} path="title" as="h2" className="lk-h2 block" />
              <T ctx={ctx} b={b} path="text" as="p" multiline className="mt-4 block whitespace-pre-line leading-relaxed text-[var(--muted)]" />
            </div>
          </div>
        </Section>
      )
    }
    case 'stats':
      return (
        <section id={anchor} className="border-y border-[var(--border)] bg-[var(--card)] px-5 py-12">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 text-center @3xl:grid-cols-4">
            {items(p.items).map((_, i) => (
              <div key={i}>
                <T ctx={ctx} b={b} path={`items.${i}.value`} as="div" className="text-3xl font-extrabold text-[var(--p)] [font-family:var(--font-h)] @3xl:text-4xl" />
                <T ctx={ctx} b={b} path={`items.${i}.label`} as="div" className="mt-1 text-sm text-[var(--muted)]" />
              </div>
            ))}
          </div>
        </section>
      )
    case 'products':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="grid gap-5 @xl:grid-cols-2 @4xl:grid-cols-3">
            {items(p.items).map((it, i) => {
              const link = it.link || waLink(ctx, `Halo, saya mau pesan ${it.name} (${it.price}).`) || '#form'
              return (
                <div key={i} className="flex flex-col overflow-hidden rounded-[var(--r2)] lk-card">
                  <Img src={it.image} alt={it.name} className="aspect-square w-full" />
                  <div className="flex flex-1 flex-col p-5">
                    <T ctx={ctx} b={b} path={`items.${i}.name`} as="h3" className="block font-bold" />
                    <div className="mt-1 flex items-baseline gap-2">
                      <T ctx={ctx} b={b} path={`items.${i}.price`} className="text-lg font-extrabold text-[var(--p)]" />
                      {it.oldPrice && <span className="text-sm text-[var(--muted)] line-through">{it.oldPrice}</span>}
                    </div>
                    <T ctx={ctx} b={b} path={`items.${i}.desc`} as="p" multiline className="mt-2 block flex-1 whitespace-pre-line text-sm text-[var(--muted)]" />
                    <div className="mt-4">
                      <a {...linkProps(link, ctx, `Pesan: ${it.name}`)} className={btnClass(ctx, 'primary', true)}>
                        <ShoppingBag className="h-4 w-4" />{s(p.button) || 'Pesan'}
                      </a>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Section>
      )
    case 'collection':
      return <CollectionBlock b={b} ctx={ctx} anchor={anchor} />
    case 'gallery': {
      const cols = { '2': '@xl:grid-cols-2', '3': '@xl:grid-cols-2 @4xl:grid-cols-3', '4': '@xl:grid-cols-3 @4xl:grid-cols-4' }[s(p.columns)] ?? '@xl:grid-cols-3'
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className={`grid grid-cols-2 gap-3 ${cols}`}>
            {items(p.items).map((it, i) => (
              <figure key={i} className="group relative overflow-hidden rounded-[var(--r)]">
                <Img src={it.image} alt={it.caption} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
                {it.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-xs font-semibold text-white @md:text-sm">{it.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </Section>
      )
    }
    case 'video': {
      const id = youtubeId(s(p.url))
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="mx-auto aspect-video max-w-4xl overflow-hidden rounded-[var(--r2)] bg-black shadow-xl">
            {id && !ctx.preview ? (
              <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}`} title={s(p.title)} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--p)] to-[var(--p2)] text-white">
                <Play className="h-14 w-14 fill-current" />
                <span className="text-xs opacity-90">{id ? 'Video tampil di halaman terbit' : 'Tempel link YouTube di panel kanan'}</span>
              </div>
            )}
          </div>
        </Section>
      )
    }
    case 'countdown':
      return <Countdown b={b} ctx={ctx} />
    case 'contact':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="grid gap-6 text-left @3xl:grid-cols-[1fr_1.4fr]">
            <div className="space-y-5 rounded-[var(--r2)] lk-card p-6 text-sm">
              {(s(p.address) || ctx.onEdit) && <div className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-[var(--p)]" /><T ctx={ctx} b={b} path="address" as="p" multiline className="flex-1 whitespace-pre-line" /></div>}
              {s(p.phone) && <div className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-[var(--p)]" /><a href={`tel:${s(p.phone).replace(/[^\d+]/g, '')}`}>{s(p.phone)}</a></div>}
              {s(p.email) && <div className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-[var(--p)]" /><a href={`mailto:${s(p.email)}`}>{s(p.email)}</a></div>}
              {(s(p.hours) || ctx.onEdit) && <div className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-[var(--p)]" /><T ctx={ctx} b={b} path="hours" as="p" multiline className="flex-1 whitespace-pre-line" /></div>}
            </div>
            <div className="min-h-[260px] overflow-hidden rounded-[var(--r2)] border border-[var(--border)]">
              {s(p.map) && !ctx.preview ? (
                <iframe title="Peta" className="h-full min-h-[260px] w-full" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(s(p.map))}&output=embed`} />
              ) : (
                <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-2 bg-[var(--card)] text-[var(--muted)]">
                  <MapPin className="h-10 w-10 text-[var(--p)]" /><span className="text-xs">Peta: {s(p.map) || '—'}</span>
                </div>
              )}
            </div>
          </div>
        </Section>
      )
    case 'pricing':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="mx-auto grid max-w-5xl justify-center gap-6 text-left @3xl:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
            {items(p.items).map((it, i) => {
              const hl = it.highlight === 'yes'
              return (
                <div key={i} className={`relative flex flex-col rounded-[var(--r2)] border bg-[var(--card)] p-7 ${hl ? 'border-[var(--p)] shadow-xl ring-1 ring-[var(--p)]' : 'border-[var(--border)]'}`}>
                  {hl && <span className="absolute -top-3 left-7 rounded-full bg-[var(--p)] px-3 py-1 text-xs font-bold text-[var(--on-p)]">Populer</span>}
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
        </Section>
      )
    case 'testimonials':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="grid gap-5 text-left @3xl:grid-cols-3">
            {items(p.items).map((it, i) => (
              <figure key={i} className="rounded-[var(--r)] lk-card p-6">
                <div className="mb-3 flex gap-0.5 text-amber-400">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-4 w-4 fill-current" />)}</div>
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
    case 'faq':
      return (
        <Section id={anchor}>
          <Heading ctx={ctx} b={b} />
          <div className="mx-auto max-w-3xl text-left">{items(p.items).map((_, i) => <FaqItem key={i} ctx={ctx} b={b} i={i} />)}</div>
        </Section>
      )
    case 'cta':
      return (
        <section id={anchor} className="px-5 py-[var(--py)]">
          <div className="mx-auto max-w-5xl rounded-[var(--r2)] bg-[var(--p)] px-8 py-14 text-center text-[var(--on-p)]">
            <T ctx={ctx} b={b} path="title" as="h2" className="lk-h2 block" />
            <T ctx={ctx} b={b} path="text" as="p" multiline className="mx-auto mt-3 block max-w-xl whitespace-pre-line opacity-90" />
            {s(p.cta) && <div className="mt-8"><Btn link={s(p.link)} ctx={ctx} variant="light">{s(p.cta)}</Btn></div>}
          </div>
        </section>
      )
    case 'form':
      return (
        <Section id={anchor}>
          <div className="mx-auto max-w-xl">
            <Heading ctx={ctx} b={b} sub="text" />
            <LeadForm p={p} ctx={ctx} />
          </div>
        </Section>
      )
    case 'footer':
      return (
        <footer id={anchor} className="border-t border-[var(--border)] px-5 py-10">
          <div className="mx-auto flex max-w-[var(--maxw)] flex-col gap-4 text-sm @3xl:flex-row @3xl:items-center @3xl:justify-between">
            <div>
              <T ctx={ctx} b={b} path="brand" as="div" className="font-bold" />
              <T ctx={ctx} b={b} path="text" as="div" multiline className="mt-1 whitespace-pre-line text-[var(--muted)]" />
            </div>
            <div className="flex gap-4 text-[var(--muted)]">
              {s(p.instagram) && <a className="flex items-center gap-1 hover:text-[var(--p)]" target="_blank" rel="noreferrer" href={`https://instagram.com/${s(p.instagram).replace('@', '')}`}><AtSign className="h-4 w-4" />{s(p.instagram)}</a>}
              {s(p.email) && <a className="flex items-center gap-1 hover:text-[var(--p)]" href={`mailto:${s(p.email)}`}><Mail className="h-4 w-4" />{s(p.email)}</a>}
            </div>
          </div>
        </footer>
      )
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
      if (content.theme.card !== 'glass' && content.theme.card !== 'shadow') style['--card-bg'] = c.bg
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
  const pad = { none: ['0rem', '0rem'], sm: ['2.5rem', '3.5rem'], md: null, lg: ['6rem', '9rem'], xl: ['8rem', '12rem'] }[st?.padding ?? 'md']
  if (pad) Object.assign(style, { '--py': pad[0], '--py-lg': pad[1] })
  if (st?.width && st.width !== 'auto') style['--maxw'] = { narrow: '48rem', normal: '72rem', wide: '84rem', full: '100%' }[st.width]
  if (st?.align === 'left') Object.assign(style, { '--align': 'left', '--mx': '0' })
  if (st?.divider === 'top' || st?.divider === 'both') cls += ' border-t border-[var(--border)]'
  if (st?.divider === 'bottom' || st?.divider === 'both') cls += ' border-b border-[var(--border)]'
  if (st?.show === 'desktop') cls += ' hidden @3xl:block'
  if (st?.show === 'mobile') cls += ' @3xl:hidden'
  return { style: style as CSSProperties, cls }
}

/** Animasi saat bagian masuk layar */
function Reveal({ anim, children, disabled }: { anim?: BlockStyle['anim']; children: ReactNode; disabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(disabled || !anim || anim === 'none')
  useEffect(() => {
    if (shown || !ref.current) return
    if (typeof IntersectionObserver === 'undefined') { setShown(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect() } }, { threshold: 0.12 })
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
  entryHref?: Ctx['entryHref']
  /** Hanya tampilkan blok tertentu (dipakai halaman detail) */
  filter?: (b: Block) => boolean
  /** Konten tambahan yang disisipkan setelah navigasi */
  slot?: ReactNode
  homeHref?: string
}

export default function Renderer({ content, globals, collections, preview = false, showBadge, selectedId, onSelect, onEdit, onSubmitLead, onTrack, entryHref, filter, slot, homeHref }: Props) {
  const ctx: Ctx = { content, preview, collections: collections ?? {}, onSubmitLead, onTrack, onEdit, entryHref, homeHref }
  useEffect(() => { ensureFonts([content.theme.font, content.theme.headingFont]) }, [content.theme.font, content.theme.headingFont])
  const used = new Set<string>()
  let blocks = resolveBlocks(content.blocks, globals)
  if (filter) blocks = blocks.filter(filter)
  const slotAt = slot ? Math.max(0, blocks.map((b) => b.type).lastIndexOf('navbar') + 1) : -1

  const nodes = blocks.map((b) => {
    if (b.hidden && !onSelect) return null
    let anchor = b.style?.anchor?.trim().replace(/[^a-z0-9-]/gi, '') || ANCHORS[b.type]
    if (anchor && used.has(anchor)) anchor = undefined
    if (anchor) used.add(anchor)
    const { style, cls } = sectionStyle(b.style, content)
    const inner = <Reveal anim={b.style?.anim ?? content.theme.anim} disabled={!!onSelect}>{renderBlock(b, ctx, anchor)}</Reveal>
    const isNav = b.type === 'navbar' && b.props.sticky !== 'no'
    const node = <div style={style} className={`${cls} ${isNav ? 'sticky top-0 z-40' : ''}`}>{inner}</div>
    if (!onSelect) return <div key={b.id} className={isNav ? 'contents' : undefined}>{node}</div>
    const badges = [b.hidden && 'DISEMBUNYIKAN', b.globalId && 'GLOBAL', b.style?.show === 'desktop' && 'DESKTOP SAJA', b.style?.show === 'mobile' && 'HP SAJA'].filter(Boolean)
    return (
      <div key={b.id} onClickCapture={() => onSelect(b.id)}
        className={`relative cursor-pointer outline-offset-[-2px] ${b.hidden ? 'opacity-35' : ''} ${selectedId === b.id ? 'outline outline-2 outline-indigo-500' : 'hover:outline hover:outline-1 hover:outline-indigo-300'}`}>
        {badges.length > 0 && (
          <div className="pointer-events-none absolute left-2 top-2 z-50 flex gap-1">
            {badges.map((t) => <span key={String(t)} className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${t === 'GLOBAL' ? 'bg-violet-600' : 'bg-slate-900'}`}>{t}</span>)}
          </div>
        )}
        {/* di editor, "hanya desktop/HP" tetap terlihat agar bisa diedit */}
        <div style={style} className={cls.replace(/hidden @3xl:block|@3xl:hidden/g, '')}>{inner}</div>
      </div>
    )
  })
  if (slotAt >= 0) nodes.splice(slotAt, 0, <div key="__slot">{slot}</div>)

  return (
    <div data-lk-root className="@container min-h-full" style={themeStyle(content)}>
      {content.customCss && !onSelect && <style>{sanitizeCss(content.customCss)}</style>}
      {nodes}
      {blocks.length === 0 && !slot && (
        <div className="flex min-h-[60vh] items-center justify-center p-10 text-center text-[var(--muted)]">Belum ada blok. Tambahkan blok dari panel kiri.</div>
      )}
      {showBadge && (
        <a href="/" target="_blank" rel="noreferrer" className="fixed bottom-4 right-4 z-50 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
          ⚡ Dibuat dengan {APP_NAME}
        </a>
      )}
    </div>
  )
}

