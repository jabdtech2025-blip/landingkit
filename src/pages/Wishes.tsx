import { useEffect, useMemo, useState } from 'react'
import { Eye, EyeOff, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import type { Page, Wish } from '../types'

type W = Wish & { page_id: string }

export default function Wishes() {
  const [wishes, setWishes] = useState<W[] | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [pageFilter, setPageFilter] = useState('')
  useEffect(() => { api.listWishes().then(setWishes); api.listPages().then(setPages) }, [])
  const pageMap = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages])
  const shown = (wishes ?? []).filter((w) => !pageFilter || w.page_id === pageFilter)

  async function toggle(w: W) {
    setWishes((l) => l?.map((x) => (x.id === w.id ? { ...x, hidden: !w.hidden } : x)) ?? null)
    await api.updateWish(w.id, { hidden: !w.hidden })
  }
  async function remove(w: W) {
    if (!confirm('Hapus ucapan ini?')) return
    await api.deleteWish(w.id)
    setWishes((l) => l?.filter((x) => x.id !== w.id) ?? null)
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Ucapan & doa tamu</h1>
          <p className="text-sm text-neutral-500">Ucapan dari halaman undangan Anda. Sembunyikan yang tidak pantas — tidak akan tampil publik.</p>
        </div>
        <select value={pageFilter} onChange={(e) => setPageFilter(e.target.value)} className="input w-auto">
          <option value="">Semua halaman</option>
          {pages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </div>
      <div className="mt-5 space-y-3">
        {wishes === null && <p className="text-sm text-neutral-500">Memuat…</p>}
        {wishes && shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-neutral-500">Belum ada ucapan. Tambahkan blok "Ucapan & doa tamu" di halaman undangan.</div>
        )}
        {shown.map((w) => (
          <div key={w.id} className={`card flex items-start gap-3 p-4 ${w.hidden ? 'opacity-60' : ''}`}>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{w.name}{w.hidden && <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neutral-500">disembunyikan</span>}</div>
              <p className="mt-1 whitespace-pre-line break-words text-sm">{w.message}</p>
              <div className="mt-1 text-xs text-neutral-400">{pageMap.get(w.page_id)?.title ?? 'Halaman terhapus'} · {new Date(w.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            </div>
            <button onClick={() => toggle(w)} title={w.hidden ? 'Tampilkan' : 'Sembunyikan'} className="btn-ghost px-2 py-1">{w.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
            <button onClick={() => remove(w)} title="Hapus" className="btn-ghost px-2 py-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  )
}
