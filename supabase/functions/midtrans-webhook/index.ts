// Menerima HTTP Notification dari Midtrans, memverifikasi, lalu melunasi tagihan & mengaktifkan paket.
// Deploy TANPA verifikasi JWT (Midtrans tidak mengirim token Supabase):
//   supabase functions deploy midtrans-webhook --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2'
import { API_BASE, MIDTRANS_SERVER_KEY, midtransHeaders, safeEqual, sha512Hex } from '../_shared/midtrans.ts'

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
