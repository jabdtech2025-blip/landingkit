import type { Page } from '../types'
import { ROOT_DOMAIN } from '../config'
import { api } from './api'

export const HASH = import.meta.env.VITE_HASH_ROUTER === '1'

/** Link yang selalu bisa dibuka di aplikasi ini */
export function inAppUrl(slug: string) {
  return HASH ? `${location.origin}${location.pathname}#/p/${slug}` : `${location.origin}/p/${slug}`
}

/** URL publik "resmi" untuk dibagikan */
export function publicUrl(p: Page) {
  if (p.custom_domain) return `https://${p.custom_domain}`
  if (api.demo || HASH) return inAppUrl(p.slug)
  return `https://${p.slug}.${ROOT_DOMAIN}`
}
