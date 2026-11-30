import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { api } from '../lib/api'
import { usePlans } from '../lib/plans'
import { useAuth } from '../lib/auth'
import type { Page, PageEvent } from '../types'

const fmt = (n: number) => n.toLocaleString('id-ID')
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Grafik batang satu seri dengan tooltip saat hover/sentuh */
function BarChart({ data, color, unit }: { data: { label: string; value: number }[]; color: string; unit: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...data.map((d) => d.value))
  const nice = Math.ceil(max / 5) * 5 || 5
  const W = 720, H = 200, padL = 32, padB = 22, gap = 2
  const bw = (W - padL) / data.length
  const ticks = [0, nice / 2, nice]
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H + padB}`} className="w-full" role="img" aria-label={`Grafik ${unit} per hari`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => {
          const y = H - (t / nice) * (H - 10)
          return (
            <g key={t}>
              <line x1={padL} x2={W} y1={y} y2={y} stroke="#e2e8f0" strokeWidth={1} />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize={10} fill="#94a3b8">{fmt(t)}</text>
            </g>
          )
        })}
        {data.map((d, i) => {
          const h = (d.value / nice) * (H - 10)
          const x = padL + i * bw + gap / 2
          const w = Math.max(1, bw - gap)
          const r = Math.min(4, w / 2, h)
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)}>
              <rect x={padL + i * bw} y={0} width={bw} height={H} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${H} v${-(h - r)} q0,${-r} ${r},${-r} h${w - 2 * r} q${r},0 ${r},${r} v${h - r} z`}
                  fill={color} opacity={hover === null || hover === i ? 1 : 0.45}
                />
              )}
              {(i % Math.ceil(data.length / 7) === 0 || i === data.length - 1) && (
                <text x={padL + i * bw + bw / 2} y={H + 15} textAnchor="middle" fontSize={10} fill="#94a3b8">{d.label}</text>
              )}
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-neutral-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
          style={{ left: `${((padL + hover * bw + bw / 2) / W) * 100}%` }}>
          <div className="text-neutral-300">{data[hover].label}</div>
          <div className="font-semibold">{fmt(data[hover].value)} {unit}</div>
        </div>
      )}
    </div>
  )
}

function RankList({ rows, total, empty }: { rows: [string, number][]; total: number; empty: string }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-neutral-400">{empty}</p>
  const max = rows[0][1]
  return (
    <ul className="space-y-2.5">
      {rows.map(([k, v]) => (
        <li key={k} className="text-sm">
          <div className="mb-1 flex justify-between gap-2"><span className="truncate capitalize">{k}</span><span className="shrink-0 tabular-nums text-neutral-500">{fmt(v)} · {Math.round((v / Math.max(1, total)) * 100)}%</span></div>
          <div className="h-2 rounded-full bg-neutral-100"><div className="h-2 rounded-full bg-neutral-800" style={{ width: `${(v / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export default function Analytics() {
  const { profile } = useAuth()
  const plan = usePlans().planFor(profile)
  const [params, setParams] = useSearchParams()
  const pageId = params.get('page') ?? ''
  const [days, setDays] = useState(30)
  const [events, setEvents] = useState<PageEvent[] | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [table, setTable] = useState(false)

  useEffect(() => { api.listPages().then(setPages) }, [])
  useEffect(() => { setEvents(null); api.listEvents(days).then(setEvents) }, [days])

  const stats = useMemo(() => {
    const ev = (events ?? []).filter((e) => !pageId || e.page_id === pageId)
    const views = ev.filter((e) => e.type === 'view'), clicks = ev.filter((e) => e.type === 'click'), leads = ev.filter((e) => e.type === 'lead')
    const series = (list: PageEvent[]) => {
      const m = new Map<string, number>(); list.forEach((e) => { const k = dayKey(new Date(e.created_at)); m.set(k, (m.get(k) ?? 0) + 1) })
      return Array.from({ length: days }, (_, i) => {
        const d = new Date(Date.now() - (days - 1 - i) * 864e5)
        return { label: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }), value: m.get(dayKey(d)) ?? 0 }
      })
    }
    const count = (list: PageEvent[], key: 'source' | 'label') => {
      const m = new Map<string, number>(); list.forEach((e) => m.set(e[key] || '—', (m.get(e[key] || '—') ?? 0) + 1))
      return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
    }
    const leadBySource = new Map(count(leads, 'source'))
    const sourceConv = count(views, 'source').map(([s, v]) => ({ s, v, l: leadBySource.get(s) ?? 0 }))
    return {
      views: views.length, clicks: clicks.length, leads: leads.length,
      conv: views.length ? (leads.length / views.length) * 100 : 0,
      ctr: views.length ? (clicks.length / views.length) * 100 : 0,
      viewSeries: series(views), leadSeries: series(leads),
      sources: count(views, 'source'), buttons: count(clicks, 'label'), sourceConv,
    }
  }, [events, pageId, days])

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Analitik</h1>
          <p className="text-sm text-neutral-500">Kunjungan, klik tombol, dan konversi leads.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select className="input w-auto" value={pageId} onChange={(e) => setParams(e.target.value ? { page: e.target.value } : {})}>
            <option value="">Semua halaman</option>
            {pages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <div className="flex rounded-lg border border-neutral-300 bg-white p-0.5">
            {[7, 30, 90].map((d) => (
              <button key={d} onClick={() => setDays(d)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${days === d ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}>{d} hari</button>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ['Kunjungan', fmt(stats.views)], ['Klik tombol', fmt(stats.clicks)], ['Leads', fmt(stats.leads)],
          ['Konversi', `${stats.conv.toFixed(1)}%`], ['Rasio klik', `${stats.ctr.toFixed(1)}%`],
        ].map(([k, v]) => (
          <div key={k} className="card p-4"><div className="text-xs text-neutral-500">{k}</div><div className="text-2xl font-extrabold tabular-nums">{events ? v : '…'}</div></div>
        ))}
      </div>

      <div className="card mb-4 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">Kunjungan per hari</h2>
          <button onClick={() => setTable(!table)} className="text-xs font-semibold text-neutral-900">{table ? 'Lihat grafik' : 'Lihat tabel'}</button>
        </div>
        {table ? (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-xs text-neutral-500"><tr><th className="py-1">Tanggal</th><th className="py-1 text-right">Kunjungan</th><th className="py-1 text-right">Leads</th></tr></thead>
              <tbody>{stats.viewSeries.map((d, i) => <tr key={i} className="border-t border-neutral-100"><td className="py-1">{d.label}</td><td className="py-1 text-right tabular-nums">{d.value}</td><td className="py-1 text-right tabular-nums">{stats.leadSeries[i].value}</td></tr>).reverse()}</tbody>
            </table>
          </div>
        ) : <BarChart data={stats.viewSeries} color="#262626" unit="kunjungan" />}
      </div>

      <div className="card mb-4 p-5">
        <h2 className="mb-3 font-bold">Leads per hari</h2>
        <BarChart data={stats.leadSeries} color="#059669" unit="leads" />
      </div>

      {plan.sources ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="mb-4 font-bold">Sumber trafik</h2>
            <RankList rows={stats.sources} total={stats.views} empty="Belum ada kunjungan." />
          </div>
          <div className="card p-5">
            <h2 className="mb-4 font-bold">Tombol paling sering diklik</h2>
            <RankList rows={stats.buttons} total={stats.clicks} empty="Belum ada klik tombol." />
          </div>
          <div className="card p-5 lg:col-span-2">
            <h2 className="mb-3 font-bold">Konversi per sumber</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-neutral-500"><tr><th className="py-2">Sumber</th><th className="py-2 text-right">Kunjungan</th><th className="py-2 text-right">Leads</th><th className="py-2 text-right">Konversi</th></tr></thead>
                <tbody>
                  {stats.sourceConv.map((r) => (
                    <tr key={r.s} className="border-t border-neutral-100"><td className="py-2 capitalize">{r.s}</td><td className="py-2 text-right tabular-nums">{fmt(r.v)}</td><td className="py-2 text-right tabular-nums">{fmt(r.l)}</td><td className="py-2 text-right font-semibold tabular-nums">{((r.l / Math.max(1, r.v)) * 100).toFixed(1)}%</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-neutral-500">Tips: tambahkan <code className="rounded bg-neutral-100 px-1">?utm_source=instagram</code> di link bio/iklan agar sumber tercatat akurat.</p>
          </div>
        </div>
      ) : (
        <div className="card flex items-center gap-3 p-5 text-sm">
          <Lock className="h-5 w-5 shrink-0 text-amber-500" />
          <span>Sumber trafik, tombol terpopuler, dan konversi per sumber tersedia di paket Pro. <Link to="/dashboard/paket" className="font-semibold text-neutral-900">Upgrade</Link></span>
        </div>
      )}
    </div>
  )
}
