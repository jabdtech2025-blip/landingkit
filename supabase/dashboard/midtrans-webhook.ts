// ============================================================================
// Edge Function "midtrans-webhook" — VERSI SATU FILE untuk Supabase Dashboard
// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/midtrans-webhook/index.ts,
// lalu jalankan: npm run build:dashboard
//
// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
//   • Nama fungsi: midtrans-webhook
//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function
//   • WAJIB: setelah deploy, buka Details → matikan "Enforce JWT Verification" → Save
// ============================================================================
// Menerima HTTP Notification dari Midtrans, memverifikasi, lalu melunasi tagihan & mengaktifkan paket.
// Deploy TANPA verifikasi JWT (Midtrans tidak mengirim token Supabase):
//   supabase functions deploy midtrans-webhook --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2'

// ── Kode bersama: supabase/functions/_shared/midtrans.ts ──
const __shared_midtrans = (() => {
  // Konfigurasi bersama untuk Edge Function Midtrans (Deno)
  const MIDTRANS_SERVER_KEY = Deno.env.get('MIDTRANS_SERVER_KEY') ?? ''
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

  /** Bandingkan string tanpa bocor waktu (timing-safe) */
  function safeEqual(a: string, b: string) {
    if (a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
    return diff === 0
  }
  return { MIDTRANS_SERVER_KEY, IS_PRODUCTION, APP_URL, SNAP_URL, API_BASE, midtransHeaders, corsHeaders, json, sha512Hex, safeEqual }
})()

const { API_BASE, MIDTRANS_SERVER_KEY, midtransHeaders, safeEqual, sha512Hex } = __shared_midtrans

const adminDb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const text = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/plain' } })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return text('Metode tidak didukung', 405)
  if (!MIDTRANS_SERVER_KEY) return text('MIDTRANS_SERVER_KEY belum diatur', 500)

  let n: Record<string, string>
  try { n = await req.json() } catch { return text('JSON tidak valid', 400) }
  const { order_id, status_code, gross_amount, signature_key } = n
  if (!order_id || !status_code || !gross_amount || !signature_key) return text('Data tidak lengkap', 400)

  // 1) Verifikasi tanda tangan: SHA512(order_id + status_code + gross_amount + ServerKey)
  const expected = await sha512Hex(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)
  if (!safeEqual(expected, signature_key)) return text('Tanda tangan tidak valid', 403)

  // 2) Konfirmasi status terbaru langsung ke API Midtrans (sumber kebenaran)
  const res = await fetch(`${API_BASE}/v2/${encodeURIComponent(order_id)}/status`, { headers: midtransHeaders() })
  const st = await res.json().catch(() => null)
  if (!res.ok || !st?.transaction_status) {
    // Notifikasi tes dari dashboard memakai order_id fiktif → anggap diterima agar tidak diulang
    if (st?.status_code === '404') return text('OK (tidak ditemukan di Midtrans)')
    console.error('Status API error', res.status, st)
    return text('Gagal cek status', 500) // Midtrans akan mengirim ulang
  }

  // 3) Lunasi / batalkan tagihan di database
  const { data, error } = await adminDb.rpc('gateway_settle', {
    p_number: st.order_id,
    p_status: st.transaction_status,
    p_fraud: st.fraud_status ?? null,
    p_amount: Number(st.gross_amount),
    p_payload: st,
  })
  if (error) { console.error('gateway_settle', error); return text('Gagal memproses', 500) }
  console.log('midtrans', st.order_id, st.transaction_status, '→', data)
  return text(`OK ${data}`)
})
