import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ExternalLink, MessageCircle } from 'lucide-react'
import Renderer, { entryView, waLink } from '../blocks/Renderer'
import { api, trafficSource } from '../lib/api'
import { HASH } from '../lib/urls'
import { Markdown } from '../lib/markdown'
import type { PublicEntry, PublicPage as PP, Tracking, Wish } from '../types'

type W = Window & { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void; dataLayer?: unknown[] }

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let m = document.querySelector(`meta[${attr}="${key}"]`)
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m) }
  m.setAttribute('content', value)
}

export function applySeo(title: string, description: string, image?: string) {
  if (title) document.title = title
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  if (image && !image.startsWith('data:')) setMeta('property', 'og:image', image)
}

/** Pasang Meta Pixel & Google Analytics 4 jika ID diisi */
function installTracking(t: Tracking | undefined) {
  const w = window as W
  const pixel = t?.metaPixel?.replace(/\D/g, '')
  if (pixel && !w.fbq) {
    const q: unknown[][] = []
    const fbq = (...a: unknown[]) => { q.push(a) }
    Object.assign(fbq, { queue: q, loaded: true, version: '2.0', push: fbq })
    w.fbq = fbq
    const sc = document.createElement('script'); sc.async = true; sc.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(sc)
    w.fbq('init', pixel); w.fbq('track', 'PageView')
  }
  const ga = t?.ga4?.trim()
  if (ga && /^G-[A-Z0-9]+$/i.test(ga) && !w.gtag) {
    const sc = document.createElement('script'); sc.async = true; sc.src = `https://www.googletagmanager.com/gtag/js?id=${ga}`
    document.head.appendChild(sc)
    w.dataLayer = w.dataLayer || []
    w.gtag = function () { w.dataLayer!.push(arguments) } // eslint-disable-line prefer-rest-params
    w.gtag('js', new Date()); w.gtag('config', ga)
  }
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

export function PublicView({ data, base }: { data: PP; base: string }) {
  const { page } = data
  const [wishes, setWishes] = useState<Wish[]>([])
  const hasWishes = page.content.blocks.some((b) => b.type === 'wishes')
  useEffect(() => {
    if (!hasWishes || data.preview) return
    api.listPublicWishes(page.id).then(setWishes).catch(() => {})
  }, [hasWishes, page.id, data.preview])
  const source = useMemo(() => trafficSource(), [])
  useEffect(() => {
    const seo = page.content.seo
    applySeo(seo.title || page.title, seo.description, seo.ogImage)
    if (data.preview) return
    installTracking(page.content.tracking)
    const k = `lk-view-${page.id}`
    let first = true
    try { first = !sessionStorage.getItem(k); sessionStorage.setItem(k, '1') } catch { /* abaikan */ }
    if (first) api.track(page.id, 'view', source)
  }, [page, source, data.preview])

  return (
    <>
      {data.preview && <PreviewBar />}
      <Renderer
        content={page.content}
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
        onTrack={data.preview ? undefined : (label) => {
          api.track(page.id, 'click', source, label)
          ;(window as W).gtag?.('event', 'cta_click', { label })
        }}
        onSubmitLead={async (d) => {
          if (data.preview) throw new Error('Ini pratinjau draf — formulir tidak dikirim.')
          await api.submitLead(page.id, d, source)
          ;(window as W).fbq?.('track', 'Lead')
          ;(window as W).gtag?.('event', 'generate_lead')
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
  return <PublicView data={data} base={siteBase(data.page.slug, onHost)} />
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
  useEffect(() => {
    if (!data || !v) return
    applySeo(`${v.title} — ${data.page.content.seo.title || data.page.title}`, v.excerpt, v.image)
    installTracking(data.page.content.tracking)
    api.track(data.page.id, 'view', source)
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  if (data === undefined) return <Loading />
  if (data === null || !v) return <NotFound />
  const base = siteBase(data.page.slug, onHost)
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
        <a href={rootHref} className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-[var(--muted)] hover:text-[var(--p)]"><ArrowLeft className="h-4 w-4" />Kembali</a>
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
                    : x.type === 'date' ? new Date(entry.data[x.key]).toLocaleDateString('id-ID', { dateStyle: 'long' })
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
    <Renderer content={data.page.content} globals={data.globals} showBadge={data.show_badge}
      filter={(b) => b.type === 'navbar' || b.type === 'footer'} slot={article} homeHref={rootHref}
      onTrack={(label) => api.track(data.page.id, 'click', source, label)} />
  )
}
