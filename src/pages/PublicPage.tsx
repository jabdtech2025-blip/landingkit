import { SITE_PATTERNS, dateLocale, startTranslator } from '../i18n'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ExternalLink, Flag, Loader2, Lock, MessageCircle, MessageSquare, X } from 'lucide-react'
import { normalizeContent } from '../lib/content'
import Renderer, { btnClass, entryView, themeStyle, waLink } from '../blocks/Renderer'
import { BLOCKS } from '../blocks/schema'
import { api, trafficSource } from '../lib/api'
import { HASH } from '../lib/urls'
import { Markdown } from '../lib/markdown'
import type { PageComment, PublicCollection, PublicEntry, PublicPage as PP, Wish } from '../types'
import { installTracking, trackEvent } from '../lib/tracking'


function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let m = document.querySelector(`meta[${attr}="${key}"]`)
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m) }
  m.setAttribute('content', value)
}

export function applySeo(title: string, description: string, image?: string, extra?: { favicon?: string; noindex?: boolean }) {
  if (title) document.title = title
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', location.href.split('#')[0])
  if (image && !image.startsWith('data:')) setMeta('property', 'og:image', image.replace(/#fp=.*$/, ''))
  setMeta('name', 'robots', extra?.noindex ? 'noindex, nofollow' : 'index, follow')
  if (extra?.favicon && !extra.favicon.startsWith('data:')) {
    let l = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l) }
    l.href = extra.favicon.replace(/#fp=.*$/, '')
  }
}

/** Varian A/B tetap untuk pengunjung yang sama */
function useVariant(pageId: string, enabled: boolean): 'A' | 'B' | undefined {
  return useMemo(() => {
    if (!enabled) return undefined
    const key = `lk-ab-${pageId}`
    try {
      const saved = localStorage.getItem(key)
      if (saved === 'A' || saved === 'B') return saved
      const v = Math.random() < 0.5 ? 'A' : 'B'
      localStorage.setItem(key, v)
      return v
    } catch { return Math.random() < 0.5 ? 'A' : 'B' }
  }, [pageId, enabled])
}

const REASONS = ['Penipuan / phishing', 'Menyamar sebagai merek atau orang lain', 'Konten terlarang / SARA', 'Pelanggaran hak cipta', 'Lainnya']
function ReportDialog({ pageId, onClose }: { pageId: string; onClose: () => void }) {
  const [reason, setReason] = useState(REASONS[0])
  const [detail, setDetail] = useState('')
  const [contact, setContact] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')
  async function send(e: React.FormEvent) {
    e.preventDefault(); setState('sending')
    try { await api.reportPage(pageId, reason, detail.trim().slice(0, 1000), contact.trim().slice(0, 120)); setState('done') }
    catch (x) { setErr((x as Error).message); setState('error') }
  }
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 font-sans text-neutral-900" onClick={onClose}>
      <form onSubmit={send} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-bold"><Flag className="h-4 w-4 text-red-500" />Laporkan halaman</h3><button type="button" onClick={onClose}><X className="h-4 w-4" /></button></div>
        {state === 'done' ? <p className="py-4 text-sm">Terima kasih. Tim kami akan meninjau laporan Anda.</p> : <>
          <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
          <textarea className="input" rows={3} placeholder="Jelaskan singkat (opsional)" value={detail} onChange={(e) => setDetail(e.target.value)} />
          <input className="input" placeholder="Email/WA Anda untuk tindak lanjut (opsional)" value={contact} onChange={(e) => setContact(e.target.value)} />
          {state === 'error' && <p className="text-xs text-red-600">{err}</p>}
          <button className="btn-primary w-full" disabled={state === 'sending'}>{state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Kirim laporan'}</button>
        </>}
      </form>
    </div>
  )
}


/** Awalan URL situs: '' untuk subdomain/domain sendiri, '/p/slug' untuk alamat di aplikasi */
export const siteBase = (slug: string, onHost: boolean) => (onHost ? '' : `${HASH ? '#' : ''}/p/${slug}`)

function PreviewBar() {
  return (
    <div className="sticky top-0 z-[60] bg-amber-400 px-4 py-1.5 text-center text-xs font-semibold text-amber-950">
      Pratinjau draf — belum terlihat publik. Tautan ini rahasia, bagikan hanya ke orang yang Anda percaya.
    </div>
  )
}

/**
 * Pasang kode <head> pemilik halaman (meta verifikasi, live chat). Hanya dipanggil di domain sendiri yang
 * terverifikasi — origin terpisah dari aplikasi Lamankit, sehingga skrip tidak bisa menyentuh sesi pengguna.
 */
function installHeadCode(html: string): () => void {
  const added: Element[] = []
  try {
    const doc = new DOMParser().parseFromString(`<head>${html}</head>`, 'text/html')
    for (const el of Array.from(doc.head.children)) {
      const tag = el.tagName.toLowerCase()
      if (!['meta', 'link', 'script', 'noscript', 'style'].includes(tag)) continue
      // skrip hasil DOMParser tidak dijalankan browser: buat ulang elemennya
      const node = tag === 'script' ? document.createElement('script') : el.cloneNode(true) as Element
      if (tag === 'script') {
        for (const a of Array.from(el.attributes)) node.setAttribute(a.name, a.value)
        node.textContent = el.textContent
      }
      node.setAttribute('data-lk-head', '')
      document.head.appendChild(node)
      added.push(node)
    }
  } catch { /* kode rusak diabaikan */ }
  return () => added.forEach((n) => n.remove())
}

/** Bahasa teks sistem halaman publik: <html lang> + penerjemah kamus situs bila Inggris */
function usePageLang(lang: 'id' | 'en' | undefined) {
  useEffect(() => {
    const l = lang === 'en' ? 'en' : 'id'
    document.documentElement.lang = l
    if (l !== 'en') return
    let stop: (() => void) | undefined
    let alive = true
    import('../i18n/en-site.json').then((m) => { if (alive) stop = startTranslator(document.body, m.default as Record<string, string>, SITE_PATTERNS, false) })
    return () => { alive = false; stop?.() }
  }, [lang])
}

/** Persetujuan cookie disimpan per pemilik (berlaku untuk semua halaman situsnya) */
const consentKey = (owner: string) => `lk-consent-${owner}`
function readConsent(owner: string): string | null {
  try { return localStorage.getItem(consentKey(owner)) } catch { return null }
}
function ConsentBanner({ ownerId, text, link, onAccept }: { ownerId: string; text?: string; link?: string; onAccept: () => void }) {
  const [shown, setShown] = useState(() => readConsent(ownerId) === null)
  if (!shown) return null
  const answer = (v: 'yes' | 'no') => {
    try { localStorage.setItem(consentKey(ownerId), v) } catch { /* abaikan */ }
    setShown(false)
    if (v === 'yes') onAccept()
  }
  return (
    <div role="dialog" aria-label="Persetujuan cookie" className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-xl rounded-2xl border border-neutral-200 bg-white p-4 font-sans text-sm text-neutral-800 shadow-2xl sm:flex sm:items-center sm:gap-4">
      <p className="flex-1">{text || 'Kami memakai cookie untuk mengukur kunjungan & iklan agar layanan kami makin baik.'}{link && <> <a href={link} className="font-medium underline">Kebijakan privasi</a></>}</p>
      <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
        <button type="button" onClick={() => answer('no')} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-50">Tolak</button>
        <button type="button" onClick={() => answer('yes')} className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700">Setuju</button>
      </div>
    </div>
  )
}

/** Halaman berkata sandi: minta sandi, lalu ambil ulang isinya dari server (sandi diingat selama tab terbuka) */
function PasswordGate({ raw, children }: { raw: PP; children: (d: PP) => ReactNode }) {
  const key = `lk-pw-${raw.page.id}`
  const [open, setOpen] = useState<PP | null>(null)
  const [pw, setPw] = useState('')
  const [state, setState] = useState<'idle' | 'checking' | 'wrong' | 'error'>('idle')
  const content = useMemo(() => normalizeContent(raw.page.content), [raw])
  const tryPw = useCallback(async (value: string, silent = false) => {
    setState('checking')
    try {
      const q = { slug: raw.page.slug, password: value }
      const d = raw.page.sub_path ? await api.getPublicSubpage({ ...q, sub: raw.page.sub_path }) : await api.getPublicPage(q)
      if (d && !d.locked) { try { sessionStorage.setItem(key, value) } catch { /* abaikan */ } setOpen(d); return }
      setState(silent ? 'idle' : 'wrong')
    } catch { setState(silent ? 'idle' : 'error') }
  }, [raw, key])
  useEffect(() => {
    applySeo(content.seo.title || raw.page.title, 'Halaman ini dilindungi kata sandi.', undefined, { noindex: true })
    let saved = ''
    try { saved = sessionStorage.getItem(key) ?? '' } catch { /* abaikan */ }
    if (saved) void tryPw(saved, true) // eslint-disable-line react-hooks/set-state-in-effect
  }, [key, tryPw, content, raw.page.title])
  if (open) return <>{children(open)}</>
  return (
    <div data-lk-root style={themeStyle(content)} className="grid min-h-screen place-items-center bg-[var(--bg)] p-5 text-[var(--fg)] [font-family:var(--font-b)]">
      <form onSubmit={(e) => { e.preventDefault(); if (pw) void tryPw(pw) }} className="lk-card w-full max-w-sm rounded-[var(--r2)] p-7 text-center">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[var(--p)] text-[var(--on-p)]"><Lock className="h-5 w-5" /></div>
        <h1 className="text-xl font-bold [font-family:var(--font-h)]">{content.seo.title || raw.page.title}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Halaman ini dilindungi. Masukkan kata sandi yang Anda terima.</p>
        <input type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setState('idle') }} aria-label="Kata sandi"
          className="mt-5 w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-center text-sm outline-none focus:border-[var(--p)]" placeholder="Kata sandi" />
        {state === 'wrong' && <p className="mt-2 text-sm text-red-500">Kata sandi salah. Coba lagi.</p>}
        {state === 'error' && <p className="mt-2 text-sm text-red-500">Gagal memeriksa. Periksa koneksi lalu coba lagi.</p>}
        <button disabled={!pw || state === 'checking'} className={`${btnClass({ content }, 'primary', true)} mt-4 disabled:opacity-60`}>{state === 'checking' ? 'Memeriksa…' : 'Buka halaman'}</button>
      </form>
    </div>
  )
}

export function PublicView({ data, base, allowHeadCode = false }: { data: PP; base: string; allowHeadCode?: boolean }) {
  if (data.locked) return <PasswordGate raw={data}>{(d) => <PublicViewInner data={d} base={base} allowHeadCode={allowHeadCode} />}</PasswordGate>
  return <PublicViewInner data={data} base={base} allowHeadCode={allowHeadCode} />
}

function PublicViewInner({ data: raw, base, allowHeadCode = false }: { data: PP; base: string; allowHeadCode?: boolean }) {
  const isSub = !!raw.page.sub_path
  usePageLang(raw.page.content?.lang)
  const data = useMemo(() => ({ ...raw, page: { ...raw.page, content: normalizeContent(raw.page.content) } }), [raw])
  const { page } = data
  const variant = useVariant(page.id, (!!page.content.abtest?.enabled || page.content.blocks.some((b) => !!b.style?.abOf)) && !data.preview)
  const [reporting, setReporting] = useState(false)
  const [wishes, setWishes] = useState<Wish[]>([])
  const hasWishes = page.content.blocks.some((b) => b.type === 'wishes')
  useEffect(() => {
    if (!hasWishes || data.preview) return
    api.listPublicWishes(page.id).then(setWishes).catch(() => {})
  }, [hasWishes, page.id, data.preview])
  const source = useMemo(() => trafficSource(), [])
  const headCode = allowHeadCode && !data.preview ? page.content.headCode?.trim() ?? '' : ''
  useEffect(() => (headCode ? installHeadCode(headCode) : undefined), [headCode])
  useEffect(() => {
    const seo = page.content.seo
    applySeo(seo.title || page.title, seo.description, seo.ogImage, { favicon: seo.favicon, noindex: seo.noindex || data.preview })
    if (data.preview) return
    if (!page.content.tracking?.consent || readConsent(page.owner_id) === 'yes') installTracking(page.content.tracking)
    const k = `lk-view-${page.id}`
    let first = true
    try { first = !sessionStorage.getItem(k); sessionStorage.setItem(k, '1') } catch { /* abaikan */ }
    if (first) api.track(page.id, 'view', source, variant ? `ab:${variant}` : '')
  }, [page, source, data.preview, variant])
  // datang dari halaman lain dengan #bagian (mis. menu "Harga" di subhalaman → /#harga): gulir setelah isi tampil
  useEffect(() => {
    const h = decodeURIComponent(location.hash.split('#').pop() ?? '')
    if (!h || h.startsWith('/') || !/^[\w-]+$/.test(h)) return
    const t = setTimeout(() => {
      const el = document.getElementById(h); if (!el) return
      let offset = 0
      document.querySelectorAll<HTMLElement>('[data-lk-sticky]').forEach((x) => { offset = Math.max(offset, x.offsetHeight) })
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset - 8 })
    }, 150)
    return () => clearTimeout(t)
  }, [page.id])

  const tr = page.content.tracking
  const needConsent = !data.preview && !!tr?.consent && !!(tr.metaPixel || tr.ga4 || tr.gtm || tr.tiktokPixel)
  return (
    <>
      {data.preview && <PreviewBar />}
      {needConsent && <ConsentBanner ownerId={page.owner_id} text={tr?.consentText} link={tr?.consentLink} onAccept={() => installTracking(tr)} />}
      {reporting && <ReportDialog pageId={page.id} onClose={() => setReporting(false)} />}
      <Renderer
        content={page.content}
        variant={variant}
        onReport={data.preview ? undefined : () => setReporting(true)}
        globals={data.globals}
        collections={data.collections}
        showBadge={data.show_badge}
        wishes={hasWishes ? {
          list: wishes,
          submit: async (n, m) => {
            if (data.preview) throw new Error('Ini pratinjau draf — ucapan tidak dikirim.')
            await api.submitWish(page.id, n, m)
          },
        } : undefined}
        entryHref={(c, e) => `${base}/${c}/${e}`}
        siteBase={base}
        site={data.site}
        homeLink={isSub ? base || '/' : undefined}
        onTrack={data.preview ? undefined : (label) => {
          api.track(page.id, 'click', source, variant ? `${label.slice(0, 180)} ·ab:${variant}` : label)
          trackEvent({ name: 'cta', label })
        }}
        onEvent={data.preview ? undefined : trackEvent}
        onUploadFile={async (f) => {
          if (data.preview) throw new Error('Ini pratinjau draf — berkas tidak diunggah.')
          return api.uploadLeadFile(page.id, f)
        }}
        onSubmitLead={async (d) => {
          if (data.preview) throw new Error('Ini pratinjau draf — formulir tidak dikirim.')
          await api.submitLead(page.id, d, source)
          if (d._type !== 'order') trackEvent({ name: 'lead' })
        }}
      />
    </>
  )
}

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="text-6xl font-extrabold text-neutral-200">404</div>
      <p className="text-neutral-600">Halaman tidak ditemukan atau belum dipublikasikan.</p>
      <Link to="/" className="btn-primary">Ke beranda</Link>
    </div>
  )
}
/** "/lama -> /baru" per baris; cocok persis (tanpa garis miring akhir, huruf kecil) */
function findRedirect(rules: string | undefined, path: string): string {
  const norm = (x: string) => (x.trim().toLowerCase().replace(/\/+$/, '') || '/')
  for (const line of String(rules ?? '').split('\n')) {
    const [from, to] = line.split(/\s*(?:->|→|=>)\s*/)
    if (from && to && norm(from.startsWith('/') ? from : `/${from}`) === norm(path)) return to.trim().startsWith('http') ? to.trim() : `/${to.trim().replace(/^\/+/, '')}`
  }
  return ''
}

/** 404 bergaya situs: tema, judul & teks dari halaman utama, tombol kembali ke beranda situs */
function SiteNotFound({ root, base }: { root: PP; base: string }) {
  const content = useMemo(() => normalizeContent(root.page.content), [root])
  const nf = content.notFound ?? {}
  useEffect(() => { applySeo(`Halaman tidak ditemukan — ${content.seo.title || root.page.title}`, '', undefined, { favicon: content.seo.favicon, noindex: true }) }, [content, root.page.title])
  return (
    <div data-lk-root style={themeStyle(content)} className="grid min-h-screen place-items-center bg-[var(--bg)] p-6 text-center text-[var(--fg)] [font-family:var(--font-b)]">
      <div className="max-w-md">
        <div className="text-7xl font-extrabold text-[var(--p)] opacity-30 [font-family:var(--font-h)]">404</div>
        <h1 className="mt-2 text-2xl font-bold [font-family:var(--font-h)]">{nf.title || 'Halaman tidak ditemukan'}</h1>
        <p className="mt-2 text-[var(--muted)]">{nf.text || 'Mungkin tautannya salah ketik atau halaman sudah dipindahkan.'}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <a href={base || '/'} className={btnClass({ content }, 'primary')}>{nf.cta || 'Ke beranda'}</a>
          {waLink({ content }) && <a href={waLink({ content }, 'Halo, saya mencari halaman di situs Anda tetapi tidak ketemu.')} target="_blank" rel="noreferrer" className={btnClass({ content }, 'secondary')}><MessageCircle className="h-4 w-4" />Tanya via WhatsApp</a>}
        </div>
      </div>
    </div>
  )
}
const Loading = () => <div className="flex min-h-screen items-center justify-center text-neutral-400">Memuat…</div>

export default function PublicPage({ slug: forcedSlug, domain }: { slug?: string; domain?: string }) {
  const params = useParams()
  const [search] = useSearchParams()
  const token = search.get('pratinjau')
  const slug = forcedSlug ?? params.slug
  const onHost = !!forcedSlug || !!domain
  const [data, setData] = useState<PP | null | undefined>(undefined)
  useEffect(() => {
    setData(undefined)
    const req = token && slug ? api.getPreviewPage(slug, token) : api.getPublicPage(domain ? { domain } : { slug })
    req.then(setData).catch(() => setData(null))
  }, [slug, domain, token])

  if (data === undefined) return <Loading />
  if (data === null) return <NotFound />
  const review = token && slug && data.preview && search.get('review') === '1' ? { slug, token } : undefined
  return (
    <>
      <PublicView data={data} base={siteBase(data.page.slug, onHost)} allowHeadCode={!!domain} />
      {review && <ReviewOverlay slug={review.slug} token={review.token} blocks={data.page.content.blocks} />}
    </>
  )
}

/** Alamat /p/slug/:sub (atau /:sub di domain sendiri): subhalaman situs, atau daftar entri koleksi (mis. /blog) */
export function SitePage({ slug: forcedSlug, domain }: { slug?: string; domain?: string }) {
  const params = useParams()
  const [search, setSearch] = useSearchParams()
  const slug = forcedSlug ?? params.slug
  const sub = (params.sub ?? '').toLowerCase()
  const onHost = !!forcedSlug || !!domain
  const pageNo = Math.max(1, Number(search.get('hal')) || 1)
  const q = search.get('cari') ?? ''
  const [data, setData] = useState<{ kind: 'page'; d: PP } | { kind: 'list'; d: PublicCollection } | { kind: 'missing'; d: PP } | null | undefined>(undefined)
  useEffect(() => {
    let on = true
    const where = domain ? { domain } : { slug }
    ;(async () => {
      const page = await api.getPublicSubpage({ ...where, sub }).catch(() => null)
      if (page) return { kind: 'page' as const, d: page }
      const list = await api.getPublicCollection({ ...where, collection: sub, page: pageNo, q }).catch(() => null)
      if (list) return { kind: 'list' as const, d: list }
      // tidak ditemukan: cek pengalihan & halaman 404 milik situs
      const root = await api.getPublicPage(where).catch(() => null)
      if (root && !root.locked) {
        const to = findRedirect(root.page.content.redirects, `/${sub}`)
        if (to) {
          const target = /^https?:\/\//.test(to) ? to : `${siteBase(slug ?? root.page.slug, onHost)}${to === '/' ? '' : to}` || '/'
          if (/^https?:\/\//.test(target)) location.replace(target)
          else location.replace(HASH ? `${location.pathname}#${target.replace(/^#/, '')}` : target)
          return undefined
        }
        return { kind: 'missing' as const, d: root }
      }
      return null
    })().then((r) => { if (on && r !== undefined) setData(r) })
    return () => { on = false }
  }, [slug, domain, sub, pageNo, q, onHost])
  if (data === undefined) return <Loading />
  if (data === null) return <NotFound />
  // basis tautan situs = alamat halaman utama (slug di URL), bukan slug internal subhalaman
  const base = siteBase(slug ?? data.d.page.slug, onHost)
  if (data.kind === 'page') return <PublicView data={data.d} base={base} allowHeadCode={!!domain} />
  if (data.kind === 'missing') return <SiteNotFound root={data.d} base={base} />
  return <CollectionIndex data={data.d} base={base} q={q} onQuery={(v) => setSearch(v ? { cari: v } : {})} pageHref={(n) => `?${new URLSearchParams({ ...(q ? { cari: q } : {}), ...(n > 1 ? { hal: String(n) } : {}) })}`} />
}

/** Halaman daftar koleksi: kartu entri, pencarian, halaman 1·2·3 */
function CollectionIndex({ data, base, q, onQuery, pageHref }: { data: PublicCollection; base: string; q: string; onQuery: (v: string) => void; pageHref: (n: number) => string }) {
  usePageLang(data.page.content?.lang)
  const { collection: col, entries } = data
  const source = useMemo(() => trafficSource(), [])
  const [term, setTerm] = useState(q)
  const pages = Math.max(1, Math.ceil(data.total / data.per_page))
  useEffect(() => {
    const seo = data.page.content.seo
    applySeo(`${col.name} — ${seo.title || data.page.title}`, `${col.name} dari ${data.page.title}`, seo.ogImage, { favicon: seo.favicon, noindex: seo.noindex })
    installTracking(data.page.content.tracking)
    api.track(data.page.id, 'view', source, `daftar:${col.slug}`)
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = (
    <section className="px-5 py-12 @3xl:py-16">
      <div className="mx-auto max-w-[var(--maxw)]">
        <div className="mb-8 flex flex-col gap-4 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight @3xl:text-4xl">{col.name}</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">{data.total} {data.total === 1 ? 'tulisan' : 'tulisan'}{q && <> untuk “{q}”</>}</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); onQuery(term.trim()) }} className="flex gap-2">
            <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Cari…" aria-label={`Cari di ${col.name}`}
              className="w-full rounded-[var(--r)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--p)] @3xl:w-64" />
            <button className="rounded-[var(--r)] bg-[var(--p)] px-4 text-sm font-semibold text-[var(--on-p)]">Cari</button>
          </form>
        </div>
        {entries.length === 0 ? <p className="py-16 text-center text-[var(--muted)]">Belum ada tulisan{q ? ' yang cocok' : ''}.</p> : (
          <div className="grid gap-5 @md:grid-cols-2 @3xl:grid-cols-3">
            {entries.map((e) => {
              const v = entryView({ collection: col, entries: [] }, e)
              return (
                <a key={e.id} href={`${base}/${col.slug}/${e.slug}`} className="group overflow-hidden rounded-[var(--r2)] border border-[var(--border)] bg-[var(--card)]">
                  {v.image ? <img src={v.image} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" /> : <div className="aspect-[16/10] bg-gradient-to-br from-[var(--p)] to-[var(--p2)]" />}
                  <div className="p-4">
                    {v.meta && <div className={`mb-1 text-xs ${v.isDate ? 'text-[var(--muted)]' : 'font-bold text-[var(--p)]'}`}>{v.meta}</div>}
                    <h2 className="font-bold leading-snug group-hover:text-[var(--p)]">{v.title}</h2>
                    {v.excerpt && <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{v.excerpt}</p>}
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--p)]">Baca<ArrowRight className="h-3 w-3" /></span>
                  </div>
                </a>
              )
            })}
          </div>
        )}
        {pages > 1 && (
          <nav className="mt-10 flex flex-wrap justify-center gap-1.5" aria-label="Halaman">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <a key={n} href={pageHref(n)} aria-current={n === data.page_no ? 'page' : undefined}
                className={`min-w-9 rounded-[var(--r)] border px-3 py-1.5 text-center text-sm font-semibold ${n === data.page_no ? 'border-[var(--p)] bg-[var(--p)] text-[var(--on-p)]' : 'border-[var(--border)]'}`}>{n}</a>
            ))}
          </nav>
        )}
      </div>
    </section>
  )
  return (
    <Renderer content={normalizeContent(data.page.content)} globals={data.globals} showBadge={data.show_badge} siteBase={base} site={data.site} homeLink={base || '/'}
      filter={(b) => b.type === 'navbar' || b.type === 'footer'} slot={list} homeHref={base || '/'}
      onTrack={(label) => api.track(data.page.id, 'click', source, label)} onEvent={trackEvent} />
  )
}

/** Mode review klien: klik bagian untuk berkomentar, lalu "Setujui halaman". Tanpa login, lewat tautan pratinjau rahasia. */
function ReviewOverlay({ slug, token, blocks }: { slug: string; token: string; blocks: { id: string; type: string }[] }) {
  const [list, setList] = useState<PageComment[]>([])
  const [name, setName] = useState(() => { try { return localStorage.getItem('lk-review-name') ?? '' } catch { return '' } })
  const [block, setBlock] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const load = useCallback(() => { api.reviewComments(slug, token).then(setList).catch(() => {}) }, [slug, token])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('[data-lk-review]')) return
      const el = t.closest('[data-block-id]') as HTMLElement | null
      if (!el) return
      e.preventDefault(); e.stopPropagation()
      setBlock(el.dataset.blockId ?? null); setMsg('')
    }
    document.addEventListener('click', onClick, true)
    document.documentElement.setAttribute('data-review', '')
    return () => { document.removeEventListener('click', onClick, true); document.documentElement.removeAttribute('data-review') }
  }, [])
  const label = (id: string | null) => {
    const b = blocks.find((x) => x.id === id)
    return b ? (BLOCKS[b.type as keyof typeof BLOCKS]?.name ?? b.type) : 'Halaman'
  }
  const send = async (kind: 'comment' | 'approval') => {
    if (!name.trim()) { setMsg('Isi nama Anda dulu.'); return }
    if (kind === 'comment' && !body.trim()) return
    setBusy(true); setMsg('')
    try {
      try { localStorage.setItem('lk-review-name', name.trim()) } catch { /* abaikan */ }
      await api.addReviewComment(slug, token, kind === 'comment' ? block : null, name.trim(), body.trim(), kind)
      setBody(''); load(); setMsg(kind === 'approval' ? 'Terima kasih! Persetujuan Anda sudah dikirim.' : 'Komentar terkirim.')
    } catch (e) { setMsg((e as Error).message) } finally { setBusy(false) }
  }
  const forBlock = list.filter((c) => (block ? c.block_id === block : !c.block_id))
  const approved = list.some((c) => c.kind === 'approval')
  return (
    <div data-lk-review>
      <style>{`[data-review] [data-block-id]:hover{outline:2px dashed #6366f1;outline-offset:-2px;cursor:pointer}`}</style>
      <div className="fixed inset-x-0 top-0 z-[100] flex flex-wrap items-center gap-2 bg-indigo-600 px-4 py-2 text-sm text-white shadow-lg">
        <MessageSquare className="h-4 w-4" />
        <span className="flex-1"><b>Mode review</b> — klik bagian mana pun untuk memberi komentar. {list.length > 0 && `${list.length} catatan.`}</span>
        <input className="rounded-md border-0 px-2 py-1 text-sm text-neutral-900" placeholder="Nama Anda" value={name} onChange={(e) => setName(e.target.value)} />
        <button disabled={busy || approved} onClick={() => send('approval')} className="rounded-md bg-emerald-500 px-3 py-1 font-semibold hover:bg-emerald-600 disabled:opacity-60">
          {approved ? 'Sudah disetujui ✓' : 'Setujui halaman'}
        </button>
      </div>
      {msg && !block && <div className="fixed left-1/2 top-14 z-[100] -translate-x-1/2 rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white">{msg}</div>}
      {block && (
        <div className="fixed bottom-0 right-0 z-[100] flex max-h-[70vh] w-full flex-col rounded-t-2xl bg-white text-neutral-900 shadow-2xl sm:bottom-4 sm:right-4 sm:w-96 sm:rounded-2xl">
          <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
            <b className="text-sm">Komentar · {label(block)}</b>
            <button onClick={() => setBlock(null)} className="rounded p-1 hover:bg-neutral-100" aria-label="Tutup"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-4 text-sm">
            {forBlock.length === 0 ? <p className="text-neutral-400">Belum ada komentar untuk bagian ini.</p> : forBlock.map((c) => (
              <div key={c.id} className={`rounded-lg border border-neutral-200 p-2.5 ${c.resolved ? 'opacity-50' : ''}`}>
                <div className="text-xs font-semibold">{c.author_name}{c.resolved && ' · selesai'}</div>
                <p className="whitespace-pre-line">{c.body}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-neutral-100 p-3">
            <textarea className="w-full rounded-lg border border-neutral-300 p-2 text-sm" rows={3} placeholder="Tulis masukan untuk bagian ini…" value={body} onChange={(e) => setBody(e.target.value)} />
            {msg && <p className="mb-2 text-xs text-neutral-600">{msg}</p>}
            <button disabled={busy || !body.trim()} onClick={() => send('comment')} className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white disabled:opacity-50">Kirim komentar</button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Halaman detail entri koleksi (artikel, produk, dll.) */
export function EntryPage({ slug: forcedSlug, domain }: { slug?: string; domain?: string }) {
  const params = useParams()
  const slug = forcedSlug ?? params.slug
  const onHost = !!forcedSlug || !!domain
  const [data, setData] = useState<PublicEntry | null | undefined>(undefined)
  const source = useMemo(() => trafficSource(), [])
  useEffect(() => {
    setData(undefined)
    api.getPublicEntry({ slug: domain ? undefined : slug, domain, collection: params.col!, entry: params.entry! })
      .then(setData).catch(() => setData(null))
    window.scrollTo(0, 0)
  }, [slug, domain, params.col, params.entry])

  const v = data ? entryView({ collection: data.collection, entries: [] }, data.entry) : null
  const col0 = data?.collection
  usePageLang(data?.page.content?.lang)
  useEffect(() => {
    if (!data || !v) return
    applySeo(`${v.title} — ${data.page.content.seo.title || data.page.title}`, v.excerpt, v.image, { favicon: data.page.content.seo.favicon, noindex: data.page.content.seo.noindex })
    if (!data.page.content.tracking?.consent || readConsent(data.page.owner_id) === 'yes') installTracking(data.page.content.tracking)
    api.track(data.page.id, 'view', source)
    // data terstruktur untuk Google: artikel (BlogPosting) atau produk
    const priceF = col0?.fields.find((y) => y.type === 'price')
    const dateF = col0?.fields.find((y) => y.type === 'date')
    const ld = priceF && data.entry.data[priceF.key]
      ? { '@context': 'https://schema.org', '@type': 'Product', name: v.title, description: v.excerpt, image: v.image || undefined,
          offers: { '@type': 'Offer', priceCurrency: 'IDR', price: Number(String(data.entry.data[priceF.key]).replace(/\D/g, '')) || undefined, availability: 'https://schema.org/InStock' } }
      : { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: v.title, description: v.excerpt, image: v.image || undefined,
          datePublished: (dateF && data.entry.data[dateF.key]) || data.entry.created_at, dateModified: data.entry.updated_at,
          publisher: { '@type': 'Organization', name: data.page.title }, mainEntityOfPage: location.href.split('?')[0] }
    const tag = document.createElement('script'); tag.type = 'application/ld+json'; tag.dataset.lkLd = ''
    tag.textContent = JSON.stringify(ld).replace(/</g, '\\u003c')
    document.querySelectorAll('script[data-lk-ld]').forEach((x) => x.remove()); document.head.appendChild(tag)
    const price = col0?.fields.find((y) => y.type === 'price')
    if (price) trackEvent({ name: 'view_item', item: v.title, value: Number(String(data.entry.data[price.key] ?? '').replace(/\D/g, '')) || undefined })
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  if (data === undefined) return <Loading />
  if (data === null || !v) return <NotFound />
  const base = siteBase(slug ?? data.page.slug, onHost)
  const { collection: col, entry } = data
  const longs = col.fields.filter((x) => x.type === 'longtext')
  const metaKey = col.fields.find((y) => y.type === 'price' && entry.data[y.key])?.key ?? col.fields.find((y) => y.type === 'date' && entry.data[y.key])?.key
  const facts = col.fields.filter((x) => ['number', 'url', 'boolean', 'price', 'date'].includes(x.type) && entry.data[x.key] && x.key !== metaKey)
  const extraTexts = col.fields.filter((x) => x.type === 'text').slice(1).filter((x) => entry.data[x.key])
  const wa = waLink({ content: data.page.content }, `Halo, saya tertarik dengan "${v.title}".`)
  const rootHref = base || '/'

  const article = (
    <article className="px-5 py-12 @3xl:py-16">
      <div className="mx-auto max-w-3xl">
        <a href={`${base}/${col.slug}`} className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-[var(--muted)] hover:text-[var(--p)]"><ArrowLeft className="h-4 w-4" />Semua {col.name}</a>
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--p)]">{col.name}</div>
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight @3xl:text-5xl">{v.title}</h1>
        {v.meta && <div className={`mt-3 ${v.isDate ? 'text-sm text-[var(--muted)]' : 'text-2xl font-extrabold text-[var(--p)]'}`}>{v.meta}</div>}
        {extraTexts.length > 0 && <p className="mt-4 text-lg text-[var(--muted)]">{extraTexts.map((x) => entry.data[x.key]).join(' · ')}</p>}
        {v.image && <img src={v.image} alt={v.title} className="mt-8 aspect-[16/9] w-full rounded-[var(--r2)] object-cover shadow-lg" />}
        {facts.length > 0 && (
          <dl className="mt-8 grid gap-3 rounded-[var(--r2)] border border-[var(--border)] bg-[var(--card)] p-5 text-sm @md:grid-cols-2">
            {facts.map((x) => (
              <div key={x.key}>
                <dt className="text-xs text-[var(--muted)]">{x.label}</dt>
                <dd className="font-semibold">
                  {x.type === 'url' ? <a href={entry.data[x.key]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--p)]">Buka tautan<ExternalLink className="h-3.5 w-3.5" /></a>
                    : x.type === 'boolean' ? (entry.data[x.key] === 'ya' ? 'Ya' : 'Tidak')
                    : x.type === 'date' ? new Date(entry.data[x.key]).toLocaleDateString(dateLocale(), { dateStyle: 'long' })
                    : entry.data[x.key]}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-8 text-[17px]">{longs.map((x) => entry.data[x.key] && <Markdown key={x.key} text={entry.data[x.key]} />)}</div>
        {wa && (
          <div className="mt-10 flex flex-col items-start gap-3 rounded-[var(--r2)] bg-[var(--p)] p-6 text-[var(--on-p)] @md:flex-row @md:items-center @md:justify-between">
            <div className="font-bold">Tertarik? Tanyakan langsung ke kami.</div>
            <a href={wa} target="_blank" rel="noreferrer" onClick={() => api.track(data.page.id, 'click', source, `WA detail: ${v.title}`)}
              className="inline-flex items-center gap-2 rounded-[var(--r)] bg-[var(--on-p)] px-5 py-2.5 text-sm font-semibold text-[var(--p)]"><MessageCircle className="h-4 w-4" />Chat WhatsApp</a>
          </div>
        )}
        {data.related.length > 0 && (
          <div className="mt-14">
            <h2 className="mb-4 text-xl font-extrabold">Lainnya dari {col.name}</h2>
            <div className="grid gap-4 @md:grid-cols-3">
              {data.related.map((r) => {
                const rv = entryView({ collection: col, entries: [] }, r)
                return (
                  <a key={r.id} href={`${base}/${col.slug}/${r.slug}`} className="group overflow-hidden rounded-[var(--r)] border border-[var(--border)] bg-[var(--card)]">
                    {rv.image ? <img src={rv.image} alt="" className="aspect-[16/10] w-full object-cover" /> : <div className="aspect-[16/10] bg-gradient-to-br from-[var(--p)] to-[var(--p2)]" />}
                    <div className="p-3"><div className="text-sm font-bold group-hover:text-[var(--p)]">{rv.title}</div>
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--p)]">Baca<ArrowRight className="h-3 w-3" /></span></div>
                  </a>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </article>
  )

  return (
    <Renderer content={data.page.content} globals={data.globals} showBadge={data.show_badge} siteBase={base} site={data.site} homeLink={rootHref}
      filter={(b) => b.type === 'navbar' || b.type === 'footer'} slot={article} homeHref={rootHref}
      onTrack={(label) => api.track(data.page.id, 'click', source, label)} onEvent={trackEvent} />
  )
}
