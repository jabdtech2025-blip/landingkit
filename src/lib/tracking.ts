import type { Tracking } from '../types'

/**
 * Piksel iklan & analitik halaman publik: Meta Pixel, Google Analytics 4, TikTok Pixel, Google Tag Manager.
 * Semua event dikirim lewat satu fungsi `trackEvent` dengan nama standar masing-masing platform.
 */
type Fn = (...a: unknown[]) => void
type W = Window & { fbq?: Fn & { queue?: unknown[] }; gtag?: Fn; dataLayer?: unknown[]; ttq?: TTQ; TiktokAnalyticsObject?: string }
interface TTQ { load: (id: string) => void; page: () => void; track: (e: string, d?: object) => void; _i?: Record<string, unknown>; [k: string]: unknown }

export const ID_RULES = {
  metaPixel: /^\d{10,20}$/,
  ga4: /^G-[A-Z0-9]{4,16}$/i,
  tiktokPixel: /^[A-Z0-9]{10,30}$/i,
  gtm: /^GTM-[A-Z0-9]{4,12}$/i,
} as const

const clean = (t: Tracking | undefined) => ({
  metaPixel: t?.metaPixel?.replace(/\D/g, '') ?? '',
  ga4: t?.ga4?.trim() ?? '',
  tiktokPixel: t?.tiktokPixel?.trim() ?? '',
  gtm: t?.gtm?.trim().toUpperCase() ?? '',
})

const script = (src: string) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s) }

export function installTracking(t: Tracking | undefined) {
  const w = window as W
  const id = clean(t)
  if (ID_RULES.metaPixel.test(id.metaPixel) && !w.fbq) {
    const q: unknown[][] = []
    const fbq = ((...a: unknown[]) => { q.push(a) }) as Fn & { queue?: unknown[] }
    Object.assign(fbq, { queue: q, loaded: true, version: '2.0', push: fbq })
    w.fbq = fbq
    script('https://connect.facebook.net/en_US/fbevents.js')
    w.fbq('init', id.metaPixel); w.fbq('track', 'PageView')
  }
  if ((ID_RULES.ga4.test(id.ga4) || ID_RULES.gtm.test(id.gtm)) && !w.dataLayer) w.dataLayer = []
  if (ID_RULES.ga4.test(id.ga4) && !w.gtag) {
    script(`https://www.googletagmanager.com/gtag/js?id=${id.ga4}`)
    w.gtag = function () { w.dataLayer!.push(arguments) } // eslint-disable-line prefer-rest-params
    w.gtag('js', new Date()); w.gtag('config', id.ga4)
  }
  if (ID_RULES.gtm.test(id.gtm) && !document.querySelector('script[data-lk-gtm]')) {
    w.dataLayer!.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    const s = document.createElement('script'); s.async = true; s.dataset.lkGtm = ''
    s.src = `https://www.googletagmanager.com/gtm.js?id=${id.gtm}`
    document.head.appendChild(s)
  }
  if (ID_RULES.tiktokPixel.test(id.tiktokPixel) && !w.ttq) {
    // Cuplikan resmi TikTok (ditulis ulang tanpa eval): panggilan diantrekan sampai events.js termuat
    const methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']
    const ttq = [] as unknown as TTQ & unknown[]
    const rec = ttq as unknown as Record<string, unknown>
    rec.methods = methods
    rec.setAndDefer = (t: Record<string, unknown>, m: string) => { t[m] = (...a: unknown[]) => { (t as unknown as unknown[]).push([m, ...a]) } }
    for (const m of methods) (rec.setAndDefer as (t: unknown, m: string) => void)(ttq, m)
    ttq.load = (pid: string) => {
      const u = 'https://analytics.tiktok.com/i18n/pixel/events.js'
      const i = (rec._i = (rec._i as Record<string, unknown>) ?? {}) as Record<string, unknown>
      const list = [] as unknown[] & { _u?: string }; list._u = u; i[pid] = list
      ;(rec._t = (rec._t as Record<string, number>) ?? {}) as Record<string, number>
      ;(rec._t as Record<string, number>)[pid] = Date.now()
      ;(rec._o = (rec._o as Record<string, object>) ?? {})
      ;(rec._o as Record<string, object>)[pid] = {}
      script(`${u}?sdkid=${pid}&lib=ttq`)
    }
    w.TiktokAnalyticsObject = 'ttq'
    w.ttq = ttq
    ttq.load(id.tiktokPixel); ttq.page()
  }
}

export type LkEvent =
  | { name: 'lead' }
  | { name: 'cta'; label: string }
  | { name: 'contact'; label?: string }
  | { name: 'view_item'; item: string; value?: number }
  | { name: 'add_to_cart'; item: string; value: number }
  | { name: 'begin_checkout'; value: number; items: number }
  | { name: 'purchase'; value: number; items: number }

/** Kirim satu event ke semua piksel yang terpasang (aman dipanggil walau tidak ada piksel) */
export function trackEvent(e: LkEvent) {
  const w = window as W
  const IDR = 'IDR'
  try {
    switch (e.name) {
      case 'lead':
        w.fbq?.('track', 'Lead'); w.gtag?.('event', 'generate_lead'); w.ttq?.track('SubmitForm'); break
      case 'cta':
        w.gtag?.('event', 'cta_click', { label: e.label }); w.ttq?.track('ClickButton', { description: e.label }); break
      case 'contact':
        w.fbq?.('track', 'Contact'); w.gtag?.('event', 'contact', { label: e.label }); w.ttq?.track('Contact'); break
      case 'view_item':
        w.fbq?.('track', 'ViewContent', { content_name: e.item, value: e.value, currency: IDR })
        w.gtag?.('event', 'view_item', { currency: IDR, value: e.value, items: [{ item_name: e.item }] })
        w.ttq?.track('ViewContent', { content_name: e.item, value: e.value, currency: IDR }); break
      case 'add_to_cart':
        w.fbq?.('track', 'AddToCart', { content_name: e.item, value: e.value, currency: IDR })
        w.gtag?.('event', 'add_to_cart', { currency: IDR, value: e.value, items: [{ item_name: e.item, price: e.value, quantity: 1 }] })
        w.ttq?.track('AddToCart', { content_name: e.item, value: e.value, currency: IDR }); break
      case 'begin_checkout':
        w.fbq?.('track', 'InitiateCheckout', { value: e.value, currency: IDR, num_items: e.items })
        w.gtag?.('event', 'begin_checkout', { currency: IDR, value: e.value })
        w.ttq?.track('InitiateCheckout', { value: e.value, currency: IDR }); break
      case 'purchase':
        // Pesanan terkirim (via WhatsApp/formulir). Dihitung sebagai Purchase agar iklan bisa dioptimasi ke pesanan.
        w.fbq?.('track', 'Purchase', { value: e.value, currency: IDR, num_items: e.items })
        w.gtag?.('event', 'purchase', { currency: IDR, value: e.value, transaction_id: `lk-${Date.now()}` })
        w.ttq?.track('PlaceAnOrder', { value: e.value, currency: IDR }); break
    }
    // GTM: satu format untuk semua event, mudah dipetakan di dalam GTM
    w.dataLayer?.push({ event: `lk_${e.name}`, ...e })
  } catch { /* piksel pihak ketiga tidak boleh merusak halaman */ }
}
