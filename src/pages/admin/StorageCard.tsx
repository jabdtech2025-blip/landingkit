import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { api } from '../../lib/api'

const mb = (b: number) => (b / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB'

/** Penyimpanan foto: status R2 + pemindahan foto lama dari Supabase Storage */
export default function StorageCard() {
  const [r2, setR2] = useState<boolean | null>(null)
  const [stats, setStats] = useState<Awaited<ReturnType<typeof api.adminMediaStats>>>(null)
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState('')
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([api.r2Status(), api.adminMediaStats()])
    setR2(a); setStats(b)
  }, [])
  useEffect(() => { void load() }, [load])

  async function migrate() {
    if (!window.confirm('Pindahkan semua foto lama ke Cloudflare R2? URL foto di semua halaman akan diganti otomatis. Proses berjalan bertahap; biarkan halaman ini terbuka.')) return
    setBusy(true); setLog('')
    let moved = 0, pages = 0, failed = 0
    try {
      for (let i = 0; i < 400; i++) {
        const r = await api.migrateMediaToR2(15)
        moved += r.moved; pages += r.pages; failed += r.failed.length
        setLog(`Dipindahkan ${moved} foto · ${pages} halaman diperbarui · sisa ${r.remaining}${failed ? ` · ${failed} gagal` : ''}`)
        if (r.remaining === 0 || r.moved === 0) break
      }
    } catch (e) { setLog((l) => `${l}\nBerhenti: ${(e as Error).message}`) } finally { setBusy(false); void load() }
  }

  const left = stats?.supabase_files ?? 0
  return (
    <div className="card max-w-xl space-y-3 p-5">
      <label className="label">Penyimpanan foto</label>
      {r2 === null ? <p className="text-sm text-neutral-500">Memeriksa…</p> : (
        <p className="text-sm text-neutral-600">
          {r2
            ? 'Cloudflare R2 aktif: unggahan baru disimpan di R2 (WebP, tanpa biaya bandwidth).'
            : 'Unggahan disimpan di Supabase Storage (kuota 1 GB paket gratis). Untuk beralih ke Cloudflare R2, pasang Edge Function media-r2 + secret R2_*. Panduan: docs/RILIS-V9.md.'}
        </p>
      )}
      {stats && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-neutral-50 p-3"><div className="text-xs text-neutral-500">Supabase Storage</div><b>{stats.supabase_files} file</b> · {mb(stats.supabase_bytes)}</div>
          <div className="rounded-lg bg-neutral-50 p-3"><div className="text-xs text-neutral-500">Cloudflare R2</div><b>{stats.r2_files} file</b> · {mb(stats.r2_bytes)}</div>
        </div>
      )}
      {r2 && left > 0 && (
        <button onClick={migrate} disabled={busy} className="btn-outline">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : `Pindahkan ${left} foto lama ke R2`}
        </button>
      )}
      {log && <p className="whitespace-pre-line text-xs text-neutral-600">{log}</p>}
    </div>
  )
}
