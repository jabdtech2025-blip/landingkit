import { useEffect, useRef, useState } from 'react'
import { Check, Copy, FileText, Globe2, Loader2, Pencil, Trash2, Upload } from 'lucide-react'
import { api } from '../lib/api'
import { BLOCKS } from '../blocks/schema'
import type { GlobalSection, MediaItem, Page } from '../types'

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

function MediaTab() {
  const [list, setList] = useState<MediaItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState('')
  const [confirm, setConfirm] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const load = () => api.listMedia().then(setList)
  useEffect(() => { load() }, [])

  async function upload(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setErr('')
    try { for (const f of Array.from(files)) await api.uploadImage(f); await load() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  async function remove(m: MediaItem) {
    if (confirm !== m.id) { setConfirm(m.id); setTimeout(() => setConfirm(''), 3000); return }
    await api.deleteMedia(m.id); load()
  }
  const total = (list ?? []).reduce((a, m) => a + m.size, 0)

  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files) }}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-neutral-500">{list?.length ?? 0} file · {kb(total)} · gambar otomatis diperkecil sebelum diunggah</p>
        <button onClick={() => ref.current?.click()} disabled={busy} className="btn-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Unggah gambar / PDF</button>
        <input ref={ref} type="file" accept="image/*,application/pdf" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      </div>
      {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
      {list === null ? <p className="text-neutral-400">Memuat…</p> : list.length === 0 ? (
        <div className="card border-2 border-dashed p-12 text-center text-sm text-neutral-500">Seret gambar atau PDF ke sini, atau klik <b>Unggah gambar / PDF</b>.</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((m) => (
            <div key={m.id} className="card overflow-hidden">
              {/\.pdf($|\?)|^data:application\/pdf/i.test(m.url)
                ? <div className="grid aspect-square w-full place-items-center bg-red-50 text-red-600"><FileText className="h-10 w-10" /><span className="-mt-8 text-xs font-bold">PDF</span></div>
                : <img src={m.url} alt={m.name} className="aspect-square w-full object-cover" />}
              <div className="p-2">
                <div className="truncate text-xs font-semibold">{m.name}</div>
                <div className="text-[11px] text-neutral-500">{kb(m.size)} · {new Date(m.created_at).toLocaleDateString('id-ID')}</div>
                <div className="mt-2 flex gap-1">
                  {!m.url.startsWith('data:') && (
                    <button onClick={() => { navigator.clipboard?.writeText(m.url).catch(() => {}); setCopied(m.id); setTimeout(() => setCopied(''), 1500) }} className="btn-outline flex-1 px-2 py-1 text-xs">
                      {copied === m.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}URL
                    </button>
                  )}
                  <button onClick={() => remove(m)} className={`btn-ghost px-2 py-1 text-xs text-red-500 ${confirm === m.id ? 'bg-red-50' : ''}`}>{confirm === m.id ? 'Yakin?' : <Trash2 className="h-3.5 w-3.5" />}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function GlobalsTab() {
  const [list, setList] = useState<GlobalSection[] | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [editing, setEditing] = useState('')
  const [name, setName] = useState('')
  const [confirm, setConfirm] = useState('')
  const load = () => { api.listGlobals().then(setList); api.listPages().then(setPages) }
  useEffect(load, [])
  const usage = (id: string) => pages.filter((p) => p.content.blocks.some((b) => b.globalId === id))

  async function rename(id: string) { await api.updateGlobal(id, { name }); setEditing(''); load() }
  async function remove(id: string) {
    if (confirm !== id) { setConfirm(id); setTimeout(() => setConfirm(''), 3000); return }
    await api.deleteGlobal(id); load()
  }
  return (
    <div>
      <p className="mb-4 text-sm text-neutral-500">Bagian global dipakai bersama di banyak halaman — ubah sekali, semua ikut berubah. Cocok untuk navbar, footer, CTA, atau info kontak.</p>
      {list === null ? <p className="text-neutral-400">Memuat…</p> : list.length === 0 ? (
        <div className="card p-10 text-center text-sm text-neutral-500">Belum ada. Di editor, pilih blok lalu klik <b>Jadikan bagian global</b>.</div>
      ) : (
        <div className="card divide-y divide-neutral-100">
          {list.map((g) => {
            const used = usage(g.id)
            return (
              <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700"><Globe2 className="h-4 w-4" /></div>
                  <div className="min-w-0">
                    {editing === g.id ? (
                      <div className="flex gap-2">
                        <input className="input py-1" value={name} autoFocus onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && rename(g.id)} />
                        <button onClick={() => rename(g.id)} className="btn-primary py-1">Simpan</button>
                      </div>
                    ) : <div className="font-semibold">{g.name}</div>}
                    <div className="text-xs text-neutral-500">{BLOCKS[g.block.type].name} · dipakai di {used.length} halaman{used.length ? `: ${used.map((p) => p.title).join(', ')}` : ''}</div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditing(g.id); setName(g.name) }} className="btn-ghost px-2" title="Ganti nama"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(g.id)} className={`btn-ghost px-2 text-red-500 ${confirm === g.id ? 'bg-red-50 text-xs' : ''}`} title="Hapus">{confirm === g.id ? 'Yakin? halaman menyimpan salinan' : <Trash2 className="h-4 w-4" />}</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function Library() {
  const [tab, setTab] = useState<'media' | 'globals'>('media')
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Pustaka</h1>
      <p className="mb-5 text-sm text-neutral-500">Aset yang bisa dipakai ulang di semua halaman.</p>
      <div className="mb-5 flex gap-1 border-b border-neutral-200">
        {([['media', 'Media'], ['globals', 'Bagian global']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-2 text-sm font-semibold ${tab === k ? 'border-b-2 border-neutral-900 text-neutral-900' : 'text-neutral-500'}`}>{l}</button>
        ))}
      </div>
      {tab === 'media' ? <MediaTab /> : <GlobalsTab />}
    </div>
  )
}
