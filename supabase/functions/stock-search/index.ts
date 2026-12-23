// Pencarian foto Unsplash lewat server: kunci API tidak pernah dikirim ke browser.
// Deploy: supabase functions deploy stock-search
// Secret: UNSPLASH_ACCESS_KEY (Access Key aplikasi di unsplash.com/developers). Tanpa secret → { enabled:false }.
// Sesuai pedoman API Unsplash: foto dipakai langsung dari URL Unsplash (hotlink), nama fotografer ditampilkan dengan tautan,
// dan endpoint "download" dipanggil setiap kali pengguna memilih foto.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/midtrans.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const KEY = Deno.env.get('UNSPLASH_ACCESS_KEY') ?? ''
const APP = 'landingkit'
const utm = (u: string) => `${u}${u.includes('?') ? '&' : '?'}utm_source=${APP}&utm_medium=referral`

interface UPhoto {
  id: string; alt_description: string | null; description: string | null; width: number; height: number; color: string | null
  urls: { raw: string; regular: string; small: string }
  links: { html: string; download_location: string }
  user: { name: string; links: { html: string } }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)
  let body: { action?: string; q?: string; page?: number; orientation?: string; download?: string }
  try { body = await req.json() } catch { return json({ error: 'Permintaan tidak valid' }, 400) }
  if (body.action === 'status' || !KEY) return json({ enabled: !!KEY })

  // Hanya pengguna yang masuk (mencegah kuota API dipakai orang lain)
  const auth = req.headers.get('Authorization')
  const user = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth ?? '' } } })
  const { data: u } = await user.auth.getUser()
  if (!u.user) return json({ error: 'Silakan masuk dulu.' }, 401)
  const h = { Authorization: `Client-ID ${KEY}`, 'Accept-Version': 'v1' }

  if (body.action === 'download') {
    // Wajib menurut pedoman Unsplash: memberi tahu bahwa foto dipakai
    let loc: URL
    try { loc = new URL(String(body.download)) } catch { return json({ error: 'Tautan tidak valid' }, 400) }
    if (loc.hostname !== 'api.unsplash.com' || !loc.pathname.startsWith('/photos/')) return json({ error: 'Tautan tidak valid' }, 400)
    await fetch(loc, { headers: h }).catch(() => null)
    return json({ ok: true })
  }

  if (body.action === 'search') {
    const q = String(body.q ?? '').trim().slice(0, 100)
    if (!q) return json({ results: [], total_pages: 0 })
    const page = Math.min(Math.max(Math.floor(Number(body.page) || 1), 1), 50)
    const p = new URLSearchParams({ query: q, page: String(page), per_page: '24', content_filter: 'high' })
    if (body.orientation && ['landscape', 'portrait', 'squarish'].includes(body.orientation)) p.set('orientation', body.orientation)
    const r = await fetch(`https://api.unsplash.com/search/photos?${p}`, { headers: h })
    if (r.status === 403 || r.status === 429) return json({ error: 'Batas pencarian foto per jam tercapai. Coba lagi nanti atau pilih dari koleksi.' }, 429)
    if (!r.ok) return json({ error: `Pencarian Unsplash gagal (${r.status}).` }, 502)
    const j = await r.json() as { total_pages: number; results: UPhoto[] }
    return json({
      total_pages: j.total_pages,
      results: j.results.map((x) => ({
        id: x.id,
        url: `${x.urls.raw}&w=1600&q=80&auto=format&fit=crop`,
        thumb: x.urls.small,
        alt: x.alt_description ?? x.description ?? '',
        color: x.color,
        credit: x.user.name,
        creditUrl: utm(x.user.links.html),
        photoUrl: utm(x.links.html),
        download: x.links.download_location,
      })),
    })
  }
  return json({ error: 'Aksi tidak dikenal' }, 400)
})
