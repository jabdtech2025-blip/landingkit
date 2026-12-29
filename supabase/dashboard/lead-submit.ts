// ============================================================================
// Edge Function "lead-submit" — VERSI SATU FILE untuk Supabase Dashboard
// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/lead-submit/index.ts,
// lalu jalankan: npm run build:dashboard
//
// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
//   • Nama fungsi: lead-submit
//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function
//   • WAJIB: setelah deploy, buka Details → matikan "Enforce JWT Verification" → Save
// ============================================================================
// Kirim formulir/pesanan setelah token Cloudflare Turnstile diverifikasi.
// Deploy: supabase functions deploy lead-submit --no-verify-jwt   (dipanggil pengunjung tanpa login)
// Secret: TURNSTILE_SECRET (Secret Key widget Turnstile)
// Alur: browser → lead-submit (cek token ke Cloudflare) → RPC submit_lead_verified (khusus service_role)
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
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const SECRET = Deno.env.get('TURNSTILE_SECRET') ?? ''

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)
  if (!SECRET) return json({ error: 'Verifikasi anti-spam belum dikonfigurasi admin.' }, 503)

  let body: { page_id?: string; data?: Record<string, unknown>; source?: string; token?: string }
  try { body = await req.json() } catch { return json({ error: 'Data tidak valid' }, 400) }
  const { page_id, data, source = '', token } = body
  if (!page_id || !data || typeof data !== 'object' || !token) return json({ error: 'Data tidak lengkap' }, 400)

  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim()
  const form = new FormData()
  form.append('secret', SECRET)
  form.append('response', String(token))
  if (ip) form.append('remoteip', ip)
  let ok = false
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form })
    const v = await r.json() as { success?: boolean }
    ok = !!v.success
  } catch { return json({ error: 'Layanan verifikasi sedang tidak bisa dihubungi. Coba lagi sebentar.' }, 502) }
  if (!ok) return json({ error: 'Verifikasi anti-spam gagal. Muat ulang halaman lalu coba lagi.' }, 400)

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
  const { error } = await admin.rpc('submit_lead_verified', {
    p_page: page_id, p_data: data, p_source: String(source).slice(0, 80), p_ip: ip,
  })
  if (error) return json({ error: error.message }, 400)
  return json({ ok: true })
})
