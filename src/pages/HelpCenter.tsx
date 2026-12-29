import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, ExternalLink, MessageCircle, PlayCircle, Search } from 'lucide-react'
import { useGuide } from '../components/GuideVideo'
import { GUIDES, GUIDE_PLAYLIST_URL } from '../lib/guides'
import { HELP, HELP_CATS } from '../help'
import { Markdown } from '../lib/markdown'
import { ADMIN_WA, APP_NAME } from '../config'


/** Pusat bantuan: artikel singkat yang bisa dicari, terbuka tanpa login */
export default function HelpCenter() {
  const { article } = useParams()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const open = HELP.find((a) => a.slug === article)
  const watch = useGuide()
  useEffect(() => {
    document.title = `${open ? open.title + ' — ' : ''}Pusat bantuan ${APP_NAME}`
    if (!open && location.hash === '#video') setTimeout(() => document.getElementById('video')?.scrollIntoView({ behavior: 'smooth' }), 50)
    else window.scrollTo(0, 0)
  }, [open])
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return HELP
    const words = t.split(/\s+/)
    return HELP.map((a) => {
      const hay = `${a.title} ${a.keywords ?? ''} ${a.body}`.toLowerCase()
      const score = words.reduce((s, w) => s + (a.title.toLowerCase().includes(w) ? 3 : 0) + ((a.keywords ?? '').includes(w) ? 2 : 0) + (hay.includes(w) ? 1 : 0), 0)
      return { a, score }
    }).filter((x) => x.score >= words.length).sort((x, y) => y.score - x.score).map((x) => x.a)
  }, [q])

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link to="/bantuan" className="flex items-center gap-2 font-extrabold"><BookOpen className="h-5 w-5" />Pusat bantuan</Link>
          <Link to="/dashboard" className="text-sm font-semibold text-neutral-600 hover:text-neutral-900">Ke dasbor →</Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-10">
        {open ? (
          <article>
            <button onClick={() => nav('/bantuan')} className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-neutral-500 hover:text-neutral-900"><ArrowLeft className="h-4 w-4" />Semua artikel</button>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">{open.cat}</div>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{open.title}</h1>
            <div className="prose-sm mt-6 rounded-2xl bg-white p-6 text-[15px] leading-relaxed shadow-sm ring-1 ring-neutral-200"><Markdown text={open.body} /></div>
            <div className="mt-8">
              <h2 className="mb-3 font-bold">Artikel terkait</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {HELP.filter((a) => a.cat === open.cat && a.slug !== open.slug).slice(0, 4).map((a) => (
                  <Link key={a.slug} to={`/bantuan/${a.slug}`} className="rounded-xl bg-white p-4 text-sm font-semibold ring-1 ring-neutral-200 hover:ring-neutral-400">{a.title}</Link>
                ))}
              </div>
            </div>
          </article>
        ) : (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight">Ada yang bisa kami bantu?</h1>
            <div className="relative mt-5">
              <Search className="absolute left-3 top-3 h-5 w-5 text-neutral-400" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari, mis. domain, keranjang, pixel, blog…" aria-label="Cari bantuan"
                className="w-full rounded-xl border border-neutral-300 bg-white py-3 pl-10 pr-4 text-[15px] outline-none focus:border-neutral-800" />
            </div>
            {!q.trim() && (
              <section id="video" className="mt-8 scroll-mt-6">
                <div className="mb-3 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Video panduan</h2>
                    <p className="text-sm text-neutral-500">10 video singkat, masing-masing sekitar 1,5 menit.</p>
                  </div>
                  <a href={GUIDE_PLAYLIST_URL} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-neutral-600 hover:text-neutral-900">Buka di YouTube<ExternalLink className="h-3.5 w-3.5" /></a>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {GUIDES.map((g) => (
                    <button key={g.n} onClick={() => watch(g.n)} className="flex items-start gap-3 rounded-xl bg-white p-3 text-left ring-1 ring-neutral-200 transition hover:ring-neutral-400">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-neutral-900 text-white"><PlayCircle className="h-5 w-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{g.n}. {g.title}</span>
                        <span className="block text-xs text-neutral-500">{g.text}</span>
                      </span>
                      <span className="shrink-0 text-xs text-neutral-400">{g.dur}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            {q.trim() ? (
              <div className="mt-6 space-y-2">
                {hits.length === 0 && <p className="text-neutral-500">Tidak ada artikel yang cocok. Coba kata lain atau hubungi kami.</p>}
                {hits.map((a) => (
                  <Link key={a.slug} to={`/bantuan/${a.slug}`} className="block rounded-xl bg-white p-4 ring-1 ring-neutral-200 hover:ring-neutral-400">
                    <div className="text-xs text-neutral-500">{a.cat}</div><div className="font-semibold">{a.title}</div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                {HELP_CATS.map((c) => (
                  <section key={c}>
                    <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">{c}</h2>
                    <ul className="space-y-1">
                      {HELP.filter((a) => a.cat === c).map((a) => (
                        <li key={a.slug}><Link to={`/bantuan/${a.slug}`} className="text-[15px] font-medium text-neutral-800 hover:text-indigo-600 hover:underline">{a.title}</Link></li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
        <div className="mt-12 flex flex-col items-start gap-3 rounded-2xl bg-neutral-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
          <div><div className="font-bold">Belum menemukan jawaban?</div><div className="text-sm text-neutral-300">Tim kami siap membantu di jam kerja.</div></div>
          <a href={`https://wa.me/${ADMIN_WA}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-neutral-900"><MessageCircle className="h-4 w-4" />Tanya via WhatsApp</a>
        </div>
      </main>
    </div>
  )
}
