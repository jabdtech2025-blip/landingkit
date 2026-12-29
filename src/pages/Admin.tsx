import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { api } from '../lib/api'
import { TURNSTILE_SITE_KEY } from '../lib/antispam'
import { useAuth } from '../lib/auth'
import { rupiah } from '../config'
import { usePlans } from '../lib/plans'
import PlansManager from './admin/PlansManager'
import VouchersManager from './admin/VouchersManager'
import StorageCard from './admin/StorageCard'
import Overview from './admin/Overview'
import CommunityModeration from './admin/CommunityModeration'
import GalleryManager from './admin/GalleryManager'
import BillingIdentityCard from './admin/BillingIdentityCard'
import { publicUrl } from '../lib/urls'
import type { AbuseReport, AuditLog, Invoice, Page, PlanId, Profile } from '../types'

type Tab = 'overview' | 'community' | 'gallery' | 'invoices' | 'plans' | 'vouchers' | 'users' | 'pages' | 'reports' | 'settings' | 'audit'
const dt = (iso: string) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export default function Admin() {
  const { profile, refresh } = useAuth()
  const { get: getPlan, all: allPlans } = usePlans()
  const [users, setUsers] = useState<Profile[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [audit, setAudit] = useState<AuditLog[]>([])
  const [announcement, setAnnouncement] = useState('')
  const [reports, setReports] = useState<AbuseReport[]>([])
  const [trialDays, setTrialDays] = useState(14)
  const [trialPlan, setTrialPlan] = useState('pro')
  const [trialSaved, setTrialSaved] = useState(false)
  const [captcha, setCaptcha] = useState(false)
  const [saved, setSaved] = useState(false)
  const [tab, setTab] = useState<Tab>('overview')
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')

  const load = () => {
    api.adminListProfiles().then(setUsers)
    api.adminListPages().then(setPages)
    api.adminListInvoices().then(setInvoices)
    api.adminListAudit().then(setAudit)
    api.getSettings().then((s) => { setAnnouncement(s.announcement); setTrialDays(s.trial_days ?? 0); setTrialPlan(s.trial_plan ?? 'pro'); setCaptcha(!!s.turnstile_required) })
    api.adminListReports().then(setReports).catch(() => {})
  }
  useEffect(() => { if (profile?.is_admin) load() }, [profile?.is_admin])
  if (!profile?.is_admin) return <Navigate to="/dashboard" replace />

  const run = async (fn: () => Promise<void>) => { setErr(''); try { await fn(); load(); refresh() } catch (e) { setErr((e as Error).message) } }
  const pending = invoices.filter((i) => i.status === 'unpaid')
  // MRR dari uang yang benar-benar dibayar: tagihan lunas terakhir tiap pengguna aktif,
  // dibagi jumlah bulannya. Voucher 100%, masa coba, dan paket pemberian admin tidak dihitung.
  const nowIso = new Date().toISOString()
  const active = users.filter((u) => u.plan !== 'free' && (!u.plan_until || u.plan_until > nowIso))
  const lastPaid = new Map<string, Invoice>()
  invoices.filter((i) => i.status === 'paid').forEach((i) => { const cur = lastPaid.get(i.user_id); if (!cur || (i.paid_at ?? '') > (cur.paid_at ?? '')) lastPaid.set(i.user_id, i) })
  const paying = active.filter((u) => (lastPaid.get(u.id)?.amount ?? 0) > 0 && getPlan(u.plan).billing !== 'once')
  const mrr = paying.reduce((a, u) => { const i = lastPaid.get(u.id)!; return a + Math.round(i.amount / Math.max(1, i.months)) }, 0)
  const freeRiders = active.length - paying.length
  const month = new Date().toISOString().slice(0, 7)
  const revenueMonth = invoices.filter((i) => i.status === 'paid' && i.paid_at?.startsWith(month)).reduce((a, i) => a + i.amount, 0)
  const ql = q.toLowerCase()

  const TABS: [Tab, string][] = [['overview', 'Ringkasan'], ['invoices', `Tagihan (${pending.length})`], ['plans', `Paket (${allPlans.length})`], ['vouchers', 'Voucher'], ['users', `Pengguna (${users.length})`], ['pages', `Halaman (${pages.length})`], ['reports', `Laporan (${reports.filter((r) => r.status === 'open').length})`], ['gallery', 'Galeri'], ['community', 'Template komunitas'], ['settings', 'Pengaturan'], ['audit', 'Log aktivitas']]

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">Superadmin</h1>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['Pengguna', String(users.length), ''], ['Pelanggan berbayar', String(paying.length), freeRiders ? `+${freeRiders} masa coba/voucher/hadiah` : ''], ['MRR', rupiah(mrr), 'dari tagihan lunas, tanpa voucher 100%'], ['Pemasukan bulan ini', rupiah(revenueMonth), '']].map(([k, v, hint]) => (
          <div key={k} className="card p-4"><div className="text-xs text-neutral-500">{k}</div><div className="text-xl font-extrabold tabular-nums">{v}</div>{hint && <div className="mt-0.5 text-[11px] text-neutral-400">{hint}</div>}</div>
        ))}
      </div>
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-neutral-200">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 px-3 py-2 text-sm font-semibold ${tab === k ? 'border-b-2 border-neutral-900 text-neutral-900' : 'text-neutral-500'}`}>{l}</button>
        ))}
      </div>
      {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
      {(tab === 'users' || tab === 'pages' || tab === 'invoices') && (
        <div className="relative mb-3 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input className="input pl-9" placeholder="Cari…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}

      {tab === 'invoices' && (
        <div className="card divide-y divide-neutral-100">
          {invoices.length === 0 && <p className="p-6 text-center text-sm text-neutral-500">Belum ada tagihan.</p>}
          {invoices.filter((i) => !q || `${i.number} ${i.email}`.toLowerCase().includes(ql)).map((i) => (
            <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <div className="font-semibold"><a href={`/tagihan/${i.number}`} target="_blank" rel="noreferrer" className="hover:underline">{i.number}</a> · <span className="tabular-nums">{rupiah(i.amount)}</span> <span className="ml-1 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600">{i.gateway === 'midtrans' ? `Midtrans${i.gateway_status ? ' · ' + i.gateway_status : ''}` : 'Manual'}</span></div>
                <div className="text-xs text-neutral-500">{i.email} · {getPlan(i.plan).name} {i.months} bln{i.voucher_code ? ` · voucher ${i.voucher_code} (−${rupiah(i.discount ?? 0)})` : ''} · {dt(i.created_at)}</div>
              </div>
              {i.status === 'unpaid' ? (
                <div className="flex gap-2">
                  <button onClick={() => run(() => api.adminMarkInvoice(i.id, false))} className="btn-ghost text-red-600">Batalkan</button>
                  <button onClick={() => run(() => api.adminMarkInvoice(i.id, true))} className="btn-primary">Tandai lunas</button>
                </div>
              ) : <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${i.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}>{i.status === 'paid' ? `Lunas ${i.paid_at ? new Date(i.paid_at).toLocaleDateString('id-ID') : ''}` : 'Dibatalkan'}</span>}
            </div>
          ))}
        </div>
      )}

      {tab === 'plans' && <PlansManager users={users} />}
      {tab === 'vouchers' && <VouchersManager invoices={invoices} />}

      {tab === 'users' && (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase text-neutral-500"><tr><th className="p-3">Pengguna</th><th className="p-3">Halaman</th><th className="p-3">Paket</th><th className="p-3">Berlaku s/d</th><th className="p-3">Status</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {users.filter((u) => !q || `${u.email} ${u.full_name}`.toLowerCase().includes(ql)).map((u) => (
                <tr key={u.id} className={u.suspended ? 'bg-red-50/50' : ''}>
                  <td className="p-3"><div className="font-semibold">{u.full_name || '—'} {u.is_admin && <span className="text-xs text-neutral-900">(admin)</span>}</div><div className="text-xs text-neutral-500">{u.email}</div></td>
                  <td className="p-3">{pages.filter((p) => p.owner_id === u.id).length}</td>
                  <td className="p-3">
                    <select className="input w-auto py-1" value={u.plan} onChange={(e) => run(() => api.adminSetPlan(u.id, e.target.value as PlanId, 30))}>
                      {allPlans.map((p) => <option key={p.id} value={p.id}>{p.name}{p.active ? '' : ' (nonaktif)'}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-xs text-neutral-500">{u.plan_until ? new Date(u.plan_until).toLocaleDateString('id-ID') : '—'}</td>
                  <td className="p-3">
                    {u.id === profile.id ? <span className="text-xs text-neutral-400">Anda</span> : (
                      <button onClick={() => run(() => api.adminSetSuspended(u.id, !u.suspended))} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.suspended ? 'bg-red-600 text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-red-100 hover:text-red-700'}`}>
                        {u.suspended ? 'Ditangguhkan · pulihkan' : 'Tangguhkan'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'pages' && (
        <div className="card divide-y divide-neutral-100">
          {pages.filter((p) => !q || `${p.title} ${p.slug}`.toLowerCase().includes(ql)).map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div className="min-w-0">
                <div className="font-semibold">{p.title}</div>
                <div className="truncate text-xs text-neutral-500">{users.find((u) => u.id === p.owner_id)?.email} · /{p.slug} · {p.views} kunjungan {p.custom_domain && `· ${p.custom_domain}`}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.published ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}>{p.published ? 'Terbit' : 'Draf'}</span>
                {p.published && <a href={publicUrl(p)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-neutral-900">Buka</a>}
                {p.published && <button onClick={() => run(async () => { await api.unpublishPage(p.id) })} className="text-xs font-semibold text-red-600">Turunkan</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reports' && (
        <div className="card divide-y divide-neutral-100">
          {reports.length === 0 && <p className="p-6 text-center text-sm text-neutral-500">Belum ada laporan dari pengunjung.</p>}
          {reports.map((r) => (
            <div key={r.id} className={`flex flex-wrap items-start gap-3 p-4 text-sm ${r.status === 'resolved' ? 'opacity-50' : ''}`}>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{r.reason} · <a className="underline" href={publicUrl({ slug: r.page_slug, custom_domain: null })} target="_blank" rel="noreferrer">{r.page_title || r.page_slug}</a></div>
                {r.detail && <p className="mt-1 whitespace-pre-line text-neutral-600">{r.detail}</p>}
                <div className="mt-1 text-xs text-neutral-500">{dt(r.created_at)}{r.contact && ` · pelapor: ${r.contact}`} · {r.status === 'open' ? 'terbuka' : 'selesai'}</div>
              </div>
              {r.status === 'open' && (
                <div className="flex gap-2">
                  <button onClick={() => run(() => api.adminResolveReport(r.id, false))} className="btn-outline py-1.5 text-xs">Tidak bermasalah</button>
                  <button onClick={() => run(() => api.adminResolveReport(r.id, true))} className="btn-primary bg-red-600 py-1.5 text-xs hover:bg-red-700">Turunkan halaman</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'overview' && <Overview onGo={setTab} />}
      {tab === 'gallery' && <GalleryManager />}
      {tab === 'community' && <CommunityModeration />}

      {tab === 'settings' && (
        <div className="space-y-4">
        <div className="card max-w-xl space-y-3 p-5">
          <label className="label">Anti-spam formulir</label>
          <p className="text-sm text-neutral-600">Kolom jebakan bot, waktu isi minimum, dan batas kiriman per jaringan selalu aktif.</p>
          <label className={`flex items-start gap-2 text-sm ${TURNSTILE_SITE_KEY ? '' : 'opacity-60'}`}>
            <input type="checkbox" className="mt-0.5" checked={captcha} disabled={!TURNSTILE_SITE_KEY}
              onChange={(e) => { const v = e.target.checked; run(async () => { await api.adminSaveSettings({ turnstile_required: v }); setCaptcha(v) }) }} />
            <span>Wajibkan verifikasi Cloudflare Turnstile di semua formulir dan keranjang</span>
          </label>
          <p className="text-xs text-neutral-500">
            {TURNSTILE_SITE_KEY
              ? 'Nyalakan hanya setelah Edge Function lead-submit dipasang dengan secret TURNSTILE_SECRET. Bila belum, semua formulir akan menolak kiriman.'
              : 'Belum aktif: isi VITE_TURNSTILE_SITE_KEY di Vercel, pasang Edge Function lead-submit + secret TURNSTILE_SECRET, lalu redeploy. Panduan: docs/RILIS-V9.md.'}
          </p>
        </div>
        <BillingIdentityCard />
        <StorageCard />
        <div className="card max-w-xl space-y-3 p-5">
          <label className="label">Masa coba untuk pengguna baru</label>
          <div className="flex flex-wrap items-center gap-2">
            <input type="number" min={0} max={60} className="input w-24" value={trialDays} onChange={(e) => { setTrialDays(Number(e.target.value)); setTrialSaved(false) }} />
            <span className="text-sm">hari paket</span>
            <select className="input w-auto" value={trialPlan} onChange={(e) => { setTrialPlan(e.target.value); setTrialSaved(false) }}>
              {allPlans.filter((p) => p.id !== 'free' && p.billing !== 'once').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button onClick={() => run(async () => { await api.adminSaveSettings({ trial_days: trialDays, trial_plan: trialPlan }); setTrialSaved(true) })} className="btn-primary">Simpan</button>
            {trialSaved && <span className="text-xs text-emerald-600">Tersimpan</span>}
          </div>
          <p className="text-xs text-neutral-500">0 = tanpa masa coba. Pengguna Gratis bisa mengaktifkan sekali dari dashboard; setelah habis otomatis kembali ke Gratis.</p>
        </div>
        <div className="card max-w-xl space-y-3 p-5">
          <label className="label">Pengumuman di dashboard semua pengguna</label>
          <textarea className="input" rows={3} maxLength={500} placeholder="mis. Maintenance Sabtu 22.00–23.00 WIB" value={announcement} onChange={(e) => { setAnnouncement(e.target.value); setSaved(false) }} />
          <div className="flex items-center gap-3">
            <button onClick={() => run(async () => { await api.adminSetAnnouncement(announcement); setSaved(true) })} className="btn-primary">Simpan</button>
            {announcement && <button onClick={() => run(async () => { await api.adminSetAnnouncement(''); setAnnouncement('') })} className="btn-ghost">Hapus pengumuman</button>}
            {saved && <span className="text-xs text-emerald-600">Tersimpan</span>}
          </div>
        </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="card divide-y divide-neutral-100">
          {audit.length === 0 && <p className="p-6 text-center text-sm text-neutral-500">Belum ada aktivitas admin.</p>}
          {audit.map((a) => (
            <div key={a.id} className="flex flex-wrap justify-between gap-2 p-3 text-sm">
              <div><code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">{a.action}</code> <span className="text-neutral-700">{a.detail}</span></div>
              <div className="text-xs text-neutral-500">{a.actor_email} · {dt(a.created_at)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
