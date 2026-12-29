import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye } from 'lucide-react'
import { APP_NAME } from '../config'
import { useAuth } from '../lib/auth'
import { pickTemplate } from '../lib/pickedTemplate'
import { TEMPLATE_CATEGORIES, templates } from '../templates'
import TemplatePreview from '../components/TemplatePreview'
import { BlockThumb } from './editor/SectionLibrary'
import { Logo } from './Home'
import type { PageContent } from '../types'

/** Template yang layak dipamerkan: berbahasa Indonesia dan bukan halaman kosong */
const SHOWN = templates.filter((t) => t.id !== 'kosong' && (t.category as string) !== 'english' && t.content.blocks.length > 2)
const firstVisual = (c: PageContent) => c.blocks.find((b) => !['navbar', 'music'].includes(b.type)) ?? c.blocks[0]

/** /contoh — contoh halaman dari template bawaan; ?kategori=… & ?t=<id> untuk pratinjau langsung */
export default function Examples() {
  const { profile } = useAuth()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const cat = params.get('kategori') ?? 'all'
  const open = SHOWN.find((t) => t.id === params.get('t'))
  const cats = useMemo(() => TEMPLATE_CATEGORIES.filter((c) => c.id === 'all' || SHOWN.some((t) => t.category === c.id)), [])
  const list = SHOWN.filter((t) => cat === 'all' || t.category === cat)
  const start = profile ? '/dashboard' : '/daftar'

  useEffect(() => { document.title = `Contoh halaman — ${APP_NAME}` }, [])

  const set = (k: string, v: string | null) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v); else p.delete(k)
    setParams(p, { replace: k === 'kategori' })
  }
  const use = (id: string) => { pickTemplate(id); nav(start) }

  return (
    <div className="min-h-screen bg-neutral-950 text-white antialiased">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-neutral-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link to="/" aria-label={`Beranda ${APP_NAME}`}><Logo inverted /></Link>
          <Link to={start} className="lk-btn-light">{profile ? 'Dashboard' : 'Mulai gratis'}</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-14">
        <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-neutral-500 hover:text-white"><ArrowLeft className="h-4 w-4" />Beranda</Link>
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">Contoh halaman</div>
        <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">Halaman seperti ini bisa Anda buat hari ini</h1>
        <p className="mt-4 max-w-2xl text-neutral-400">{SHOWN.length} <span>template siap pakai untuk usaha, lembaga, dan acara.</span> <span>Klik untuk melihat halaman utuhnya di desktop dan HP, lalu pakai sebagai titik awal — semua teks, foto, dan warna bisa Anda ganti.</span></p>

        <div className="mt-8 flex flex-wrap gap-2">
          {cats.map((c) => (
            <button key={c.id} type="button" onClick={() => set('kategori', c.id === 'all' ? null : c.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c.id ? 'bg-white text-neutral-950' : 'bg-white/5 text-neutral-400 hover:bg-white/10'}`}>{c.label}</button>
          ))}
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <button key={t.id} type="button" onClick={() => set('t', t.id)}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] text-left transition hover:-translate-y-0.5 hover:border-white/25">
              <div className="relative">
                <BlockThumb block={firstVisual(t.content)} theme={t.content.theme} height={190} />
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-neutral-900 shadow-md">
                  <Eye className="h-3.5 w-3.5" />Lihat halaman
                </span>
              </div>
              <div className="p-4">
                <div className="font-bold">{t.name}</div>
                <div className="mt-1 line-clamp-2 text-sm text-neutral-400">{t.description}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-8 sm:flex-row sm:items-center">
          <div>
            <div className="text-xl font-extrabold tracking-tight">Ingin melihat halaman asli pengguna?</div>
            <p className="mt-1 text-sm text-neutral-400">Galeri berisi halaman yang benar-benar dibuat dan diterbitkan pelanggan {APP_NAME}.</p>
          </div>
          <Link to="/galeri" className="lk-btn-light shrink-0">Buka galeri<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </main>

      {open && (
        <TemplatePreview name={open.name} description={open.description} content={open.content}
          useLabel="Pakai template ini" onUse={() => use(open.id)} onClose={() => set('t', null)} />
      )}
    </div>
  )
}
