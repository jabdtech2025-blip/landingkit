import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, Copy, CopyPlus, ExternalLink, Eye, Pencil, Plus, Trash2, X } from 'lucide-react'
import { api, slugify, validateSlug } from '../lib/api'
import { usePlans } from '../lib/plans'
import { useAuth } from '../lib/auth'
import { publicUrl } from '../lib/urls'
import { templates, TEMPLATE_CATEGORIES } from '../templates'
import { makeBlock } from '../blocks/schema'
import type { Page } from '../types'

function NewPageModal({ onClose }: { onClose: () => void }) {
  const nav = useNavigate()
  const [tpl, setTpl] = useState('jasa')
  const [cat, setCat] = useState<string>('all')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [touched, setTouched] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const v = validateSlug(slug); if (v) { setErr(v); return }
    setBusy(true); setErr('')
    try {
      const t = templates.find((x) => x.id === tpl)!
      const content = structuredClone(t.content)
      content.blocks = content.blocks.map((b) => ({ ...makeBlock(b.type, b.props), style: b.style })) // id unik
      if (!content.seo.title) content.seo.title = title
      const p = await api.createPage(title, slug, content)
      nav(`/editor/${p.id}`)
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={create} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">Halaman baru</h2>
          <button type="button" onClick={onClose} className="btn-ghost p-1"><X className="h-5 w-5" /></button>
        </div>
        <label className="label">Template</label>
        <div className="mb-3 flex flex-wrap gap-1.5" data-testid="tpl-cats">
          {TEMPLATE_CATEGORIES.map((c) => (
            <button type="button" key={c.id} onClick={() => setCat(c.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${cat === c.id ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'}`}>{c.label}</button>
          ))}
        </div>
        <div className="mb-5 grid max-h-[40vh] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {templates.filter((t) => cat === 'all' || t.category === cat).map((t) => (
            <button type="button" key={t.id} onClick={() => setTpl(t.id)}
              className={`rounded-xl border p-3 text-left transition ${tpl === t.id ? 'border-neutral-900 ring-2 ring-neutral-200' : 'border-neutral-200 hover:border-neutral-300'}`}>
              <div className="mb-2 h-2 w-10 rounded-full" style={{ background: t.content.theme.primary }} />
              <div className="font-semibold">{t.name}</div>
              <div className="text-xs text-neutral-500">{t.description}</div>
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Judul halaman</label>
            <input className="input" value={title} required placeholder="mis. Toko Kue Rina"
              onChange={(e) => { setTitle(e.target.value); if (!touched) setSlug(slugify(e.target.value)) }} />
          </div>
          <div>
            <label className="label">Alamat (slug)</label>
            <input className="input" value={slug} required onChange={(e) => { setTouched(true); setSlug(slugify(e.target.value)) }} />
          </div>
        </div>
        {err && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err} {/Batas/.test(err) && <Link to="/dashboard/paket" className="font-semibold underline">Lihat paket</Link>}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">Batal</button>
          <button disabled={busy} className="btn-primary">{busy ? 'Membuat…' : 'Buat & edit'}</button>
        </div>
      </form>
    </div>
  )
}

export default function Dashboard() {
  const { profile } = useAuth()
  const [pages, setPages] = useState<Page[] | null>(null)
  const [leadCount, setLeadCount] = useState(0)
  const [modal, setModal] = useState(false)
  const [copied, setCopied] = useState('')
  const [err, setErr] = useState('')
  const [confirmDel, setConfirmDel] = useState('')
  const plan = usePlans().planFor(profile)

  const load = () => {
    api.listPages().then(setPages)
    api.listLeads().then((l) => setLeadCount(l.length))
  }
  useEffect(load, [])

  async function remove(p: Page) {
    if (confirmDel !== p.id) { setConfirmDel(p.id); setTimeout(() => setConfirmDel(''), 3000); return }
    await api.deletePage(p.id); setConfirmDel(''); load()
  }
  async function duplicate(p: Page) {
    try {
      const base = `${p.slug}-salinan`.slice(0, 36)
      let slug = base, i = 2
      const taken = new Set((pages ?? []).map((x) => x.slug))
      while (taken.has(slug)) slug = `${base}-${i++}`
      const content = structuredClone(p.content)
      content.blocks = content.blocks.map((b) => ({ ...makeBlock(b.type, b.props), hidden: b.hidden, style: b.style, globalId: b.globalId }))
      await api.createPage(`${p.title} (salinan)`, slug, content); load()
    } catch (e) { setErr((e as Error).message) }
  }
  function copy(p: Page) {
    navigator.clipboard?.writeText(publicUrl(p)); setCopied(p.id); setTimeout(() => setCopied(''), 1500)
  }

  const totalViews = pages?.reduce((a, p) => a + p.views, 0) ?? 0
  const full = (pages?.length ?? 0) >= plan.pages

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Halaman saya</h1>
          <p className="text-sm text-neutral-500">{pages?.length ?? 0} dari {plan.pages} halaman · paket {plan.name}</p>
        </div>
        {full ? <Link to="/dashboard/paket" className="btn-outline">Upgrade untuk menambah halaman</Link>
          : <button onClick={() => setModal(true)} className="btn-primary"><Plus className="h-4 w-4" />Halaman baru</button>}
      </div>

      {err && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[['Halaman', pages?.length ?? 0], ['Kunjungan', totalViews], ['Leads', leadCount]].map(([k, v]) => (
          <div key={k} className="card p-4"><div className="text-xs text-neutral-500">{k}</div><div className="text-2xl font-extrabold">{Number(v).toLocaleString('id-ID')}</div></div>
        ))}
      </div>

      {pages === null ? <p className="text-neutral-400">Memuat…</p> : pages.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center">
          <p className="font-semibold">Belum ada halaman</p>
          <p className="mb-4 text-sm text-neutral-500">Mulai dari template, selesai dalam beberapa menit.</p>
          <button onClick={() => setModal(true)} className="btn-primary"><Plus className="h-4 w-4" />Buat halaman pertama</button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((p) => (
            <div key={p.id} className="card flex flex-col overflow-hidden">
              <Link to={`/editor/${p.id}`} className="block h-28 p-4" style={{ background: `linear-gradient(135deg, ${p.content.theme.primary}, ${p.content.theme.primary}99)` }}>
                <div className="line-clamp-2 text-sm font-bold text-white/95">{String(p.content.blocks.find((b) => b.type === 'hero')?.props.title ?? p.title)}</div>
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold">{p.title}</h3>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${p.scheduled_at ? 'bg-neutral-200 text-neutral-900' : !p.published ? 'bg-neutral-100 text-neutral-600' : JSON.stringify(p.content) !== JSON.stringify(p.published_content) ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                    {p.scheduled_at ? 'Terjadwal' : !p.published ? 'Draf' : JSON.stringify(p.content) !== JSON.stringify(p.published_content) ? 'Live · ada draf' : 'Live'}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs text-neutral-500">{publicUrl(p).replace(/^https?:\/\//, '')}</div>
                <div className="mt-1 flex items-center gap-1 text-xs text-neutral-500"><Eye className="h-3 w-3" />{p.views} kunjungan</div>
                <div className="mt-4 flex gap-1">
                  <Link to={`/editor/${p.id}`} className="btn-outline flex-1 py-1.5"><Pencil className="h-3.5 w-3.5" />Edit</Link>
                  {p.published && <a href={publicUrl(p)} target="_blank" rel="noreferrer" className="btn-ghost px-2" title="Buka"><ExternalLink className="h-4 w-4" /></a>}
                  <Link to={`/dashboard/analitik?page=${p.id}`} className="btn-ghost px-2" title="Analitik"><BarChart3 className="h-4 w-4" /></Link>
                  {!full && <button onClick={() => duplicate(p)} className="btn-ghost px-2" title="Duplikat"><CopyPlus className="h-4 w-4" /></button>}
                  {p.published && <button onClick={() => copy(p)} className="btn-ghost px-2" title="Salin link">{copied === p.id ? '✓' : <Copy className="h-4 w-4" />}</button>}
                  <button onClick={() => remove(p)} className={`btn-ghost px-2 text-red-500 ${confirmDel === p.id ? 'bg-red-50 text-xs' : ''}`} title="Hapus">{confirmDel === p.id ? 'Yakin?' : <Trash2 className="h-4 w-4" />}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {modal && <NewPageModal onClose={() => setModal(false)} />}
    </div>
  )
}
