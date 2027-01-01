import { useEffect, useState } from 'react'
import { ExternalLink, ImageOff, Star } from 'lucide-react'
import { api } from '../../lib/api'
import { publicUrl } from '../../lib/urls'
import { GALLERY_CATEGORIES } from '../../lib/gallery'
import type { AdminGalleryItem, GalleryStatus } from '../../types'

const STATUS: [GalleryStatus, string][] = [['pending', 'Menunggu'], ['shown', 'Tampil'], ['hidden', 'Disembunyikan']]

/** Kurasi galeri "Dibuat dengan Lamankit": hanya halaman yang pemiliknya ikut serta */
export default function GalleryManager() {
  const [list, setList] = useState<AdminGalleryItem[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<GalleryStatus | 'all'>('all')
  const [busy, setBusy] = useState('')
  const load = () => api.adminGalleryList().then((l) => { setList(l); setError('') }).catch((e: Error) => { setList([]); setError(e.message) })
  useEffect(() => { void load() }, [])

  const save = async (it: AdminGalleryItem, patch: Partial<Pick<AdminGalleryItem, 'status' | 'featured' | 'sort' | 'category'>>) => {
    const v = { status: it.status, featured: it.featured, sort: it.sort, category: it.category, ...patch }
    setBusy(it.id)
    setList((l) => l?.map((x) => (x.id === it.id ? { ...x, ...v } : x)) ?? l)
    try { await api.adminGallerySet(it.id, v) } catch (e) { alert((e as Error).message); void load() } finally { setBusy('') }
  }

  if (list === null) return <p className="text-neutral-400">Memuat…</p>
  if (error) return <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>
  const shown = list.filter((x) => x.status === 'shown' && x.eligible).length
  const rows = list.filter((x) => filter === 'all' || x.status === filter)

  return (
    <div className="space-y-4">
      <div className="card p-4 text-sm text-neutral-600">
        Halaman di sini sudah dicentang pemiliknya <b>"Tampilkan di galeri"</b>. Pilih <b>Tampil</b> untuk memasangnya di beranda dan halaman <a href="/galeri" target="_blank" rel="noreferrer" className="font-semibold underline">/galeri</a>.
        Bagian galeri di beranda muncul begitu ada halaman yang tampil (sekarang {shown}); beranda memuat 6 teratas. Bintang = unggulan, tampil paling depan.
      </div>
      <div className="flex flex-wrap gap-2">
        {([['all', `Semua (${list.length})`], ...STATUS.map(([k, l]) => [k, `${l} (${list.filter((x) => x.status === k).length})`])] as [GalleryStatus | 'all', string][]).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === k ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'}`}>{l}</button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500">{list.length === 0 ? 'Belum ada pemilik halaman yang ikut serta. Pilihan ada di editor → tab Atur → "Tampilkan di galeri".' : 'Tidak ada halaman dengan status ini.'}</p>
      ) : (
        <div className="card divide-y divide-neutral-100">
          {rows.map((it) => (
            <div key={it.id} className={`flex flex-wrap items-center gap-3 p-3 text-sm ${busy === it.id ? 'opacity-60' : ''}`}>
              <div className="h-14 w-24 shrink-0 overflow-hidden rounded-md bg-neutral-100">
                {it.image ? <img src={it.image} alt="" className="h-full w-full object-cover" loading="lazy" /> : <div className="grid h-full place-items-center text-neutral-400"><ImageOff className="h-4 w-4" /></div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 font-semibold">{it.title}
                  <a href={publicUrl(it)} target="_blank" rel="noreferrer" title="Buka halaman" className="text-neutral-400 hover:text-neutral-900"><ExternalLink className="h-3.5 w-3.5" /></a>
                </div>
                <div className="truncate text-xs text-neutral-500">{it.owner_email} · /{it.slug}{it.description ? ` · ${it.description}` : ''}</div>
                {!it.eligible && <div className="text-xs font-semibold text-amber-700">Belum memenuhi syarat (izin dicabut, disembunyikan dari Google, atau dikunci sandi) — tidak akan tampil.</div>}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <select value={it.category} onChange={(e) => void save(it, { category: e.target.value })} className="input w-32 py-1 text-xs" aria-label="Kategori">
                  <option value="">Kategori…</option>
                  {GALLERY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <input type="number" value={it.sort} onChange={(e) => void save(it, { sort: Number(e.target.value) || 0 })} className="input w-16 py-1 text-xs" title="Urutan (kecil = lebih depan)" aria-label="Urutan" />
                <button onClick={() => void save(it, { featured: !it.featured })} title={it.featured ? 'Lepas unggulan' : 'Jadikan unggulan'}
                  className={`rounded-md p-1.5 ${it.featured ? 'text-amber-500' : 'text-neutral-300 hover:text-neutral-500'}`}><Star className="h-4 w-4" fill={it.featured ? 'currentColor' : 'none'} /></button>
                <div className="flex overflow-hidden rounded-lg border border-neutral-200">
                  {STATUS.map(([k, l]) => (
                    <button key={k} onClick={() => void save(it, { status: k })}
                      className={`px-2.5 py-1 text-xs font-semibold ${it.status === k ? (k === 'shown' ? 'bg-emerald-600 text-white' : k === 'hidden' ? 'bg-neutral-700 text-white' : 'bg-amber-100 text-amber-800') : 'text-neutral-500 hover:bg-neutral-50'}`}>{l}</button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
