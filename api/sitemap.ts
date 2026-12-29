// /sitemap.xml — dinamis per host (lewat rewrite di vercel.json).
// Situs pelanggan: halaman utama, subhalaman, daftar & detail koleksi. Aplikasi utama: halaman publik /p/slug.
import { hostOf, isAppHost, rpc, siteOfHost, xmlEsc } from './_lib/site.js'

interface SiteMap { noindex: boolean; urls: { path: string; lastmod: string }[] }

const xml = (urls: { loc: string; lastmod?: string }[]) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${xmlEsc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>`

export async function GET(request: Request): Promise<Response> {
  const host = hostOf(request)
  const origin = `https://${host}`
  const headers = { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
  const site = siteOfHost(host)
  if (site) {
    let data = await rpc<SiteMap>('public_sitemap', site)
    if (!data && site.p_domain) data = await rpc<SiteMap>('public_sitemap', { p_slug: null, p_domain: host })
    if (!data) return new Response(xml([]), { status: 404, headers })
    return new Response(xml(data.urls.map((u) => ({ loc: `${origin}${u.path || '/'}`, lastmod: u.lastmod }))), { headers })
  }
  if (!isAppHost(host)) return new Response(xml([]), { status: 404, headers })
  const pages = await rpc<{ slug: string; lastmod: string }[]>('platform_sitemap', {}) ?? []
  const own = ['/', '/contoh', '/galeri', '/bantuan', '/daftar', '/syarat', '/privasi'].map((p) => ({ loc: `${origin}${p === '/' ? '/' : p}` }))
  return new Response(xml([...own, ...pages.map((p) => ({ loc: `${origin}/p/${p.slug}`, lastmod: p.lastmod }))]), { headers })
}
