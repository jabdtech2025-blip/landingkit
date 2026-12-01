import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { ImageInput } from '../../components/FieldEditor'
import { ColorInput, Seg } from './ThemePanel'
import { api, slugify, validateSlug } from '../../lib/api'
import { publicHost } from '../../lib/urls'
import type { Plan } from '../../types'
import type { BlockStyle, Page, PageContent, PageVersion } from '../../types'

const timeAgo = (iso: string) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export function Locked({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{text} <Link to="/dashboard/paket" className="font-semibold underline">Upgrade</Link></span>
    </div>
  )
}

export function StyleEditor({ style, onChange, primary, clipboard, onCopy, onPaste }: {
  style: BlockStyle; onChange: (s: BlockStyle) => void; primary: string
  clipboard: BlockStyle | null; onCopy: () => void; onPaste: () => void
}) {
  const set = (patch: Partial<BlockStyle>) => onChange({ ...style, ...patch })
  const bg = style.bg ?? 'default'
  const swatch: Record<string, string> = {
    default: 'bg-white', muted: 'bg-neutral-100', primary: '', dark: 'bg-neutral-900',
    custom: 'bg-[conic-gradient(#f43f5e,#eab308,#22c55e,#3b82f6,#a855f7,#f43f5e)]', gradient: '', image: 'bg-gradient-to-br from-neutral-400 to-neutral-700',
  }
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={onCopy} className="btn-outline px-2 py-1.5 text-xs">Salin gaya</button>
        <button type="button" onClick={onPaste} disabled={!clipboard} className="btn-outline px-2 py-1.5 text-xs">Tempel gaya</button>
      </div>
      <div>
        <label className="label">Latar</label>
        <div className="grid grid-cols-4 gap-2">
          {([['default', 'Normal'], ['muted', 'Lembut'], ['primary', 'Utama'], ['dark', 'Gelap'], ['custom', 'Kustom'], ['gradient', 'Gradien'], ['image', 'Gambar']] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => set({ bg: v })} className="flex flex-col items-center gap-1">
              <span className={`h-8 w-full rounded-lg ring-1 ring-neutral-200 ${swatch[v]} ${bg === v ? 'ring-2 ring-neutral-950 ring-offset-1' : ''}`}
                style={v === 'primary' ? { background: primary } : v === 'gradient' ? { background: `linear-gradient(135deg, ${style.gradFrom || primary}, ${style.gradTo || '#0f172a'})` } : v === 'custom' && style.bgColor ? { background: style.bgColor } : undefined} />
              <span className={`text-[10px] font-semibold ${bg === v ? 'text-neutral-950' : 'text-neutral-500'}`}>{l}</span>
            </button>
          ))}
        </div>
      </div>
      {bg === 'custom' && <div><label className="label">Warna latar</label><ColorInput value={style.bgColor ?? ''} placeholder="#f1f5f9" onChange={(v) => set({ bgColor: v })} /></div>}
      {bg === 'gradient' && (
        <div className="space-y-3 rounded-lg border border-neutral-200 p-3">
          <div><label className="label">Dari</label><ColorInput value={style.gradFrom ?? ''} placeholder={primary} onChange={(v) => set({ gradFrom: v })} /></div>
          <div><label className="label">Ke</label><ColorInput value={style.gradTo ?? ''} placeholder="#0f172a" onChange={(v) => set({ gradTo: v })} /></div>
          <div>
            <label className="label">Arah: {style.gradAngle ?? '135'}°</label>
            <input type="range" min={0} max={360} step={15} value={Number(style.gradAngle ?? 135)} onChange={(e) => set({ gradAngle: e.target.value })} className="w-full accent-neutral-900" />
          </div>
        </div>
      )}
      {bg === 'image' && (
        <div className="space-y-3 rounded-lg border border-neutral-200 p-3">
          <div><label className="label">Gambar latar</label><ImageInput value={style.bgImage ?? ''} onChange={(v) => set({ bgImage: v })} /></div>
          <div>
            <label className="label">Gelapkan gambar: {style.overlay ?? '55'}%</label>
            <input type="range" min={0} max={90} step={5} value={Number(style.overlay ?? 55)} onChange={(e) => set({ overlay: e.target.value })} className="w-full accent-neutral-900" />
          </div>
        </div>
      )}
      <div><label className="label">Warna teks</label><Seg value={style.text ?? 'auto'} options={[['auto', 'Otomatis'], ['light', 'Terang'], ['dark', 'Gelap']]} onChange={(v) => set({ text: v })} /></div>
      <div><label className="label">Warna teks bebas</label><ColorInput value={style.textColor ?? ''} placeholder="(ikuti tema)" onChange={(v) => set({ textColor: v })} /></div>
      <div><label className="label">Jarak atas-bawah</label><Seg value={style.padding ?? 'md'} options={[['none', '0'], ['sm', 'S'], ['md', 'M'], ['lg', 'L'], ['xl', 'XL']]} onChange={(v) => set({ padding: v })} /></div>
      <div><label className="label">Lebar konten</label><Seg value={style.width ?? 'auto'} options={[['auto', 'Tema'], ['narrow', 'Sempit'], ['normal', 'Normal'], ['wide', 'Lebar'], ['full', 'Penuh']]} onChange={(v) => set({ width: v })} /></div>
      <div><label className="label">Perataan judul</label><Seg value={style.align ?? 'auto'} options={[['auto', 'Tengah'], ['left', 'Kiri']]} onChange={(v) => set({ align: v })} /></div>
      <div><label className="label">Tinggi minimum bagian</label><Seg value={style.minH ?? 'auto'} options={[['auto', 'Isi'], ['sm', '40%'], ['md', '60%'], ['lg', '80%'], ['screen', 'Layar']]} onChange={(v) => set({ minH: v })} /></div>
      <div><label className="label">Sudut bagian</label><Seg value={style.rounded ?? 'none'} options={[['none', 'Penuh'], ['md', 'Kartu'], ['xl', 'Bulat besar']]} onChange={(v) => set({ rounded: v })} /></div>
      {bg === 'image' && <div><label className="label">Gambar latar tetap saat scroll (parallax)</label><Seg value={style.parallax ?? 'no'} options={[['no', 'Tidak'], ['yes', 'Ya']]} onChange={(v) => set({ parallax: v })} /></div>}
      <div><label className="label">Garis pemisah</label><Seg value={style.divider ?? 'none'} options={[['none', 'Tidak'], ['top', 'Atas'], ['bottom', 'Bawah'], ['both', 'Dua']]} onChange={(v) => set({ divider: v })} /></div>
      <div><label className="label">Animasi saat muncul</label><Seg value={style.anim ?? 'theme'} options={[['theme', 'Tema'], ['none', 'Tidak'], ['fade', 'Pudar'], ['up', 'Naik'], ['zoom', 'Zoom']]} onChange={(v) => set({ anim: v === 'theme' ? undefined : (v as BlockStyle['anim']) })} /></div>
      <div><label className="label">Tampil di</label><Seg value={style.show ?? 'all'} options={[['all', 'Semua'], ['desktop', 'Desktop'], ['mobile', 'HP']]} onChange={(v) => set({ show: v })} /></div>
      <div>
        <label className="label">Anchor / ID bagian</label>
        <input className="input" placeholder="mis. promo" value={style.anchor ?? ''} onChange={(e) => set({ anchor: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
        <p className="mt-1 text-xs text-neutral-500">Tautkan tombol ke bagian ini dengan <code>#{style.anchor || 'promo'}</code>.</p>
      </div>
      <button type="button" onClick={() => onChange({})} className="btn-ghost w-full text-xs">Atur ulang gaya</button>
    </div>
  )
}

export function SettingsTab({ page, setPage, title, setTitle, content, setContent, plan }: {
  page: Page; setPage: (p: Page) => void; title: string; setTitle: (s: string) => void
  content: PageContent; setContent: (c: PageContent) => void; plan: Plan
}) {
  const [slug, setSlug] = useState(page.slug)
  const [domain, setDomain] = useState(page.custom_domain ?? '')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const setSeo = (k: keyof PageContent['seo'], v: string) => setContent({ ...content, seo: { ...content.seo, [k]: v } })

  async function saveAddress() {
    setMsg(null)
    const v = validateSlug(slug); if (v) { setMsg({ ok: false, text: v }); return }
    const d = domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    try {
      setPage(await api.updatePage(page.id, { slug, custom_domain: d || null }))
      setDomain(d); setMsg({ ok: true, text: 'Alamat disimpan.' })
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }) }
  }

  return (
    <div className="space-y-5">
      <div><label className="label">Nama halaman</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="space-y-3 rounded-lg border border-neutral-200 p-3">
        <div>
          <label className="label">Slug / subdomain</label>
          <input className="input" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} />
          <p className="mt-1 text-xs text-neutral-500">{publicHost(slug)}</p>
        </div>
        <div>
          <label className="label">Domain sendiri</label>
          {plan.custom_domain ? (
            <>
              <input className="input" placeholder="www.tokoanda.com" value={domain} onChange={(e) => setDomain(e.target.value)} />
              <p className="mt-1 text-xs text-neutral-500">Arahkan CNAME domain Anda ke <b>cname.vercel-dns.com</b>, lalu admin menambahkannya di Vercel.</p>
            </>
          ) : <Locked text="Domain sendiri tersedia di paket Pro." />}
        </div>
        {msg && <p className={`text-xs ${msg.ok ? 'text-emerald-600' : 'text-red-600'}`}>{msg.text}</p>}
        <button onClick={saveAddress} className="btn-outline w-full">Simpan alamat</button>
      </div>
      <div><label className="label">Judul SEO</label><input className="input" value={content.seo.title} onChange={(e) => setSeo('title', e.target.value)} /><p className="mt-1 text-xs text-neutral-400">{content.seo.title.length}/60 karakter</p></div>
      <div><label className="label">Deskripsi SEO</label><textarea className="input" rows={3} value={content.seo.description} onChange={(e) => setSeo('description', e.target.value)} /><p className="mt-1 text-xs text-neutral-400">{content.seo.description.length}/160 karakter</p></div>
      <div><label className="label">Gambar pratinjau link (og:image)</label><ImageInput value={content.seo.ogImage ?? ''} onChange={(v) => setSeo('ogImage', v)} /></div>
      <div>
        <label className="label">Nomor WhatsApp</label>
        <input className="input" placeholder="6281234567890" value={content.seo.whatsapp} onChange={(e) => setSeo('whatsapp', e.target.value)} />
        <p className="mt-1 text-xs text-neutral-500">Dipakai tombol berlink "wa", katalog produk, koleksi, dan form "lanjut WhatsApp".</p>
      </div>
      <div>
        <label className="label">CSS kustom</label>
        {plan.custom_css ? (
          <>
            <textarea className="input font-mono text-xs" rows={6} spellCheck={false} placeholder={'h1 { letter-spacing: -0.03em; }\n#harga { scroll-margin-top: 80px; }'}
              value={content.customCss ?? ''} onChange={(e) => setContent({ ...content, customCss: e.target.value })} />
            <p className="mt-1 text-xs text-neutral-500">Diterapkan di halaman terbit & pratinjau. Gunakan ID bagian (tab Gaya → Anchor) sebagai selektor.</p>
          </>
        ) : <Locked text="CSS kustom tersedia di paket Pro." />}
      </div>
    </div>
  )
}

export function IntegrationsTab({ page, setPage, content, setContent, plan }: {
  page: Page; setPage: (p: Page) => void; content: PageContent; setContent: (c: PageContent) => void; plan: Plan
}) {
  const [hook, setHook] = useState(page.webhook_url ?? '')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  if (!plan.integrations) return <Locked text="Meta Pixel, Google Analytics 4, dan webhook leads tersedia di paket Pro." />
  const tr = content.tracking ?? {}
  const setTr = (k: 'metaPixel' | 'ga4', v: string) => setContent({ ...content, tracking: { ...tr, [k]: v } })
  async function saveHook() {
    setMsg(null)
    try { setPage(await api.updatePage(page.id, { webhook_url: hook.trim() || null })); setMsg({ ok: true, text: 'Webhook disimpan.' }) }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }) }
  }
  return (
    <div className="space-y-5">
      <div>
        <label className="label">Meta Pixel ID</label>
        <input className="input" placeholder="123456789012345" value={tr.metaPixel ?? ''} onChange={(e) => setTr('metaPixel', e.target.value)} />
        <p className="mt-1 text-xs text-neutral-500">Event PageView & Lead dikirim otomatis — untuk optimasi iklan FB/IG.</p>
      </div>
      <div>
        <label className="label">Google Analytics 4</label>
        <input className="input" placeholder="G-XXXXXXXXXX" value={tr.ga4 ?? ''} onChange={(e) => setTr('ga4', e.target.value)} />
        <p className="mt-1 text-xs text-neutral-500">Event generate_lead & cta_click ikut terkirim.</p>
      </div>
      <div className="space-y-2 rounded-lg border border-neutral-200 p-3">
        <label className="label">Webhook leads</label>
        <input className="input" placeholder="https://hook.make.com/…" value={hook} onChange={(e) => setHook(e.target.value)} />
        <p className="text-xs text-neutral-500">Setiap lead baru dikirim (POST JSON) ke URL ini — sambungkan ke Google Sheets, n8n, Make, Zapier, atau bot Telegram. URL tidak terlihat publik.</p>
        {msg && <p className={`text-xs ${msg.ok ? 'text-emerald-600' : 'text-red-600'}`}>{msg.text}</p>}
        <button onClick={saveHook} className="btn-outline w-full">Simpan webhook</button>
      </div>
    </div>
  )
}

export function HistoryTab({ page, title, content, plan, onRestore }: {
  page: Page; title: string; content: PageContent; plan: Plan; onRestore: (v: PageVersion) => void
}) {
  const [versions, setVersions] = useState<PageVersion[] | null>(null)
  const [label, setLabel] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const load = useCallback(() => { api.listVersions(page.id).then(setVersions) }, [page.id])
  useEffect(load, [load])

  async function save() {
    await api.saveVersion({ ...page, title, content }, label.trim() || 'Simpan manual')
    setLabel(''); load()
  }
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input className="input" placeholder="Nama versi (opsional)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button onClick={save} className="btn-primary shrink-0">Simpan</button>
      </div>
      <p className="text-xs text-neutral-500">Versi otomatis dibuat tiap kali diterbitkan. Paket {plan.name} menyimpan {plan.versions} versi terakhir.</p>
      {versions === null ? <p className="text-sm text-neutral-400">Memuat…</p> : versions.length === 0 ? <p className="text-sm text-neutral-500">Belum ada versi tersimpan.</p> : (
        <div className="space-y-2">
          {versions.map((v) => (
            <div key={v.id} className="rounded-lg border border-neutral-200 p-3">
              <div className="text-sm font-semibold">{v.label || 'Versi'}</div>
              <div className="text-xs text-neutral-500">{timeAgo(v.created_at)} · {v.content.blocks.length} blok</div>
              {confirmId === v.id ? (
                <div className="mt-2 flex gap-2">
                  <button onClick={() => { onRestore(v); setConfirmId(null) }} className="btn-primary flex-1 py-1">Ya, pulihkan</button>
                  <button onClick={() => setConfirmId(null)} className="btn-ghost py-1">Batal</button>
                </div>
              ) : <button onClick={() => setConfirmId(v.id)} className="btn-outline mt-2 w-full py-1">Pulihkan versi ini</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
