import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePlans } from '../lib/plans'
import { APP_NAME, rupiah } from '../config'
import type { Invoice, PlatformSettings } from '../types'

const fmt = (iso: string) => new Date(iso).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-US' : 'id-ID', { dateStyle: 'long' })

/**
 * Invoice (belum dibayar) atau kuitansi (lunas) langganan — siap cetak / simpan PDF lewat dialog cetak browser.
 * Faktur pajak belum diterbitkan di sini (lihat docs/RILIS-V9.md).
 */
export default function InvoiceDoc() {
  const { number = '' } = useParams()
  const { profile } = useAuth()
  const { get } = usePlans()
  const [inv, setInv] = useState<Invoice | null | undefined>(undefined)
  const [seller, setSeller] = useState<PlatformSettings | null>(null)
  useEffect(() => {
    api.getInvoice(number).then(setInv).catch(() => setInv(null))
    api.getSettings().then(setSeller).catch(() => {})
  }, [number])
  useEffect(() => {
    if (inv) document.title = `${inv.status === 'paid' ? 'Kuitansi' : 'Invoice'} ${inv.number} — ${APP_NAME}`
  }, [inv])

  if (inv === undefined) return <div className="p-10 text-center text-neutral-400">Memuat…</div>
  if (!inv) return (
    <div className="p-10 text-center">
      <p className="text-neutral-600">Tagihan tidak ditemukan.</p>
      <Link to="/dashboard/paket" className="btn-outline mt-4 inline-flex">Kembali</Link>
    </div>
  )
  const paid = inv.status === 'paid'
  const plan = get(inv.plan)
  const base = inv.subtotal ?? inv.amount
  const discount = inv.discount ?? 0
  const unique = inv.subtotal != null ? inv.amount - (inv.subtotal - discount) : 0
  const own = profile?.id === inv.user_id
  const brand = own ? profile?.brand : undefined
  const sellerName = seller?.billing_name || APP_NAME
  const period = plan.billing === 'once' ? `${plan.once_days ?? 180} hari (sekali bayar)` : `${inv.months} bulan`

  return (
    <div className="min-h-screen bg-neutral-100 py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between px-4 print:hidden">
        <Link to="/dashboard/paket" className="btn-ghost text-sm"><ArrowLeft className="h-4 w-4" />Paket & tagihan</Link>
        <button onClick={() => window.print()} className="btn-primary"><Printer className="h-4 w-4" />Cetak / simpan PDF</button>
      </div>
      <article className="mx-auto max-w-3xl bg-white p-10 shadow-sm print:max-w-none print:p-0 print:shadow-none" aria-label={paid ? 'Kuitansi' : 'Invoice'}>
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-neutral-200 pb-6">
          <div>
            <div className="text-xl font-extrabold">{sellerName}</div>
            {seller?.billing_address && <p className="mt-1 whitespace-pre-line text-sm text-neutral-600">{seller.billing_address}</p>}
            <p className="mt-1 text-sm text-neutral-600">{[seller?.billing_email, seller?.billing_phone].filter(Boolean).join(' · ')}</p>
            {seller?.billing_tax_id && <p className="mt-1 text-sm text-neutral-600">NPWP: {seller.billing_tax_id}</p>}
          </div>
          <div className="text-right">
            <div className={`text-2xl font-extrabold tracking-tight ${paid ? 'text-emerald-700' : ''}`}>{paid ? 'KUITANSI' : 'INVOICE'}</div>
            <div className="mt-1 text-sm text-neutral-600">No. <b>{paid ? `KW-${inv.number}` : inv.number}</b></div>
            <div className="text-sm text-neutral-600">Tanggal: {fmt(paid && inv.paid_at ? inv.paid_at : inv.created_at)}</div>
            {!paid && inv.status === 'unpaid' && <div className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">BELUM DIBAYAR</div>}
            {inv.status === 'cancelled' && <div className="mt-2 inline-block rounded bg-neutral-200 px-2 py-0.5 text-xs font-bold text-neutral-700">DIBATALKAN</div>}
            {paid && <div className="mt-2 inline-block rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">LUNAS</div>}
          </div>
        </header>

        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">{paid ? 'Diterima dari' : 'Ditagihkan kepada'}</div>
            <div className="mt-1 font-semibold">{brand?.name || (own ? profile?.full_name : '') || inv.email}</div>
            {own && profile?.full_name && brand?.name && <div className="text-sm text-neutral-600">{profile.full_name}</div>}
            <div className="text-sm text-neutral-600">{inv.email}</div>
            {brand?.address && <div className="whitespace-pre-line text-sm text-neutral-600">{brand.address}</div>}
          </div>
          <div className="sm:text-right">
            <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">Pembayaran</div>
            <div className="mt-1 text-sm">{inv.gateway === 'midtrans' ? 'Pembayaran online (Midtrans)' : 'Transfer bank manual'}</div>
            {paid && inv.paid_at && <div className="text-sm text-neutral-600">Dibayar {fmt(inv.paid_at)}</div>}
          </div>
        </section>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-neutral-200 text-left text-xs uppercase tracking-wider text-neutral-500">
              <th className="py-2">Keterangan</th><th className="py-2 text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-neutral-100">
              <td className="py-3"><div className="font-semibold">Langganan {APP_NAME} — paket {plan.name}</div><div className="text-neutral-500">Periode {period}</div></td>
              <td className="py-3 text-right tabular-nums">{rupiah(base)}</td>
            </tr>
            {discount > 0 && (
              <tr className="border-b border-neutral-100"><td className="py-2 text-neutral-600">Potongan voucher{inv.voucher_code ? ` (${inv.voucher_code})` : ''}</td><td className="py-2 text-right tabular-nums">−{rupiah(discount)}</td></tr>
            )}
            {unique > 0 && (
              <tr className="border-b border-neutral-100"><td className="py-2 text-neutral-600">Kode unik pembayaran</td><td className="py-2 text-right tabular-nums">{rupiah(unique)}</td></tr>
            )}
          </tbody>
          <tfoot>
            <tr><td className="pt-4 text-right font-bold">{paid ? 'Total dibayar' : 'Total tagihan'}</td><td className="pt-4 text-right text-lg font-extrabold tabular-nums">{rupiah(inv.amount)}</td></tr>
          </tfoot>
        </table>

        <footer className="mt-10 space-y-1 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
          {paid ? <p>Kuitansi ini sah sebagai bukti pembayaran yang diterbitkan secara elektronik tanpa tanda tangan.</p>
            : <p>Lakukan pembayaran sesuai jumlah di atas (termasuk kode unik) agar dapat dicocokkan otomatis.</p>}
          {seller?.billing_note && <p className="whitespace-pre-line">{seller.billing_note}</p>}
          <p>Dokumen ini bukan faktur pajak.</p>
        </footer>
      </article>
    </div>
  )
}
