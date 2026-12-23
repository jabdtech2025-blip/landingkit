// Unggahan foto ke Cloudflare R2 lewat URL bertanda tangan (file tidak melewati server ini).
// Deploy: supabase functions deploy media-r2
// Secret: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL
// Tanpa secret → { enabled:false } dan aplikasi otomatis memakai Supabase Storage seperti biasa.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/midtrans.ts'
import { presign, r2FromEnv } from '../_shared/r2.ts'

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
