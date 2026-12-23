import type { Profile, PlanId } from '../../types'
import { RESERVED_SLUGS, RISKY_SLUG_PARTS } from '../../config'

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)

/** Validasi slug. Admin boleh memakai slug cadangan (sama dengan aturan check_page_rules di database). */
export function validateSlug(slug: string, opts: { admin?: boolean } = {}): string | null {
  if (!/^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])?$/.test(slug))
    return 'Slug 3–40 karakter: huruf kecil, angka, dan tanda hubung.'
  if (opts.admin) return null
  if (RESERVED_SLUGS.includes(slug)) return 'Slug ini tidak tersedia.'
  if (RISKY_SLUG_PARTS.some((w) => slug.split('-').join('-').includes(w))) return 'Slug ini tidak diizinkan (mengandung kata yang rawan disalahgunakan).'
  return null
}

export function effectivePlan(p: Pick<Profile, 'plan' | 'plan_until'> | null): PlanId {
  if (!p) return 'free'
  if (p.plan !== 'free' && p.plan_until && new Date(p.plan_until) < new Date()) return 'free'
  return p.plan
}

/** Perkecil gambar di browser sebelum diunggah (maks 1600px) */
export async function compressImage(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('File harus berupa gambar.')
  if (file.type === 'image/gif') return file
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak bisa dibaca.')); i.src = url
    })
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const toBlob = (type: string) => new Promise<Blob | null>((res) => c.toBlob(res, type, quality))
    // WebP: ±25–35% lebih kecil dari JPG dan tetap mendukung transparansi. Browser lama (tanpa encoder WebP) → JPG/PNG.
    const webp = await toBlob('image/webp')
    if (webp && webp.type === 'image/webp') return webp
    const fb = await toBlob(file.type === 'image/png' ? 'image/png' : 'image/jpeg')
    if (!fb) throw new Error('Gagal memproses gambar')
    return fb
  } finally { URL.revokeObjectURL(url) }
}

export const imageExt = (type: string) => ({ 'image/webp': 'webp', 'image/png': 'png', 'image/gif': 'gif' } as Record<string, string>)[type] ?? 'jpg'

export const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(b) })

export function trafficSource(): string {
  try {
    const q = new URLSearchParams(location.search)
    const utm = q.get('utm_source')
    if (utm) return utm.toLowerCase().slice(0, 40)
    if (q.get('fbclid')) return 'facebook'
    if (q.get('gclid')) return 'google ads'
    const ref = document.referrer
    if (!ref) return 'langsung'
    const host = new URL(ref).hostname.replace(/^www\.|^m\.|^l\./, '')
    if (host === location.hostname) return 'langsung'
    if (/instagram/.test(host)) return 'instagram'
    if (/facebook|fb\./.test(host)) return 'facebook'
    if (/google\./.test(host)) return 'google'
    if (/tiktok/.test(host)) return 'tiktok'
    if (/wa\.me|whatsapp/.test(host)) return 'whatsapp'
    if (/t\.co|twitter|x\.com/.test(host)) return 'x/twitter'
    return host.slice(0, 40)
  } catch { return 'langsung' }
}
