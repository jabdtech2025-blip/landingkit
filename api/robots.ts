// /robots.txt — dinamis per host. Halaman "Sembunyikan dari Google" → Disallow semua.
import { hostOf, isAppHost, rpc, siteOfHost } from './_lib/site.js'

export async function GET(request: Request): Promise<Response> {
  const host = hostOf(request)
  const headers = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
  const sitemap = `Sitemap: https://${host}/sitemap.xml`
  const site = siteOfHost(host)
  if (site) {
    let data = await rpc<{ noindex: boolean }>('public_sitemap', site)
    if (!data && site.p_domain) data = await rpc<{ noindex: boolean }>('public_sitemap', { p_slug: null, p_domain: host })
    if (data?.noindex) return new Response('User-agent: *\nDisallow: /\n', { headers })
    return new Response(`User-agent: *\nAllow: /\n\n${sitemap}\n`, { headers })
  }
  if (!isAppHost(host)) return new Response('User-agent: *\nDisallow: /\n', { headers })
  return new Response(`User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /editor\nDisallow: /admin\nDisallow: /simulasi-bayar\nDisallow: /*?pratinjau=\n\n${sitemap}\n`, { headers })
}
