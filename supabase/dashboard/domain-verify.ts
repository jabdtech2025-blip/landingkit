// ============================================================================
// Edge Function "domain-verify" — VERSI SATU FILE untuk Supabase Dashboard
// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/domain-verify/index.ts,
// lalu jalankan: npm run build:dashboard
//
// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
//   • Nama fungsi: domain-verify
//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function
//   • JWT verification: biarkan MENYALA (bawaan)
// ============================================================================
// Verifikasi kepemilikan domain sendiri lewat DNS TXT, lalu (opsional) tambahkan otomatis ke proyek Vercel.
// Deploy: supabase functions deploy domain-verify
// Env opsional: VERCEL_TOKEN, VERCEL_PROJECT_ID, VERCEL_TEAM_ID (bila proyek milik tim)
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
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const VERCEL_TOKEN = Deno.env.get('VERCEL_TOKEN') ?? ''
const VERCEL_PROJECT_ID = Deno.env.get('VERCEL_PROJECT_ID') ?? ''
const VERCEL_TEAM_ID = Deno.env.get('VERCEL_TEAM_ID') ?? ''

/** Baca record DNS lewat DNS-over-HTTPS (Cloudflare, cadangan Google) */
async function dns(name: string, type: 'TXT' | 'CNAME' | 'A'): Promise<string[]> {
  for (const base of ['https://cloudflare-dns.com/dns-query', 'https://dns.google/resolve']) {
    try {
      const r = await fetch(`${base}?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: 'application/dns-json' } })
      if (!r.ok) continue
      const j = await r.json() as { Answer?: { data: string }[] }
      return (j.Answer ?? []).map((a) => a.data.replace(/^"|"$/g, '').replace(/"\s+"/g, '').replace(/\.$/, '').toLowerCase())
    } catch { /* coba resolver berikutnya */ }
  }
  return []
}

async function addToVercel(domain: string): Promise<string> {
  if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID) return 'Admin perlu menambahkan domain ini di Vercel (otomatis bila VERCEL_TOKEN dipasang).'
  const q = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : ''
  const r = await fetch(`https://api.vercel.com/v10/projects/${VERCEL_PROJECT_ID}/domains${q}`, {
    method: 'POST', headers: { Authorization: `Bearer ${VERCEL_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: domain }),
  })
  if (r.ok) return 'Domain otomatis ditambahkan ke server. SSL aktif dalam beberapa menit.'
  const body = await r.json().catch(() => ({})) as { error?: { code?: string; message?: string } }
  if (body.error?.code === 'domain_already_in_use' || body.error?.code === 'domain_already_exists') return 'Domain sudah terpasang di server.'
  console.error('Vercel error', r.status, body)
  return `Domain terverifikasi, tetapi gagal ditambahkan otomatis ke server (${body.error?.message ?? r.status}). Admin akan menambahkannya manual.`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)
  const auth = req.headers.get('Authorization')
  if (!auth) return json({ error: 'Silakan masuk dulu.' }, 401)
  let body: { page_id?: string }
  try { body = await req.json() } catch { return json({ error: 'Permintaan tidak valid' }, 400) }

  // dibaca atas nama pengguna: RLS memastikan hanya pemilik/anggota tim yang bisa
  const userDb = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth } } })
  const { data: page } = await userDb.from('pages').select('id, owner_id, custom_domain, domain_verified, domain_token').eq('id', body.page_id ?? '').maybeSingle()
  if (!page) return json({ error: 'Halaman tidak ditemukan' }, 404)
  if (!page.custom_domain) return json({ error: 'Isi dan simpan domain dulu.' }, 400)
  if (page.domain_verified) return json({ verified: true, message: 'Domain sudah terverifikasi.' })

  const domain = page.custom_domain as string
  const apex = domain.replace(/^www\./, '')
  // _lamankit (baru); _lamanin tetap diterima untuk pelanggan yang memasang sebelum ganti nama
  const txt = [...await dns(`_lamankit.${apex}`, 'TXT'), ...await dns(`_lamanin.${apex}`, 'TXT')]
  if (!txt.includes(String(page.domain_token).toLowerCase())) {
    return json({ verified: false, message: txt.length
      ? `Record TXT ditemukan tetapi nilainya tidak cocok. Pastikan nilainya: ${page.domain_token}`
      : `Record TXT _lamankit.${apex} belum terbaca. Perubahan DNS bisa butuh beberapa menit hingga 24 jam.` })
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY)
  const { error } = await admin.from('pages').update({ domain_verified: true }).eq('id', page.id).eq('custom_domain', domain)
  if (error) return json({ error: error.message }, 500)
  await admin.rpc('log_action', { p_action: 'domain.verified', p_detail: domain }).then(() => {}, () => {})

  const cname = await dns(domain, 'CNAME')
  const pointed = cname.some((c) => c.endsWith('vercel-dns.com')) || (await dns(domain, 'A')).includes('76.76.21.21')
  const server = await addToVercel(domain)
  return json({ verified: true, message: `Domain terverifikasi. ${server}${pointed ? '' : ' Jangan lupa arahkan CNAME ke cname.vercel-dns.com.'}` })
})
