// ============================================================================
// Edge Function "ai-generate" — VERSI SATU FILE untuk Supabase Dashboard
// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/ai-generate/index.ts,
// lalu jalankan: npm run build:dashboard
//
// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
//   • Nama fungsi: ai-generate
//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function
//   • JWT verification: biarkan MENYALA (bawaan)
// ============================================================================
// Penulis AI berbahasa Indonesia untuk editor (teks per kolom & isi satu halaman).
// Deploy: supabase functions deploy ai-generate
// Env wajib : AI_API_KEY
// Env opsi  : AI_PROVIDER = "openai" (bawaan, juga untuk layanan kompatibel OpenAI) atau "anthropic"
//             AI_BASE_URL (bawaan https://api.openai.com/v1), AI_MODEL, AI_DAILY_LIMIT (bawaan 40 per pengguna/hari)
// Aktifkan juga di frontend: VITE_AI_ENABLED=true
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

const KEY = Deno.env.get('AI_API_KEY') ?? ''
const PROVIDER = (Deno.env.get('AI_PROVIDER') ?? 'openai').toLowerCase()
const BASE = (Deno.env.get('AI_BASE_URL') ?? 'https://api.openai.com/v1').replace(/\/$/, '')
const MODEL = Deno.env.get('AI_MODEL') ?? (PROVIDER === 'anthropic' ? 'claude-haiku-5-5' : 'gpt-4o-mini')
const LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') ?? 40)

const SYSTEM = `Anda copywriter landing page untuk UMKM Indonesia. Tulis dalam bahasa Indonesia yang natural, jelas, dan meyakinkan.
Aturan: jangan mengarang testimoni, angka statistik, penghargaan, atau klaim yang tidak diberikan pengguna; untuk testimoni dan angka, pakai penanda seperti "[isi ulasan pelanggan asli]" atau "[angka]".
Hindari klaim berlebihan ("terbaik", "nomor 1", "100% dijamin") kecuali pengguna menyebutnya. Jangan memakai emoji kecuali sudah ada di teks asli.`

async function complete(prompt: string, maxTokens: number): Promise<string> {
  if (PROVIDER === 'anthropic') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, system: SYSTEM, messages: [{ role: 'user', content: prompt }] }),
    })
    const j = await r.json() as { content?: { text?: string }[]; error?: { message?: string } }
    if (!r.ok) throw new Error(j.error?.message ?? `AI error ${r.status}`)
    return (j.content ?? []).map((c) => c.text ?? '').join('').trim()
  }
  const r = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, temperature: 0.7, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }] }),
  })
  const j = await r.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string } }
  if (!r.ok) throw new Error(j.error?.message ?? `AI error ${r.status}`)
  return (j.choices?.[0]?.message?.content ?? '').trim()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)
  if (!KEY) return json({ error: 'Penulis AI belum diaktifkan admin.' }, 503)
  const auth = req.headers.get('Authorization')
  if (!auth) return json({ error: 'Silakan masuk dulu.' }, 401)

  const url = Deno.env.get('SUPABASE_URL')!
  const userDb = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
  const { data: { user } } = await userDb.auth.getUser()
  if (!user) return json({ error: 'Sesi berakhir, silakan masuk lagi.' }, 401)

  // kuota harian per pengguna
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const today = new Date().toISOString().slice(0, 10)
  const { data: use } = await admin.from('ai_usage').select('calls').eq('user_id', user.id).eq('day', today).maybeSingle()
  if ((use?.calls ?? 0) >= LIMIT) return json({ error: `Kuota AI hari ini habis (${LIMIT}×). Coba lagi besok.` }, 429)

  let task: { kind?: 'field' | 'page'; label?: string; current?: string; context?: string }
  try { task = await req.json() } catch { return json({ error: 'Permintaan tidak valid' }, 400) }
  const ctx = String(task.context ?? '').slice(0, 6000)

  try {
    let text: string
    if (task.kind === 'page') {
      text = await complete(`Tulis ulang semua teks halaman berikut agar sesuai dengan usaha ini. Data usaha & struktur halaman (JSON):
${ctx}

Kembalikan HANYA JSON dengan bentuk {"seo":{"title":"…","description":"…"},"blocks":[{…}, …]} — "blocks" berurutan sama persis dengan input,
berisi kunci teks yang sama (string, atau array objek untuk daftar). Jangan sertakan kunci "type", gambar, atau tautan. Judul SEO maks 60 karakter, deskripsi maks 155 karakter.`, 3500)
    } else {
      const label = String(task.label ?? 'Teks').slice(0, 80)
      const cur = String(task.current ?? '').slice(0, 1500)
      text = await complete(`${cur ? `Perbaiki teks untuk kolom "${label}" agar lebih jelas dan menjual, panjangnya kurang lebih sama:\n"${cur}"` : `Tulis teks untuk kolom "${label}".`}
Konteks halaman: ${ctx || '-'}
Balas HANYA dengan teks hasilnya, tanpa tanda kutip atau penjelasan.`, 400)
      text = text.replace(/^["“]|["”]$/g, '')
    }
    await admin.from('ai_usage').upsert({ user_id: user.id, day: today, calls: (use?.calls ?? 0) + 1 })
    return json({ text })
  } catch (e) {
    console.error('AI error', e)
    return json({ error: 'Penulis AI sedang gangguan, coba lagi.' }, 502)
  }
})
