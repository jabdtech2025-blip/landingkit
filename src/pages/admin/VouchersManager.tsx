import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Link2, Pencil, Plus, Power, Search, Shuffle, Ticket, Trash2, X } from 'lucide-react'
import { api } from '../../lib/api'
import { usePlans } from '../../lib/plans'
import { rupiah } from '../../config'
import { HASH } from '../../lib/urls'
import { Toggle } from '../editor/ThemePanel'
import type { Invoice, Voucher } from '../../types'

const BLANK: Voucher = {
  id: '', code: '', description: '', kind: 'percent', value: 10, max_discount: null, plans: [], period: 'any',
  starts_at: null, ends_at: null, max_uses: null, per_user: 1, new_customers_only: false, active: true, created_at: '',
}

const randomCode = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return 'LK' + Array.from({ length: 6 }, () => a[Math.floor(Math.random() * a.length)]).join('')
}
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '')
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null)
const dt = (iso: string) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export function voucherSummary(v: Voucher) {
  return v.kind === 'percent' ? `${v.value}%${v.max_discount ? ` (maks ${rupiah(v.max_discount)})` : ''}` : rupiah(v.value)
}

function statusOf(v: Voucher, used: number) {
  const t = Date.now()
  if (!v.active) return ['Nonaktif', 'bg-neutral-200 text-neutral-600']
  if (v.ends_at && new Date(v.ends_at).getTime() < t) return ['Berakhir', 'bg-neutral-200 text-neutral-600']
  if (v.starts_at && new Date(v.starts_at).getTime() > t) return ['Terjadwal', 'bg-sky-100 text-sky-800']
  if (v.max_uses && used >= v.max_uses) return ['Kuota habis', 'bg-amber-100 text-amber-800']
  return ['Aktif', 'bg-emerald-100 text-emerald-700']
}

function VoucherEditor({ initial, isNew, onClose, onSaved }: { initial: Voucher; isNew: boolean; onClose: () => void; onSaved: () => void }) {
  const { all } = usePlans()
  const paid = all.filter((p) => p.price > 0)
  const [v, setV] = useState<Voucher>(structuredClone(initial))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<Voucher>) => setV((x) => ({ ...x, ...patch }))
  const example = paid.find((p) => p.highlight) ?? paid[0]
  const exBase = example?.price ?? 100000
  const exDisc = Math.min(exBase, v.kind === 'percent' ? Math.min(Math.floor(exBase * v.value / 100), v.max_discount ?? Infinity) : v.value)

  async function save() {
    setErr('')
    if (!/^[A-Z0-9][A-Z0-9_-]{2,29}$/.test(v.code)) { setErr('Kode: 3–30 karakter huruf besar, angka, - atau _.'); return }
    if (v.value <= 0 || (v.kind === 'percent' && v.value > 100)) { setErr(v.kind === 'percent' ? 'Persentase 1–100.' : 'Potongan harus lebih dari 0.'); return }
    if (v.starts_at && v.ends_at && v.starts_at > v.ends_at) { setErr('Tanggal berakhir harus setelah tanggal mulai.'); return }
    setBusy(true)
    try { await api.adminSaveVoucher(v, isNew); onSaved() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-neutral-950/50" onClick={onClose}>
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-neutral-200 p-4">
          <div><div className="text-xs text-neutral-500">Superadmin · Voucher</div><h2 className="font-bold">{isNew ? 'Kode promo baru' : `Edit ${initial.code}`}</h2></div>
          <button onClick={onClose} className="btn-ghost px-2"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div>
            <label className="label">Kode promo</label>
            <div className="flex gap-2">
              <input className="input font-mono uppercase tracking-wider" value={v.code} placeholder="RAMADAN25" maxLength={30}
                onChange={(e) => set({ code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })} />
              <button type="button" onClick={() => set({ code: randomCode() })} className="btn-outline shrink-0 px-3" title="Buat kode acak"><Shuffle className="h-4 w-4" /></button>
            </div>
          </div>
          <div><label className="label">Keterangan (tampil ke pelanggan)</label><input className="input" value={v.description} placeholder="mis. Diskon Ramadan 25%" onChange={(e) => set({ description: e.target.value })} /></div>

          <section className="space-y-4 rounded-xl border border-neutral-200 p-4">
            <h3 className="text-sm font-bold">Potongan</h3>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-neutral-100 p-1 text-sm font-semibold">
              {([['percent', 'Persen (%)'], ['fixed', 'Nominal (Rp)']] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => set({ kind: k, value: k === 'percent' ? Math.min(v.value, 100) : v.value })}
                  className={`rounded-md py-1.5 ${v.kind === k ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>{l}</button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">{v.kind === 'percent' ? 'Besar diskon (%)' : 'Potongan (Rp)'}</label>
                <input type="number" min={1} max={v.kind === 'percent' ? 100 : undefined} className="input" value={v.value} onChange={(e) => set({ value: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} />
              </div>
              {v.kind === 'percent' && (
                <div>
                  <label className="label">Maksimal potongan (Rp, opsional)</label>
                  <input type="number" min={0} className="input" value={v.max_discount ?? ''} placeholder="Tanpa batas" onChange={(e) => set({ max_discount: e.target.value ? Math.max(1, Math.floor(Number(e.target.value))) : null })} />
                </div>
              )}
            </div>
            {example && <p className="rounded-lg bg-neutral-50 p-2 text-xs text-neutral-600">Contoh: paket {example.name} {rupiah(exBase)} → potongan <b>{rupiah(exDisc)}</b> → bayar <b>{rupiah(exBase - exDisc)}</b>{exBase - exDisc === 0 && ' (gratis — paket langsung aktif)'}</p>}
          </section>

          <section className="space-y-4 rounded-xl border border-neutral-200 p-4">
            <h3 className="text-sm font-bold">Berlaku untuk</h3>
            <div>
              <label className="label">Paket</label>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => set({ plans: [] })} className={`rounded-full px-3 py-1 text-xs font-semibold ${v.plans.length === 0 ? 'bg-neutral-950 text-white' : 'bg-neutral-100 text-neutral-600'}`}>Semua paket</button>
                {paid.map((p) => {
                  const on = v.plans.includes(p.id)
                  return <button key={p.id} type="button" onClick={() => set({ plans: on ? v.plans.filter((x) => x !== p.id) : [...v.plans, p.id] })}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${on ? 'bg-neutral-950 text-white' : 'bg-neutral-100 text-neutral-600'}`}>{on && <Check className="h-3 w-3" />}{p.name}</button>
                })}
              </div>
            </div>
            <div>
              <label className="label">Periode langganan</label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-neutral-100 p-1 text-xs font-semibold">
                {([['any', 'Semua'], ['monthly', 'Bulanan'], ['yearly', 'Tahunan']] as const).map(([k, l]) => (
                  <button key={k} type="button" onClick={() => set({ period: k })} className={`rounded-md py-1.5 ${v.period === k ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>{l}</button>
                ))}
              </div>
            </div>
            <Toggle checked={v.new_customers_only} onChange={(x) => set({ new_customers_only: x })} label="Khusus pelanggan baru (belum pernah bayar)" />
          </section>

          <section className="space-y-4 rounded-xl border border-neutral-200 p-4">
            <h3 className="text-sm font-bold">Masa berlaku & kuota</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Mulai (opsional)</label><input type="datetime-local" className="input" value={toLocal(v.starts_at)} onChange={(e) => set({ starts_at: fromLocal(e.target.value) })} /></div>
              <div><label className="label">Berakhir (opsional)</label><input type="datetime-local" className="input" value={toLocal(v.ends_at)} onChange={(e) => set({ ends_at: fromLocal(e.target.value) })} /></div>
              <div><label className="label">Kuota total</label><input type="number" min={1} className="input" value={v.max_uses ?? ''} placeholder="Tanpa batas" onChange={(e) => set({ max_uses: e.target.value ? Math.max(1, Math.floor(Number(e.target.value))) : null })} /></div>
              <div><label className="label">Maks. per pengguna</label><input type="number" min={1} className="input" value={v.per_user} onChange={(e) => set({ per_user: Math.max(1, Math.floor(Number(e.target.value) || 1)) })} /></div>
            </div>
            <Toggle checked={v.active} onChange={(x) => set({ active: x })} label="Aktif" />
          </section>
        </div>
        {err && <p className="mx-5 mb-2 rounded-lg bg-red-50 p-2 text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-2 border-t border-neutral-200 p-4">
          <button onClick={onClose} className="btn-ghost">Batal</button>
          <button onClick={save} disabled={busy} className="btn-primary">{busy ? 'Menyimpan…' : isNew ? 'Buat kode promo' : 'Simpan perubahan'}</button>
        </div>
      </div>
    </div>
  )
}

export default function VouchersManager({ invoices }: { invoices: Invoice[] }) {
  const { get } = usePlans()
  const [list, setList] = useState<Voucher[] | null>(null)
  const [editing, setEditing] = useState<{ v: Voucher; isNew: boolean } | null>(null)
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState('')
  const [confirm, setConfirm] = useState('')
  const load = () => api.adminListVouchers().then(setList).catch((e) => setErr(e.message))
  useEffect(() => { load() }, [])

  const stats = useMemo(() => {
    const m: Record<string, { used: number; paid: number; discount: number; revenue: number }> = {}
    invoices.forEach((i) => {
      if (!i.voucher_code || i.status === 'cancelled') return
      const s = (m[i.voucher_code] ??= { used: 0, paid: 0, discount: 0, revenue: 0 })
      s.used++
      if (i.status === 'paid') { s.paid++; s.discount += i.discount ?? 0; s.revenue += i.amount }
    })
    return m
  }, [invoices])
  const totals = Object.values(stats).reduce((a, s) => ({ paid: a.paid + s.paid, discount: a.discount + s.discount, revenue: a.revenue + s.revenue }), { paid: 0, discount: 0, revenue: 0 })

  const run = async (fn: () => Promise<void>) => { setErr(''); try { await fn(); await load() } catch (e) { setErr((e as Error).message) } }
  const shareLink = (code: string) => (HASH ? `${location.origin}${location.pathname}#/?kode=${code}` : `${location.origin}/?kode=${code}`)
  function copy(text: string, key: string) { navigator.clipboard?.writeText(text).catch(() => {}); setCopied(key); setTimeout(() => setCopied(''), 1500) }
  async function remove(v: Voucher) {
    if (confirm !== v.id) { setConfirm(v.id); setTimeout(() => setConfirm(''), 3000); return }
    await run(() => api.adminDeleteVoucher(v.id))
  }
  const shown = (list ?? []).filter((v) => !q || `${v.code} ${v.description}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <div className="mb-4 grid grid-cols-3 gap-3">
        {[['Transaksi pakai voucher', String(totals.paid)], ['Total potongan diberikan', rupiah(totals.discount)], ['Pendapatan dari voucher', rupiah(totals.revenue)]].map(([k, val]) => (
          <div key={k} className="card p-4"><div className="text-xs text-neutral-500">{k}</div><div className="text-lg font-extrabold tabular-nums">{val}</div></div>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[12rem] max-w-sm flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input className="input pl-9" placeholder="Cari kode…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={() => setEditing({ v: { ...BLANK, code: randomCode() }, isNew: true })} className="btn-primary"><Plus className="h-4 w-4" />Kode promo baru</button>
      </div>
      {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
      {list === null ? <p className="text-neutral-400">Memuat…</p> : list.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center">
          <Ticket className="mb-3 h-8 w-8 text-neutral-400" />
          <p className="font-semibold">Belum ada kode promo</p>
          <p className="mb-4 text-sm text-neutral-500">Buat kode seperti <b>RAMADAN25</b> untuk kampanye, influencer, atau pelanggan setia.</p>
          <button onClick={() => setEditing({ v: { ...BLANK, code: randomCode() }, isNew: true })} className="btn-primary"><Plus className="h-4 w-4" />Buat kode pertama</button>
        </div>
      ) : (
        <div className="card divide-y divide-neutral-100">
          {shown.map((v) => {
            const st = stats[v.code] ?? { used: 0, paid: 0, discount: 0, revenue: 0 }
            const [label, cls] = statusOf(v, st.used)
            return (
              <div key={v.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => copy(v.code, v.id)} className="inline-flex items-center gap-1 rounded-md border border-dashed border-neutral-400 px-2 py-0.5 font-mono text-sm font-bold tracking-wider" title="Salin kode">
                      {v.code}{copied === v.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3 w-3 text-neutral-400" />}
                    </button>
                    <span className="text-sm font-semibold">{voucherSummary(v)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{label}</span>
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">
                    {v.description && <>{v.description} · </>}
                    {v.plans.length ? v.plans.map((p) => get(p).name).join(', ') : 'Semua paket'}
                    {v.period !== 'any' && ` · ${v.period === 'monthly' ? 'bulanan' : 'tahunan'}`}
                    {v.new_customers_only && ' · pelanggan baru'}
                    {v.ends_at && ` · s/d ${dt(v.ends_at)}`}
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">
                    Dipakai <b className="text-neutral-800">{st.used}{v.max_uses ? `/${v.max_uses}` : ''}</b> · lunas {st.paid} · potongan {rupiah(st.discount)}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => copy(shareLink(v.code), 'l' + v.id)} className="btn-ghost px-2" title="Salin tautan promo (kode terisi otomatis)">{copied === 'l' + v.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}</button>
                  <button onClick={() => run(() => api.adminSaveVoucher({ ...v, active: !v.active }, false))} className="btn-ghost px-2" title={v.active ? 'Nonaktifkan' : 'Aktifkan'}><Power className={`h-4 w-4 ${v.active ? 'text-emerald-600' : ''}`} /></button>
                  <button onClick={() => setEditing({ v, isNew: false })} className="btn-ghost px-2" title="Edit"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(v)} className={`btn-ghost px-2 text-red-500 ${confirm === v.id ? 'bg-red-50 text-xs' : ''}`} title="Hapus">{confirm === v.id ? 'Yakin?' : <Trash2 className="h-4 w-4" />}</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {editing && <VoucherEditor initial={editing.v} isNew={editing.isNew} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
    </div>
  )
}
