import type { Page } from '../types'
import { ROOT_DOMAIN } from '../config'
import { api } from './api'

export const HASH = import.meta.env.VITE_HASH_ROUTER === '1'

/**
 * Subdomain (slug.domainanda.com) hanya dipakai bila diaktifkan dengan sengaja: VITE_SUBDOMAINS=1,
 * SETELAH wildcard *.domain dipasang di Vercel + DNS (lihat tutorial). Tanpa itu, alamat subdomain
 * tidak bisa dibuka, jadi bawaannya selalu /p/slug yang pasti jalan.
 */
export const SUBDOMAINS = !api.demo && !HASH && import.meta.env.VITE_SUBDOMAINS === '1'

/** Link yang selalu bisa dibuka di aplikasi ini */
export function inAppUrl(slug: string) {
  return HASH ? `${location.origin}${location.pathname}#/p/${slug}` : `${location.origin}/p/${slug}`
}

/** URL publik "resmi" untuk dibagikan */
export function publicUrl(p: Pick<Page, 'slug' | 'custom_domain'> & { domain_verified?: boolean; parent_id?: string | null; sub_path?: string | null }, root?: Pick<Page, 'slug' | 'custom_domain'> & { domain_verified?: boolean }): string {
  // subhalaman: alamat halaman utama + /path
  if (p.parent_id && p.sub_path && root) return `${publicUrl(root)}/${p.sub_path}`
  // domain sendiri dipakai hanya setelah terverifikasi (data lama tanpa kolom ini dianggap aktif)
  if (p.custom_domain && p.domain_verified !== false) return `https://${p.custom_domain}`
  if (SUBDOMAINS) return `https://${p.slug}.${ROOT_DOMAIN}`
  return inAppUrl(p.slug)
}

/** Teks alamat tanpa https:// untuk ditampilkan */
export function publicHost(slug: string) {
  return publicUrl({ slug, custom_domain: null }).replace(/^https?:\/\//, '')
}
