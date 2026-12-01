import { useMemo, useState } from 'react'
import { Copy, Download, MessageCircle, X } from 'lucide-react'
import type { Page } from '../../types'
import { publicUrl } from '../../lib/urls'

const DEFAULT_MSG = `Assalamu'alaikum Wr. Wb.

Kepada Yth. {nama},

Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada acara kami. Detail undangan dapat dibuka melalui tautan berikut:

{link}

Merupakan suatu kehormatan bagi kami apabila berkenan hadir dan memberikan doa restu. Terima kasih.

Wassalamu'alaikum Wr. Wb.`

export function guestLink(page: Pick<Page, 'slug' | 'custom_domain'>, name: string) {
  return `${publicUrl(page)}?to=${encodeURIComponent(name).replace(/%20/g, '+')}`
}
const clean = (s: string) => s.replace(/[<>{}]/g, '').trim().slice(0, 60)
const esc = (v: string) => `"${v.replace(/"/g, '""')}"`

export default function GuestLinks({ page, onClose }: { page: Page; onClose: () => void }) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState(DEFAULT_MSG)
  const [phones, setPhones] = useState(true)
  const [copied, setCopied] = useState('')

  // Format baris: "Nama" atau "Nama, 0812xxxx"
  const guests = useMemo(() => text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [n, p = ''] = l.split(/[,;\t]/).map((x) => x.trim())
    const name = clean(n)
    return { name, phone: p.replace(/\D/g, '').replace(/^0/, '62'), link: guestLink(page, name) }
  }).filter((g) => g.name), [text, page])

  const text_for = (g: { name: string; link: string }) => msg.replace(/\{nama\}/gi, g.name).replace(/\{link\}/gi, g.link)
  async function copy(key: string, v: string) {
    try { await navigator.clipboard.writeText(v) } catch { /* abaikan */ }
    setCopied(key); setTimeout(() => setCopied(''), 1500)
  }
  function csv() {
    const rows = [['nama', 'whatsapp', 'link'].map(esc).join(','), ...guests.map((g) => [g.name, g.phone, g.link].map(esc).join(','))]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }))
    a.download = `tamu-${page.slug}.csv`; a.click()
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
          <div>
            <h2 className="font-bold">Link tamu & kirim WhatsApp</h2>
            <p className="text-xs text-neutral-500">Setiap tamu mendapat link pribadi; namanya tampil otomatis di sampul undangan.</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5 md:grid-cols-2">
          <div className="space-y-3">
            {!page.published && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Halaman belum terbit — link baru bisa dibuka tamu setelah Anda menerbitkannya.</p>}
            <label className="label">Daftar tamu (satu per baris)</label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="input font-mono text-xs"
              placeholder={'Budi Santoso, 0812xxxxxxx\nKeluarga Bpk. Ahmad\nIbu Siti'} />
            <p className="text-[11px] text-neutral-500">Nomor WhatsApp opsional (pisahkan dengan koma). Tanpa nomor, WhatsApp akan meminta Anda memilih kontak.</p>
            <label className="label">Pesan <span className="font-normal text-neutral-400">— gunakan {'{nama}'} dan {'{link}'}</span></label>
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={8} className="input text-xs" />
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={phones} onChange={(e) => setPhones(e.target.checked)} />Kirim langsung ke nomor jika tersedia</label>
          </div>
          <div className="min-h-0">
            <div className="flex items-center justify-between">
              <span className="label">{guests.length} tamu</span>
              {guests.length > 0 && (
                <div className="flex gap-1">
                  <button onClick={() => copy('all', guests.map((g) => `${g.name}\t${g.link}`).join('\n'))} className="btn-outline px-2 py-1 text-xs"><Copy className="h-3.5 w-3.5" />{copied === 'all' ? 'Tersalin' : 'Salin semua'}</button>
                  <button onClick={csv} className="btn-outline px-2 py-1 text-xs"><Download className="h-3.5 w-3.5" />CSV</button>
                </div>
              )}
            </div>
            <div className="mt-2 space-y-2">
              {guests.length === 0 && <p className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500">Tempel daftar nama tamu di kiri.</p>}
              {guests.map((g, i) => (
                <div key={i} className="rounded-lg border border-neutral-200 p-2.5">
                  <div className="text-sm font-semibold">{g.name}</div>
                  <div className="truncate text-[11px] text-neutral-500">{g.link}</div>
                  <div className="mt-2 flex gap-1">
                    <a target="_blank" rel="noreferrer" data-testid="wa-send"
                      href={`https://wa.me/${phones && g.phone ? g.phone : ''}?text=${encodeURIComponent(text_for(g))}`}
                      className="btn-outline px-2 py-1 text-xs text-emerald-700"><MessageCircle className="h-3.5 w-3.5" />Kirim WhatsApp</a>
                    <button onClick={() => copy(`l${i}`, g.link)} className="btn-ghost px-2 py-1 text-xs"><Copy className="h-3.5 w-3.5" />{copied === `l${i}` ? 'Tersalin' : 'Salin link'}</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
