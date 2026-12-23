import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { rupiah } from '../../config'
import { usePlans } from '../../lib/plans'
import type { AdminOverview } from '../../types'

const BAR = 'rounded-t bg-indigo-500/80 transition-all hover:bg-indigo-600'

function Bars({ data, label, value, fmt }: { data: { k: string; v: number }[]; label: string; value: string; fmt: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.v))
  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between"><h3 className="font-bold">{label}</h3><span className="text-sm text-neutral-500">{value}</span></div>
      <div className="mt-4 flex h-36 items-end gap-1.5" role="img" aria-label={label}>
        {data.map((d) => (
          <div key={d.k} className="flex h-full flex-1 flex-col justify-end" title={`${d.k}: ${fmt(d.v)}`}>
            <div className={BAR} style={{ height: `${Math.max(d.v ? 3 : 0, (d.v / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-neutral-400"><span>{data[0]?.k}</span><span>{data[data.length - 1]?.k}</span></div>
    </div>
  )
}

/** Ringkasan bisnis platform: pelanggan, pendapatan, pertumbuhan, pekerjaan yang menunggu */
export default function Overview({ onGo }: { onGo: (tab: 'invoices' | 'reports' | 'users') => void }) {
  const { get } = usePlans()
  const [d, setD] = useState<AdminOverview | null | undefined>(undefined)
  useEffect(() => { api.adminOverview().then(setD).catch(() => setD(null)) }, [])
  if (d === undefined) return <p className="text-neutral-400">Memuat…</p>
  if (d === null) return <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Ringkasan belum aktif: jalankan migrasi <code>v9_06_bisnis.sql</code> di Supabase.</p>
  const growth = d.revenue_last_month ? Math.round(((d.revenue_this_month - d.revenue_last_month) / d.revenue_last_month) * 100) : null
  const conv = d.users_total ? Math.round((d.paying / d.users_total) * 1000) / 10 : 0
  const kpi: [string, string, string?][] = [
    ['MRR (perkiraan)', rupiah(d.mrr), 'Tagihan lunas yang masih berjalan, dibagi per bulan'],
    ['Pendapatan bulan ini', rupiah(d.revenue_this_month), growth === null ? 'Bulan lalu: Rp0' : `${growth >= 0 ? '+' : ''}${growth}% dari bulan lalu (${rupiah(d.revenue_last_month)})`],
    ['Pelanggan berbayar', String(d.paying), `${conv}% dari semua pengguna · ${d.trials} sedang masa coba`],
    ['Pengguna', d.users_total.toLocaleString('id-ID'), `+${d.users_new_7d} minggu ini · +${d.users_new_30d} 30 hari`],
    ['Halaman terbit', `${d.pages_published.toLocaleString('id-ID')} / ${d.pages_total.toLocaleString('id-ID')}`, `${d.views_30d.toLocaleString('id-ID')} kunjungan · ${d.leads_30d.toLocaleString('id-ID')} leads (30 hari)`],
    ['Berhenti berlangganan', String(d.churn_30d), 'Pelanggan berbayar yang paketnya habis 30 hari terakhir'],
  ]
  return (
    <div className="space-y-5">
      {(d.invoices_unpaid > 0 || d.reports_open > 0) && (
        <div className="flex flex-wrap gap-2">
          {d.invoices_unpaid > 0 && <button onClick={() => onGo('invoices')} className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100">{d.invoices_unpaid} tagihan menunggu ({rupiah(d.invoices_unpaid_amount)}) →</button>}
          {d.reports_open > 0 && <button onClick={() => onGo('reports')} className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-800 hover:bg-red-100">{d.reports_open} laporan penyalahgunaan terbuka →</button>}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kpi.map(([k, v, hint]) => (
          <div key={k} className="card p-4">
            <div className="text-xs text-neutral-500">{k}</div>
            <div className="mt-1 text-2xl font-extrabold tabular-nums">{v}</div>
            {hint && <div className="mt-1 text-xs text-neutral-500">{hint}</div>}
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Bars label="Pendapatan 12 bulan" value={rupiah(d.revenue_12m.reduce((a, x) => a + x.amount, 0))} fmt={rupiah}
          data={d.revenue_12m.map((x) => ({ k: x.month, v: x.amount }))} />
        <Bars label="Pendaftar per minggu" value={`${d.signups_12w.reduce((a, x) => a + x.n, 0)} dalam 12 minggu`} fmt={(n) => `${n} pendaftar`}
          data={d.signups_12w.map((x) => ({ k: x.week, v: x.n }))} />
      </div>
      <div className="card p-5">
        <h3 className="mb-3 font-bold">Paket aktif</h3>
        {d.by_plan.length === 0 ? <p className="text-sm text-neutral-500">Belum ada pengguna di paket berbayar.</p> : (
          <div className="space-y-2">
            {d.by_plan.map((p) => (
              <div key={p.plan} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 font-semibold">{get(p.plan).name}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${(p.n / Math.max(...d.by_plan.map((x) => x.n))) * 100}%` }} /></div>
                <span className="w-10 text-right tabular-nums">{p.n}</span>
              </div>
            ))}
          </div>
        )}
        <button onClick={() => onGo('users')} className="mt-4 text-xs font-semibold text-indigo-600 hover:underline">Lihat semua pengguna →</button>
      </div>
    </div>
  )
}
