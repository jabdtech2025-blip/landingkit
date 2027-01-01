// ============================================================================
// Edge Function "notify-lead" — VERSI SATU FILE untuk Supabase Dashboard
// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/notify-lead/index.ts,
// lalu jalankan: npm run build:dashboard
//
// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
//   • Nama fungsi: notify-lead
//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function
//   • WAJIB: setelah deploy, buka Details → matikan "Enforce JWT Verification" → Save
// ============================================================================
// Kirim notifikasi lead/pesanan baru ke pemilik halaman (email & WhatsApp).
// Dipanggil oleh fungsi database submit_lead() lewat pg_net — bukan oleh browser.
// Deploy: supabase functions deploy notify-lead --no-verify-jwt
// Env wajib : NOTIFY_SECRET (sama dengan platform_secrets.notify_secret)
// Env email : RESEND_API_KEY, NOTIFY_FROM (mis. "Lamankit <notifikasi@domainanda.com>")
// Env WA    : FONNTE_TOKEN (layanan WA gateway Fonnte; bisa diganti penyedia lain di fungsi sendWa)
// Env lain  : APP_URL (untuk tautan ke dashboard)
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

const { json, safeEqual } = __shared_midtrans

const SECRET = Deno.env.get('NOTIFY_SECRET') ?? ''
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? ''
const NOTIFY_FROM = Deno.env.get('NOTIFY_FROM') ?? ''
const FONNTE_TOKEN = Deno.env.get('FONNTE_TOKEN') ?? ''
const APP_URL = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '')

interface Payload { owner_id: string; page: string; page_id: string; kind: 'lead' | 'order'; data: Record<string, string>; source?: string }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

async function sendEmail(to: string, subject: string, text: string, html: string) {
  if (!RESEND_API_KEY || !NOTIFY_FROM) return 'email: belum dikonfigurasi'
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: NOTIFY_FROM, to: [to], subject, text, html }),
  })
  return r.ok ? 'email: terkirim' : `email: gagal ${r.status}`
}

async function sendWa(to: string, message: string) {
  if (!FONNTE_TOKEN) return 'wa: belum dikonfigurasi'
  const r = await fetch('https://api.fonnte.com/send', {
    method: 'POST', headers: { Authorization: FONNTE_TOKEN }, body: new URLSearchParams({ target: to.replace(/\D/g, '').replace(/^0/, '62'), message }),
  })
  return r.ok ? 'wa: terkirim' : `wa: gagal ${r.status}`
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)
  if (!SECRET || !safeEqual(req.headers.get('x-notify-secret') ?? '', SECRET)) return json({ error: 'Tidak diizinkan' }, 401)
  let p: Payload
  try { p = await req.json() } catch { return json({ error: 'Permintaan tidak valid' }, 400) }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: prof } = await admin.from('profiles').select('email, notify').eq('id', p.owner_id).maybeSingle()
  const n = (prof?.notify ?? {}) as { email?: string; wa?: string }
  const rows = Object.entries(p.data ?? {}).filter(([k]) => !k.startsWith('_'))
  const nama = p.data?.nama || p.data?.name || 'Pengunjung'
  const title = p.kind === 'order' ? `Pesanan baru ${p.data?.total ?? ''} dari ${nama}` : `Lead baru dari ${nama}`
  const link = APP_URL ? `${APP_URL}/dashboard/leads` : ''
  const text = `${title}\nHalaman: ${p.page}${p.source ? ` (via ${p.source})` : ''}\n\n${rows.map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join('\n')}${link ? `\n\nBuka: ${link}` : ''}`
  const html = `<h2 style="font-family:sans-serif">${esc(title)}</h2><p style="font-family:sans-serif;color:#555">Halaman: ${esc(p.page)}${p.source ? ` · via ${esc(p.source)}` : ''}</p>
<table style="font-family:sans-serif;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#777;vertical-align:top">${esc(k.replace(/_/g, ' '))}</td><td style="padding:4px 0;white-space:pre-line">${esc(v)}</td></tr>`).join('')}</table>
${link ? `<p><a href="${link}" style="font-family:sans-serif">Buka di dashboard →</a></p>` : ''}`

  const results: string[] = []
  const to = n.email || prof?.email
  if (to) results.push(await sendEmail(to, title, text, html))
  if (n.wa) results.push(await sendWa(n.wa, text))
  return json({ ok: true, results })
})
