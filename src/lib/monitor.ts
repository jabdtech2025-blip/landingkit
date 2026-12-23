/**
 * Pemantauan error dengan Sentry. Mati sepenuhnya bila VITE_SENTRY_DSN kosong:
 * pustaka Sentry tidak ikut diunduh pengunjung sama sekali (dimuat terpisah hanya saat DSN ada).
 *
 * Data pribadi tidak dikirim: tanpa info pengguna/cookie/header (dataCollection), isi formulir dan
 * query string (mis. ?to=Nama Tamu) dibuang, ketikan di kolom input tidak direkam.
 */
type SentryModule = typeof import('./sentry-client')

const DSN = (import.meta.env.VITE_SENTRY_DSN as string | undefined)?.trim() || ''
let sentry: SentryModule | null = null
const queue: { error: unknown; extra?: Record<string, unknown> }[] = []

/** Buang query string & hash dari URL agar nama tamu, token, atau UTM tidak terkirim */
const bare = (u?: string) => (u ? u.split(/[?#]/)[0] : u)

export function monitoringEnabled() { return !!DSN }

export async function initMonitoring(): Promise<void> {
  if (!DSN || sentry) return
  try {
    const S = await import('./sentry-client')
    S.init({
      dsn: DSN,
      environment: import.meta.env.MODE,
      // tanpa data pengguna, cookie, header, isi permintaan, atau query string
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      tracesSampleRate: 0,
      ignoreErrors: [
        'ResizeObserver loop',
        'Non-Error promise rejection captured',
        /Failed to fetch dynamically imported module/,
        /Loading chunk \d+ failed/,
        /NetworkError when attempting to fetch resource/,
      ],
      denyUrls: [/extensions\//i, /^chrome:\/\//i, /^moz-extension:\/\//i, /^safari-extension:\/\//i],
      beforeSend(ev) {
        if (ev.request) {
          ev.request.url = bare(ev.request.url)
          delete ev.request.data
          delete ev.request.cookies
          delete ev.request.query_string
          delete ev.request.headers
        }
        delete ev.user
        return ev
      },
      beforeBreadcrumb(b) {
        if (b.category === 'ui.input') return null
        if (b.data) {
          if (typeof b.data.url === 'string') b.data.url = bare(b.data.url)
          if (typeof b.data.from === 'string') b.data.from = bare(b.data.from)
          if (typeof b.data.to === 'string') b.data.to = bare(b.data.to)
        }
        return b
      },
    })
    sentry = S
    S.setTag('area', location.pathname.startsWith('/dashboard') ? 'dashboard' : location.pathname.startsWith('/admin') ? 'admin' : 'publik')
    queue.splice(0).forEach((q) => S.captureException(q.error, q.extra ? { extra: q.extra } : undefined))
  } catch { /* pemantauan tidak boleh mengganggu aplikasi */ }
}

/** Laporkan error yang sudah ditangkap (mis. oleh ErrorBoundary). Aman dipanggil walau Sentry mati. */
export function reportError(error: unknown, extra?: Record<string, unknown>) {
  if (!DSN) return
  if (sentry) sentry.captureException(error, extra ? { extra } : undefined)
  else if (queue.length < 20) queue.push({ error, extra })
}
