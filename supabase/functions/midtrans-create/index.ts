// Membuat tagihan + transaksi Midtrans Snap, lalu mengembalikan URL halaman bayar.
// Deploy: supabase functions deploy midtrans-create
import { createClient } from 'npm:@supabase/supabase-js@2'
import { APP_URL, MIDTRANS_SERVER_KEY, SNAP_URL, corsHeaders, json, midtransHeaders } from '../_shared/midtrans.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)
  if (!MIDTRANS_SERVER_KEY || !APP_URL) return json({ error: 'Midtrans belum dikonfigurasi (MIDTRANS_SERVER_KEY / APP_URL).' }, 500)

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'Silakan masuk dulu.' }, 401)

  let body: { plan?: string; months?: number; voucher?: string | null }
  try { body = await req.json() } catch { return json({ error: 'Permintaan tidak valid' }, 400) }
  const plan = String(body.plan ?? '')
  const months = Number(body.months) === 12 ? 12 : 1
  const voucher = String(body.voucher ?? '').trim().toUpperCase() || null

  // klien atas nama pengguna (agar auth.uid() di database terisi) & klien service role
  const userDb = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } })
  const adminDb = createClient(SUPABASE_URL, SERVICE_KEY)

  const { data: { user } } = await userDb.auth.getUser()
  if (!user) return json({ error: 'Sesi berakhir, silakan masuk lagi.' }, 401)

  // Tagihan transfer manual yang belum lunas TIDAK dibatalkan otomatis: pelanggan mungkin sudah transfer
  // dan admin masih perlu menandainya lunas. Pelanggan diminta membatalkannya sendiri bila memang tidak jadi.
  const { data: open } = await adminDb.from('invoices').select('*').eq('user_id', user.id).eq('status', 'unpaid')
  const manual = (open ?? []).find((inv) => inv.gateway !== 'midtrans')
  if (manual) {
    return json({ error: `Masih ada tagihan transfer manual ${manual.number}. Bila sudah transfer, tunggu konfirmasi admin; bila belum, batalkan dulu tagihan itu di halaman Paket.` }, 409)
  }
  // Pakai ulang tagihan Midtrans yang masih berlaku untuk paket yang sama; tagihan Midtrans lain yang belum dibayar dibatalkan
  for (const inv of open ?? []) {
    const fresh = Date.now() - new Date(inv.created_at).getTime() < 23 * 3600 * 1000
    if (inv.payment_url && inv.plan === plan && inv.months === months && (inv.voucher_code ?? null) === voucher && fresh) {
      return json({ redirect_url: inv.payment_url, number: inv.number, reused: true })
    }
    await adminDb.from('invoices').update({ status: 'cancelled' }).eq('id', inv.id).eq('status', 'unpaid')
  }

  // Harga, promo, dan voucher dihitung di database
  const { data: inv, error } = await userDb.rpc('create_invoice', { p_plan: plan, p_months: months, p_gateway: 'midtrans', p_voucher: voucher })
  if (error || !inv) return json({ error: error?.message ?? 'Gagal membuat tagihan' }, 400)
  // Voucher 100%: tagihan langsung lunas, tidak perlu ke Midtrans
  if (inv.status === 'paid') return json({ paid: true, number: inv.number })

  const [{ data: profile }, { data: planRow }] = await Promise.all([
    adminDb.from('profiles').select('full_name, email').eq('id', user.id).single(),
    adminDb.from('plans').select('name, billing').eq('id', plan).single(),
  ])
  const itemName = `LandingKit ${planRow?.name ?? plan} ${planRow?.billing === 'once' ? 'sekali bayar' : months === 12 ? '12 bulan' : '1 bulan'}${inv.voucher_code ? ` (${inv.voucher_code})` : ''}`.slice(0, 50)

  const snapReq = {
    transaction_details: { order_id: inv.number, gross_amount: inv.amount },
    item_details: [{ id: plan.slice(0, 50), price: inv.amount, quantity: 1, name: itemName }],
    customer_details: { first_name: (profile?.full_name || profile?.email || 'Pelanggan').slice(0, 50), email: profile?.email ?? user.email },
    callbacks: { finish: `${APP_URL}/dashboard/paket?bayar=selesai&inv=${encodeURIComponent(inv.number)}` },
    expiry: { unit: 'hours', duration: 24 },
  }

  const res = await fetch(SNAP_URL, { method: 'POST', headers: midtransHeaders(), body: JSON.stringify(snapReq) })
  const snap = await res.json().catch(() => ({}))
  if (!res.ok || !snap.redirect_url) {
    await adminDb.from('invoices').update({ status: 'cancelled', gateway_status: 'snap_error', gateway_payload: snap }).eq('id', inv.id)
    console.error('Snap error', res.status, snap)
    return json({ error: 'Gagal menghubungi Midtrans. Coba lagi beberapa saat.', detail: snap?.error_messages ?? null }, 502)
  }

  await adminDb.rpc('gateway_attach', { p_invoice: inv.id, p_url: snap.redirect_url })
  return json({ redirect_url: snap.redirect_url, token: snap.token, number: inv.number })
})
