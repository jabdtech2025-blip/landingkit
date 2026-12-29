import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, X } from 'lucide-react'
import type { Page, Profile } from '../types'
import { GuideLink } from './GuideVideo'

/** Daftar langkah awal di dasbor: hilang sendiri setelah semua selesai, atau bisa ditutup */
export default function Onboarding({ profile, pages, views, leads, onNewPage }: {
  profile: Profile | null; pages: Page[]; views: number; leads: number; onNewPage: () => void
}) {
  const key = `lk-onboard-hide-${profile?.id ?? ''}`
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(key) === '1' } catch { return false } })
  const first = pages.find((p) => !p.parent_id)
  const steps: { done: boolean; title: string; text: string; to?: string; onClick?: () => void; cta: string; video: number }[] = [
    { done: pages.length > 0, title: 'Buat halaman pertama', text: 'Pilih template, isi nama usaha & WhatsApp.', onClick: onNewPage, cta: 'Buat halaman', video: 2 },
    { done: !!profile?.brand?.name && !!(profile.brand.logo || profile.brand.whatsapp), title: 'Lengkapi identitas merek', text: 'Logo, warna, dan kontak — dipakai otomatis di halaman baru.', to: '/dashboard/akun', cta: 'Isi merek', video: 5 },
    { done: !!first && !!first.content?.seo?.title && !!first.content?.seo?.whatsapp, title: 'Atur judul SEO & nomor WhatsApp', text: 'Supaya mudah ditemukan dan tombol chat langsung berfungsi.', to: first ? `/editor/${first.id}` : undefined, cta: 'Buka editor', video: 8 },
    { done: pages.some((p) => p.published), title: 'Terbitkan halaman', text: 'Satu klik — halaman langsung online.', to: first ? `/editor/${first.id}` : undefined, cta: 'Terbitkan', video: 2 },
    { done: views > 0, title: 'Bagikan link & dapatkan kunjungan pertama', text: 'Pasang di bio Instagram/TikTok dengan ?utm_source=instagram.', to: '/dashboard/analitik', cta: 'Lihat analitik', video: 8 },
    { done: leads > 0, title: 'Terima lead atau pesanan pertama', text: 'Tambahkan formulir atau keranjang agar pembeli tercatat.', to: '/dashboard/leads', cta: 'Lihat leads', video: 9 },
  ]
  const done = steps.filter((s) => s.done).length
  if (hidden || done === steps.length) return null
  const next = steps.findIndex((s) => !s.done)
  const hide = () => { try { localStorage.setItem(key, '1') } catch { /* abaikan */ } setHidden(true) }
  return (
    <div className="card mb-6 p-5" aria-label="Langkah awal">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">Langkah awal</h2>
          <p className="text-sm text-neutral-500">{done} dari {steps.length} selesai · <Link to="/bantuan/halaman-pertama" className="underline">panduan singkat</Link> · <Link to="/bantuan#video" className="underline">10 video panduan</Link></p>
        </div>
        <button onClick={hide} className="btn-ghost px-2" title="Sembunyikan langkah awal" aria-label="Sembunyikan langkah awal"><X className="h-4 w-4" /></button>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      <ol className="mt-4 grid gap-2 md:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.title} className={`flex items-start gap-3 rounded-lg p-2.5 ${i === next ? 'bg-indigo-50' : ''}`}>
            {s.done ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-neutral-300" />}
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-semibold ${s.done ? 'text-neutral-400 line-through' : ''}`}>{s.title}</div>
              {!s.done && <div className="text-xs text-neutral-500">{s.text}</div>}
              {!s.done && <GuideLink n={s.video} label={`Tonton video panduan (episode ${s.video})`} className="mt-1" />}
            </div>
            {!s.done && i === next && (s.to
              ? <Link to={s.to} className="btn-primary shrink-0 px-3 py-1 text-xs">{s.cta}</Link>
              : s.onClick ? <button onClick={s.onClick} className="btn-primary shrink-0 px-3 py-1 text-xs">{s.cta}</button> : null)}
          </li>
        ))}
      </ol>
    </div>
  )
}
