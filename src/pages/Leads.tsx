import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Columns3, Download, List, MessageCircle, Paperclip, Search, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { usePlans } from '../lib/plans'
import { useAuth } from '../lib/auth'
import { LEAD_STATUSES } from '../config'
import type { Lead, LeadStatus, Page } from '../types'

/** Berkas unggahan pengunjung: dibuka lewat tautan sementara (bucket privat) */
function FileLinks({ value }: { value: string }) {
  const [err, setErr] = useState('')
  const refs = value.split('\n').filter((r) => r.startsWith('berkas:'))
  const nameOf = (r: string) => r.replace(/^berkas:/, '').split('|')[0].split('/').pop()!.replace(/^[0-9a-f-]{36}-/, '')
  return (
    <span className="flex flex-wrap gap-1.5">
      {refs.map((r) => (
        <button key={r} type="button" className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2 py-0.5 text-xs font-medium hover:bg-neutral-50"
          onClick={async () => { try { setErr(''); window.open(await api.leadFileUrl(r), '_blank', 'noopener') } catch (e) { setErr((e as Error).message) } }}>
          <Paperclip className="h-3 w-3" />{nameOf(r)}
        </button>
      ))}
      {err && <span className="text-xs text-red-600">{err}</span>}
    </span>
  )
}

const statusOf = (id: LeadStatus) => LEAD_STATUSES.find((s) => s.id === id) ?? LEAD_STATUSES[0]
const wa = (n: string) => `https://wa.me/${n.replace(/\D/g, '').replace(/^0/, '62')}`
const phoneOf = (l: Lead) => Object.entries(l.data).find(([k, v]) => /whatsapp|wa|hp|telepon|phone/.test(k) && /\d{6,}/.test(v))?.[1]
const nameOf = (l: Lead) => l.data.nama || l.data.name || l.data.email || Object.values(l.data)[0] || 'Tanpa nama'

function toCsv(leads: Lead[], pages: Map<string, Page>) {
  const keys = Array.from(new Set(leads.flatMap((l) => Object.keys(l.data))))
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = [['tanggal', 'halaman', 'status', 'sumber', ...keys, 'catatan'].map(esc).join(',')]
  leads.forEach((l) => rows.push([
    new Date(l.created_at).toLocaleString('id-ID'), pages.get(l.page_id)?.title ?? '', statusOf(l.status).label, l.source,
    ...keys.map((k) => l.data[k] ?? ''), l.notes,
  ].map(esc).join(',')))
  return '﻿' + rows.join('\n')
}

function LeadCard({ l, page, compact, onChange, onDelete }: {
  l: Lead; page?: Page; compact?: boolean
  onChange: (patch: { status?: LeadStatus; notes?: string }) => void; onDelete: () => void
}) {
  const [notes, setNotes] = useState(l.notes)
  const [confirm, setConfirm] = useState(false)
  const phone = phoneOf(l)
  const st = statusOf(l.status)
  return (
    <div className={`card ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-semibold">{nameOf(l)}</div>
          <div className="text-xs text-neutral-500">
            {page?.title ?? 'Halaman terhapus'} · {new Date(l.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
          </div>
          <span className="mt-1 inline-block rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-neutral-600">via {l.source}</span>
          {l.data._type === 'order' && <span className="ml-1 mt-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">Pesanan {l.data.total}</span>}
          {l.data._ab && <span className="ml-1 mt-1 inline-block rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-violet-700">Versi {l.data._ab}</span>}
        </div>
        {!compact && (
          <select value={l.status} onChange={(e) => onChange({ status: e.target.value as LeadStatus })} className={`shrink-0 rounded-full border-0 px-2.5 py-1 text-xs font-semibold outline-none ${st.cls}`}>
            {LEAD_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        )}
      </div>
      {!compact && (
        <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {Object.entries(l.data).filter(([k]) => k !== 'nama' && !k.startsWith('_')).map(([k, v]) => (
            <div key={k} className="contents"><dt className="capitalize text-neutral-500">{k.replace(/_/g, ' ')}</dt><dd className={`whitespace-pre-line break-words ${k === 'total' ? 'font-bold' : ''}`}>{v.startsWith('berkas:') ? <FileLinks value={v} /> : v}</dd></div>
          ))}
        </dl>
      )}
      {!compact && Object.keys(l.data).some((k) => k.startsWith('_utm') || k === '_referrer') && (
        <div className="mt-2 flex flex-wrap gap-1 text-[10px] text-neutral-500">
          {Object.entries(l.data).filter(([k]) => k.startsWith('_utm') || k === '_referrer').map(([k, v]) => (
            <span key={k} className="rounded bg-neutral-50 px-1.5 py-0.5 ring-1 ring-neutral-200">{k.replace(/^_(utm_)?/, '')}: {v}</span>
          ))}
        </div>
      )}
      <textarea
        value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== l.notes && onChange({ notes })}
        placeholder="Catatan follow-up…" rows={compact ? 1 : 2}
        className="mt-3 w-full resize-y rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs outline-none focus:border-neutral-400 focus:bg-white"
      />
      <div className="mt-2 flex gap-1">
        {phone && <a href={wa(phone)} target="_blank" rel="noreferrer" className="btn-outline px-2 py-1 text-xs text-emerald-700"><MessageCircle className="h-3.5 w-3.5" />WhatsApp</a>}
        <button onClick={() => (confirm ? onDelete() : (setConfirm(true), setTimeout(() => setConfirm(false), 3000)))} className="btn-ghost ml-auto px-2 py-1 text-xs text-red-500">
          {confirm ? 'Yakin hapus?' : <Trash2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  )
}

export default function Leads() {
  const { profile } = useAuth()
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [pageFilter, setPageFilter] = useState('')
  const [status, setStatus] = useState<LeadStatus | ''>('')
  const [q, setQ] = useState('')
  const [view, setView] = useState<'list' | 'board'>('list')
  const [dragId, setDragId] = useState<string | null>(null)
  const canExport = usePlans().planFor(profile).csv

  const load = () => { api.listLeads().then(setLeads); api.listPages().then(setPages) }
  useEffect(load, [])
  const pageMap = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages])

  const base = (leads ?? []).filter((l) => (!pageFilter || l.page_id === pageFilter)
    && (!q || JSON.stringify(l.data).toLowerCase().includes(q.toLowerCase()) || l.notes.toLowerCase().includes(q.toLowerCase())))
  const shown = base.filter((l) => !status || l.status === status)
  const counts = Object.fromEntries(LEAD_STATUSES.map((s) => [s.id, base.filter((l) => l.status === s.id).length]))
  const dealRate = base.length ? Math.round((counts.deal / base.length) * 100) : 0

  async function patch(id: string, p: { status?: LeadStatus; notes?: string }) {
    setLeads((ls) => ls?.map((l) => (l.id === id ? { ...l, ...p } : l)) ?? null)
    await api.updateLead(id, p)
  }
  async function remove(id: string) { await api.deleteLead(id); setLeads((ls) => ls?.filter((l) => l.id !== id) ?? null) }
  function exportCsv() {
    const blob = new Blob([toCsv(shown, pageMap)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Leads & pesanan</h1>
          <p className="text-sm text-neutral-500">{base.length} leads · {counts.deal} deal · tingkat closing {dealRate}%</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-lg border border-neutral-300 bg-white p-0.5">
            <button onClick={() => setView('list')} className={`rounded-md px-2.5 py-1.5 ${view === 'list' ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`} title="Tampilan daftar"><List className="h-4 w-4" /></button>
            <button onClick={() => setView('board')} className={`rounded-md px-2.5 py-1.5 ${view === 'board' ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`} title="Tampilan papan"><Columns3 className="h-4 w-4" /></button>
          </div>
          {canExport
            ? <button onClick={exportCsv} disabled={!shown.length} className="btn-outline"><Download className="h-4 w-4" />CSV</button>
            : <Link to="/dashboard/paket" className="btn-outline" title="Ekspor CSV tersedia di paket Pro"><Download className="h-4 w-4" />CSV (Pro)</Link>}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input className="input pl-9" placeholder="Cari nama, email, nomor, catatan…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={pageFilter} onChange={(e) => setPageFilter(e.target.value)}>
          <option value="">Semua halaman</option>
          {pages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </div>

      {view === 'list' && (
        <div className="mb-4 flex gap-1 overflow-x-auto">
          <button onClick={() => setStatus('')} className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${status === '' ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 ring-1 ring-neutral-200'}`}>Semua {base.length}</button>
          {LEAD_STATUSES.map((s) => (
            <button key={s.id} onClick={() => setStatus(s.id)} className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${status === s.id ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 ring-1 ring-neutral-200'}`}>{s.label} {counts[s.id]}</button>
          ))}
        </div>
      )}

      {leads === null ? <p className="text-neutral-400">Memuat…</p> : base.length === 0 ? (
        <div className="card p-12 text-center text-sm text-neutral-500">Belum ada leads. Tambahkan blok <b>Formulir Leads</b> di halaman Anda lalu terbitkan.</div>
      ) : view === 'list' ? (
        <div className="space-y-3">
          {shown.map((l) => <LeadCard key={l.id} l={l} page={pageMap.get(l.page_id)} onChange={(p) => patch(l.id, p)} onDelete={() => remove(l.id)} />)}
        </div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-4">
          <div className="grid min-w-[1000px] grid-cols-5 gap-3">
            {LEAD_STATUSES.map((s) => (
              <div key={s.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => { if (dragId) patch(dragId, { status: s.id }); setDragId(null) }}
                className="rounded-xl bg-neutral-100 p-2">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>
                  <span className="text-xs text-neutral-500">{counts[s.id]}</span>
                </div>
                <div className="min-h-[120px] space-y-2">
                  {base.filter((l) => l.status === s.id).map((l) => (
                    <div key={l.id} draggable onDragStart={() => setDragId(l.id)} className="cursor-grab active:cursor-grabbing">
                      <LeadCard l={l} compact page={pageMap.get(l.page_id)} onChange={(p) => patch(l.id, p)} onDelete={() => remove(l.id)} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-neutral-500">Seret kartu antar kolom untuk mengubah status.</p>
        </div>
      )}
    </div>
  )
}
