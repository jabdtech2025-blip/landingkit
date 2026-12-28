// ============================================================================
// Edge Function "media-r2" — VERSI SATU FILE untuk Supabase Dashboard
// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/media-r2/index.ts,
// lalu jalankan: npm run build:dashboard
//
// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
//   • Nama fungsi: media-r2
//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function
//   • JWT verification: biarkan MENYALA (bawaan)
// ============================================================================
// Unggahan foto ke Cloudflare R2 lewat URL bertanda tangan (file tidak melewati server ini).
// Deploy: supabase functions deploy media-r2
// Secret: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL
// Tanpa secret → { enabled:false } dan aplikasi otomatis memakai Supabase Storage seperti biasa.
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

// ── Kode bersama: supabase/functions/_shared/r2.ts ──
const __shared_r2 = (() => {
  /**
   * Cloudflare R2 (S3-compatible) — URL bertanda tangan AWS Signature V4, tanpa pustaka tambahan.
   * Berjalan di Deno (Edge Function) maupun Node 20+ (untuk pengujian), karena hanya memakai WebCrypto.
   */

  interface S3Config {
    endpoint: string // mis. https://<account>.r2.cloudflarestorage.com (tanpa garis miring di akhir)
    bucket: string
    accessKeyId: string
    secretAccessKey: string
    region?: string // R2 memakai "auto"
    pathStyle?: boolean // R2: true (endpoint/bucket/key)
  }

  const enc = new TextEncoder()
  const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
  const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
  async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
    const k = await crypto.subtle.importKey('raw', key as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    return crypto.subtle.sign('HMAC', k, enc.encode(msg))
  }
  /** Encoding URI sesuai aturan AWS (RFC 3986, huruf besar) */
  const uriEncode = (s: string, keepSlash = false) =>
    [...enc.encode(s)].map((b) => {
      const c = String.fromCharCode(b)
      if (/[A-Za-z0-9\-_.~]/.test(c) || (keepSlash && c === '/')) return c
      return '%' + b.toString(16).toUpperCase().padStart(2, '0')
    }).join('')

  const amzDate = (d = new Date()) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

  /**
   * Membuat URL bertanda tangan (query-string auth).
   * `headers` = header yang ikut ditandatangani (selain host), mis. { 'content-type': 'image/webp', 'content-length': '12345' }:
   * pengunggah wajib mengirim nilai yang persis sama, sehingga jenis & ukuran file tidak bisa diganti.
   */
  async function presign(cfg: S3Config, method: string, key: string, opts: { expires?: number; headers?: Record<string, string>; date?: Date } = {}) {
    const region = cfg.region ?? 'auto'
    const ep = new URL(cfg.endpoint)
    const host = cfg.pathStyle === false ? `${cfg.bucket}.${ep.host}` : ep.host
    const path = cfg.pathStyle === false ? `/${uriEncode(key, true)}` : `/${uriEncode(cfg.bucket)}/${uriEncode(key, true)}`
    const t = amzDate(opts.date)
    const day = t.slice(0, 8)
    const scope = `${day}/${region}/s3/aws4_request`
    const hdrs: Record<string, string> = { host }
    for (const [k, v] of Object.entries(opts.headers ?? {})) hdrs[k.toLowerCase()] = String(v).trim()
    const names = Object.keys(hdrs).sort()
    const q: Record<string, string> = {
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': `${cfg.accessKeyId}/${scope}`,
      'X-Amz-Date': t,
      'X-Amz-Expires': String(opts.expires ?? 600),
      'X-Amz-SignedHeaders': names.join(';'),
    }
    const qs = Object.keys(q).sort().map((k) => `${uriEncode(k)}=${uriEncode(q[k])}`).join('&')
    const canonical = [method, path, qs, names.map((n) => `${n}:${hdrs[n]}\n`).join(''), names.join(';'), 'UNSIGNED-PAYLOAD'].join('\n')
    const toSign = ['AWS4-HMAC-SHA256', t, scope, await sha256(canonical)].join('\n')
    let k: ArrayBuffer = await hmac(enc.encode('AWS4' + cfg.secretAccessKey), day)
    k = await hmac(k, region); k = await hmac(k, 's3'); k = await hmac(k, 'aws4_request')
    const sig = hex(await hmac(k, toSign))
    return `${ep.protocol}//${host}${path}?${qs}&X-Amz-Signature=${sig}`
  }

  /** Konfigurasi R2 dari secret Edge Function. null = R2 belum diaktifkan (aplikasi memakai Supabase Storage). */
  function r2FromEnv(get: (k: string) => string | undefined): (S3Config & { publicUrl: string }) | null {
    const account = get('R2_ACCOUNT_ID'), id = get('R2_ACCESS_KEY_ID'), secret = get('R2_SECRET_ACCESS_KEY')
    const bucket = get('R2_BUCKET'), pub = get('R2_PUBLIC_URL')
    if (!account || !id || !secret || !bucket || !pub) return null
    return { endpoint: `https://${account}.r2.cloudflarestorage.com`, bucket, accessKeyId: id, secretAccessKey: secret, region: 'auto', publicUrl: pub.replace(/\/+$/, '') }
  }
  return { uriEncode, amzDate, presign, r2FromEnv }
})()

const { corsHeaders, json } = __shared_midtrans
const { presign, r2FromEnv } = __shared_r2

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const R2 = r2FromEnv((k) => Deno.env.get(k))
const MAX = 10 * 1024 * 1024
const TYPES: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/avif': 'avif', 'image/svg+xml': 'svg' }

type Body =
  | { action: 'status' }
  | { action: 'sign'; workspace: string; type: string; size: number }
  | { action: 'delete'; id: string }
  | { action: 'migrate'; limit?: number }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)
  let body: Body
  try { body = await req.json() } catch { return json({ error: 'Permintaan tidak valid' }, 400) }
  if (body.action === 'status' || !R2) return json({ enabled: !!R2 })

  const auth = req.headers.get('Authorization')
  if (!auth) return json({ error: 'Silakan masuk dulu.' }, 401)
  const user = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth } } })
  const { data: u } = await user.auth.getUser()
  if (!u.user) return json({ error: 'Sesi berakhir, silakan masuk lagi.' }, 401)
  const admin = createClient(SUPABASE_URL, SERVICE_KEY)

  if (body.action === 'sign') {
    const ext = TYPES[body.type]
    if (!ext || ext === 'svg') return json({ error: 'Jenis file tidak didukung. Gunakan JPG, PNG, WebP atau GIF.' }, 400)
    const size = Math.floor(Number(body.size))
    if (!(size > 0) || size > MAX) return json({ error: 'Ukuran file maksimal 10 MB.' }, 400)
    const { data: ok } = await user.rpc('can_edit', { p_owner: body.workspace })
    if (!ok) return json({ error: 'Anda tidak punya akses untuk mengunggah ke ruang kerja ini.' }, 403)
    const key = `${body.workspace}/${crypto.randomUUID()}.${ext}`
    const url = await presign(R2, 'PUT', key, { expires: 600, headers: { 'content-type': body.type, 'content-length': String(size) } })
    return json({ enabled: true, url, key, publicUrl: `${R2.publicUrl}/${key}` })
  }

  if (body.action === 'delete') {
    // Baca lewat klien pengguna: RLS memastikan ia memang punya akses ke file ini
    const { data: m } = await user.from('media').select('id, owner_id, path, storage').eq('id', body.id).maybeSingle()
    if (!m) return json({ error: 'File tidak ditemukan.' }, 404)
    const { data: ok } = await user.rpc('can_edit', { p_owner: m.owner_id })
    if (!ok) return json({ error: 'Anda tidak punya akses untuk menghapus file ini.' }, 403)
    if (m.storage === 'r2' && m.path) {
      const r = await fetch(await presign(R2, 'DELETE', m.path, { expires: 60 }), { method: 'DELETE' })
      if (!r.ok && r.status !== 404) return json({ error: `Gagal menghapus file di R2 (${r.status}).` }, 502)
    } else if (m.path) await admin.storage.from('media').remove([m.path])
    await admin.from('media').delete().eq('id', m.id)
    return json({ ok: true })
  }

  if (body.action === 'migrate') {
    // Khusus admin: pindahkan foto lama dari Supabase Storage ke R2 sedikit demi sedikit, lalu ganti URL-nya di semua halaman
    const { data: isAdmin } = await user.rpc('is_admin')
    if (!isAdmin) return json({ error: 'Khusus admin.' }, 403)
    const limit = Math.min(Math.max(Number(body.limit) || 15, 1), 40)
    const { data: rows, error } = await admin.from('media').select('id, owner_id, url, path, size').eq('storage', 'supabase').order('created_at').limit(limit)
    if (error) return json({ error: error.message }, 500)
    let moved = 0, pages = 0
    const failed: string[] = []
    for (const m of rows ?? []) {
      try {
        if (!m.path) throw new Error('tanpa path')
        const dl = await admin.storage.from('media').download(m.path)
        if (dl.error || !dl.data) throw new Error(dl.error?.message ?? 'unduh gagal')
        const type = dl.data.type || 'image/jpeg'
        const ext = TYPES[type] ?? (m.path.split('.').pop() || 'jpg')
        const key = `${m.owner_id}/${crypto.randomUUID()}.${ext}`
        const bytes = new Uint8Array(await dl.data.arrayBuffer())
        const put = await fetch(await presign(R2, 'PUT', key, { expires: 300, headers: { 'content-type': type } }), {
          method: 'PUT', headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' }, body: bytes,
        })
        if (!put.ok) throw new Error(`R2 ${put.status}`)
        const newUrl = `${R2.publicUrl}/${key}`
        const { data: n } = await admin.rpc('replace_media_url', { p_owner: m.owner_id, p_old: m.url, p_new: newUrl })
        pages += Number(n) || 0
        await admin.from('media').update({ url: newUrl, path: key, storage: 'r2', size: bytes.byteLength || m.size }).eq('id', m.id)
        await admin.storage.from('media').remove([m.path])
        moved++
      } catch (e) {
        failed.push(`${m.id}: ${(e as Error).message}`)
      }
    }
    const { count } = await admin.from('media').select('id', { count: 'exact', head: true }).eq('storage', 'supabase')
    return json({ moved, pages, failed, remaining: count ?? 0 })
  }

  return json({ error: 'Aksi tidak dikenal' }, 400)
})
