/** Galat memuat potongan kode setelah rilis baru (nama file lama sudah tidak ada) */
export const isChunkError = (e: unknown) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String((e as Error)?.message ?? e))

/** Muat ulang halaman sekali (maks. sekali per 30 detik) agar pengunjung mendapat versi terbaru. true = sedang memuat ulang. */
export function reloadOnce(): boolean {
  const KEY = 'lk-chunk-reload'
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0)
    if (Date.now() - last < 30_000) return false
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch { /* penyimpanan diblokir: tetap coba sekali */ }
  location.reload()
  return true
}
