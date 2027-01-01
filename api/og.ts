// Meta tag (judul, deskripsi, gambar) untuk crawler pratinjau link: WhatsApp, Facebook, Telegram, X, LinkedIn, dll.
// Crawler tidak menjalankan JavaScript, jadi halaman pelanggan dirender ringkas di server.
// Dipanggil lewat rewrite di vercel.json hanya untuk user-agent crawler; pengunjung biasa tetap mendapat aplikasi.
const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL ?? ''
const ANON = process.env.VITE_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? ''
const ROOT = (process.env.VITE_ROOT_DOMAIN ?? 'lamankit.web.id').toLowerCase()
const APP = 'Lamankit'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const clean = (u?: string) => (u && !u.startsWith('data:') ? u.replace(/#fp=.*$/, '') : '')

interface Block { type: string; hidden?: boolean; props?: Record<string, unknown>; style?: { bg?: string; bgImage?: string } }
interface Payload { page: { title: string; slug: string; sub_path?: string; content: { seo?: { title?: string; description?: string; ogImage?: string; favicon?: string; noindex?: boolean }; blocks?: Block[] } } }

interface EntryPayload { collection: { name: string; fields: { key: string; type: string }[] }; entry: { slug: string; data: Record<string, unknown> } }

async function call<T>(fn: string, body: Record<string, unknown>): Promise<T | null> {
  if (!SUPABASE_URL || !ANON) return null
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  return r.ok ? (await r.json()) as T | null : null
}

async function rpc(body: Record<string, string | null>): Promise<Payload | null> {
  if (!SUPABASE_URL || !ANON) return null
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_page`, {
    method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  return r.ok ? (await r.json()) as Payload | null : null
}

function firstImage(blocks: Block[]): string {
  for (const b of blocks) {
    if (b.hidden) continue
    if (b.style?.bg === 'image' && b.style.bgImage) return b.style.bgImage
    const p = b.props ?? {}
    for (const k of ['image', 'photo', 'cover', 'bgImage']) if (typeof p[k] === 'string' && p[k]) return p[k] as string
    if (Array.isArray(p.items)) { const it = (p.items as Record<string, string>[]).find((x) => x.image); if (it) return it.image }
  }
  return ''
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const host = (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host).toLowerCase().split(':')[0]
  const path = url.searchParams.get('path') ?? '/'
  let query: Record<string, string | null> | null = null
  const m = path.match(/^\/p\/([a-z0-9-]+)/)
  if (m) query = { p_slug: m[1], p_domain: null }
  else if (host.endsWith(`.${ROOT}`) && !host.slice(0, -ROOT.length - 1).includes('.')) query = { p_slug: host.slice(0, -ROOT.length - 1), p_domain: null }
  else if (host !== ROOT && !host.endsWith('.vercel.app') && host !== 'localhost') query = { p_slug: null, p_domain: host.replace(/^www\./, '') }

  // segmen setelah situs: /tentang (subhalaman/daftar koleksi) atau /blog/judul (detail entri)
  const rest = (m ? path.slice(m[0].length) : path).split('?')[0].split('/').filter(Boolean).slice(0, 2)
  let data = query ? await rpc(query) ?? (query.p_domain ? await rpc({ p_slug: null, p_domain: host }) : null) : null
  let extraTitle = '', extraDesc = '', extraImage = ''
  if (data && query && rest.length) {
    const where = data.page ? { p_slug: data.page.slug, p_domain: null } : query
    if (rest.length === 1) {
      const sub = await call<Payload>('get_public_subpage', { ...where, p_sub: rest[0] })
      if (sub?.page) data = sub
      else {
        const list = await call<{ collection: { name: string } }>('get_public_collection', { ...where, p_collection: rest[0], p_page: 1, p_q: null })
        if (list) extraTitle = list.collection.name; else data = null
      }
    } else {
      const ent = await call<EntryPayload>('get_public_entry', { ...where, p_collection: rest[0], p_entry: rest[1] })
      if (ent) {
        const f = ent.collection.fields
        const val = (t: string) => { const k = f.find((x) => x.type === t && ent.entry.data[x.key]); return k ? String(ent.entry.data[k.key]) : '' }
        extraTitle = val('text') || ent.entry.slug
        extraDesc = (f.filter((x) => x.type === 'text').slice(1).map((x) => ent.entry.data[x.key]).find(Boolean) as string | undefined) ?? val('longtext').replace(/[#*_>[\]()`]/g, '').slice(0, 200)
        extraImage = clean(val('image'))
      } else data = null
    }
  }
  const pageUrl = `https://${host}${path === '/' ? '' : path}`
  let title = `${APP} — Buat landing page dalam hitungan menit`
  let desc = 'Platform landing page, CMS, dan CRM leads untuk UMKM, penyedia jasa, kreator, dan agensi di Indonesia.'
  let image = '', favicon = '', noindex = false, h1 = title, jsonLd = ''
  // halaman milik aplikasi Lamankit sendiri (beranda, galeri, bantuan): gambar & judul merek
  if (!query) {
    image = `https://${host}/og/lamankit.jpg`
    const p0 = path.split('?')[0].replace(/\/+$/, '')
    if (p0 === '/contoh') { title = `Contoh halaman — template siap pakai ${APP}`; desc = `Lihat contoh landing page untuk usaha, lembaga, dan undangan. Pilih satu, ganti teks & foto, langsung online — tanpa coding.` }
    else if (p0 === '/galeri') { title = `Galeri halaman pengguna — dibuat dengan ${APP}`; desc = `Halaman asli buatan pengguna ${APP}: kuliner, jasa, lembaga, undangan, dan lainnya — tanpa coding.` }
    else if (p0.startsWith('/bantuan')) { title = `Pusat bantuan & video panduan ${APP}`; desc = `Artikel singkat dan 10 video panduan memakai ${APP}, dari daftar akun sampai menerima pesanan.` }
    else if (p0 === '/daftar' || p0 === '/masuk') { title = `${p0 === '/daftar' ? 'Daftar' : 'Masuk'} — ${APP}`; desc = `Buat landing page usaha Anda gratis di ${APP}.` }
    h1 = title
  }
  if (data?.page) {
    const c = data.page.content ?? {}
    const seo = c.seo ?? {}
    const blocks = (c.blocks ?? []).filter((b) => !b.hidden)
    const hero = blocks.find((b) => b.type === 'hero' || b.type === 'cover')
    h1 = String(hero?.props?.title ?? data.page.title).replace(/\{\{\s*tamu\s*\}\}/gi, 'Anda')
    title = seo.title || data.page.title
    desc = seo.description || String(hero?.props?.subtitle ?? '').slice(0, 200)
    image = clean(seo.ogImage) || clean(firstImage(blocks))
    favicon = clean(seo.favicon)
    noindex = !!seo.noindex
    // data terstruktur Google: profil usaha (dari blok Kontak) + FAQ — hanya di halaman utama/subhalaman
    if (!extraTitle && !noindex) {
      const contact = blocks.find((b) => b.type === 'contact')?.props ?? {}
      const brand = String(blocks.find((b) => b.type === 'navbar')?.props?.brand ?? data.page.title)
      const ld: Record<string, unknown>[] = [{
        '@context': 'https://schema.org', '@type': contact.address ? 'LocalBusiness' : 'Organization', name: brand, url: pageUrl,
        ...(desc ? { description: desc } : {}), ...(image ? { image } : {}),
        ...(contact.address ? { address: String(contact.address) } : {}),
        ...(contact.phone ? { telephone: String(contact.phone) } : {}), ...(contact.email ? { email: String(contact.email) } : {}),
      }]
      const faqs = blocks.filter((b) => b.type === 'faq').flatMap((b) => (Array.isArray(b.props?.items) ? b.props.items : []) as { q?: string; a?: string }[]).filter((x) => x.q && x.a)
      if (faqs.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.slice(0, 30).map((x) => ({ '@type': 'Question', name: String(x.q), acceptedAnswer: { '@type': 'Answer', text: String(x.a) } })) })
      jsonLd = ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')
    }
    if (extraTitle) { title = `${extraTitle} — ${seo.title || data.page.title}`; h1 = extraTitle }
    if (extraDesc) desc = extraDesc
    if (extraImage) image = extraImage
  }
  // nama tamu undangan di judul (…?to=Budi)
  const guest = url.searchParams.get('to')
  if (guest && data) title = `${guest.slice(0, 40)}, Anda diundang — ${title}`

  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="canonical" href="${esc(pageUrl)}">
${favicon ? `<link rel="icon" href="${esc(favicon)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(data?.page.title ?? APP)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(pageUrl)}">
${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:image" content="${esc(image)}">` : ''}
${image && !query ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
${jsonLd}
</head><body><h1>${esc(h1)}</h1><p>${esc(desc)}</p><p><a href="${esc(pageUrl)}">${esc(pageUrl)}</a></p></body></html>`
  return new Response(html, { status: data || !query ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' } })
}
