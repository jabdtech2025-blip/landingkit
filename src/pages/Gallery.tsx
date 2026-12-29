import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { APP_NAME } from '../config'
import { useAuth } from '../lib/auth'
import { useGallery } from '../lib/gallery'
import { GalleryGrid } from '../components/GalleryGrid'
import { Logo } from './Home'

/** /galeri — halaman asli pengguna yang ikut serta & disetujui admin */
export default function Gallery() {
  const { profile } = useAuth()
  const list = useGallery(200)
  const [cat, setCat] = useState('')
  useEffect(() => { document.title = `Galeri pengguna — dibuat dengan ${APP_NAME}` }, [])
  const cats = useMemo(() => [...new Set((list ?? []).map((x) => x.category).filter(Boolean))], [list])
  const shown = (list ?? []).filter((x) => !cat || x.category === cat)
  const start = profile ? '/dashboard' : '/daftar'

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
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">Dibuat dengan {APP_NAME}</div>
        <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">Galeri halaman pengguna</h1>
        <p className="mt-4 max-w-2xl text-neutral-400">Halaman asli yang dibuat pelanggan {APP_NAME} sendiri, tanpa coding. Pilih kategori, lalu klik kartunya untuk membuka halaman aslinya.</p>

        {cats.length > 1 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {['', ...cats].map((c) => (
              <button key={c || 'semua'} onClick={() => setCat(c)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c ? 'bg-white text-neutral-950' : 'bg-white/5 text-neutral-400 hover:bg-white/10'}`}>{c || 'Semua'}</button>
            ))}
          </div>
        )}

        <div className="mt-8">
          {list === null ? <p className="text-neutral-500">Memuat…</p>
            : shown.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
                <p className="font-semibold">Galeri sedang disiapkan.</p>
                <p className="mt-1 text-sm text-neutral-400">Sementara itu, lihat contoh halaman yang bisa Anda buat.</p>
                <Link to="/p/contoh-jasa" className="lk-btn-dark mt-5">Lihat contoh halaman</Link>
              </div>
            ) : <GalleryGrid items={shown} />}
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-8 sm:flex-row sm:items-center">
          <div>
            <div className="text-xl font-extrabold tracking-tight">Ingin halaman Anda tampil di sini?</div>
            <p className="mt-1 text-sm text-neutral-400">Buat halaman, terbitkan, lalu centang "Tampilkan di galeri {APP_NAME}" di editor → tab Atur.</p>
          </div>
          <Link to={start} className="lk-btn-light shrink-0">Buat halaman gratis<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </main>
    </div>
  )
}
