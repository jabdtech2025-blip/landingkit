import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download, X } from 'lucide-react'

const SOURCES: [string, string, string][] = [
  ['instagram', 'social', 'Bio Instagram'], ['tiktok', 'social', 'Bio TikTok'], ['whatsapp', 'chat', 'Broadcast/status WA'],
  ['facebook', 'social', 'Facebook'], ['meta-ads', 'cpc', 'Iklan Meta'], ['google-ads', 'cpc', 'Iklan Google'],
  ['brosur', 'print', 'Brosur/spanduk (QR)'], ['email', 'email', 'Email'],
]

/** Bagikan halaman: tautan bertanda UTM per saluran + kode QR untuk brosur/spanduk */
export default function ShareTools({ url, title, onClose }: { url: string; title: string; onClose: () => void }) {
  const [src, setSrc] = useState('instagram')
  const [campaign, setCampaign] = useState('')
  const [copied, setCopied] = useState(false)
  const [qr, setQr] = useState('')
  const medium = SOURCES.find((x) => x[0] === src)?.[1] ?? 'referral'
  const link = useMemo(() => {
    try {
      const u = new URL(url)
      u.searchParams.set('utm_source', src)
      u.searchParams.set('utm_medium', medium)
      if (campaign.trim()) u.searchParams.set('utm_campaign', campaign.trim().toLowerCase().replace(/[^\w-]+/g, '-').slice(0, 60))
      return u.toString()
    } catch { return url }
  }, [url, src, medium, campaign])
  useEffect(() => {
    let alive = true
    import('qrcode').then((m) => m.toDataURL(link, { margin: 2, width: 720, errorCorrectionLevel: 'M' })).then((d) => { if (alive) setQr(d) }).catch(() => {})
    return () => { alive = false }
  }, [link])
  const copy = () => { navigator.clipboard?.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }, () => {}) }
  const fileName = `qr-${title.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'halaman'}-${src}.png`
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Bagikan halaman">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Bagikan halaman</h2><button onClick={onClose} className="rounded p-1 hover:bg-neutral-100" aria-label="Tutup"><X className="h-4 w-4" /></button></div>
        <label className="label">Dibagikan di mana?</label>
        <div className="flex flex-wrap gap-1.5">
          {SOURCES.map(([k, , l]) => (
            <button key={k} type="button" onClick={() => setSrc(k)} className={`rounded-full border px-3 py-1 text-xs font-medium ${src === k ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 hover:border-neutral-400'}`}>{l}</button>
          ))}
        </div>
        <label className="label mt-3">Nama kampanye (opsional)</label>
        <input className="input" placeholder="mis. promo-ramadhan" value={campaign} onChange={(e) => setCampaign(e.target.value)} />
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <label className="label">Link bertanda</label>
            <div className="break-all rounded-lg bg-neutral-50 p-2.5 font-mono text-xs text-neutral-700">{link}</div>
            <button onClick={copy} className="btn-primary mt-2 w-full">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Tersalin' : 'Salin link'}</button>
            <p className="mt-2 text-xs text-neutral-500">Kunjungan & leads dari link ini tercatat dengan sumber "{src}" di Analitik, jadi Anda tahu saluran mana yang paling menghasilkan.</p>
          </div>
          <div className="text-center">
            {qr ? <img src={qr} alt="Kode QR halaman" className="mx-auto h-36 w-36 rounded-lg border border-neutral-200" /> : <div className="mx-auto h-36 w-36 animate-pulse rounded-lg bg-neutral-100" />}
            {qr && <a href={qr} download={fileName} className="btn-outline mt-2 w-full px-2 text-xs"><Download className="h-3.5 w-3.5" />Unduh QR</a>}
          </div>
        </div>
      </div>
    </div>
  )
}
