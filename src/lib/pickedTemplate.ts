/** Template yang dipilih pengunjung di /contoh, dibawa melewati daftar/masuk sampai dialog "Halaman baru" di dashboard */
const KEY = 'lamankit-picked-template'
const TTL = 24 * 60 * 60 * 1000

export function pickTemplate(id: string) {
  try { localStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() })) } catch { /* penyimpanan tidak tersedia */ }
}

/** Ambil sekali lalu hapus; kosong bila tidak ada atau sudah lewat sehari */
export function takePickedTemplate(): string | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    localStorage.removeItem(KEY)
    const v = JSON.parse(raw) as { id?: string; at?: number }
    return v.id && v.at && Date.now() - v.at < TTL ? v.id : null
  } catch { return null }
}
