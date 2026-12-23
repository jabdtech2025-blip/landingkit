import { ReferralCard } from '../components/Referral'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, CheckCircle2, Copy, CreditCard, ExternalLink, Landmark, Loader2, QrCode, ShieldCheck, Ticket, Wallet, X } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { planBullets, usePlans } from '../lib/plans'
import { ADMIN_WA, APP_NAME, BANK, normalPriceFor, priceFor, promoActive, rupiah } from '../config'
import type { Invoice, PlanId, VoucherQuote } from '../types'

const STATUS = {
  unpaid: ['Belum dibayar', 'bg-amber-100 text-amber-800'],
  paid: ['Lunas', 'bg-emerald-100 text-emerald-700'],
  cancelled: ['Dibatalkan', 'bg-neutral-100 text-neutral-600'],
} as const

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setOk(true); setTimeout(() => setOk(false), 1500) }}
      className="rounded p-1 text-neutral-500 hover:bg-neutral-100" title="Salin">{ok ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}</button>
  )
}

export default function Billing() {
  const { profile, refresh } = useAuth()
  const { planFor, get, visible } = usePlans()
  const currentPlan = planFor(profile)
  const current = currentPlan.id
  const [params, setParams] = useSearchParams()
  const returned = params.get('bayar') === 'selesai'
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [monthsSel, setMonths] = useState<1 | 12>(1)
  const months = monthsSel
  const [method, setMethod] = useState<'gateway' | 'manual'>(api.gatewayEnabled ? 'gateway' : 'manual')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const polls = useRef(0)
  // kode promo: dari tautan (?kode=) atau tersimpan dari landing page
  const initialCode = (params.get('kode') || (() => { try { return localStorage.getItem('lk-voucher') ?? '' } catch { return '' } })()).toUpperCase()
  const [codeInput, setCodeInput] = useState(initialCode)
  const [code, setCode] = useState(initialCode)
  const [quotes, setQuotes] = useState<Record<string, VoucherQuote>>({})
  const [freeActivated, setFreeActivated] = useState(false)

  useEffect(() => {
    if (!code) { setQuotes({}); return }
    let alive = true
    Promise.all(visible.filter((p) => p.price > 0).map(async (p) => [p.id, await api.checkVoucher(code, p.id, p.billing === 'once' ? 1 : months).catch((e) => ({ ok: false, message: (e as Error).message }))] as const))
      .then((list) => { if (alive) setQuotes(Object.fromEntries(list)) })
    return () => { alive = false }
  }, [code, months, visible.map((p) => p.id + p.price + (p.promo_price ?? '')).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const anyValid = Object.values(quotes).some((q) => q.ok)
  const firstError = Object.values(quotes).find((q) => !q.ok)?.message
  function applyCode() {
    const c = codeInput.trim().toUpperCase(); setCode(c)
    try { if (c) localStorage.setItem('lk-voucher', c); else localStorage.removeItem('lk-voucher') } catch { /* abaikan */ }
  }
  function clearCode() { setCode(''); setCodeInput(''); try { localStorage.removeItem('lk-voucher') } catch { /* abaikan */ } }

  const load = () => api.listMyInvoices().then((list) => { setInvoices(list); return list })
  useEffect(() => { load() }, [])

  // Kembali dari halaman bayar Midtrans: tunggu webhook mengonfirmasi (maks ±90 detik)
  useEffect(() => {
    if (!returned) return
    const num = params.get('inv')
    const check = async () => {
      polls.current++
      const list = await load()
      const inv = list.find((i) => i.number === num) ?? list[0]
      if (inv?.status === 'paid') { setConfirmed(true); await refresh(); return true }
      return false
    }
    let t: ReturnType<typeof setInterval> | undefined
    check().then((done) => {
      if (done) return
      t = setInterval(async () => { if ((await check()) || polls.current > 30) clearInterval(t) }, 3000)
    })
    return () => clearInterval(t)
  }, [returned]) // eslint-disable-line react-hooks/exhaustive-deps

  const unpaid = invoices.find((i) => i.status === 'unpaid')

  async function choose(plan: PlanId) {
    setErr(''); setBusy(plan)
    const voucher = code && quotes[plan]?.ok ? code : undefined
    // paket sekali bayar selalu dihitung 1 periode
    const months = (visible.find((x) => x.id === plan)?.billing === 'once' ? 1 : monthsSel) as 1 | 12
    try {
      if (method === 'gateway') {
        const res = await api.startGatewayPayment(plan, months, voucher)
        if (res.redirect_url) { location.href = res.redirect_url; return }
        if (res.paid) { setFreeActivated(true); clearCode(); await Promise.all([load(), refresh()]) }
      } else {
        const inv = await api.createInvoice(plan, months, 'manual', voucher)
        if (inv.status === 'paid') { setFreeActivated(true); clearCode(); await refresh() }
        await load()
      }
    } catch (e) { setErr((e as Error).message) }
    setBusy(null)
  }
  const waText = (i: Invoice) => `Halo admin ${APP_NAME}, saya sudah transfer untuk tagihan ${i.number} (${rupiah(i.amount)}) — paket ${get(i.plan).name} ${i.months} bulan.\nEmail akun: ${i.email}`

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Paket & tagihan</h1>
      <p className="mb-6 text-sm text-neutral-500">
        Paket aktif: <b>{currentPlan.name}</b>
        {currentPlan.price > 0 && profile?.plan_until && <> · berlaku sampai {new Date(profile.plan_until).toLocaleDateString('id-ID', { dateStyle: 'long' })}</>}
      </p>

      {freeActivated && (
        <div className="card mb-6 flex items-start gap-3 border-emerald-300 bg-emerald-50 p-5">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
          <div className="flex-1"><div className="font-bold">Kode promo berhasil — paket {currentPlan.name} aktif tanpa biaya!</div><p className="text-sm text-neutral-600">Selamat menikmati semua fiturnya.</p></div>
          <button onClick={() => setFreeActivated(false)} className="btn-ghost px-2 text-xs">Tutup</button>
        </div>
      )}

      {returned && (
        <div className={`card mb-6 flex items-start gap-3 p-5 ${confirmed ? 'border-emerald-300 bg-emerald-50' : 'border-neutral-300'}`}>
          {confirmed ? <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" /> : <Loader2 className="h-6 w-6 shrink-0 animate-spin text-neutral-500" />}
          <div className="flex-1">
            <div className="font-bold">{confirmed ? `Pembayaran berhasil — paket ${currentPlan.name} aktif!` : 'Terima kasih! Pembayaran sedang dikonfirmasi…'}</div>
            <p className="text-sm text-neutral-600">{confirmed
              ? 'Semua fitur paket sudah bisa dipakai sekarang.'
              : 'Biasanya hanya beberapa detik. Untuk virtual account, paket aktif otomatis setelah transfer diterima bank.'}</p>
          </div>
          <button onClick={() => setParams({})} className="btn-ghost px-2 text-xs">Tutup</button>
        </div>
      )}

      {unpaid && !returned && (
        <div className="card mb-6 border-amber-300 bg-amber-50/50 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase text-amber-700">Tagihan menunggu pembayaran</div>
              <div className="mt-1 font-bold">{unpaid.number} · Paket {get(unpaid.plan).name}, {unpaid.months} bulan · {rupiah(unpaid.amount)}</div>
            </div>
            <button onClick={async () => { await api.cancelInvoice(unpaid.id); load() }} className="btn-ghost text-sm text-neutral-500">Batalkan</button>
          </div>
          {unpaid.gateway === 'midtrans' && unpaid.payment_url ? (
            <div className="mt-4">
              <a href={unpaid.payment_url} className="btn-primary"><ExternalLink className="h-4 w-4" />Lanjutkan pembayaran</a>
              <p className="mt-2 text-xs text-neutral-500">Halaman bayar berlaku 24 jam. Paket aktif otomatis setelah pembayaran berhasil.</p>
            </div>
          ) : (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-white p-4 ring-1 ring-neutral-200">
                  <div className="text-xs text-neutral-500">Transfer tepat sebesar</div>
                  <div className="flex items-center gap-1 text-2xl font-extrabold">{rupiah(unpaid.amount)}<CopyBtn text={String(unpaid.amount)} /></div>
                  <div className="text-xs text-neutral-500">3 digit terakhir adalah kode unik agar pembayaran mudah dicocokkan.</div>
                </div>
                <div className="rounded-lg bg-white p-4 text-sm ring-1 ring-neutral-200">
                  <div className="text-xs text-neutral-500">Rekening tujuan</div>
                  <div className="font-semibold">{BANK.name}</div>
                  <div className="flex items-center gap-1 font-mono text-lg">{BANK.account}<CopyBtn text={BANK.account} /></div>
                  <div className="text-xs text-neutral-500">a.n. {BANK.holder}</div>
                </div>
              </div>
              <a href={`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(waText(unpaid))}`} target="_blank" rel="noreferrer" className="btn-primary mt-4">Konfirmasi via WhatsApp</a>
              <p className="mt-2 text-xs text-neutral-500">Paket aktif setelah admin menandai tagihan lunas.</p>
            </>
          )}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-neutral-300 bg-white p-0.5">
          <button onClick={() => setMonths(1)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${months === 1 ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}>Bulanan</button>
          <button onClick={() => setMonths(12)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${months === 12 ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}>Tahunan</button>
        </div>
        <span className="text-xs font-semibold text-emerald-700">Tahunan lebih hemat</span>
        {api.gatewayEnabled && (
          <div className="ml-auto flex rounded-lg border border-neutral-300 bg-white p-0.5 text-sm">
            <button onClick={() => setMethod('gateway')} className={`rounded-md px-3 py-1.5 font-semibold ${method === 'gateway' ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}>Bayar otomatis</button>
            <button onClick={() => setMethod('manual')} className={`rounded-md px-3 py-1.5 font-semibold ${method === 'manual' ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}>Transfer manual</button>
          </div>
        )}
      </div>
      {method === 'gateway' && (
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-white px-4 py-2.5 text-xs text-neutral-600 ring-1 ring-neutral-200">
          <span className="inline-flex items-center gap-1 font-semibold text-neutral-800"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Pembayaran aman via Midtrans</span>
          <span className="inline-flex items-center gap-1"><QrCode className="h-3.5 w-3.5" />QRIS</span>
          <span className="inline-flex items-center gap-1"><Landmark className="h-3.5 w-3.5" />Virtual account</span>
          <span className="inline-flex items-center gap-1"><Wallet className="h-3.5 w-3.5" />E-wallet</span>
          <span className="inline-flex items-center gap-1"><CreditCard className="h-3.5 w-3.5" />Kartu</span>
          <span className="ml-auto">Paket aktif otomatis setelah bayar</span>
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 ring-1 ring-neutral-200">
        <Ticket className="h-4 w-4 text-neutral-500" />
        <span className="text-sm font-semibold">Kode promo</span>
        {code && anyValid ? (
          <span className="inline-flex items-center gap-2 rounded-md bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <span className="font-mono tracking-wider">{code}</span>
            {Object.values(quotes).find((q) => q.ok)?.label && <span className="font-normal">· {Object.values(quotes).find((q) => q.ok)?.label}</span>}
            <button onClick={clearCode} title="Hapus kode"><X className="h-3.5 w-3.5" /></button>
          </span>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); applyCode() }} className="flex flex-1 gap-2">
            <input className="input max-w-[14rem] py-1.5 font-mono uppercase tracking-wider" placeholder="Masukkan kode" value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} />
            <button className="btn-outline py-1.5">Pakai</button>
          </form>
        )}
        {code && !anyValid && firstError && <span className="text-sm text-red-600">{firstError}</span>}
      </div>
      {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}

      <div className={`grid gap-4 sm:grid-cols-2 ${visible.length >= 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {visible.map((p) => (
          <div key={p.id} className={`card flex flex-col p-5 ${current === p.id ? 'ring-2 ring-neutral-900' : ''}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">{p.name}</h3>
              <div className="flex gap-1">
                {promoActive(p) && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">{p.promo_label || 'Promo'}</span>}
                {current === p.id && <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-900">Aktif</span>}
              </div>
            </div>
            {(() => {
              const once = p.billing === 'once'
              const m = once ? 1 : months
              const q = quotes[p.id]
              const withVoucher = q?.ok && (q.discount ?? 0) > 0
              const final = withVoucher ? q!.total! : priceFor(p, m)
              const struck = promoActive(p) ? normalPriceFor(p, m) : withVoucher ? priceFor(p, m) : null
              if (once) return (
                <div className="mt-2">
                  {struck != null && struck > final && <div className="text-sm text-neutral-400 line-through">{rupiah(struck)}</div>}
                  <span className="text-2xl font-extrabold">{rupiah(final)}</span><span className="text-sm text-neutral-500"> sekali bayar</span>
                  <div className="mt-1 text-xs text-neutral-500">Aktif {p.once_days ?? 180} hari · tanpa perpanjangan otomatis</div>
                </div>
              )
              return (
                <div className="mt-2">
                  {struck != null && struck > final && <div className="text-sm text-neutral-400 line-through">{rupiah(struck)}</div>}
                  <span className="text-2xl font-extrabold">{rupiah(final)}</span>{p.price > 0 && <span className="text-sm text-neutral-500">/{months === 12 ? 'tahun' : 'bulan'}</span>}
                  {withVoucher && <div className="mt-1 text-xs font-semibold text-emerald-700">Hemat {rupiah(q!.discount!)} dengan {code}</div>}
                  {code && q && !q.ok && p.price > 0 && <div className="mt-1 text-xs text-neutral-400">{q.message}</div>}
                  {promoActive(p) && p.promo_until && <div className="mt-1 text-xs text-red-600">Promo berakhir {new Date(p.promo_until).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}</div>}
                </div>
              )
            })()}
            <ul className="my-4 flex-1 space-y-1.5 text-sm">{planBullets(p).map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-neutral-900" />{f}</li>)}</ul>
            {p.price > 0 && (
              <button disabled={(method === 'manual' && !!unpaid) || !!busy} onClick={() => choose(p.id)} className={current === p.id ? 'btn-outline' : 'btn-primary'}>
                {busy === p.id ? <><Loader2 className="h-4 w-4 animate-spin" />Membuka pembayaran…</> : current === p.id ? 'Perpanjang' : method === 'gateway' ? `Bayar ${p.name}` : `Pilih ${p.name}`}
              </button>
            )}
          </div>
        ))}
      </div>

      <ReferralCard />
      {invoices.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-3 font-bold">Riwayat tagihan</h2>
          <div className="card divide-y divide-neutral-100">
            {invoices.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <div>
                  <div className="font-semibold">{i.number}</div>
                  <div className="text-xs text-neutral-500">Paket {get(i.plan).name} · {i.months} bulan · {i.gateway === 'midtrans' ? 'Midtrans' : 'Transfer manual'}{i.voucher_code ? ` · ${i.voucher_code} (−${rupiah(i.discount ?? 0)})` : ''} · {new Date(i.created_at).toLocaleDateString('id-ID')}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums">{rupiah(i.amount)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[i.status][1]}`}>{STATUS[i.status][0]}</span>
                  {i.status !== 'cancelled' && <Link to={`/tagihan/${i.number}`} className="text-xs font-semibold text-indigo-600 hover:underline">{i.status === 'paid' ? 'Kuitansi' : 'Invoice'}</Link>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
