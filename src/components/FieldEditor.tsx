import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Crosshair, ImagePlus, Images, Loader2, Plus, Search, Sparkles, Trash2, Upload, X } from 'lucide-react'
import { api } from '../lib/api'
import { STOCK, STOCK_CATEGORIES, stockUrl, toEnglishQuery, type StockResult } from '../lib/stock'
import type { Collection, MediaItem } from '../types'
import type { Field } from '../blocks/schema'
import { ICONS, searchIcons } from '../blocks/icons'
import type { Item } from '../types'

/** Konteks editor: daftar bagian (anchor) halaman & penulis AI */
export interface FieldEnv {
  anchors?: { id: string; label: string }[]
  /** Tulis/perbaiki teks dengan AI. Kosong = fitur AI belum aktif */
  ai?: (label: string, current: string) => Promise<string>
}
export const FieldEnvContext = createContext<FieldEnv>({})

type LinkMode = 'wa' | 'anchor' | 'url' | 'tel' | 'mail' | 'none'
function linkMode(v: string): LinkMode {
  if (!v) return 'none'
  if (v === 'wa') return 'wa'
  if (v.startsWith('#')) return 'anchor'
  if (v.startsWith('tel:')) return 'tel'
  if (v.startsWith('mailto:')) return 'mail'
  return 'url'
}

/** Pemilih tautan: WhatsApp / bagian halaman / URL / telepon / email */
export function LinkInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { anchors = [] } = useContext(FieldEnvContext)
  const mode = linkMode(value)
  const set = (m: LinkMode) => {
    if (m === mode) return
    onChange({ wa: 'wa', anchor: `#${anchors[0]?.id ?? 'form'}`, url: 'https://', tel: 'tel:', mail: 'mailto:', none: '' }[m])
  }
  return (
    <div className="space-y-1.5">
      <select className="input" value={mode} onChange={(e) => set(e.target.value as LinkMode)}>
        <option value="wa">Chat WhatsApp</option>
        <option value="anchor">Lompat ke bagian halaman</option>
        <option value="url">Buka alamat web (URL)</option>
        <option value="tel">Telepon</option>
        <option value="mail">Kirim email</option>
        <option value="none">Tanpa tautan</option>
      </select>
      {mode === 'anchor' && (
        <select className="input" value={value.slice(1)} onChange={(e) => onChange(`#${e.target.value}`)}>
          {!anchors.some((a) => a.id === value.slice(1)) && <option value={value.slice(1)}>#{value.slice(1)} (tidak ditemukan)</option>}
          {anchors.map((a) => <option key={a.id} value={a.id}>{a.label} (#{a.id})</option>)}
        </select>
      )}
      {mode === 'url' && <input className="input" value={value} placeholder="https://…" onChange={(e) => onChange(e.target.value.trim())} />}
      {mode === 'tel' && <input className="input" value={value.slice(4)} placeholder="0812…" inputMode="tel" onChange={(e) => onChange(`tel:${e.target.value.replace(/[^\d+]/g, '')}`)} />}
      {mode === 'mail' && <input className="input" value={value.slice(7)} placeholder="nama@email.com" type="email" onChange={(e) => onChange(`mailto:${e.target.value.trim()}`)} />}
      {mode === 'url' && value && !/^https?:\/\/[^\s.]+\.[^\s]+/.test(value) && <p className="text-[11px] text-amber-600">Alamat web harus diawali https:// dan lengkap.</p>}
    </div>
  )
}

function AiButton({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { ai } = useContext(FieldEnvContext)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!ai) return null
  return (
    <>
      <button type="button" disabled={busy} title={value ? 'Perbaiki dengan AI' : 'Tulis dengan AI'}
        onClick={async () => { setBusy(true); setErr(''); try { onChange(await ai(label, value)) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) } }}
        className="absolute right-1.5 top-1.5 rounded-md p-1 text-violet-600 hover:bg-violet-50 disabled:opacity-50">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
      </button>
      {err && <p className="mt-1 text-[11px] text-red-600">{err}</p>}
    </>
  )
}

/** Pilih ikon: tombol menampilkan ikon terpilih, panel berisi pencarian + kisi ikon */
function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const Cur = ICONS[value]
  const list = searchIcons(q)
  return (
    <div>
      <button type="button" onClick={() => setOpen(!open)} className="input flex items-center gap-2 text-left">
        {Cur ? <Cur className="h-4 w-4 shrink-0" /> : <span className="h-4 w-4 shrink-0 rounded border border-dashed border-neutral-300" />}
        <span className="flex-1 truncate">{value ? (list.find((i) => i.key === value) ?? searchIcons('').find((i) => i.key === value))?.label ?? value : 'Pilih ikon'}</span>
        <Search className="h-3.5 w-3.5 text-neutral-400" />
      </button>
      {open && (
        <div className="mt-1.5 rounded-lg border border-neutral-200 bg-white p-2 shadow-sm">
          <input autoFocus className="input mb-2 py-1.5 text-sm" placeholder="Cari: kopi, kirim, aman, masjid…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="grid max-h-56 grid-cols-6 gap-1 overflow-y-auto">
            {list.map(({ key, label, Icon }) => (
              <button key={key} type="button" title={label} onClick={() => { onChange(key); setOpen(false); setQ('') }}
                className={`flex aspect-square items-center justify-center rounded-md hover:bg-neutral-100 ${key === value ? 'bg-neutral-900 text-white hover:bg-neutral-800' : 'text-neutral-700'}`}>
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
          {list.length === 0 && <p className="py-3 text-center text-xs text-neutral-500">Tidak ketemu. Coba kata lain.</p>}
        </div>
      )}
    </div>
  )
}

function Single({ field, value, onChange, collections }: { field: Field; value: string; onChange: (v: string) => void; collections?: Collection[] }) {
  switch (field.type) {
    case 'collection':
      return (
        <div>
          <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
            <option value="">— pilih koleksi —</option>
            {collections?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {collections && collections.length === 0 && <p className="mt-1 text-xs text-neutral-500">Belum ada koleksi. Buat di menu <b>Koleksi</b> di dashboard.</p>}
        </div>
      )
    case 'color':
      return (
        <div className="flex gap-2">
          <input type="color" className="h-9 w-12 shrink-0 cursor-pointer rounded border border-neutral-200 p-0.5" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} />
          <input className="input" value={value} placeholder="#000000" onChange={(e) => onChange(e.target.value)} />
        </div>
      )
    case 'textarea':
      return (
        <div className="relative">
          <textarea className="input min-h-[72px] pr-8" rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
          <AiButton label={field.label} value={value} onChange={onChange} />
          {!/html|code|css|map/i.test(field.key) && <p className="mt-1 text-[11px] text-neutral-400">Format: **tebal**, *miring*, [teks](https://…) — atau sorot teks di pratinjau.</p>}
        </div>
      )
    case 'select':
      return (
        <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
    case 'icon':
      return <IconPicker value={value} onChange={onChange} />
    case 'image':
      return <ImageInput value={value} onChange={onChange} />
    case 'datetime':
      return <input type="datetime-local" className="input" value={value.replace(' ', 'T').slice(0, 16)} onChange={(e) => onChange(e.target.value)} />
    case 'url':
      return <LinkInput value={value} onChange={onChange} />
    default:
      return <div className="relative"><input className="input pr-8" value={value} onChange={(e) => onChange(e.target.value)} /><AiButton label={field.label} value={value} onChange={onChange} /></div>
  }
}

export function MediaPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [list, setList] = useState<MediaItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const load = () => api.listMedia().then((l) => setList(l.filter((m) => !/\.pdf($|\?)|^data:application\/pdf/i.test(m.url))))
  useEffect(() => { load() }, [])
  async function upload(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setErr('')
    try { for (const f of Array.from(files)) await api.uploadImage(f); await load() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-neutral-900/50 sm:items-center sm:p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-t-2xl bg-white sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-neutral-200 p-4">
          <h3 className="font-bold">Pustaka media</h3>
          <div className="flex gap-2">
            <button onClick={() => ref.current?.click()} disabled={busy} className="btn-primary py-1.5">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Unggah</button>
            <button onClick={onClose} className="btn-ghost px-2"><X className="h-4 w-4" /></button>
          </div>
          <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
        </div>
        {err && <p className="mx-4 mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-600">{err}</p>}
        <div className="flex-1 overflow-y-auto p-4"
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files) }}>
          {list === null ? <p className="text-sm text-neutral-400">Memuat…</p> : list.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-neutral-200 p-10 text-center text-sm text-neutral-500">Belum ada gambar. Klik <b>Unggah</b> atau seret file ke sini.</div>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {list.map((m) => (
                <button key={m.id} onClick={() => { onPick(m.url); onClose() }} className="group overflow-hidden rounded-lg ring-1 ring-neutral-200 hover:ring-2 hover:ring-neutral-800">
                  <img src={m.url} alt={m.name} className="aspect-square w-full object-cover" />
                  <div className="truncate px-2 py-1 text-left text-[11px] text-neutral-500">{m.name}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** Foto stok gratis: koleksi kurasi (selalu ada) + pencarian Unsplash lewat server (bila admin memasang kuncinya) */
export function StockPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [cat, setCat] = useState<string>(STOCK_CATEGORIES[0])
  const [q, setQ] = useState('')
  const [online, setOnline] = useState(false)
  const [results, setResults] = useState<StockResult[] | null>(null)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { let on = true; api.stockStatus().then((v) => on && setOnline(v)).catch(() => {}); return () => { on = false } }, [])
  const local = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return null
    const en = toEnglishQuery(term)
    return STOCK.filter((p) => `${p.alt} ${p.cat} ${p.tags ?? ''}`.toLowerCase().includes(term) || (en !== term && (p.tags ?? '').includes(en)))
  }, [q])
  async function run(nextPage = 1) {
    if (!online || !q.trim()) return
    setBusy(true); setErr('')
    try {
      const r = await api.stockSearch(q, nextPage)
      setResults((prev) => (nextPage > 1 && prev ? [...prev, ...r.results] : r.results)); setPage(nextPage); setPages(r.total_pages)
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  const collection = (local ?? STOCK.filter((p) => p.cat === cat)).map((p): StockResult => ({ id: p.id, url: stockUrl(p.id), thumb: stockUrl(p.id, 400), alt: p.alt, credit: '' }))
  const list = results ?? collection
  const choose = (p: StockResult) => { if (p.download) void api.stockUsed(p.download); onPick(p.url); onClose() }
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-neutral-900/50 sm:items-center sm:p-4" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-t-2xl bg-white sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-neutral-200 p-4">
          <div><h3 className="font-bold">Foto stok gratis</h3><p className="text-xs text-neutral-500">{STOCK.length} foto pilihan dari Unsplash — boleh dipakai komersial.</p></div>
          <button onClick={onClose} className="btn-ghost px-2"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void run(1) }} className="flex gap-2 border-b border-neutral-100 p-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <input className="input pl-8" value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setResults(null) }} placeholder={online ? 'Cari foto, mis. kopi, pernikahan, klinik gigi…' : 'Cari di koleksi, mis. kopi, pengantin, laptop…'} aria-label="Cari foto" />
          </div>
          {online && <button className="btn-primary py-1.5" disabled={busy || !q.trim()}>{busy && page === 1 ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cari di Unsplash'}</button>}
          {results && <button type="button" onClick={() => setResults(null)} className="btn-ghost text-xs">Koleksi</button>}
        </form>
        {!results && !local && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-neutral-100 p-3">
            {STOCK_CATEGORIES.map((c) => <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${cat === c ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'}`}>{c}</button>)}
          </div>
        )}
        {err && <p className="mx-4 mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-600">{err}</p>}
        <div className="grid flex-1 grid-cols-2 gap-2 overflow-y-auto p-3 sm:grid-cols-3">
          {list.map((p) => (
            <div key={p.id + p.url} className="group overflow-hidden rounded-lg ring-1 ring-neutral-200 hover:ring-2 hover:ring-neutral-800">
              <button type="button" onClick={() => choose(p)} className="block w-full" title={p.alt}>
                <img src={p.thumb} alt={p.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" style={p.color ? { background: p.color } : undefined} />
              </button>
              <div className="truncate px-2 py-1 text-left text-[11px] text-neutral-500">
                {p.credit
                  ? <>Foto: <a href={p.creditUrl} target="_blank" rel="noreferrer" className="underline">{p.credit}</a> · <a href={p.photoUrl ?? 'https://unsplash.com/?utm_source=lamankit&utm_medium=referral'} target="_blank" rel="noreferrer" className="underline">Unsplash</a></>
                  : p.alt}
              </div>
            </div>
          ))}
          {list.length === 0 && (
            <p className="col-span-full p-6 text-center text-sm text-neutral-500">
              {results ? 'Tidak ada hasil.' : online ? <>Tidak ada di koleksi. Tekan <b>Cari di Unsplash</b> untuk jutaan foto lain.</> : 'Tidak ada di koleksi. Coba kata lain, atau pilih kategori.'}
            </p>
          )}
          {results && page < pages && (
            <button type="button" onClick={() => void run(page + 1)} disabled={busy} className="btn-outline col-span-full">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Muat lebih banyak'}</button>
          )}
        </div>
      </div>
    </div>
  )
}

/** Klik pada gambar untuk menentukan bagian yang tetap terlihat saat gambar dipotong */
function FocalPicker({ value, onChange, onClose }: { value: string; onChange: (v: string) => void; onClose: () => void }) {
  const base = value.replace(/#fp=\d+,\d+$/, '')
  const m = value.match(/#fp=(\d+),(\d+)$/)
  const [pt, setPt] = useState<[number, number]>(m ? [+m[1], +m[2]] : [50, 50])
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/60 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-bold">Titik fokus gambar</h3>
        <p className="mb-3 text-xs text-neutral-500">Klik bagian terpenting (mis. wajah atau produk). Bagian ini tetap terlihat saat gambar dipotong di HP maupun desktop.</p>
        <div className="relative cursor-crosshair overflow-hidden rounded-lg" onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setPt([Math.round(((e.clientX - r.left) / r.width) * 100), Math.round(((e.clientY - r.top) / r.height) * 100)])
        }}>
          <img src={base} alt="" className="w-full select-none" draggable={false} />
          <span className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-500/60 shadow" style={{ left: `${pt[0]}%`, top: `${pt[1]}%` }} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[['1 / 1', 'Persegi'], ['16 / 9', 'Lebar'], ['3 / 4', 'Potret']].map(([r, l]) => (
            <div key={r} className="text-center text-[11px] text-neutral-500">
              <img src={base} alt="" className="w-full rounded object-cover" style={{ aspectRatio: r, objectPosition: `${pt[0]}% ${pt[1]}%` }} />{l}
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => { onChange(base); onClose() }} className="btn-ghost text-sm">Reset</button>
          <button onClick={() => { onChange(`${base}#fp=${pt[0]},${pt[1]}`); onClose() }} className="btn-primary">Simpan</button>
        </div>
      </div>
    </div>
  )
}

export function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [picker, setPicker] = useState(false)
  const [stock, setStock] = useState(false)
  const [focal, setFocal] = useState(false)
  async function pick(f: File | undefined) {
    if (!f) return
    setBusy(true); setErr('')
    try { onChange(await api.uploadImage(f)) } catch (e) { setErr((e as Error).message) } finally { setBusy(false); if (ref.current) ref.current.value = '' }
  }
  return (
    <div>
      <div className="flex gap-2">
        {value ? (
          <div className="relative h-9 w-9 shrink-0">
            <img src={value} alt="" className="h-9 w-9 rounded object-cover ring-1 ring-neutral-200" style={{ objectPosition: (value.match(/#fp=(\d+),(\d+)$/) ?? []).slice(1).map((x) => `${x}%`).join(' ') || undefined }} />
            <button type="button" onClick={() => onChange('')} className="absolute -right-1.5 -top-1.5 rounded-full bg-neutral-800 p-0.5 text-white"><X className="h-2.5 w-2.5" /></button>
          </div>
        ) : null}
        <input className="input" placeholder="Tempel URL gambar…" value={value.startsWith('data:') ? '(gambar diunggah)' : value} readOnly={value.startsWith('data:')} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="btn-outline shrink-0 px-2.5" title="Unggah gambar">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        </button>
        <button type="button" onClick={() => setPicker(true)} className="btn-outline shrink-0 px-2.5" title="Pilih dari pustaka media"><Images className="h-4 w-4" /></button>
        <button type="button" onClick={() => setStock(true)} className="btn-outline shrink-0 px-2.5" title="Foto stok gratis"><ImagePlus className="h-4 w-4" /></button>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {value && !value.startsWith('data:') && (
        <button type="button" onClick={() => setFocal(true)} className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500 hover:text-neutral-900">
          <Crosshair className="h-3 w-3" />{/#fp=/.test(value) ? 'Titik fokus diatur — ubah' : 'Atur titik fokus'}
        </button>
      )}
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
      {picker && <MediaPicker onPick={onChange} onClose={() => setPicker(false)} />}
      {stock && <StockPicker onPick={onChange} onClose={() => setStock(false)} />}
      {focal && <FocalPicker value={value} onChange={onChange} onClose={() => setFocal(false)} />}
    </div>
  )
}

function ItemsEditor({ field, value, onChange }: { field: Field; value: Item[]; onChange: (v: Item[]) => void }) {
  const set = (i: number, k: string, v: string) => onChange(value.map((it, j) => (j === i ? { ...it, [k]: v } : it)))
  const move = (i: number, d: number) => {
    const n = [...value]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange(n)
  }
  const add = () => {
    const blank: Item = {}
    field.itemFields?.forEach((f) => (blank[f.key] = f.options?.[0]?.value ?? ''))
    onChange([...value, value[value.length - 1] ? { ...value[value.length - 1] } : blank])
  }
  return (
    <div className="space-y-3">
      {value.map((it, i) => (
        <div key={i} className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500">{field.itemLabel} {i + 1}</span>
            <div className="flex">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="btn-ghost p-1"><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="btn-ghost p-1"><ArrowDown className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="btn-ghost p-1 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
          <div className="space-y-2">
            {field.itemFields?.map((f) => (
              <div key={f.key}>
                <label className="mb-0.5 block text-xs text-neutral-500">{f.label}</label>
                <Single field={f} value={it[f.key] ?? ''} onChange={(v) => set(i, f.key, v)} />
                {f.hint && <p className="mt-0.5 text-[11px] text-neutral-400">{f.hint}</p>}
              </div>
            ))}
          </div>
        </div>
      ))}
      <button type="button" onClick={add} className="btn-outline w-full py-1.5"><Plus className="h-4 w-4" />Tambah {field.itemLabel?.toLowerCase()}</button>
    </div>
  )
}

export default function FieldEditor({ fields, values, onChange, collections }: {
  fields: Field[]
  values: Record<string, string | Item[]>
  onChange: (key: string, v: string | Item[]) => void
  collections?: Collection[]
}) {
  return (
    <div className="space-y-4">
      {fields.map((f) => f.type === 'heading' ? (
        <div key={f.key} className="!mt-6 border-t border-neutral-200 pt-3 text-[11px] font-bold uppercase tracking-wider text-neutral-400">{f.label}</div>
      ) : (
        <div key={f.key}>
          <label className="label">{f.label}</label>
          {f.type === 'items'
            ? <ItemsEditor field={f} value={Array.isArray(values[f.key]) ? (values[f.key] as Item[]) : []} onChange={(v) => onChange(f.key, v)} />
            : <Single field={f} collections={collections} value={typeof values[f.key] === 'string' ? (values[f.key] as string) : ''} onChange={(v) => onChange(f.key, v)} />}
          {f.hint && <p className="mt-1 text-[11px] text-neutral-400">{f.hint}</p>}
        </div>
      ))}
    </div>
  )
}
