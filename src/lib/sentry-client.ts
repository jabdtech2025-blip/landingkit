// Dimuat terpisah (dynamic import) hanya bila VITE_SENTRY_DSN diisi.
// Impor bernama agar hanya bagian yang dipakai yang ikut ke berkas — tanpa replay/tracing.
export { init, captureException, setTag } from '@sentry/browser'
