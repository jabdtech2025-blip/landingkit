import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Database, Eye, Plus, Search, Trash2, X } from 'lucide-react'
import { api, slugify } from '../lib/api'
import { usePlans } from '../lib/plans'
import { useAuth } from '../lib/auth'
import { ImageInput } from '../components/FieldEditor'
import { fieldKey } from '../blocks/schema'
import { entryView } from '../blocks/Renderer'
import { Markdown } from '../lib/markdown'
import type { Collection, CollectionField, Entry, FieldKind } from '../types'

export const FIELD_KINDS: { id: FieldKind; label: string }[] = [
  { id: 'text', label: 'Teks singkat' }, { id: 'longtext', label: 'Teks panjang (markdown)' }, { id: 'number', label: 'Angka' },
  { id: 'price', label: 'Harga' }, { id: 'image', label: 'Gambar' }, { id: 'url', label: 'Tautan' }, { id: 'date', label: 'Tanggal' },
  { id: 'boolean', label: 'Ya/Tidak' },
]

const f = (label: string, type: FieldKind): CollectionField => ({ key: fieldKey(label), label, type })
const PRESETS: { name: string; slug: string; desc: string; fields: CollectionField[] }[] = [
  { name: 'Blog', slug: 'blog', desc: 'Artikel, berita, tips — tampil di /blog', fields: [f('Judul', 'text'), f('Gambar sampul', 'image'), f('Tanggal', 'date'), f('Ringkasan', 'text'), f('Penulis', 'text'), f('Isi', 'longtext')] },
  { name: 'Produk', slug: 'produk', desc: 'Katalog dengan harga', fields: [f('Nama', 'text'), f('Foto', 'image'), f('Harga', 'price'), f('Ringkasan', 'text'), f('Deskripsi', 'longtext'), f('Stok tersedia', 'boolean')] },
  { name: 'Portofolio', slug: 'portofolio', desc: 'Proyek & studi kasus', fields: [f('Nama proyek', 'text'), f('Gambar', 'image'), f('Klien', 'text'), f('Cerita proyek', 'longtext'), f('Tautan', 'url')] },
  { name: 'Tim', slug: 'tim', desc: 'Profil anggota tim', fields: [f('Nama', 'text'), f('Foto', 'image'), f('Jabatan', 'text'), f('Profil', 'longtext')] },
  { name: 'Layanan', slug: 'layanan', desc: 'Daftar jasa', fields: [f('Nama layanan', 'text'), f('Gambar', 'image'), f('Mulai dari', 'price'), f('Ringkasan', 'text'), f('Detail', 'longtext')] },
  { name: 'Kustom', slug: '', desc: 'Mulai dari kosong', fields: [f('Judul', 'text')] },
]

export function CollectionsList() {
  const nav = useNavigate()
  const { profile } = useAuth()
  const plan = usePlans().planFor(profile)
  const [cols, setCols] = useState<Collection[] | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [modal, setModal] = useState(false)
  const [preset, setPreset] = useState(0)
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { api.listCollections().then(setCols); api.listEntries().then(setEntries) }, [])
  const full = (cols?.length ?? 0) >= plan.collections

  async function create(e: React.FormEvent) {
    e.preventDefault(); setErr('')
    try {
      const p = PRESETS[preset]
      const nm = name.trim() || p.name
      const c = await api.createCollection(nm, slugify(nm) || p.slug || 'koleksi', p.fields)
      nav(`/dashboard/koleksi/${c.id}`)
    } catch (x) { setErr((x as Error).message) }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Koleksi konten</h1>
          <p className="text-sm text-neutral-500">Kelola artikel, produk, tim, atau portofolio sekali — tampilkan di halaman mana pun lewat blok <b>Daftar Koleksi</b>. {cols?.length ?? 0}/{plan.collections} koleksi · {entries.length}/{plan.entries} entri</p>
        </div>
        {full ? <Link to="/dashboard/paket" className="btn-outline">Upgrade untuk menambah koleksi</Link>
          : <button onClick={() => setModal(true)} className="btn-primary"><Plus className="h-4 w-4" />Koleksi baru</button>}
      </div>
      {cols === null ? <p className="text-neutral-400">Memuat…</p> : cols.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center">
          <Database className="mb-3 h-8 w-8 text-neutral-800" />
          <p className="font-semibold">Belum ada koleksi</p>
          <p className="mb-4 max-w-md text-sm text-neutral-500">Contoh: koleksi <b>Artikel</b> untuk blog — setiap artikel otomatis punya halaman sendiri yang bisa dibagikan.</p>
          <button onClick={() => setModal(true)} className="btn-primary"><Plus className="h-4 w-4" />Buat koleksi pertama</button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cols.map((c) => {
            const list = entries.filter((e) => e.collection_id === c.id)
            return (
              <Link key={c.id} to={`/dashboard/koleksi/${c.id}`} className="card p-5 transition hover:border-neutral-300 hover:shadow-sm">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-neutral-900"><Database className="h-5 w-5" /></div>
                <div className="font-bold">{c.name}</div>
                <div className="text-xs text-neutral-500">/{c.slug} · {c.fields.length} kolom</div>
                <div className="mt-3 flex gap-3 text-xs">
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">{list.filter((e) => e.status === 'published').length} terbit</span>
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-semibold text-neutral-600">{list.filter((e) => e.status === 'draft').length} draf</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/40 sm:items-center sm:p-4" onClick={() => setModal(false)}>
          <form onSubmit={create} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-t-2xl bg-white p-6 sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Koleksi baru</h2><button type="button" onClick={() => setModal(false)}><X className="h-5 w-5" /></button></div>
            <label className="label">Mulai dari</label>
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PRESETS.map((p, i) => (
                <button type="button" key={p.name} onClick={() => setPreset(i)} className={`rounded-xl border p-3 text-left ${preset === i ? 'border-neutral-900 ring-2 ring-neutral-200' : 'border-neutral-200'}`}>
                  <div className="font-semibold">{p.name}</div><div className="text-xs text-neutral-500">{p.desc}</div>
                </button>
              ))}
            </div>
            <label className="label">Nama koleksi</label>
            <input className="input" placeholder={PRESETS[preset].name} value={name} onChange={(e) => setName(e.target.value)} />
            <p className="mt-1 text-xs text-neutral-500">Kolom: {PRESETS[preset].fields.map((x) => x.label).join(', ')} — bisa diubah nanti.</p>
            {err && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setModal(false)} className="btn-ghost">Batal</button><button className="btn-primary">Buat koleksi</button></div>
          </form>
        </div>
      )}
    </div>
  )
}

function EntryField({ field, value, onChange }: { field: CollectionField; value: string; onChange: (v: string) => void }) {
  const [preview, setPreview] = useState(false)
  switch (field.type) {
    case 'longtext':
      return (
        <div>
          <div className="mb-1 flex justify-end gap-1 text-xs">
            <button type="button" onClick={() => setPreview(false)} className={`rounded px-2 py-0.5 font-semibold ${!preview ? 'bg-neutral-900 text-white' : 'text-neutral-500'}`}>Tulis</button>
            <button type="button" onClick={() => setPreview(true)} className={`rounded px-2 py-0.5 font-semibold ${preview ? 'bg-neutral-900 text-white' : 'text-neutral-500'}`}>Pratinjau</button>
          </div>
          {preview
            ? <div className="min-h-[200px] rounded-lg border border-neutral-200 p-4 text-sm" style={{ ['--p' as string]: '#171717', ['--muted' as string]: '#64748b' }}><Markdown text={value || '_Kosong_'} /></div>
            : <textarea className="input min-h-[200px] font-mono text-[13px] leading-relaxed" value={value} onChange={(e) => onChange(e.target.value)}
                placeholder={'Paragraf biasa…\n\n## Subjudul\n- poin satu\n- poin dua\n\n**tebal**, *miring*, [tautan](https://…)'} />}
        </div>
      )
    case 'image': return <ImageInput value={value} onChange={onChange} />
    case 'number': return <input type="number" className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    case 'date': return <input type="date" className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    case 'url': return <input type="url" className="input" placeholder="https://…" value={value} onChange={(e) => onChange(e.target.value)} />
    case 'price': return <input className="input" placeholder="Rp150.000" value={value} onChange={(e) => onChange(e.target.value)} />
    case 'boolean':
      return (
        <button type="button" onClick={() => onChange(value === 'ya' ? 'tidak' : 'ya')} className={`relative h-6 w-11 rounded-full transition ${value === 'ya' ? 'bg-neutral-900' : 'bg-neutral-300'}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${value === 'ya' ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      )
    default: return <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
  }
}

function EntryEditor({ col, entry, onClose, onSaved }: { col: Collection; entry: Partial<Entry>; onClose: () => void; onSaved: () => void }) {
  const [data, setData] = useState<Record<string, string>>(entry.data ?? {})
  const [slug, setSlug] = useState(entry.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(!!entry.id)
  const [status, setStatus] = useState<Entry['status']>(entry.status ?? 'draft')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const titleKey = col.fields.find((x) => x.type === 'text')?.key

  function set(k: string, v: string) {
    setData((d) => ({ ...d, [k]: v }))
    if (k === titleKey && !slugTouched) setSlug(slugify(v).slice(0, 80))
  }
  async function save(nextStatus = status) {
    setBusy(true); setErr('')
    try {
      await api.saveEntry({ id: entry.id, collection_id: col.id, slug: slug || slugify(data[titleKey ?? ''] ?? '') || `entri-${Date.now().toString(36)}`, data, status: nextStatus, sort: entry.sort })
      onSaved()
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-neutral-900/40" onClick={onClose}>
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-neutral-200 p-4">
          <div><div className="text-xs text-neutral-500">{col.name}</div><h2 className="font-bold">{entry.id ? 'Edit entri' : 'Entri baru'}</h2></div>
          <button onClick={onClose} className="btn-ghost px-2"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {col.fields.map((fl) => (
            <div key={fl.key}>
              <label className="label">{fl.label}</label>
              <EntryField field={fl} value={data[fl.key] ?? ''} onChange={(v) => set(fl.key, v)} />
            </div>
          ))}
          <div className="rounded-lg border border-neutral-200 p-3">
            <label className="label">Slug (alamat halaman detail)</label>
            <input className="input" value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value).slice(0, 80)) }} />
            <p className="mt-1 text-xs text-neutral-500">…/{col.slug}/{slug || 'slug-entri'}</p>
          </div>
        </div>
        {err && <p className="mx-5 mb-2 rounded-lg bg-red-50 p-2 text-sm text-red-600">{err}</p>}
        <div className="flex items-center justify-between gap-2 border-t border-neutral-200 p-4">
          <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value as Entry['status'])}>
            <option value="draft">Draf</option><option value="published">Terbit</option>
          </select>
          <div className="flex gap-2">
            <button disabled={busy} onClick={() => save()} className="btn-outline">Simpan</button>
            {status === 'draft' && <button disabled={busy} onClick={() => save('published')} className="btn-primary">Simpan & terbitkan</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

function SchemaEditor({ col, onSaved }: { col: Collection; onSaved: () => void }) {
  const [fields, setFields] = useState<CollectionField[]>(col.fields)
  const [name, setName] = useState(col.name)
  const [slug, setSlug] = useState(col.slug)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const original = new Set(col.fields.map((x) => x.key))
  const move = (i: number, d: number) => { const n = [...fields]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); setFields(n) }

  async function save() {
    setMsg(null)
    const keys = fields.map((x) => x.key)
    if (new Set(keys).size !== keys.length) { setMsg({ ok: false, text: 'Ada dua kolom dengan nama yang sama.' }); return }
    if (!fields.some((x) => x.type === 'text')) { setMsg({ ok: false, text: 'Minimal satu kolom "Teks singkat" sebagai judul.' }); return }
    try { await api.updateCollection(col.id, { name, slug, fields }); setMsg({ ok: true, text: 'Struktur disimpan.' }); onSaved() }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }) }
  }
  return (
    <div className="max-w-3xl space-y-5">
      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        <div><label className="label">Nama koleksi</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label">Slug (di URL)</label><input className="input" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} /></div>
      </div>
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Kolom</h3><span className="text-xs text-neutral-500">Kolom teks pertama = judul · gambar pertama = sampul</span></div>
        <div className="space-y-2">
          {fields.map((fl, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 p-2">
              <input className="input min-w-[8rem] flex-1 py-1.5" value={fl.label} onChange={(e) => {
                const label = e.target.value
                setFields(fields.map((x, j) => (j === i ? { ...x, label, key: original.has(x.key) ? x.key : fieldKey(label) } : x)))
              }} />
              <select className="input w-auto py-1.5" value={fl.type} onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, type: e.target.value as FieldKind } : x)))}>
                {FIELD_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
              <code className="hidden text-[11px] text-neutral-400 sm:inline">{fl.key}</code>
              <div className="ml-auto flex">
                <button disabled={i === 0} onClick={() => move(i, -1)} className="btn-ghost p-1"><ArrowUp className="h-4 w-4" /></button>
                <button disabled={i === fields.length - 1} onClick={() => move(i, 1)} className="btn-ghost p-1"><ArrowDown className="h-4 w-4" /></button>
                <button onClick={() => setFields(fields.filter((_, j) => j !== i))} className="btn-ghost p-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
        <button onClick={() => setFields([...fields, f(`Kolom ${fields.length + 1}`, 'text')])} className="btn-outline mt-3 w-full border-dashed"><Plus className="h-4 w-4" />Tambah kolom</button>
        <p className="mt-3 text-xs text-neutral-500">Menghapus kolom tidak menghapus data lama di entri; data hanya tidak ditampilkan.</p>
      </div>
      {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-600' : 'text-red-600'}`}>{msg.text}</p>}
      <button onClick={save} className="btn-primary">Simpan struktur</button>
    </div>
  )
}

export function CollectionDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [col, setCol] = useState<Collection | null>(null)
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [tab, setTab] = useState<'entries' | 'schema'>('entries')
  const [editing, setEditing] = useState<Partial<Entry> | null>(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'' | Entry['status']>('')
  const [confirm, setConfirm] = useState('')
  const [confirmCol, setConfirmCol] = useState(false)
  const [err, setErr] = useState('')

  const load = () => {
    api.listCollections().then((cs) => { const c = cs.find((x) => x.id === id); if (!c) nav('/dashboard/koleksi'); else setCol(c) })
    api.listEntries(id).then(setEntries)
  }
  useEffect(load, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => (entries ?? []).filter((e) => (!status || e.status === status) && (!q || JSON.stringify(e.data).toLowerCase().includes(q.toLowerCase()))), [entries, q, status])
  if (!col || !entries) return <p className="text-neutral-400">Memuat…</p>

  async function move(i: number, d: number) {
    const ids = entries!.map((e) => e.id); const [x] = ids.splice(i, 1); ids.splice(i + d, 0, x)
    setEntries(ids.map((idx) => entries!.find((e) => e.id === idx)!)); await api.reorderEntries(ids)
  }
  async function toggle(e: Entry) {
    try { await api.saveEntry({ ...e, status: e.status === 'published' ? 'draft' : 'published' }); load() } catch (x) { setErr((x as Error).message) }
  }
  async function remove(e: Entry) {
    if (confirm !== e.id) { setConfirm(e.id); setTimeout(() => setConfirm(''), 3000); return }
    await api.deleteEntry(e.id); load()
  }
  async function removeCol() {
    if (!confirmCol) { setConfirmCol(true); setTimeout(() => setConfirmCol(false), 4000); return }
    await api.deleteCollection(col!.id); nav('/dashboard/koleksi')
  }
  const data = { collection: col, entries }

  return (
    <div>
      <Link to="/dashboard/koleksi" className="mb-3 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-800"><ArrowLeft className="h-4 w-4" />Semua koleksi</Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{col.name}</h1>
          <p className="text-sm text-neutral-500">/{col.slug} · {entries.length} entri · tampilkan dengan blok <b>Daftar Koleksi</b> di editor halaman</p>
        </div>
        <div className="flex gap-2">
          <button onClick={removeCol} className={`btn-ghost text-red-600 ${confirmCol ? 'bg-red-50' : ''}`}>{confirmCol ? 'Klik lagi: hapus koleksi & semua entri' : <Trash2 className="h-4 w-4" />}</button>
          {tab === 'entries' && <button onClick={() => setEditing({})} className="btn-primary"><Plus className="h-4 w-4" />Entri baru</button>}
        </div>
      </div>
      <div className="mb-4 flex gap-1 border-b border-neutral-200">
        {([['entries', 'Entri'], ['schema', 'Struktur kolom']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-2 text-sm font-semibold ${tab === k ? 'border-b-2 border-neutral-900 text-neutral-900' : 'text-neutral-500'}`}>{l}</button>
        ))}
      </div>
      {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}

      {tab === 'schema' ? <SchemaEditor col={col} onSaved={load} /> : (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            <div className="relative min-w-[12rem] flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
              <input className="input pl-9" placeholder="Cari entri…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="">Semua status</option><option value="published">Terbit</option><option value="draft">Draf</option>
            </select>
          </div>
          {entries.length === 0 ? (
            <div className="card p-12 text-center text-sm text-neutral-500">Belum ada entri. Klik <b>Entri baru</b>.</div>
          ) : (
            <div className="card divide-y divide-neutral-100">
              {shown.map((e) => {
                const v = entryView(data, e)
                const i = entries.indexOf(e)
                return (
                  <div key={e.id} className="flex items-center gap-3 p-3">
                    {v.image ? <img src={v.image} alt="" className="h-12 w-16 shrink-0 rounded-md object-cover" /> : <div className="h-12 w-16 shrink-0 rounded-md bg-gradient-to-br from-neutral-300 to-neutral-400" />}
                    <button onClick={() => setEditing(e)} className="min-w-0 flex-1 text-left">
                      <div className="truncate font-semibold hover:text-neutral-900">{v.title}</div>
                      <div className="truncate text-xs text-neutral-500">{v.meta && `${v.meta} · `}/{e.slug} · diubah {new Date(e.updated_at).toLocaleDateString('id-ID')}</div>
                    </button>
                    <button onClick={() => toggle(e)} className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${e.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`} title="Klik untuk ubah status">
                      {e.status === 'published' ? 'Terbit' : 'Draf'}
                    </button>
                    <div className="hidden shrink-0 sm:flex">
                      {!q && !status && <>
                        <button disabled={i === 0} onClick={() => move(i, -1)} className="btn-ghost p-1"><ArrowUp className="h-4 w-4" /></button>
                        <button disabled={i === entries.length - 1} onClick={() => move(i, 1)} className="btn-ghost p-1"><ArrowDown className="h-4 w-4" /></button>
                      </>}
                    </div>
                    <button onClick={() => setEditing(e)} className="btn-ghost hidden px-2 sm:inline-flex" title="Edit"><Eye className="h-4 w-4" /></button>
                    <button onClick={() => remove(e)} className={`btn-ghost px-2 text-red-500 ${confirm === e.id ? 'bg-red-50 text-xs' : ''}`}>{confirm === e.id ? 'Yakin?' : <Trash2 className="h-4 w-4" />}</button>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
      {editing && <EntryEditor col={col} entry={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
    </div>
  )
}
