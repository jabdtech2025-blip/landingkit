// Bersama untuk fungsi Vercel (sitemap, robots, og): mengenali situs pelanggan dari host & path.
export const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL ?? ''
export const ANON = process.env.VITE_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? ''
export const ROOT = (process.env.VITE_ROOT_DOMAIN ?? 'landingkit.id').toLowerCase()

export function hostOf(request: Request) {
  const url = new URL(request.url)
  return (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host).toLowerCase().split(':')[0]
}

/** Host milik aplikasi LandingKit sendiri (bukan situs pelanggan) */
export const isAppHost = (host: string) => host === ROOT || host === `www.${ROOT}` || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1'

/** Situs pelanggan yang dilayani di host ini: subdomain slug.ROOT atau domain sendiri */
export function siteOfHost(host: string): { p_slug: string | null; p_domain: string | null } | null {
  if (isAppHost(host)) return null
  if (host.endsWith(`.${ROOT}`)) {
    const sub = host.slice(0, -ROOT.length - 1)
    return sub.includes('.') ? null : { p_slug: sub, p_domain: null }
  }
  return { p_slug: null, p_domain: host.replace(/^www\./, '') }
}

export async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T | null> {
  if (!SUPABASE_URL || !ANON) return null
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  return r.ok ? (await r.json()) as T | null : null
}

export const xmlEsc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]!))
