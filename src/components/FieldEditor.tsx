import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Images, Loader2, Plus, Trash2, Upload, X } from 'lucide-react'
import { api } from '../lib/api'
import type { Collection, MediaItem } from '../types'
import type { Field } from '../blocks/schema'
import type { Item } from '../types'

const LINK_HINT = 'Isi "wa" untuk WhatsApp, "#form" untuk lompat ke formulir, atau URL lengkap.'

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
      return <textarea className="input min-h-[72px]" rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
    case 'select':
      return (
        <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
    case 'image':
      return <ImageInput value={value} onChange={onChange} />
    case 'datetime':
      return <input type="datetime-local" className="input" value={value.replace(' ', 'T').slice(0, 16)} onChange={(e) => onChange(e.target.value)} />
    case 'url':
      return <input className="input" value={value} title={LINK_HINT} placeholder="wa / #form / https://…" onChange={(e) => onChange(e.target.value)} />
    default:
      return <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
  }
}

export function MediaPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [list, setList] = useState<MediaItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const load = () => api.listMedia().then(setList)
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

export function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [picker, setPicker] = useState(false)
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
            <img src={value} alt="" className="h-9 w-9 rounded object-cover ring-1 ring-neutral-200" />
            <button type="button" onClick={() => onChange('')} className="absolute -right-1.5 -top-1.5 rounded-full bg-neutral-800 p-0.5 text-white"><X className="h-2.5 w-2.5" /></button>
          </div>
        ) : null}
        <input className="input" placeholder="Tempel URL gambar…" value={value.startsWith('data:') ? '(gambar diunggah)' : value} readOnly={value.startsWith('data:')} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="btn-outline shrink-0 px-2.5" title="Unggah gambar">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        </button>
        <button type="button" onClick={() => setPicker(true)} className="btn-outline shrink-0 px-2.5" title="Pilih dari pustaka media"><Images className="h-4 w-4" /></button>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
      {picker && <MediaPicker onPick={onChange} onClose={() => setPicker(false)} />}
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
