import { useEffect, useState } from 'react'
import { Copy, Gift } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { ReferralInfo } from '../types'

const KEY = 'lk-ref'

/** Simpan ?ref=KODE dari tautan ajakan, lalu klaim sekali setelah pengguna masuk/mendaftar */
export function ReferralCatcher() {
  const { profile } = useAuth()
  useEffect(() => {
    try {
      const code = new URLSearchParams(location.search).get('ref')
      if (code && /^[a-z0-9]{4,12}$/i.test(code)) localStorage.setItem(KEY, code.toLowerCase())
    } catch { /* abaikan */ }
  }, [])
  useEffect(() => {
    if (!profile) return
    let code = ''
    try { code = localStorage.getItem(KEY) ?? '' } catch { /* abaikan */ }
    if (!code) return
    api.claimReferral(code).catch(() => false).finally(() => { try { localStorage.removeItem(KEY) } catch { /* abaikan */ } })
  }, [profile?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** Kartu "Ajak teman" di halaman Paket & tagihan */
export function ReferralCard() {
  const [r, setR] = useState<ReferralInfo | null | undefined>(undefined)
  const [copied, setCopied] = useState(false)
  useEffect(() => { api.myReferral().then(setR).catch(() => setR(null)) }, [])
  if (!r || r.reward_days <= 0) return null
  const link = `${location.origin}/daftar?ref=${r.code}`
  return (
    <div className="card mt-8 p-5" aria-label="Ajak teman">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600"><Gift className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">Ajak teman, dapat {r.reward_days} hari gratis</h2>
          <p className="text-sm text-neutral-600">Bagikan tautan Anda. Saat teman yang mendaftar lewat tautan ini membayar paket pertamanya, masa aktif paket Anda bertambah {r.reward_days} hari.</p>
          <div className="mt-3 flex gap-2">
            <input readOnly value={link} className="input font-mono text-xs" aria-label="Tautan ajakan" onFocus={(e) => e.currentTarget.select()} />
            <button onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500) }} className="btn-outline shrink-0">{copied ? 'Tersalin' : <><Copy className="h-4 w-4" />Salin</>}</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-neutral-600">
            <span><b>{r.signups}</b> mendaftar</span>
            <span><b>{r.rewarded}</b> sudah berlangganan</span>
            <span><b>{r.days_earned}</b> hari didapat</span>
            {r.bonus_pending > 0 && <span className="text-emerald-700"><b>{r.bonus_pending}</b> hari bonus menunggu — otomatis ditambahkan saat Anda berlangganan</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
