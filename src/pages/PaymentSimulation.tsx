import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CreditCard, Landmark, QrCode, Wallet } from 'lucide-react'
import { api } from '../lib/api'
import { rupiah } from '../config'
import type { Invoice } from '../types'

/** Hanya mode demo: meniru alur halaman bayar payment gateway tanpa uang sungguhan */
export default function PaymentSimulation() {
  const { number } = useParams()
  const nav = useNavigate()
  const [inv, setInv] = useState<Invoice | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.listMyInvoices().then((l) => setInv(l.find((i) => i.number === number) ?? null)) }, [number])

  if (!api.demo || !api.demoSettle) return <div className="p-10 text-center text-neutral-500">Halaman ini hanya tersedia di mode demo.</div>
  async function pay() {
    setBusy(true)
    await api.demoSettle!(number!)
    nav(`/dashboard/paket?bayar=selesai&inv=${number}`)
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="bg-amber-400 px-4 py-2 text-center text-xs font-bold text-amber-950">SIMULASI PEMBAYARAN · mode demo, tanpa uang sungguhan</div>
        <div className="border-b border-neutral-100 p-5">
          <div className="text-xs text-neutral-500">Tagihan {number}</div>
          <div className="text-3xl font-extrabold">{inv ? rupiah(inv.amount) : '…'}</div>
          <div className="text-sm text-neutral-500">Di produksi, halaman ini adalah halaman bayar Midtrans.</div>
        </div>
        <div className="space-y-2 p-5">
          {[[QrCode, 'QRIS'], [Landmark, 'Virtual account (BCA, BNI, BRI, Mandiri, …)'], [Wallet, 'GoPay / ShopeePay'], [CreditCard, 'Kartu kredit / debit']].map(([Icon, l]) => {
            const I = Icon as typeof QrCode
            return (
              <button key={l as string} onClick={pay} disabled={busy || !inv} className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 p-3 text-left text-sm font-semibold hover:border-neutral-900">
                <I className="h-5 w-5" />{l as string}<span className="ml-auto text-xs font-normal text-neutral-400">Bayar (simulasi)</span>
              </button>
            )
          })}
          <button onClick={() => nav('/dashboard/paket')} className="btn-ghost mt-2 w-full">Kembali tanpa membayar</button>
        </div>
      </div>
    </div>
  )
}
