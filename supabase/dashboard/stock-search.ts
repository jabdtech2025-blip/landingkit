// ============================================================================
// Edge Function "stock-search" — VERSI SATU FILE untuk Supabase Dashboard
// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/stock-search/index.ts,
// lalu jalankan: npm run build:dashboard
//
// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
//   • Nama fungsi: stock-search
//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function
//   • JWT verification: biarkan MENYALA (bawaan)
// ============================================================================
// Pencarian foto Unsplash lewat server: kunci API tidak pernah dikirim ke browser.
// Deploy: supabase functions deploy stock-search
// Secret: UNSPLASH_ACCESS_KEY (Access Key aplikasi di unsplash.com/developers). Tanpa secret → { enabled:false }.
// Sesuai pedoman API Unsplash: foto dipakai langsung dari URL Unsplash (hotlink), nama fotografer ditampilkan dengan tautan,
// dan endpoint "download" dipanggil setiap kali pengguna memilih foto.
import { createClient } from 'npm:@supabase/supabase-js@2'

// ── Kode bersama: supabase/functions/_shared/midtrans.ts ──
const __shared_midtrans = (() => {
  // Konfigurasi bersama untuk Edge Function Midtrans (Deno)
  const MIDTRANS_SERVER_KEY = Deno.env.get('MIDTRANS_SERVER_KEY') ?? ''
  /**
   * Signature Secret Key (Midtrans Dashboard → Settings → Access Keys).
   * Sejak 28 Okt 2026 tanda tangan notifikasi dihitung dengan kunci ini, bukan lagi dengan Server Key.
   * Akun lama: nilainya awalnya sama dengan Server Key lama, jadi boleh dikosongkan.
   */
  const MIDTRANS_SIGNATURE_KEY = Deno.env.get('MIDTRANS_SIGNATURE_KEY') ?? ''
  const IS_PRODUCTION = Deno.env.get('MIDTRANS_IS_PRODUCTION') === 'true'
  const APP_URL = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '')

  const SNAP_URL = IS_PRODUCTION
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions'
  const API_BASE = IS_PRODUCTION ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'

  /** Header Basic Auth: Server Key sebagai username, password kosong */
  const midtransHeaders = () => ({
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: 'Basic ' + btoa(MIDTRANS_SERVER_KEY + ':'),
  })

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

  async function sha512Hex(text: string) {
    const buf = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
  }

  /**
   * Cek signature_key notifikasi: SHA512(order_id + status_code + gross_amount + kunci).
   * Dicoba dengan Signature Secret Key, lalu Server Key (akun lama / masa peralihan rotasi kunci).
   */
  async function validSignature(n: { order_id: string; status_code: string; gross_amount: string; signature_key: string }) {
    for (const key of [MIDTRANS_SIGNATURE_KEY, MIDTRANS_SERVER_KEY]) {
      if (!key) continue
      if (safeEqual(await sha512Hex(n.order_id + n.status_code + n.gross_amount + key), n.signature_key)) return true
    }
    return false
  }

  /** Bandingkan string tanpa bocor waktu (timing-safe) */
  function safeEqual(a: string, b: string) {
    if (a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
    return diff === 0
  }
  return { MIDTRANS_SERVER_KEY, MIDTRANS_SIGNATURE_KEY, IS_PRODUCTION, APP_URL, SNAP_URL, API_BASE, midtransHeaders, corsHeaders, json, sha512Hex, validSignature, safeEqual }
})()

const { corsHeaders, json } = __shared_midtrans

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const KEY = Deno.env.get('UNSPLASH_ACCESS_KEY') ?? ''
const APP = 'lamankit'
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
