import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { BarChart3, CreditCard, Database, FileText, Heart, Images, Inbox, LogOut, Megaphone, ShieldCheck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'
import { usePlans } from '../lib/plans'
import { Logo } from '../pages/Home'

export function DemoBanner() {
  if (!api.demo) return null
  const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname) || location.protocol === 'file:'
  if (local || location.hostname.endsWith('.claude.ai') || location.hostname.endsWith('.claudeusercontent.com')) {
    return (
      <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">
        Mode demo: data tersimpan di browser ini saja. Hubungkan Supabase untuk produksi.
      </div>
    )
  }
  return (
    <div className="bg-red-600 px-4 py-2 text-center text-xs font-medium text-white">
      Situs ini berjalan dalam MODE DEMO karena VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum dipasang di Vercel.
      Halaman terbit &amp; paket hanya tersimpan di browser ini dan pembayaran hanya simulasi. Pasang env lalu Redeploy.
    </div>
  )
}

export default function DashboardLayout() {
  const { profile, loading } = useAuth()
  const { planFor } = usePlans()
  const [announcement, setAnnouncement] = useState('')
  useEffect(() => { api.getSettings().then((s) => setAnnouncement(s.announcement)).catch(() => {}) }, [profile?.id])
  if (loading) return <div className="flex min-h-screen items-center justify-center text-neutral-400">Memuat…</div>
  if (!profile) return <Navigate to="/masuk" replace />
  const plan = planFor(profile)
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-100'}`

  return (
    <div className="min-h-screen">
      <DemoBanner />
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-neutral-200 bg-white p-4 md:flex">
          <Logo className="mb-8 px-2" />
          <nav className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Konten</div>
            <NavLink end to="/dashboard" className={link}><FileText className="h-4 w-4" />Halaman</NavLink>
            <NavLink to="/dashboard/koleksi" className={link}><Database className="h-4 w-4" />Koleksi</NavLink>
            <NavLink to="/dashboard/pustaka" className={link}><Images className="h-4 w-4" />Pustaka</NavLink>
            <div className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Pertumbuhan</div>
            <NavLink to="/dashboard/analitik" className={link}><BarChart3 className="h-4 w-4" />Analitik</NavLink>
            <NavLink to="/dashboard/leads" className={link}><Inbox className="h-4 w-4" />Leads (CRM)</NavLink>
            <NavLink to="/dashboard/ucapan" className={link}><Heart className="h-4 w-4" />Ucapan tamu</NavLink>
            <div className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Akun</div>
            <NavLink to="/dashboard/paket" className={link}><CreditCard className="h-4 w-4" />Paket & tagihan</NavLink>
            {profile.is_admin && <NavLink to="/admin" className={link}><ShieldCheck className="h-4 w-4" />Superadmin</NavLink>}
          </nav>
          <div className="mt-auto rounded-lg bg-neutral-50 p-3 text-sm">
            <div className="truncate font-semibold">{profile.full_name || profile.email}</div>
            <div className="truncate text-xs text-neutral-500">{profile.email}</div>
            <div className="mt-2 inline-block rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-900">Paket {plan.name}</div>
            <button onClick={() => api.signOut()} className="mt-3 flex items-center gap-1 text-xs text-neutral-500 hover:text-red-600"><LogOut className="h-3 w-3" />Keluar</button>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 md:hidden">
            <Logo />
            <button onClick={() => api.signOut()} className="btn-ghost"><LogOut className="h-4 w-4" /></button>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-b border-neutral-200 bg-white px-2 py-2 md:hidden">
            <NavLink end to="/dashboard" className={link}>Halaman</NavLink>
            <NavLink to="/dashboard/koleksi" className={link}>Koleksi</NavLink>
            <NavLink to="/dashboard/pustaka" className={link}>Pustaka</NavLink>
            <NavLink to="/dashboard/analitik" className={link}>Analitik</NavLink>
            <NavLink to="/dashboard/leads" className={link}>Leads</NavLink>
            <NavLink to="/dashboard/ucapan" className={link}>Ucapan</NavLink>
            <NavLink to="/dashboard/paket" className={link}>Paket</NavLink>
            {profile.is_admin && <NavLink to="/admin" className={link}>Admin</NavLink>}
          </nav>
          {profile.suspended && <div className="bg-red-600 px-4 py-2 text-center text-sm text-white">Akun Anda ditangguhkan — halaman Anda tidak tampil untuk publik. Hubungi admin.</div>}
          {announcement && <div className="flex items-center justify-center gap-2 bg-neutral-900 px-4 py-2 text-center text-sm text-white"><Megaphone className="h-4 w-4 shrink-0" />{announcement}</div>}
          <main className="mx-auto max-w-6xl p-4 md:p-8"><Outlet /></main>
        </div>
      </div>
    </div>
  )
}
