import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { PlatformSettings } from '../../types'

type K = 'billing_name' | 'billing_address' | 'billing_email' | 'billing_phone' | 'billing_tax_id' | 'billing_note'
const FIELDS: [K, string, string, boolean?][] = [
  ['billing_name', 'Nama penagih (usaha/perusahaan)', 'PT LandingKit Digital Indonesia'],
  ['billing_address', 'Alamat', 'Jl. …, Kota, Provinsi', true],
  ['billing_email', 'Email', 'billing@domainanda.com'],
  ['billing_phone', 'Telepon / WhatsApp', '0812…'],
  ['billing_tax_id', 'NPWP (opsional)', '00.000.000.0-000.000'],
  ['billing_note', 'Catatan di kaki dokumen (opsional)', 'Mis. rekening pembayaran atau ketentuan', true],
]

/** Identitas yang tercetak di invoice & kuitansi langganan */
export default function BillingIdentityCard() {
  const [v, setV] = useState<Partial<PlatformSettings>>({})
  const [msg, setMsg] = useState('')
  useEffect(() => { api.getSettings().then(setV).catch(() => {}) }, [])
  async function save() {
    setMsg('')
    const patch = Object.fromEntries(FIELDS.map(([k]) => [k, (v[k] ?? '').trim()]))
    try { await api.adminSaveSettings(patch); setMsg('Tersimpan.') } catch (e) { setMsg((e as Error).message) }
  }
  return (
    <div className="card max-w-xl space-y-3 p-5">
      <label className="label">Identitas di invoice & kuitansi</label>
      <p className="text-sm text-neutral-600">Tercetak di invoice (belum bayar) dan kuitansi (lunas) yang bisa diunduh pelanggan di menu Paket & tagihan.</p>
      {FIELDS.map(([k, label, ph, multi]) => (
        <div key={k}>
          <label className="mb-1 block text-xs font-semibold text-neutral-600">{label}</label>
          {multi
            ? <textarea className="input" rows={2} placeholder={ph} value={v[k] ?? ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
            : <input className="input" placeholder={ph} value={v[k] ?? ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}
        </div>
      ))}
      <div className="flex items-center gap-3">
        <button onClick={save} className="btn-primary">Simpan identitas</button>
        {msg && <span className={`text-xs ${msg === 'Tersimpan.' ? 'text-emerald-600' : 'text-red-600'}`}>{msg}</span>}
      </div>
    </div>
  )
}
