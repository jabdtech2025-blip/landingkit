// Konfigurasi bersama untuk Edge Function Midtrans (Deno)
export const MIDTRANS_SERVER_KEY = Deno.env.get('MIDTRANS_SERVER_KEY') ?? ''
/**
 * Signature Secret Key (Midtrans Dashboard → Settings → Access Keys).
 * Sejak 28 Okt 2026 tanda tangan notifikasi dihitung dengan kunci ini, bukan lagi dengan Server Key.
 * Akun lama: nilainya awalnya sama dengan Server Key lama, jadi boleh dikosongkan.
 */
export const MIDTRANS_SIGNATURE_KEY = Deno.env.get('MIDTRANS_SIGNATURE_KEY') ?? ''
export const IS_PRODUCTION = Deno.env.get('MIDTRANS_IS_PRODUCTION') === 'true'
export const APP_URL = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '')

export const SNAP_URL = IS_PRODUCTION
  ? 'https://app.midtrans.com/snap/v1/transactions'
  : 'https://app.sandbox.midtrans.com/snap/v1/transactions'
export const API_BASE = IS_PRODUCTION ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'

/** Header Basic Auth: Server Key sebagai username, password kosong */
export const midtransHeaders = () => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  Authorization: 'Basic ' + btoa(MIDTRANS_SERVER_KEY + ':'),
})

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

export async function sha512Hex(text: string) {
  const buf = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Cek signature_key notifikasi: SHA512(order_id + status_code + gross_amount + kunci).
 * Dicoba dengan Signature Secret Key, lalu Server Key (akun lama / masa peralihan rotasi kunci).
 */
export async function validSignature(n: { order_id: string; status_code: string; gross_amount: string; signature_key: string }) {
  for (const key of [MIDTRANS_SIGNATURE_KEY, MIDTRANS_SERVER_KEY]) {
    if (!key) continue
    if (safeEqual(await sha512Hex(n.order_id + n.status_code + n.gross_amount + key), n.signature_key)) return true
  }
  return false
}

/** Bandingkan string tanpa bocor waktu (timing-safe) */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
