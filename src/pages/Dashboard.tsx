import Onboarding from '../components/Onboarding'
import { RESERVED_SUB, SUB_PATH_RE, groupSites, subpageContent, toSubPath } from '../lib/site'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, Copy, CopyPlus, ExternalLink, Eye, Loader2, Pencil, Plus, Search, Sparkles, Trash2, X } from 'lucide-react'
import { api, slugify, validateSlug } from '../lib/api'
import { takePickedTemplate } from '../lib/pickedTemplate'
import { usePlans } from '../lib/plans'
import { useAuth } from '../lib/auth'
import { publicUrl } from '../lib/urls'
import { templates, TEMPLATE_CATEGORIES } from '../templates'
import { subpageTemplates } from '../templatesSub'
import { makeBlock } from '../blocks/schema'
import type { CommunityTemplate, Page, PageContent, UserTemplate } from '../types'
import { normalizeContent, sameContent } from '../lib/content'
import { applyBrandToContent, clearTemplateSamples, brandHasStyle } from '../lib/brand'
import { BlockThumb } from './editor/SectionLibrary'
import TemplatePreview from '../components/TemplatePreview'

/** Ganti teks halaman dengan hasil AI (hanya kolom teks yang sudah ada) */
function mergeAiText(content: PageContent, json: string): PageContent {
  try {
    const m = json.match(/\{[\s\S]*\}/)
    const out = JSON.parse(m ? m[0] : json) as { seo?: { title?: string; description?: string }; blocks?: Record<string, string | Record<string, string>[]>[] }
    const blocks = content.blocks.map((b, i) => {
      const patch = out.blocks?.[i]
      if (!patch) return b
      const props = { ...b.props }
      for (const [k, v] of Object.entries(patch)) {
        if (typeof v === 'string' && typeof props[k] === 'string') props[k] = v
        else if (Array.isArray(v) && Array.isArray(props[k])) props[k] = (props[k] as Record<string, string>[]).map((it, j) => ({ ...it, ...Object.fromEntries(Object.entries(v[j] ?? {}).filter(([kk, vv]) => typeof vv === 'string' && typeof it[kk] === 'string' && !/image|link|icon/.test(kk))) }))
      }
      return { ...b, props }
    })
    return { ...content, seo: { ...content.seo, ...(out.seo?.title ? { title: out.seo.title } : {}), ...(out.seo?.description ? { description: out.seo.description } : {}) }, blocks }
  } catch { return content }
}

/** Teks blok saja (untuk dikirim ke penulis AI) */
const textOnly = (c: PageContent) => c.blocks.map((b) => ({ type: b.type, ...Object.fromEntries(Object.entries(b.props).filter(([k, v]) => !/image|link|logo|map|url|color|layout|style|size|ratio|columns/i.test(k) && (typeof v === 'string' ? v.length > 0 && v.length < 400 : Array.isArray(v)))) }))

const COMMUNITY_CATS: [string, string][] = [['bisnis', 'Bisnis lokal'], ['jasa', 'Jasa'], ['produk', 'Produk'], ['undangan', 'Undangan'], ['acara', 'Acara'], ['personal', 'Personal'], ['lainnya', 'Lainnya']]

/** Bagikan template pribadi ke galeri komunitas (salinan dibersihkan dari nomor WA, piksel, & kode) */
function ShareTemplateDialog({ t, onClose, onDone }: { t: UserTemplate; onClose: () => void; onDone: (t: UserTemplate) => void }) {
  const { profile } = useAuth()
  const [desc, setDesc] = useState(t.description ?? '')
  const [cat, setCat] = useState(t.category ?? 'bisnis')
  const [author, setAuthor] = useState(t.author_name || profile?.brand?.name || profile?.full_name || '')
  const [err, setErr] = useState('')
  async function go(shared: boolean) {
    setErr('')
    try { await api.shareTemplate(t.id, shared, { description: desc, category: cat, author }); onDone({ ...t, shared, description: desc, category: cat, author_name: author }) }
    catch (e) { setErr((e as Error).message) }
  }
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/50 p-4" onClick={(e) => { e.stopPropagation(); onClose() }}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5" role="dialog" aria-label="Bagikan template">
        <h3 className="text-lg font-bold">Bagikan “{t.name}” ke komunitas</h3>
        <p className="text-sm text-neutral-600">Pengguna lain bisa memakai desain ini untuk halaman mereka. Nomor WhatsApp, piksel iklan, kode &lt;head&gt;, dan pengaturan keranjang <b>tidak ikut</b>. Periksa juga teks/foto pribadi di dalamnya.</p>
        <div><label className="label">Deskripsi singkat</label><input className="input" value={desc} maxLength={200} onChange={(e) => setDesc(e.target.value)} placeholder="Mis. cocok untuk kedai kopi & kafe" /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">Kategori</label><select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>{COMMUNITY_CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label className="label">Nama pembuat</label><input className="input" value={author} maxLength={60} onChange={(e) => setAuthor(e.target.value)} /></div>
        </div>
        {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-2">
          {t.shared && <button type="button" onClick={() => go(false)} className="btn-ghost mr-auto text-red-600">Berhenti membagikan</button>}
          <button type="button" onClick={onClose} className="btn-ghost">Batal</button>
          <button type="button" onClick={() => go(true)} className="btn-primary">{t.shared ? 'Perbarui' : 'Bagikan'}</button>
        </div>
      </div>
    </div>
  )
}

function NewPageModal({ onClose, initialTemplate }: { onClose: () => void; initialTemplate?: string }) {
  const nav = useNavigate()
  const { profile } = useAuth()
  const [tab, setTab] = useState<'templates' | 'mine' | 'community'>('templates')
  const [community, setCommunity] = useState<CommunityTemplate[] | null>(null)
  const [comId, setComId] = useState('')
  const [comCat, setComCat] = useState('')
  const [comQ, setComQ] = useState('')
  const [sharing, setSharing] = useState<UserTemplate | null>(null)
  const [tpl, setTpl] = useState(initialTemplate && templates.some((t) => t.id === initialTemplate) ? initialTemplate : 'jasa')
  const [mineId, setMineId] = useState('')
  const [mine, setMine] = useState<UserTemplate[] | null>(null)
  const [cat, setCat] = useState<string>('all')
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [touched, setTouched] = useState(false)
  const [wa, setWa] = useState(profile?.brand?.whatsapp ?? '')
  const [tagline, setTagline] = useState('')
  const [address, setAddress] = useState(profile?.brand?.address ?? '')
  const [useAi, setUseAi] = useState(false)
  const [about, setAbout] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const slugMsg = slug.length >= 3 ? validateSlug(slug, { admin: profile?.is_admin }) : null

  useEffect(() => { api.listMyTemplates().then(setMine).catch(() => setMine([])) }, [])
  useEffect(() => {
    if (tab !== 'community') return
    const t = setTimeout(() => { api.listCommunityTemplates(comCat || undefined, comQ || undefined).then(setCommunity).catch(() => setCommunity([])) }, 250)
    return () => clearTimeout(t)
  }, [tab, comCat, comQ])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const v = validateSlug(slug, { admin: profile?.is_admin }); if (v) { setErr(v); return }
    setBusy('Membuat…'); setErr('')
    try {
      const source = tab === 'mine' ? mine?.find((x) => x.id === mineId)?.content
        : tab === 'community' ? (comId ? await api.useCommunityTemplate(comId) : undefined)
        : templates.find((x) => x.id === tpl)?.content
      if (!source) throw new Error('Pilih template dulu.')
      let content = normalizeContent(structuredClone(source))
      content.blocks = content.blocks.map((b) => ({ ...makeBlock(b.type, b.props), hidden: b.hidden, style: b.style, globalId: b.globalId })) // id unik
      // isi cepat: merek akun + data yang diketik di sini
      const brand = { ...(profile?.brand ?? {}), name: title || profile?.brand?.name, whatsapp: wa || profile?.brand?.whatsapp, address: address || profile?.brand?.address }
      content = applyBrandToContent(content, brand)
      // template bawaan/komunitas: kontak contoh milik template tidak ikut terpasang
      if (tab !== 'mine') content = clearTemplateSamples(content, brand, tagline)
      // halaman baru otomatis mengikuti gaya merek bila merek punya pengaturan gaya
      if (brandHasStyle(profile?.brand)) content = { ...content, theme: { ...content.theme, followBrand: true } }
      if (tab !== 'mine') content.seo = { ...content.seo, title: tagline ? `${title} — ${tagline}` : title, description: tagline || content.seo.description }
      if (useAi && api.aiEnabled && about.trim()) {
        setBusy('AI menulis isi halaman…')
        try {
          const txt = await api.aiWrite({ kind: 'page', context: JSON.stringify({ usaha: title, tagline, deskripsi: about, kota: address, blocks: textOnly(content) }) })
          content = mergeAiText(content, txt)
        } catch (x) { setErr(`AI gagal (${(x as Error).message}) — halaman dibuat dari template.`) }
      }
      const p = await api.createPage(title, slug, content)
      nav(`/editor/${p.id}`)
    } catch (x) { setErr((x as Error).message) } finally { setBusy('') }
  }

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const catLabel = (id: string) => TEMPLATE_CATEGORIES.find((c) => c.id === id)?.label ?? ''
  const list = templates.filter((t) => (cat === 'all' || t.category === cat)
    && words.every((w) => `${t.name} ${t.description} ${catLabel(t.category)} ${t.keywords ?? ''}`.toLowerCase().includes(w)))
  const previewTpl = preview ? templates.find((t) => t.id === preview) : undefined
  const firstVisual = (c: PageContent) => c.blocks.find((b) => !['navbar', 'music'].includes(b.type)) ?? c.blocks[0]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={create} onClick={(e) => e.stopPropagation()} className="flex max-h-[94vh] w-full max-w-4xl flex-col rounded-t-2xl bg-white sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold">Halaman baru</h2>
            <div className="flex rounded-lg bg-neutral-100 p-0.5 text-xs font-semibold">
              <button type="button" onClick={() => setTab('templates')} className={`rounded-md px-2.5 py-1 ${tab === 'templates' ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>Template</button>
              <button type="button" onClick={() => setTab('mine')} className={`rounded-md px-2.5 py-1 ${tab === 'mine' ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>Template saya{mine?.length ? ` (${mine.length})` : ''}</button>
              <button type="button" onClick={() => setTab('community')} className={`rounded-md px-2.5 py-1 ${tab === 'community' ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>Komunitas</button>
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost p-1"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab === 'templates' ? (
            <>
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input className="input pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari template: kafe, pesantren, undangan, bengkel…" aria-label="Cari template" />
              </div>
              <div className="mb-3 flex gap-1.5 overflow-x-auto" data-testid="tpl-cats">
                {TEMPLATE_CATEGORIES.map((c) => (
                  <button type="button" key={c.id} onClick={() => setCat(c.id)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${cat === c.id ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'}`}>{c.label}</button>
                ))}
              </div>
              {list.length === 0 && <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">Tidak ada template yang cocok dengan “{q}”. Coba kata lain, atau mulai dari <button type="button" className="font-semibold underline" onClick={() => { setQ(''); setCat('all'); setTpl('kosong') }}>halaman kosong</button>.</p>}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((t) => (
                  <div key={t.id} className={`group relative overflow-hidden rounded-xl border text-left transition ${tpl === t.id ? 'border-neutral-900 ring-2 ring-neutral-300' : 'border-neutral-200 hover:border-neutral-400'}`}>
                    <button type="button" onClick={() => setTpl(t.id)} className="block w-full text-left" aria-pressed={tpl === t.id}>
                      {t.content.blocks.length > 2 ? <BlockThumb block={firstVisual(t.content)} theme={t.content.theme} height={150} /> : <div className="flex h-[150px] items-center justify-center bg-neutral-50 text-xs text-neutral-400">Mulai dari kosong</div>}
                      <div className="border-t border-neutral-100 p-3">
                        <div className="text-sm font-semibold">{t.name}</div>
                        <div className="line-clamp-2 text-xs text-neutral-500">{t.description}</div>
                      </div>
                    </button>
                    {t.content.blocks.length > 2 && (
                      <button type="button" onClick={() => setPreview(t.id)}
                        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-neutral-800 shadow-md ring-1 ring-black/5 transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100">
                        <Eye className="h-3.5 w-3.5" />Pratinjau
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {previewTpl && <TemplatePreview name={previewTpl.name} description={previewTpl.description} content={previewTpl.content}
                onClose={() => setPreview(null)} onUse={() => { setTpl(previewTpl.id); setPreview(null) }} />}
            </>
          ) : tab === 'community' ? (
            <>
              <div className="mb-3 flex flex-wrap gap-2">
                <input className="input max-w-xs py-1.5 text-sm" placeholder="Cari template komunitas…" aria-label="Cari template komunitas" value={comQ} onChange={(e) => setComQ(e.target.value)} />
                <select className="input w-auto py-1.5 text-sm" value={comCat} onChange={(e) => setComCat(e.target.value)} aria-label="Kategori">
                  <option value="">Semua kategori</option>
                  {COMMUNITY_CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              {community === null ? <p className="text-sm text-neutral-400">Memuat…</p> : community.length === 0 ? (
                <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">Belum ada template dari komunitas{comQ || comCat ? ' yang cocok' : ''}. Bagikan template Anda dari tab <b>Template saya</b>.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {community.map((t) => (
                    <button type="button" key={t.id} onClick={() => setComId(t.id)}
                      className={`overflow-hidden rounded-xl border text-left transition ${comId === t.id ? 'border-neutral-900 ring-2 ring-neutral-300' : 'border-neutral-200 hover:border-neutral-400'}`}>
                      {t.content?.blocks?.length ? <BlockThumb block={firstVisual(t.content)} theme={t.content.theme} height={130} /> : <div className="h-[130px] bg-neutral-50" />}
                      <div className="border-t border-neutral-100 p-3">
                        <div className="text-sm font-semibold">{t.name}</div>
                        {t.description && <div className="line-clamp-2 text-xs text-neutral-500">{t.description}</div>}
                        <div className="mt-1 text-[11px] text-neutral-400">oleh {t.author_name || 'anonim'} · dipakai {t.uses}×{t.mine ? ' · milik Anda' : ''}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : mine === null ? <p className="text-sm text-neutral-400">Memuat…</p> : mine.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">Belum ada. Di editor, buka menu panah di samping <b>Terbitkan</b> → <b>Simpan sebagai template saya</b>.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mine.map((t) => (
                <div key={t.id} className={`overflow-hidden rounded-xl border ${mineId === t.id ? 'border-neutral-900 ring-2 ring-neutral-300' : 'border-neutral-200'}`}>
                  <button type="button" onClick={() => setMineId(t.id)} className="block w-full text-left">
                    {t.content.blocks.length > 0 && <BlockThumb block={firstVisual(t.content)} theme={t.content.theme} height={130} />}
                    <div className="border-t border-neutral-100 p-3 text-sm font-semibold">{t.name}</div>
                  </button>
                  <div className="grid grid-cols-2 border-t border-neutral-100 text-xs">
                    <button type="button" onClick={() => setSharing(t)} className="py-1.5 font-semibold text-indigo-600 hover:bg-indigo-50">{t.shared ? 'Dibagikan ✓' : 'Bagikan ke komunitas'}</button>
                    <button type="button" onClick={async () => { await api.deleteMyTemplate(t.id); setMine((m) => m?.filter((x) => x.id !== t.id) ?? null) }} className="border-l border-neutral-100 py-1.5 text-red-500 hover:bg-red-50">Hapus template</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 grid gap-4 rounded-xl bg-neutral-50 p-4 sm:grid-cols-2">
            <div className="sm:col-span-2 text-sm font-bold">Isi cepat <span className="font-normal text-neutral-500">— langsung terpasang di navbar, footer, kontak & SEO</span></div>
            <div>
              <label className="label">Nama usaha / judul halaman</label>
              <input className="input bg-white" value={title} required placeholder="mis. Toko Kue Rina"
                onChange={(e) => { setTitle(e.target.value); if (!touched) setSlug(slugify(e.target.value)) }} />
            </div>
            <div>
              <label className="label">Alamat (slug)</label>
              <input className="input bg-white" value={slug} required aria-invalid={!!slugMsg} onChange={(e) => { setTouched(true); setSlug(slugify(e.target.value)) }} />
              {slugMsg && <p className="mt-1 text-xs text-red-600">{slugMsg}</p>}
            </div>
            {tab === 'templates' && <div><label className="label">Slogan singkat</label><input className="input bg-white" value={tagline} placeholder="Kue rumahan tanpa pengawet" onChange={(e) => setTagline(e.target.value)} /></div>}
            <div><label className="label">Nomor WhatsApp</label><input className="input bg-white" inputMode="tel" value={wa} placeholder="6281…" onChange={(e) => setWa(e.target.value.replace(/[^\d+]/g, ''))} /></div>
            <div className="sm:col-span-2"><label className="label">Alamat / kota (opsional)</label><input className="input bg-white" value={address} placeholder="Jl. … , Purwokerto" onChange={(e) => setAddress(e.target.value)} /></div>
            {api.aiEnabled && tab === 'templates' && (
              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /><Sparkles className="h-4 w-4 text-violet-600" />Tulis isi halaman dengan AI</label>
                {useAi && <textarea className="input mt-2 bg-white" rows={3} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="Ceritakan usaha Anda: produk/jasa, keunggulan, harga kisaran, siapa pelanggannya…" />}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-5 py-3">
          {err && <p role="alert" className="mr-auto rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err} {/Batas/.test(err) && <Link to="/dashboard/paket" className="font-semibold underline">Lihat paket</Link>}</p>}
          <button type="button" onClick={onClose} className="btn-ghost">Batal</button>
          <button disabled={!!busy || (tab === 'mine' && !mineId)} className="btn-primary">{busy ? <><Loader2 className="h-4 w-4 animate-spin" />{busy}</> : 'Buat & edit'}</button>
        </div>
        {sharing && <ShareTemplateDialog t={sharing} onClose={() => setSharing(null)} onDone={(u) => { setMine((m) => m?.map((x) => (x.id === u.id ? u : x)) ?? null); setSharing(null) }} />}
      </form>
    </div>
  )
}

function TrialCard() {
  const { profile, refresh } = useAuth()
  const { get } = usePlans()
  const [days, setDays] = useState(0)
  const [planId, setPlanId] = useState('pro')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { api.getSettings().then((s) => { setDays(s.trial_days ?? 0); setPlanId(s.trial_plan ?? 'pro') }).catch(() => {}) }, [])
  if (!profile || profile.plan !== 'free' || profile.trial_used || days <= 0) return null
  const plan = get(planId)
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-neutral-900 to-neutral-700 p-5 text-white sm:flex-row sm:items-center">
      <Sparkles className="h-8 w-8 shrink-0 text-amber-300" />
      <div className="flex-1">
        <div className="font-bold">Coba paket {plan?.name ?? 'Pro'} gratis {days} hari</div>
        <div className="text-sm text-white/75">Tanpa kartu kredit. Domain sendiri, tanpa badge, analitik lengkap, Meta Pixel — otomatis kembali ke Gratis bila tidak diperpanjang.</div>
        {err && <div className="mt-1 text-xs text-red-300">{err}</div>}
      </div>
      <button disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { await api.startTrial(); await refresh() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) } }}
        className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-bold text-neutral-900 hover:bg-neutral-100">{busy ? 'Mengaktifkan…' : 'Mulai masa coba'}</button>
    </div>
  )
}

/** Daftar subhalaman di bawah kartu halaman utama */
function SubpageList({ root, subs, limit, confirmDel, onRemove, onAdd }: {
  root: Page; subs: Page[]; limit: number; confirmDel: string; onRemove: (p: Page) => void; onAdd: () => void
}) {
  if (!subs.length && limit === 0) return null
  return (
    <div className="mt-4 border-t border-neutral-100 pt-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Subhalaman {subs.length > 0 && `(${subs.length})`}</span>
        {subs.length < limit
          ? <button onClick={onAdd} className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"><Plus className="h-3 w-3" />Tambah</button>
          : limit === 0 ? <Link to="/dashboard/paket" className="text-xs text-neutral-500 hover:underline">Upgrade untuk menambah</Link>
          : <span className="text-xs text-neutral-400">Batas {limit} tercapai</span>}
      </div>
      {subs.length === 0 && <p className="text-xs text-neutral-500">Jadikan situs: tambah halaman Tentang, Layanan, Kontak…</p>}
      <ul className="space-y-1">
        {subs.map((sp) => (
          <li key={sp.id} className="group flex items-center gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-neutral-50">
            <Link to={`/editor/${sp.id}`} className="min-w-0 flex-1 truncate"><span className="font-medium">{sp.title}</span> <span className="text-xs text-neutral-400">/{sp.sub_path}</span></Link>
            <span className={`shrink-0 rounded-full px-1.5 text-[10px] font-semibold ${sp.published ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}>{sp.published ? 'Live' : 'Draf'}</span>
            {sp.published && <a href={publicUrl(sp, root)} target="_blank" rel="noreferrer" className="text-neutral-400 hover:text-neutral-700" title="Buka"><ExternalLink className="h-3.5 w-3.5" /></a>}
            <button onClick={() => onRemove(sp)} className={`text-red-500 ${confirmDel === sp.id ? 'text-xs' : 'opacity-0 group-hover:opacity-100'}`} title="Hapus subhalaman">{confirmDel === sp.id ? 'Yakin?' : <Trash2 className="h-3.5 w-3.5" />}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function NewSubpageModal({ root, taken, onClose }: { root: Page; taken: string[]; onClose: () => void }) {
  const nav = useNavigate()
  const [title, setTitle] = useState('')
  const [path, setPath] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [kind, setKind] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const pick = (id: string) => {
    setKind(id)
    const t = subpageTemplates.find((x) => x.id === id)
    if (t && (!title.trim() || subpageTemplates.some((x) => x.title === title.trim()))) { setTitle(t.title); setTouched(false) }
  }
  const auto = toSubPath(title)
  const value = touched ? path : auto
  const problem = !value ? '' : !SUB_PATH_RE.test(value) ? 'Gunakan huruf kecil, angka, dan tanda hubung.'
    : RESERVED_SUB.includes(value) ? `Alamat /${value} tidak tersedia.` : taken.includes(value) ? 'Alamat ini sudah dipakai.' : ''
  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !value || problem) return
    setBusy(true); setErr('')
    try {
      const tpl = subpageTemplates.find((x) => x.id === kind)
      const p = await api.createSubpage(root, title.trim(), value, subpageContent(normalizeContent(root.content), title.trim(), root.title, tpl?.content.blocks))
      nav(`/editor/${p.id}`)
    } catch (x) { setErr((x as Error).message); setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4" onClick={onClose}>
      <form onSubmit={create} onClick={(e) => e.stopPropagation()} className="max-h-[94vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5">
        <div>
          <h3 className="text-lg font-bold">Subhalaman baru</h3>
          <p className="text-sm text-neutral-500">Di situs <b>{root.title}</b>. Tema, menu, dan kaki halaman disalin dari halaman utama.</p>
        </div>
        <div>
          <label className="label">Jenis halaman</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Jenis halaman">
            {[{ id: '', name: 'Kosong', description: 'Judul + teks bebas' }, ...subpageTemplates].map((t) => (
              <div key={t.id} className={`relative rounded-xl border p-3 text-left transition ${kind === t.id ? 'border-neutral-900 ring-2 ring-neutral-200' : 'border-neutral-200 hover:border-neutral-400'}`}>
                <button type="button" role="radio" aria-checked={kind === t.id} onClick={() => pick(t.id)} className="block w-full text-left">
                  <div className="text-sm font-semibold">{t.name}</div>
                  <div className="mt-0.5 line-clamp-2 text-xs text-neutral-500">{t.description}</div>
                </button>
                {t.id && <button type="button" onClick={() => setPreview(t.id)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-neutral-600 hover:text-neutral-950"><Eye className="h-3.5 w-3.5" />Pratinjau</button>}
              </div>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Judul halaman</label>
          <input autoFocus className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="mis. Tentang Kami" />
        </div>
        <div>
          <label className="label">Alamat</label>
          <div className="flex items-center rounded-lg border border-neutral-300 focus-within:border-neutral-800">
            <span className="truncate pl-3 text-sm text-neutral-400">{publicUrl(root).replace(/^https?:\/\//, '')}/</span>
            <input className="min-w-0 flex-1 bg-transparent py-2 pr-3 text-sm outline-none" value={value} onChange={(e) => { setTouched(true); setPath(e.target.value.toLowerCase()) }} placeholder="tentang-kami" aria-label="Alamat subhalaman" />
          </div>
          {problem && <p className="mt-1 text-xs text-red-600">{problem}</p>}
        </div>
        {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{err}</p>}
        {preview && (() => {
          const t = subpageTemplates.find((x) => x.id === preview)!
          return <TemplatePreview name={t.name} description={`Ditampilkan dengan tema ${root.title}`} useLabel="Pakai jenis ini"
            content={subpageContent(normalizeContent(root.content), t.title, root.title, t.content.blocks)}
            onClose={() => setPreview(null)} onUse={() => { pick(t.id); setPreview(null) }} />
        })()}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">Batal</button>
          <button className="btn-primary" disabled={busy || !title.trim() || !value || !!problem}>{busy ? 'Membuat…' : 'Buat & edit'}</button>
        </div>
      </form>
    </div>
  )
}

export default function Dashboard() {
  const { profile } = useAuth()
  const [pages, setPages] = useState<Page[] | null>(null)
  const [leadCount, setLeadCount] = useState(0)
  const [picked] = useState(takePickedTemplate)
  const [modal, setModal] = useState(!!picked)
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
  const sites = groupSites(pages ?? [])
  const roots = sites.length
  const full = roots >= plan.pages
  const [subFor, setSubFor] = useState<Page | null>(null)

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Halaman saya</h1>
          <p className="text-sm text-neutral-500">{roots} dari {plan.pages} halaman · paket {plan.name}</p>
        </div>
        {full ? <Link to="/dashboard/paket" className="btn-outline">Upgrade untuk menambah halaman</Link>
          : <button onClick={() => setModal(true)} className="btn-primary"><Plus className="h-4 w-4" />Halaman baru</button>}
      </div>

      {err && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
      <TrialCard />
      {pages !== null && <Onboarding profile={profile} pages={pages} views={totalViews} leads={leadCount} onNewPage={() => setModal(true)} />}
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[['Halaman', roots], ['Kunjungan', totalViews], ['Leads', leadCount]].map(([k, v]) => (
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
          {sites.map(({ root: p, subs }) => (
            <div key={p.id} className="card flex flex-col overflow-hidden">
              <Link to={`/editor/${p.id}`} className="block border-b border-neutral-100">
                {(() => {
                  const c = normalizeContent(p.content)
                  const b = c.blocks.find((x) => !['navbar', 'music'].includes(x.type))
                  return b ? <BlockThumb block={b} theme={c.theme} height={120} /> : <div className="h-[120px]" style={{ background: c.theme.primary }} />
                })()}
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold">{p.title}</h3>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${p.scheduled_at ? 'bg-neutral-200 text-neutral-900' : !p.published ? 'bg-neutral-100 text-neutral-600' : !sameContent(p.content, p.published_content) ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                    {p.scheduled_at ? 'Terjadwal' : !p.published ? 'Draf' : !sameContent(p.content, p.published_content) ? 'Live · ada draf' : 'Live'}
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
                <SubpageList root={p} subs={subs} limit={plan.subpages ?? 0} confirmDel={confirmDel} onRemove={remove} onAdd={() => setSubFor(p)} />
              </div>
            </div>
          ))}
        </div>
      )}
      {modal && <NewPageModal initialTemplate={picked ?? undefined} onClose={() => setModal(false)} />}
      {subFor && <NewSubpageModal root={subFor} taken={sites.find((x) => x.root.id === subFor.id)?.subs.map((x) => x.sub_path ?? '') ?? []} onClose={() => setSubFor(null)} />}
    </div>
  )
}
