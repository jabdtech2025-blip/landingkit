// Kirim formulir/pesanan setelah token Cloudflare Turnstile diverifikasi.
// Deploy: supabase functions deploy lead-submit --no-verify-jwt   (dipanggil pengunjung tanpa login)
// Secret: TURNSTILE_SECRET (Secret Key widget Turnstile)
// Alur: browser → lead-submit (cek token ke Cloudflare) → RPC submit_lead_verified (khusus service_role)
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/midtrans.ts'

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
