import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Eye, EyeOff, Pencil, Plus, Sparkles, Star, Trash2, X } from 'lucide-react'
import { api, effectivePlan } from '../../lib/api'
import { autoFeatures, usePlans } from '../../lib/plans'
import { PLAN_FLAGS, PLAN_LIMITS, normalPriceFor, priceFor, promoActive, rupiah } from '../../config'
import { Toggle } from '../editor/ThemePanel'
import type { Plan, Profile } from '../../types'

const BLANK: Plan = {
  id: '', name: '', tagline: '', price: 0, yearly_months: 10, sort: 99, highlight: false, active: true,
  pages: 1, collections: 1, entries: 20, versions: 3,
  badge: true, custom_domain: false, csv: false, sources: false, integrations: false, custom_css: false, schedule: false,
  features: [], promo_price: null, promo_label: '', promo_until: null,
}

const fmt = (n: number) => n.toLocaleString('id-ID')

function NumberField({ label, value, onChange, prefix, min = 0 }: { label: string; value: number; onChange: (n: number) => void; prefix?: string; min?: number }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center rounded-lg border border-neutral-300 bg-white focus-within:border-neutral-800 focus-within:ring-2 focus-within:ring-neutral-200">
        {prefix && <span className="pl-3 text-sm text-neutral-500">{prefix}</span>}
        <input type="number" min={min} value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(Math.max(min, Math.floor(Number(e.target.value) || 0)))}
          className="w-full rounded-lg bg-transparent px-3 py-2 text-sm outline-none" />
      </div>
    </div>
  )
}

function PriceCard({ p, months }: { p: Plan; months: 1 | 12 }) {
  const price = priceFor(p, months)
  const promo = promoActive(p)
  return (
    <div className={`relative flex flex-col rounded-2xl p-6 ${p.highlight ? 'bg-white text-neutral-950 ring-2 ring-neutral-950' : 'bg-neutral-950 text-white'}`}>
      {p.highlight && <span className="absolute -top-3 left-6 rounded-full bg-neutral-950 px-3 py-1 text-[11px] font-bold text-white ring-1 ring-white/20">Rekomendasi</span>}
      <div className="flex items-center gap-2"><span className="text-lg font-bold">{p.name || 'Nama paket'}</span>{promo && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">{p.promo_label || 'Promo'}</span>}</div>
      <div className="text-xs text-neutral-500">{p.tagline || 'Deskripsi singkat'}</div>
      {promo && <div className="mt-3 text-sm text-neutral-500 line-through">{rupiah(normalPriceFor(p, months))}</div>}
      <div className={promo ? '' : 'mt-4'}><span className="text-3xl font-extrabold tracking-tight">{rupiah(price)}</span>{p.price > 0 && <span className="text-sm text-neutral-500">/{months === 12 ? 'tahun' : 'bulan'}</span>}</div>
      {months === 12 && p.price > 0 && <div className="text-[11px] font-semibold text-emerald-500">setara {rupiah(Math.round(price / 12))}/bulan</div>}
      <div className={`mt-4 rounded-lg py-2 text-center text-sm font-semibold ${p.highlight ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-950'}`}>{p.price ? `Pilih ${p.name || 'paket'}` : 'Mulai gratis'}</div>
      <ul className="mt-4 space-y-1.5 text-xs">
        {(p.features.length ? p.features : autoFeatures(p)).map((f, i) => <li key={i} className="flex gap-2"><Check className="h-3.5 w-3.5 shrink-0" />{f}</li>)}
      </ul>
    </div>
  )
}

function PlanEditor({ initial, isNew, onClose, onSaved }: { initial: Plan; isNew: boolean; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState<Plan>(structuredClone(initial))
  const [months, setMonths] = useState<1 | 12>(1)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<Plan>) => setP((x) => ({ ...x, ...patch }))
  const isFree = p.id === 'free'
  const yearly = priceFor(p, 12), saved = p.price * 12 - yearly

  async function save() {
    setErr('')
    if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(p.id)) { setErr('ID paket: huruf kecil, angka, tanda hubung (2–31 karakter).'); return }
    if (!p.name.trim()) { setErr('Nama paket wajib diisi.'); return }
    setBusy(true)
    try { await api.adminSavePlan({ ...p, name: p.name.trim(), features: p.features.map((f) => f.trim()).filter(Boolean) }, isNew); onSaved() }
    catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const moveF = (i: number, d: number) => { const n = [...p.features]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); set({ features: n }) }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-neutral-950/50" onClick={onClose}>
      <div className="flex h-full w-full max-w-5xl flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-neutral-200 p-4">
          <div><div className="text-xs text-neutral-500">Superadmin · Paket</div><h2 className="font-bold">{isNew ? 'Paket baru' : `Edit paket ${initial.name}`}</h2></div>
          <button onClick={onClose} className="btn-ghost px-2"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6 overflow-y-auto p-5">
            <section className="space-y-4">
              <h3 className="text-sm font-bold">Identitas</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">ID paket</label>
                  <input className="input font-mono" value={p.id} disabled={!isNew} placeholder="mis. agensi"
                    onChange={(e) => set({ id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 31) })} />
                  <p className="mt-1 text-xs text-neutral-500">{isNew ? 'Tidak bisa diubah setelah dibuat.' : 'Permanen — dipakai di data pelanggan & tagihan.'}</p>
                </div>
                <div><label className="label">Nama</label><input className="input" value={p.name} placeholder="mis. Agensi" onChange={(e) => set({ name: e.target.value })} /></div>
              </div>
              <div><label className="label">Deskripsi singkat</label><input className="input" value={p.tagline} placeholder="Untuk siapa paket ini" onChange={(e) => set({ tagline: e.target.value })} /></div>
            </section>

            <section className="space-y-4 rounded-xl border border-neutral-200 p-4">
              <h3 className="text-sm font-bold">Harga</h3>
              {isFree ? <p className="text-sm text-neutral-500">Paket gratis selalu Rp0 dan aktif — menjadi paket cadangan saat langganan berakhir.</p> : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField label="Harga per bulan" prefix="Rp" value={p.price} onChange={(n) => set({ price: n })} />
                    <div>
                      <label className="label">Langganan tahunan: bayar {p.yearly_months} bulan</label>
                      <input type="range" min={6} max={12} value={p.yearly_months} onChange={(e) => set({ yearly_months: Number(e.target.value) })} className="mt-2 w-full accent-neutral-900" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-neutral-50 p-2"><div className="text-neutral-500">Bulanan</div><div className="font-bold">{rupiah(p.price)}</div></div>
                    <div className="rounded-lg bg-neutral-50 p-2"><div className="text-neutral-500">Tahunan</div><div className="font-bold">{rupiah(yearly)}</div></div>
                    <div className="rounded-lg bg-emerald-50 p-2"><div className="text-emerald-700">Hemat</div><div className="font-bold text-emerald-700">{rupiah(saved)}</div></div>
                  </div>
                  {p.price === 0 && <p className="text-xs text-amber-700">Paket berbayar dengan harga Rp0 tidak bisa dibeli pelanggan; hanya bisa diberikan admin.</p>}
                </>
              )}
            </section>

            {!isFree && (
              <section className="space-y-4 rounded-xl border border-neutral-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Promo</h3>
                  <Toggle checked={p.promo_price != null} onChange={(on) => set(on ? { promo_price: Math.round(p.price * 0.8 / 1000) * 1000, promo_label: p.promo_label || 'Promo' } : { promo_price: null })} label="" />
                </div>
                {p.promo_price == null ? <p className="text-xs text-neutral-500">Nyalakan untuk menampilkan harga coret & label promo di halaman harga. Harga promo juga dipakai saat pelanggan membayar.</p> : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <NumberField label="Harga promo per bulan" prefix="Rp" value={p.promo_price} onChange={(n) => set({ promo_price: n })} />
                      <div><label className="label">Label promo</label><input className="input" value={p.promo_label} maxLength={30} placeholder="mis. Promo Ramadan" onChange={(e) => set({ promo_label: e.target.value })} /></div>
                    </div>
                    <div>
                      <label className="label">Berakhir pada (kosong = sampai dimatikan)</label>
                      <input type="datetime-local" className="input" value={p.promo_until ? new Date(new Date(p.promo_until).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''}
                        onChange={(e) => set({ promo_until: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                    </div>
                    {p.promo_price >= p.price
                      ? <p className="text-xs text-amber-700">Harga promo harus lebih rendah dari harga normal ({rupiah(p.price)}).</p>
                      : <p className="text-xs text-emerald-700">Hemat {Math.round((1 - p.promo_price / p.price) * 100)}% — {rupiah(p.price)} → {rupiah(p.promo_price)}/bulan{!promoActive(p) && ' (promo sudah lewat waktu)'}</p>}
                  </>
                )}
              </section>
            )}

            {!isFree && (
              <section className="space-y-3 rounded-xl border border-neutral-200 p-4">
                <h3 className="text-sm font-bold">Cara bayar</h3>
                <div className="grid grid-cols-2 gap-2">
                  {([['monthly', 'Langganan bulanan/tahunan'], ['once', 'Bayar sekali (per acara)']] as const).map(([v, l]) => (
                    <button key={v} type="button" onClick={() => set({ billing: v, once_days: p.once_days ?? 180 })} className={`rounded-lg border px-3 py-2 text-left text-sm ${(p.billing ?? 'monthly') === v ? 'border-neutral-900 bg-neutral-50 font-semibold' : 'border-neutral-200'}`}>{l}</button>
                  ))}
                </div>
                {p.billing === 'once' && <>
                  <NumberField label="Masa aktif (hari)" value={p.once_days ?? 180} min={1} onChange={(n) => set({ once_days: n })} />
                  <p className="text-xs text-neutral-500">Harga di atas dibayar satu kali; paket aktif {p.once_days ?? 180} hari lalu kembali ke Gratis (halaman tetap tersimpan). Cocok untuk undangan pernikahan, aqiqah, atau event.</p>
                </>}
              </section>
            )}

            <section className="space-y-4">
              <h3 className="text-sm font-bold">Batas penggunaan</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {PLAN_LIMITS.map((l) => <NumberField key={l.key} label={l.label} value={p[l.key] ?? 0} min={l.key === 'versions' ? 1 : 0} onChange={(n) => set({ [l.key]: n } as Partial<Plan>)} />)}
              </div>
            </section>

            <section className="space-y-1 rounded-xl border border-neutral-200 p-4">
              <h3 className="mb-2 text-sm font-bold">Fitur</h3>
              {PLAN_FLAGS.map((f) => (
                <div key={f.key} className="border-b border-neutral-100 py-1 last:border-0">
                  <Toggle checked={!!p[f.key]} onChange={(v) => set({ [f.key]: v } as Partial<Plan>)} label={f.label} />
                  <p className="-mt-1 pb-1 text-[11px] text-neutral-500">{f.hint}</p>
                </div>
              ))}
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Poin di halaman harga</h3>
                <button type="button" onClick={() => set({ features: autoFeatures(p) })} className="btn-outline py-1 text-xs"><Sparkles className="h-3.5 w-3.5" />Buat otomatis dari pengaturan</button>
              </div>
              {p.features.length === 0 && <p className="text-xs text-neutral-500">Kosong = poin dibuat otomatis dari batas & fitur di atas.</p>}
              {p.features.map((f, i) => (
                <div key={i} className="flex items-center gap-1">
                  <input className="input py-1.5" value={f} onChange={(e) => set({ features: p.features.map((x, j) => (j === i ? e.target.value : x)) })} />
                  <button type="button" disabled={i === 0} onClick={() => moveF(i, -1)} className="btn-ghost p-1"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" disabled={i === p.features.length - 1} onClick={() => moveF(i, 1)} className="btn-ghost p-1"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" onClick={() => set({ features: p.features.filter((_, j) => j !== i) })} className="btn-ghost p-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <button type="button" onClick={() => set({ features: [...p.features, ''] })} className="btn-outline w-full border-dashed py-1.5 text-xs"><Plus className="h-3.5 w-3.5" />Tambah poin</button>
            </section>

            <section className="space-y-1 rounded-xl border border-neutral-200 p-4">
              <h3 className="mb-2 text-sm font-bold">Tampilan</h3>
              <Toggle checked={p.active} onChange={(v) => !isFree && set({ active: v })} label={isFree ? 'Dijual (paket gratis selalu aktif)' : 'Dijual & tampil di halaman harga'} />
              <Toggle checked={p.highlight} onChange={(v) => set({ highlight: v })} label='Tandai "Rekomendasi"' />
            </section>
          </div>

          <div className="hidden overflow-y-auto border-l border-neutral-200 bg-neutral-100 p-5 lg:block">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">Pratinjau kartu</span>
              <div className="flex rounded-lg bg-white p-0.5 text-xs font-semibold ring-1 ring-neutral-200">
                <button onClick={() => setMonths(1)} className={`rounded-md px-2 py-1 ${months === 1 ? 'bg-neutral-950 text-white' : 'text-neutral-500'}`}>Bulanan</button>
                <button onClick={() => setMonths(12)} className={`rounded-md px-2 py-1 ${months === 12 ? 'bg-neutral-950 text-white' : 'text-neutral-500'}`}>Tahunan</button>
              </div>
            </div>
            <div className="rounded-2xl bg-neutral-900 p-4"><PriceCard p={p} months={months} /></div>
            <p className="mt-3 text-[11px] text-neutral-500">Perubahan harga berlaku untuk tagihan baru. Pelanggan yang sedang aktif tetap memakai paketnya sampai masa berlaku habis.</p>
          </div>
        </div>
        {err && <p className="mx-5 mb-2 rounded-lg bg-red-50 p-2 text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-2 border-t border-neutral-200 p-4">
          <button onClick={onClose} className="btn-ghost">Batal</button>
          <button onClick={save} disabled={busy} className="btn-primary">{busy ? 'Menyimpan…' : isNew ? 'Buat paket' : 'Simpan perubahan'}</button>
        </div>
      </div>
    </div>
  )
}

export default function PlansManager({ users }: { users: Profile[] }) {
  const { all, reload } = usePlans()
  const [editing, setEditing] = useState<{ plan: Plan; isNew: boolean } | null>(null)
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState('')
  const usersOn = (id: string) => users.filter((u) => effectivePlan(u) === id).length

  const run = async (fn: () => Promise<void>) => { setErr(''); try { await fn(); await reload() } catch (e) { setErr((e as Error).message) } }
  async function move(i: number, d: number) {
    const list = [...all]; const [x] = list.splice(i, 1); list.splice(i + d, 0, x)
    await run(async () => { for (const [k, pl] of list.entries()) if (pl.sort !== k) await api.adminSavePlan({ ...pl, sort: k }, false) })
  }
  function duplicate(p: Plan) {
    let id = `${p.id}-2`.slice(0, 31), n = 2
    while (all.some((x) => x.id === id)) id = `${p.id}-${++n}`.slice(0, 31)
    setEditing({ plan: { ...structuredClone(p), id, name: `${p.name} (salinan)`, sort: all.length, highlight: false, active: false }, isNew: true })
  }
  async function remove(p: Plan) {
    if (confirm !== p.id) { setConfirm(p.id); setTimeout(() => setConfirm(''), 3000); return }
    await run(() => api.adminDeletePlan(p.id))
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-neutral-500">Atur harga, batas, dan fitur setiap paket. Perubahan langsung tampil di halaman harga, halaman tagihan pelanggan, dan aturan batas di aplikasi.</p>
        <button onClick={() => setEditing({ plan: { ...BLANK, sort: all.length }, isNew: true })} className="btn-primary"><Plus className="h-4 w-4" />Paket baru</button>
      </div>
      {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {all.map((p, i) => (
          <div key={p.id} className={`card flex flex-col p-5 ${p.active ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold">{p.name}</span>
                  {p.highlight && <span className="inline-flex items-center gap-0.5 rounded-full bg-neutral-950 px-2 py-0.5 text-[10px] font-bold text-white"><Star className="h-2.5 w-2.5 fill-current" />Rekomendasi</span>}
                </div>
                <div className="font-mono text-[11px] text-neutral-400">{p.id}</div>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.active ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-200 text-neutral-600'}`}>
                {p.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}{p.active ? 'Dijual' : 'Disembunyikan'}
              </span>
            </div>
            <div className="mt-3">
              {promoActive(p) && <span className="mr-2 text-sm text-neutral-400 line-through">{rupiah(p.price)}</span>}
              <span className="text-2xl font-extrabold">{rupiah(priceFor(p, 1))}</span>{p.price > 0 && <span className="text-sm text-neutral-500">/bulan · {rupiah(priceFor(p, 12))}/tahun</span>}
              {promoActive(p) && <div className="mt-1 inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">{p.promo_label || 'Promo'}{p.promo_until && ` · s/d ${new Date(p.promo_until).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`}</div>}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1 text-center text-[11px]">
              {PLAN_LIMITS.map((l) => <div key={l.key} className="rounded-md bg-neutral-50 py-1.5"><div className="font-bold">{fmt(p[l.key] ?? 0)}</div><div className="text-neutral-500">{l.label.split(' ')[0]}</div></div>)}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {PLAN_FLAGS.filter((f) => f.key !== 'badge' && p[f.key]).map((f) => <span key={f.key} className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700">{f.label}</span>)}
              {p.badge && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Ada badge</span>}
            </div>
            <div className="mt-3 text-xs text-neutral-500">{usersOn(p.id)} pengguna aktif di paket ini</div>
            <div className="mt-4 flex items-center gap-1 border-t border-neutral-100 pt-3">
              <button onClick={() => setEditing({ plan: p, isNew: false })} className="btn-outline flex-1 py-1.5"><Pencil className="h-3.5 w-3.5" />Edit</button>
              <button disabled={i === 0} onClick={() => move(i, -1)} className="btn-ghost p-1.5" title="Geser ke kiri"><ArrowUp className="h-4 w-4 -rotate-90" /></button>
              <button disabled={i === all.length - 1} onClick={() => move(i, 1)} className="btn-ghost p-1.5" title="Geser ke kanan"><ArrowDown className="h-4 w-4 -rotate-90" /></button>
              <button onClick={() => duplicate(p)} className="btn-ghost p-1.5" title="Duplikat"><Copy className="h-4 w-4" /></button>
              {p.id !== 'free' && (
                <button onClick={() => remove(p)} className={`btn-ghost p-1.5 text-red-500 ${confirm === p.id ? 'bg-red-50 px-2 text-xs' : ''}`} title="Hapus">{confirm === p.id ? 'Yakin?' : <Trash2 className="h-4 w-4" />}</button>
              )}
            </div>
          </div>
        ))}
      </div>
      {editing && <PlanEditor initial={editing.plan} isNew={editing.isNew} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload() }} />}
    </div>
  )
}
