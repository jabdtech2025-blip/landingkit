/**
 * Cloudflare R2 (S3-compatible) — URL bertanda tangan AWS Signature V4, tanpa pustaka tambahan.
 * Berjalan di Deno (Edge Function) maupun Node 20+ (untuk pengujian), karena hanya memakai WebCrypto.
 */

export interface S3Config {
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
export const uriEncode = (s: string, keepSlash = false) =>
  [...enc.encode(s)].map((b) => {
    const c = String.fromCharCode(b)
    if (/[A-Za-z0-9\-_.~]/.test(c) || (keepSlash && c === '/')) return c
    return '%' + b.toString(16).toUpperCase().padStart(2, '0')
  }).join('')

export const amzDate = (d = new Date()) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/**
 * Membuat URL bertanda tangan (query-string auth).
 * `headers` = header yang ikut ditandatangani (selain host), mis. { 'content-type': 'image/webp', 'content-length': '12345' }:
 * pengunggah wajib mengirim nilai yang persis sama, sehingga jenis & ukuran file tidak bisa diganti.
 */
export async function presign(cfg: S3Config, method: string, key: string, opts: { expires?: number; headers?: Record<string, string>; date?: Date } = {}) {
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
export function r2FromEnv(get: (k: string) => string | undefined): (S3Config & { publicUrl: string }) | null {
  const account = get('R2_ACCOUNT_ID'), id = get('R2_ACCESS_KEY_ID'), secret = get('R2_SECRET_ACCESS_KEY')
  const bucket = get('R2_BUCKET'), pub = get('R2_PUBLIC_URL')
  if (!account || !id || !secret || !bucket || !pub) return null
  return { endpoint: `https://${account}.r2.cloudflarestorage.com`, bucket, accessKeyId: id, secretAccessKey: secret, region: 'auto', publicUrl: pub.replace(/\/+$/, '') }
}
