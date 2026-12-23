import { useEffect, useId, useRef, useState } from 'react'

/** Site Key Cloudflare Turnstile. Kosong = verifikasi Turnstile mati (honeypot & batas kiriman tetap aktif). */
export const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || ''

/** Alamat aplikasi LandingKit (tempat turnstile.html). Bawaan: asal halaman saat ini. */
export function appOrigin(): string {
  const env = (import.meta.env.VITE_APP_URL as string | undefined)?.trim()
  if (env) { try { return new URL(env).origin } catch { /* abaikan */ } }
  return typeof location !== 'undefined' ? location.origin : ''
}

/**
 * Perlengkapan anti-spam untuk satu formulir:
 * - `stamp()` → kolom `_t` (lama mengisi dalam ms) & `_ts` (token Turnstile bila aktif)
 * - `token`/`frameSrc` untuk widget Turnstile (lewat iframe dari domain LandingKit)
 * Server membuang kiriman dengan honeypot terisi atau `_t` < 1,5 detik.
 */
export function useFormGuard(active: boolean) {
  const started = useRef(0)
  const [token, setToken] = useState('')
  const [failed, setFailed] = useState(false)
  const [round, setRound] = useState(0)
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const enabled = active && !!TURNSTILE_SITE_KEY

  // waktu mulai dicatat sekali saat formulir muncul
  useEffect(() => { started.current = Date.now() }, [])

  useEffect(() => {
    if (!enabled) return
    const origin = appOrigin()
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== origin) return
      const d = e.data as { type?: string; id?: string; token?: string; error?: boolean }
      if (d?.type !== 'lk-turnstile' || d.id !== id) return
      if (d.error) { setFailed(true); setToken(''); return }
      setFailed(false); setToken(d.token ?? '')
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [enabled, id])

  const frameSrc = enabled
    ? `${appOrigin()}/turnstile.html?k=${encodeURIComponent(TURNSTILE_SITE_KEY)}&id=${id}&r=${round}`
    : ''

  return {
    enabled,
    token,
    failed,
    frameSrc,
    /** Kolom tambahan yang ikut dikirim bersama data formulir */
    stamp(): Record<string, string> {
      const out: Record<string, string> = { _t: String(started.current ? Date.now() - started.current : 0) }
      if (enabled && token) out._ts = token
      return out
    },
    /** Token Turnstile hanya berlaku sekali: muat ulang widget setelah dipakai/gagal */
    reset() { setToken(''); setFailed(false); setRound((r) => r + 1) },
    /** Pesan untuk pengunjung bila Turnstile aktif tetapi belum selesai */
    pending: enabled && !token,
  }
}
