import { LangSwitch } from '../i18n/AppTranslator'
import { Suspense, useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { LifeBuoy, BarChart3, CreditCard, Database, FileText, Heart, Images, Inbox, LogOut, Megaphone, ShieldCheck, UserCog, Users } from 'lucide-react'
import type { Workspace } from '../types'
import ErrorBoundary from './ErrorBoundary'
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
  const [newLeads, setNewLeads] = useState(0)
  const [spaces, setSpaces] = useState<Workspace[]>([])
  const loc = useLocation()
  useEffect(() => { api.getSettings().then((s) => setAnnouncement(s.announcement)).catch(() => {}) }, [profile?.id])
  useEffect(() => { if (profile) api.listWorkspaces().then(setSpaces).catch(() => {}) }, [profile?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // lencana lead/pesanan baru sejak terakhir membuka menu Leads
  useEffect(() => {
    if (!profile) return
    const key = `lk-leads-seen-${api.currentWorkspace() ?? profile.id}`
    if (loc.pathname.startsWith('/dashboard/leads')) { try { localStorage.setItem(key, new Date().toISOString()) } catch { /* abaikan */ } setNewLeads(0); return }
    let seen = ''
    try { seen = localStorage.getItem(key) ?? '' } catch { /* abaikan */ }
    api.listLeads().then((ls) => setNewLeads(ls.filter((l) => l.created_at > seen).length)).catch(() => {})
  }, [profile?.id, loc.pathname]) // eslint-disable-line react-hooks/exhaustive-deps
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
          <Logo className="mb-8 shrink-0 px-2" />
          {/* menu bisa digulir sendiri di layar pendek; kartu profil (Keluar) selalu terlihat di bawah */}
          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2">
          <nav className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Konten</div>
            <NavLink end to="/dashboard" className={link}><FileText className="h-4 w-4" />Halaman</NavLink>
            <NavLink to="/dashboard/koleksi" className={link}><Database className="h-4 w-4" />Koleksi</NavLink>
            <NavLink to="/dashboard/pustaka" className={link}><Images className="h-4 w-4" />Pustaka</NavLink>
            <div className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Pertumbuhan</div>
            <NavLink to="/dashboard/analitik" className={link}><BarChart3 className="h-4 w-4" />Analitik</NavLink>
            <NavLink to="/dashboard/leads" className={link}><Inbox className="h-4 w-4" />Leads & pesanan{newLeads > 0 && <span className="ml-auto rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{newLeads > 99 ? '99+' : newLeads}</span>}</NavLink>
            <NavLink to="/dashboard/ucapan" className={link}><Heart className="h-4 w-4" />Ucapan tamu</NavLink>
            <div className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Akun</div>
            <NavLink to="/dashboard/paket" className={link}><CreditCard className="h-4 w-4" />Paket & tagihan</NavLink>
            <NavLink to="/dashboard/akun" className={link}><UserCog className="h-4 w-4" />Merek, notifikasi & tim</NavLink>
            <NavLink to="/bantuan" className={link}><LifeBuoy className="h-4 w-4" />Pusat bantuan</NavLink>
            {profile.is_admin && <NavLink to="/admin" className={link}><ShieldCheck className="h-4 w-4" />Superadmin</NavLink>}
          </nav>
          {spaces.length > 1 && (
            <div className="mt-6">
              <label className="mb-1 flex items-center gap-1 px-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400"><Users className="h-3 w-3" />Ruang kerja</label>
              <select className="input py-1.5 text-sm" value={api.currentWorkspace() ?? profile.id}
                onChange={(e) => { api.setWorkspace(e.target.value === profile.id ? null : e.target.value); location.assign('/dashboard') }}>
                {spaces.map((w) => <option key={w.owner_id} value={w.owner_id}>{w.role === 'owner' ? 'Milik saya' : `${w.name} (${w.role === 'editor' ? 'editor' : 'lihat saja'})`}</option>)}
              </select>
            </div>
          )}
          </div>
          <div className="mt-3 shrink-0 rounded-lg bg-neutral-50 p-3 text-sm">
            <div className="truncate font-semibold">{profile.full_name || profile.email}</div>
            <div className="truncate text-xs text-neutral-500">{profile.email}</div>
            <div className="mt-2 inline-block rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-900">Paket {plan.name}</div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <button onClick={() => api.signOut()} className="flex items-center gap-1 whitespace-nowrap text-xs text-neutral-500 hover:text-red-600"><LogOut className="h-3 w-3" />Keluar</button>
              <LangSwitch />
            </div>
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
            <NavLink to="/dashboard/leads" className={link}>Leads{newLeads > 0 && <span className="ml-1 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{newLeads}</span>}</NavLink>
            <NavLink to="/dashboard/ucapan" className={link}>Ucapan</NavLink>
            <NavLink to="/dashboard/paket" className={link}>Paket</NavLink>
            <NavLink to="/dashboard/akun" className={link}>Akun</NavLink>
            {profile.is_admin && <NavLink to="/admin" className={link}>Admin</NavLink>}
          </nav>
          {profile.suspended && <div className="bg-red-600 px-4 py-2 text-center text-sm text-white">Akun Anda ditangguhkan — halaman Anda tidak tampil untuk publik. Hubungi admin.</div>}
          {announcement && <div className="flex items-center justify-center gap-2 bg-neutral-900 px-4 py-2 text-center text-sm text-white"><Megaphone className="h-4 w-4 shrink-0" />{announcement}</div>}
          {api.currentWorkspace() && api.currentWorkspace() !== profile.id && (
            <div className="bg-violet-600 px-4 py-1.5 text-center text-xs font-medium text-white">
              Anda bekerja di ruang kerja tim {spaces.find((w) => w.owner_id === api.currentWorkspace())?.name ?? ''}.{' '}
              <button className="underline" onClick={() => { api.setWorkspace(null); location.assign('/dashboard') }}>Kembali ke milik saya</button>
            </div>
          )}
          <main className="mx-auto max-w-6xl p-4 md:p-8">
            <ErrorBoundary resetKey={loc.pathname}>
              <Suspense fallback={<div className="py-20 text-center text-sm text-neutral-400">Memuat…</div>}><Outlet /></Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  )
}
