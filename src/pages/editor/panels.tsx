import { APP_NAME, ROOT_DOMAIN } from '../../config'
import { RESERVED_SUB, SUB_PATH_RE } from '../../lib/site'
import { ID_RULES } from '../../lib/tracking'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Copy, Loader2, Lock, ShieldAlert } from 'lucide-react'
import { ImageInput, LinkInput } from '../../components/FieldEditor'
import { ColorInput, Seg } from './ThemePanel'
import { api, slugify, validateSlug } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { publicHost, publicUrl } from '../../lib/urls'
import type { Plan } from '../../types'
import type { Block, BlockStyle, Page, PageContent, PageVersion, Widgets } from '../../types'
import { BLOCKS } from '../../blocks/schema'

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
            <label className="label">Video latar (opsional)</label>
            <input className="input" placeholder="https://…/video.mp4" value={style.bgVideo ?? ''} onChange={(e) => set({ bgVideo: e.target.value.trim() || undefined })} />
            <p className="mt-1 text-xs text-neutral-500">Tautan langsung berkas .mp4/.webm (bukan YouTube), idealnya di bawah 5 MB. Diputar tanpa suara dan berulang; gambar latar tampil selama video dimuat dan di HP yang menghemat data.</p>
            {style.bgVideo && <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={style.bgVideoMobile === 'no'} onChange={(e) => set({ bgVideoMobile: e.target.checked ? 'no' : undefined })} />Di HP tampilkan gambar saja (hemat kuota pengunjung)</label>}
          </div>
          <div>
            <label className="label">Gelapkan gambar: {style.overlay ?? '55'}%</label>
            <input type="range" min={0} max={90} step={5} value={Number(style.overlay ?? 55)} onChange={(e) => set({ overlay: e.target.value })} className="w-full accent-neutral-900" />
          </div>
        </div>
      )}
      <div><label className="label">Warna teks</label><Seg value={style.text ?? 'auto'} options={[['auto', 'Otomatis'], ['light', 'Terang'], ['dark', 'Gelap']]} onChange={(v) => set({ text: v })} /></div>
      <div><label className="label">Warna teks bebas</label><ColorInput value={style.textColor ?? ''} placeholder="(ikuti tema)" onChange={(v) => set({ textColor: v })} /></div>
      <div className="space-y-3 rounded-lg border border-neutral-200 p-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Tipografi & tombol bagian ini</div>
        <div><label className="label">Ukuran judul</label><Seg value={style.titleScale ?? 'auto'} options={[['auto', 'Tema'], ['sm', 'S'], ['md', 'M'], ['lg', 'L'], ['xl', 'XL']]} onChange={(v) => set({ titleScale: v === 'auto' ? undefined : v })} /></div>
        <div><label className="label">Warna judul</label><ColorInput value={style.headingColor ?? ''} placeholder="(ikuti warna teks)" onChange={(v) => set({ headingColor: v })} onReset={() => set({ headingColor: undefined })} /></div>
        <div><label className="label">Warna tombol</label><ColorInput value={style.btnColor ?? ''} placeholder={primary} onChange={(v) => set({ btnColor: v })} onReset={() => set({ btnColor: undefined })} /></div>
      </div>
      <div><label className="label">Jarak atas-bawah (desktop)</label><Seg value={style.padding ?? 'md'} options={[['none', '0'], ['sm', 'S'], ['md', 'M'], ['lg', 'L'], ['xl', 'XL']]} onChange={(v) => set({ padding: v })} /></div>
      <div><label className="label">Lebar konten</label><Seg value={style.width ?? 'auto'} options={[['auto', 'Tema'], ['narrow', 'Sempit'], ['normal', 'Normal'], ['wide', 'Lebar'], ['full', 'Penuh']]} onChange={(v) => set({ width: v })} /></div>
      <div><label className="label">Perataan judul</label><Seg value={style.align ?? 'auto'} options={[['auto', 'Tengah'], ['left', 'Kiri']]} onChange={(v) => set({ align: v })} /></div>
      <div><label className="label">Tinggi minimum bagian</label><Seg value={style.minH ?? 'auto'} options={[['auto', 'Isi'], ['sm', '40%'], ['md', '60%'], ['lg', '80%'], ['screen', 'Layar']]} onChange={(v) => set({ minH: v })} /></div>
      <div><label className="label">Sudut bagian</label><Seg value={style.rounded ?? 'none'} options={[['none', 'Penuh'], ['md', 'Kartu'], ['xl', 'Bulat besar']]} onChange={(v) => set({ rounded: v })} /></div>
      {bg === 'image' && <div><label className="label">Gambar latar tetap saat scroll (parallax)</label><Seg value={style.parallax ?? 'no'} options={[['no', 'Tidak'], ['yes', 'Ya']]} onChange={(v) => set({ parallax: v })} /></div>}
      <div><label className="label">Garis pemisah</label><Seg value={style.divider ?? 'none'} options={[['none', 'Tidak'], ['top', 'Atas'], ['bottom', 'Bawah'], ['both', 'Dua']]} onChange={(v) => set({ divider: v })} /></div>
      <div><label className="label">Animasi saat muncul</label><Seg value={style.anim ?? 'theme'} options={[['theme', 'Tema'], ['none', 'Tidak'], ['fade', 'Pudar'], ['up', 'Naik'], ['zoom', 'Zoom']]} onChange={(v) => set({ anim: v === 'theme' ? undefined : (v as BlockStyle['anim']) })} /></div>
      <div className="space-y-3 rounded-lg border border-neutral-200 p-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Khusus tampilan HP</div>
        <div><label className="label">Ukuran judul di HP</label><Seg value={style.titleScaleMobile ?? 'auto'} options={[['auto', 'Ikuti'], ['sm', 'Kecil'], ['md', 'Sedang'], ['lg', 'Besar']]} onChange={(v) => set({ titleScaleMobile: v === 'auto' ? undefined : (v as BlockStyle['titleScaleMobile']) })} /></div>
        <div><label className="label">Perataan di HP</label><Seg value={style.alignMobile ?? 'auto'} options={[['auto', 'Ikuti'], ['left', 'Kiri'], ['center', 'Tengah']]} onChange={(v) => set({ alignMobile: v === 'auto' ? undefined : (v as BlockStyle['alignMobile']) })} /></div>
        <div><label className="label">Jarak atas-bawah di HP</label><Seg value={style.paddingMobile ?? 'auto'} options={[['auto', 'Ikuti'], ['none', '0'], ['sm', 'S'], ['md', 'M'], ['lg', 'L']]} onChange={(v) => set({ paddingMobile: v === 'auto' ? undefined : v })} /></div>
        <div><label className="label">Tampil di</label><Seg value={style.show ?? 'all'} options={[['all', 'Semua'], ['desktop', 'Desktop saja'], ['mobile', 'HP saja']]} onChange={(v) => set({ show: v })} /></div>
        <p className="text-xs text-neutral-500">Lihat hasilnya dengan tombol HP di bagian atas editor.</p>
      </div>
      <div>
        <label className="label">Anchor / ID bagian</label>
        <input className="input" placeholder="mis. promo" value={style.anchor ?? ''} onChange={(e) => set({ anchor: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
        <p className="mt-1 text-xs text-neutral-500">Tautkan tombol ke bagian ini dengan <code>#{style.anchor || 'promo'}</code>.</p>
      </div>
      <button type="button" onClick={() => onChange({})} className="btn-ghost w-full text-xs">Atur ulang gaya</button>
    </div>
  )
}

/** Alamat subhalaman: /path di bawah halaman utama (domain & slug mengikuti halaman utama) */
function SubpageAddress({ page, setPage }: { page: Page; setPage: (p: Page) => void }) {
  const [root, setRoot] = useState<Page | null>(null)
  const [path, setPath] = useState(page.sub_path ?? '')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => { if (page.parent_id) api.getPage(page.parent_id).then(setRoot).catch(() => {}) }, [page.parent_id])
  async function save() {
    setMsg(null)
    const v = path.trim()
    if (!SUB_PATH_RE.test(v)) { setMsg({ ok: false, text: 'Gunakan huruf kecil, angka, dan tanda hubung.' }); return }
    if (RESERVED_SUB.includes(v)) { setMsg({ ok: false, text: `Alamat /${v} tidak tersedia.` }); return }
    try { setPage(await api.updatePage(page.id, { sub_path: v })); setMsg({ ok: true, text: 'Alamat disimpan. Perbarui juga tautan manual ke halaman ini bila ada.' }) }
    catch (e) { setMsg({ ok: false, text: /duplicate|unique/i.test((e as Error).message) ? 'Alamat ini sudah dipakai subhalaman lain.' : (e as Error).message }) }
  }
  return (
    <div className="space-y-2 rounded-lg border border-neutral-200 p-3">
      <label className="label">Alamat subhalaman</label>
      <div className="flex items-center rounded-lg border border-neutral-300 focus-within:border-neutral-800">
        <span className="truncate pl-3 text-xs text-neutral-400">{root ? publicUrl(root).replace(/^https?:\/\//, '') : '…'}/</span>
        <input className="min-w-0 flex-1 bg-transparent py-2 pr-3 text-sm outline-none" value={path} onChange={(e) => setPath(e.target.value.toLowerCase())} aria-label="Alamat subhalaman" />
      </div>
      <p className="text-xs text-neutral-500">Bagian dari situs {root ? <Link to={`/editor/${root.id}`} className="font-semibold underline">{root.title}</Link> : '…'}. Domain & subdomain mengikuti halaman utama. Untuk menautkan dari halaman lain, isi Link dengan <code>/{page.sub_path}</code>.</p>
      {msg && <p className={`text-xs ${msg.ok ? 'text-emerald-600' : 'text-red-600'}`}>{msg.text}</p>}
      <button onClick={save} className="btn-outline w-full">Simpan alamat</button>
    </div>
  )
}

/** Kata sandi halaman: pengunjung harus memasukkan sandi sebelum isi halaman dikirim dari server */
function PagePassword({ page, setPage }: { page: Page; setPage: (p: Page) => void }) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const on = !!page.access_hash
  async function save(value: string) {
    setBusy(true); setMsg(null)
    try {
      await api.setPagePassword(page.id, value)
      const fresh = await api.getPage(page.id); if (fresh) setPage(fresh)
      setPw(''); setMsg({ ok: true, text: value ? 'Kata sandi dipasang. Bagikan sandinya hanya ke tamu yang diundang.' : 'Kata sandi dilepas — halaman terbuka untuk umum.' })
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }) } finally { setBusy(false) }
  }
  return (
    <div>
      <label className="label">Kata sandi halaman {on && <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">Aktif</span>}</label>
      <div className="flex gap-2">
        <input type="password" className="input" autoComplete="new-password" placeholder={on ? 'Ganti kata sandi…' : 'Mis. rapat2027'} value={pw} onChange={(e) => setPw(e.target.value)} />
        <button type="button" className="btn-outline shrink-0" disabled={busy || pw.length < 4} onClick={() => save(pw)}>{on ? 'Ganti' : 'Pasang'}</button>
      </div>
      {on && <button type="button" className="mt-1 text-xs font-medium text-red-600 hover:underline" disabled={busy} onClick={() => save('')}>Lepas kata sandi</button>}
      <p className="mt-1 text-xs text-neutral-500">Untuk materi internal, undangan tertutup, atau halaman khusus anggota. Pengunjung memasukkan sandi sekali per tab. Halaman berkata sandi otomatis tidak diindeks Google.</p>
      {msg && <p className={`mt-1 text-xs ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
    </div>
  )
}

export function SettingsTab({ page, setPage, title, setTitle, content, setContent, plan }: {
  page: Page; setPage: (p: Page) => void; title: string; setTitle: (s: string) => void
  content: PageContent; setContent: (c: PageContent) => void; plan: Plan
}) {
  const { profile } = useAuth()
  const [slug, setSlug] = useState(page.slug)
  const [domain, setDomain] = useState(page.custom_domain ?? '')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [verifying, setVerifying] = useState(false)
  const setSeo = (k: keyof PageContent['seo'], v: string | boolean) => setContent({ ...content, seo: { ...content.seo, [k]: v } })
  const txtName = page.custom_domain ? `_lamankit.${page.custom_domain.replace(/^www\./, '')}` : ''
  async function verify() {
    setVerifying(true); setMsg(null)
    try {
      const r = await api.verifyDomain(page.id)
      setMsg({ ok: r.verified, text: r.message })
      if (r.verified) { const fresh = await api.getPage(page.id); if (fresh) setPage(fresh) }
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }) } finally { setVerifying(false) }
  }

  async function saveAddress() {
    setMsg(null)
    const v = slug === page.slug ? null : validateSlug(slug, { admin: profile?.is_admin }); if (v) { setMsg({ ok: false, text: v }); return }
    const d = domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    if (d && !/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d)) { setMsg({ ok: false, text: 'Format domain tidak valid. Contoh: www.tokoanda.com' }); return }
    try {
      setPage(await api.updatePage(page.id, { slug, custom_domain: d || null }))
      setDomain(d); setMsg({ ok: true, text: 'Alamat disimpan.' })
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }) }
  }

  return (
    <div className="space-y-5">
      <div><label className="label">Nama halaman</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        {page.parent_id && <p className="mt-1 text-xs text-neutral-500">Juga dipakai sebagai label di menu situs.</p>}</div>
      <div>
        <label className="label">Bahasa halaman</label>
        <select className="input" value={content.lang ?? 'id'} onChange={(e) => setContent({ ...content, lang: e.target.value as 'id' | 'en' })}>
          <option value="id">Bahasa Indonesia</option><option value="en">Inggris (English)</option>
        </select>
        <p className="mt-1 text-xs text-neutral-500">Teks sistem (tombol keranjang, formulir, hitung mundur, tanggal, halaman blog) mengikuti bahasa ini. Isi halaman tetap Anda tulis sendiri.</p>
      </div>
      {page.parent_id ? <SubpageAddress page={page} setPage={setPage} /> : (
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
              {page.custom_domain && page.custom_domain === domain.trim().toLowerCase() && (
                page.domain_verified ? (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" />Domain terverifikasi & aktif</p>
                ) : (
                  <div className="mt-2 space-y-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="flex items-center gap-1.5 font-semibold"><ShieldAlert className="h-3.5 w-3.5" />Belum terverifikasi — ikuti 2 langkah di pengelola DNS domain Anda:</p>
                    <ol className="list-decimal space-y-1.5 pl-4">
                      <li>Tambah <b>CNAME</b> untuk <code>{page.custom_domain}</code> → <code>cname.vercel-dns.com</code></li>
                      <li>Tambah <b>TXT</b> dengan nama <DnsValue v={txtName} /> dan nilai <DnsValue v={page.domain_token ?? '…'} /></li>
                    </ol>
                    <p>Perubahan DNS bisa butuh beberapa menit hingga 24 jam.</p>
                    <button onClick={verify} disabled={verifying} className="btn-outline w-full bg-white py-1.5">{verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Periksa & verifikasi'}</button>
                  </div>
                )
              )}
            </>
          ) : <Locked text="Domain sendiri tersedia di paket Pro." />}
        </div>
        {msg && <p className={`text-xs ${msg.ok ? 'text-emerald-600' : 'text-red-600'}`}>{msg.text}</p>}
        <button onClick={saveAddress} className="btn-outline w-full">Simpan alamat</button>
      </div>
      )}
      <div><label className="label">Judul SEO</label><input className="input" value={content.seo.title} onChange={(e) => setSeo('title', e.target.value)} /><p className="mt-1 text-xs text-neutral-400">{content.seo.title.length}/60 karakter</p></div>
      <div><label className="label">Deskripsi SEO</label><textarea className="input" rows={3} value={content.seo.description} onChange={(e) => setSeo('description', e.target.value)} /><p className="mt-1 text-xs text-neutral-400">{content.seo.description.length}/160 karakter</p></div>
      <div><label className="label">Gambar pratinjau link (og:image)</label><ImageInput value={content.seo.ogImage ?? ''} onChange={(v) => setSeo('ogImage', v)} /><p className="mt-1 text-xs text-neutral-500">Tampil saat link dibagikan di WhatsApp, Facebook, Telegram. Ukuran ideal 1200×630.</p></div>
      <div><label className="label">Favicon (ikon tab browser)</label><ImageInput value={content.seo.favicon ?? ''} onChange={(v) => setSeo('favicon', v)} /><p className="mt-1 text-xs text-neutral-500">Gambar persegi, mis. logo Anda.</p></div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={!!content.seo.noindex} onChange={(e) => setSeo('noindex', e.target.checked)} />
        <span>Sembunyikan dari Google<span className="block text-xs text-neutral-500">Untuk halaman undangan pribadi atau promo tertutup.</span></span></label>
      <PagePassword page={page} setPage={setPage} />
      {!page.parent_id && (
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={!!content.seo.gallery} onChange={(e) => setSeo('gallery', e.target.checked)} />
          <span>Tampilkan di galeri {APP_NAME}<span className="block text-xs text-neutral-500">
            {content.seo.noindex || page.access_hash
              ? 'Tidak bisa tampil selama halaman disembunyikan dari Google atau dikunci kata sandi.'
              : `Halaman Anda bisa dipilih tim ${APP_NAME} untuk ditampilkan sebagai contoh di ${ROOT_DOMAIN}/galeri. Berlaku setelah diterbitkan; matikan kapan saja.`}
          </span></span></label>
      )}
      {!page.parent_id && (
        <details className="rounded-lg border border-neutral-200 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Pengalihan & halaman 404 situs</summary>
          <div className="mt-3 space-y-3">
            <div>
              <label className="label">Pengalihan (redirect)</label>
              <textarea className="input font-mono text-xs" rows={3} spellCheck={false} placeholder={'/promo-lama -> /promo\n/daftar -> https://forms.gle/…'} value={content.redirects ?? ''} onChange={(e) => setContent({ ...content, redirects: e.target.value })} />
              <p className="mt-1 text-xs text-neutral-500">Satu per baris: alamat lama → tujuan. Berguna saat mengganti alamat subhalaman agar link lama di brosur/bio tetap jalan.</p>
            </div>
            <div><label className="label">Judul halaman 404</label><input className="input" placeholder="Halaman tidak ditemukan" value={content.notFound?.title ?? ''} onChange={(e) => setContent({ ...content, notFound: { ...content.notFound, title: e.target.value } })} /></div>
            <div><label className="label">Teks halaman 404</label><input className="input" placeholder="Mungkin tautannya salah ketik atau halaman sudah dipindahkan." value={content.notFound?.text ?? ''} onChange={(e) => setContent({ ...content, notFound: { ...content.notFound, text: e.target.value } })} /></div>
            <div><label className="label">Teks tombol</label><input className="input" placeholder="Ke beranda" value={content.notFound?.cta ?? ''} onChange={(e) => setContent({ ...content, notFound: { ...content.notFound, cta: e.target.value } })} /></div>
          </div>
        </details>
      )}
      <div>
        <label className="label">Nomor WhatsApp</label>
        <input className="input" placeholder="6281234567890" value={content.seo.whatsapp} onChange={(e) => setSeo('whatsapp', e.target.value)} />
        <p className="mt-1 text-xs text-neutral-500">Dipakai tombol berlink "wa", katalog produk, koleksi, dan form "lanjut WhatsApp".</p>
      </div>
      <div>
        <label className="label">WhatsApp bergilir (opsional)</label>
        <textarea className="input" rows={3} placeholder={'Admin Sari | 6281111111111\nAdmin Budi | 6282222222222'} value={content.seo.waTeam ?? ''} onChange={(e) => setSeo('waTeam', e.target.value)} />
        <p className="mt-1 text-xs text-neutral-500">Nomor admin tambahan, satu per baris. Chat pengunjung dibagi acak ke nomor utama dan nomor-nomor ini; satu pengunjung tetap ke admin yang sama selama kunjungannya.</p>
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
      <div>
        <label className="label">Kode tambahan di &lt;head&gt;</label>
        {plan.custom_domain ? (
          <>
            <textarea className="input font-mono text-xs" rows={5} spellCheck={false}
              placeholder={'<meta name="google-site-verification" content="…">\n<script src="https://embed.tawk.to/…" async></script>'}
              value={content.headCode ?? ''} onChange={(e) => setContent({ ...content, headCode: e.target.value.slice(0, 10000) })} />
            <p className="mt-1 text-xs text-neutral-500">
              Untuk tag verifikasi (Google Search Console, Facebook), live chat (Tawk.to, Crisp), atau pelacak lain. Hanya tag &lt;meta&gt;, &lt;link&gt;, &lt;script&gt;, &lt;noscript&gt;, dan &lt;style&gt; yang dipakai.
              <b> Demi keamanan, kode ini hanya berjalan saat halaman dibuka lewat domain sendiri yang sudah terverifikasi</b>, tidak di alamat Lamankit maupun pratinjau.
            </p>
          </>
        ) : <Locked text="Kode tambahan tersedia di paket Pro (bersama domain sendiri)." />}
      </div>
    </div>
  )
}

export function IntegrationsTab({ page, setPage, content, setContent, plan }: {
  page: Page; setPage: (p: Page) => void; content: PageContent; setContent: (c: PageContent) => void; plan: Plan
}) {
  const [hook, setHook] = useState(page.webhook_url ?? '')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  if (!plan.integrations) return <Locked text="Meta Pixel, TikTok Pixel, Google Analytics 4, Google Tag Manager, dan webhook leads tersedia di paket Pro." />
  const tr = content.tracking ?? {}
  const setTr = (k: keyof typeof ID_RULES, v: string) => setContent({ ...content, tracking: { ...tr, [k]: v } })
  async function saveHook() {
    setMsg(null)
    try { setPage(await api.updatePage(page.id, { webhook_url: hook.trim() || null })); setMsg({ ok: true, text: 'Webhook disimpan.' }) }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }) }
  }
  return (
    <div className="space-y-5">
      {([
        ['metaPixel', 'Meta Pixel ID (Facebook & Instagram)', '123456789012345'],
        ['tiktokPixel', 'TikTok Pixel ID', 'C0ABC123DEF456GHI789'],
        ['ga4', 'Google Analytics 4', 'G-XXXXXXXXXX'],
        ['gtm', 'Google Tag Manager', 'GTM-XXXXXXX'],
      ] as const).map(([k, label, ph]) => {
        const v = (tr[k] ?? '').trim()
        const bad = v && !ID_RULES[k].test(k === 'metaPixel' ? v.replace(/\D/g, '') : v)
        return (
          <div key={k}>
            <label className="label">{label}</label>
            <input className={`input ${bad ? 'border-red-400' : ''}`} placeholder={ph} value={tr[k] ?? ''} onChange={(e) => setTr(k, e.target.value)} />
            {bad && <p className="mt-1 text-xs text-red-600">Format ID belum sesuai, contoh: {ph}</p>}
          </div>
        )
      })}
      <div className="space-y-2 rounded-lg border border-neutral-200 p-3">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={!!tr.consent} onChange={(e) => setContent({ ...content, tracking: { ...tr, consent: e.target.checked } })} />
          <span><b>Minta persetujuan cookie</b><span className="block text-xs text-neutral-500">Piksel & Analytics baru dimuat setelah pengunjung menekan "Setuju". Disarankan bila pengunjung Anda dari luar negeri (GDPR) atau untuk kepatuhan UU PDP.</span></span></label>
        {tr.consent && <>
          <input className="input" placeholder="Kami memakai cookie untuk mengukur iklan & meningkatkan layanan." value={tr.consentText ?? ''} onChange={(e) => setContent({ ...content, tracking: { ...tr, consentText: e.target.value } })} />
          <input className="input" placeholder="Link kebijakan privasi (opsional), mis. /privasi" value={tr.consentLink ?? ''} onChange={(e) => setContent({ ...content, tracking: { ...tr, consentLink: e.target.value } })} />
        </>}
      </div>
      <div className="rounded-lg bg-neutral-50 p-3 text-xs text-neutral-600">
        <b>Event yang dikirim otomatis</b> ke semua piksel di atas: kunjungan halaman, klik tombol, chat WhatsApp (Contact),
        isi formulir (Lead), tambah ke keranjang (AddToCart), mulai checkout (InitiateCheckout), dan pesanan terkirim
        (Purchase, dengan nilai rupiah). Di Google Tag Manager, event masuk ke dataLayer sebagai <code>lk_lead</code>,
        <code> lk_add_to_cart</code>, <code>lk_purchase</code>, dst.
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

function DnsValue({ v }: { v: string }) {
  return (
    <button type="button" onClick={() => navigator.clipboard?.writeText(v).catch(() => {})} title="Salin"
      className="inline-flex max-w-full items-center gap-1 break-all rounded bg-white px-1.5 py-0.5 text-left font-mono text-[11px] ring-1 ring-amber-200">
      {v}<Copy className="h-3 w-3 shrink-0" />
    </button>
  )
}

function Toggle({ on, set, title, desc }: { on?: boolean; set: (v: boolean) => void; title: string; desc: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-neutral-900" checked={!!on} onChange={(e) => set(e.target.checked)} />
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-neutral-500">{desc}</span></span>
    </label>
  )
}

/** Widget konversi, keranjang, dan A/B test */
export function ConversionTab({ content, setContent, blocks }: { content: PageContent; setContent: (c: PageContent) => void; blocks: Block[] }) {
  const w = content.widgets ?? {}
  const setW = <K extends keyof Widgets>(k: K, patch: Partial<NonNullable<Widgets[K]>>) =>
    setContent({ ...content, widgets: { ...w, [k]: { ...(w[k] ?? {}), ...patch } } })
  const cart = content.cart ?? {}
  const setCart = (patch: Partial<NonNullable<PageContent['cart']>>) => setContent({ ...content, cart: { ...cart, ...patch } })
  const ab = content.abtest ?? {}
  const setAb = (patch: Partial<NonNullable<PageContent['abtest']>>) => setContent({ ...content, abtest: { ...ab, ...patch } })
  const heroes = blocks.filter((b) => b.type === 'hero')
  const box = 'space-y-3 rounded-lg border border-neutral-200 p-3'
  return (
    <div className="space-y-4">
      <div className={box}>
        <Toggle on={w.wa?.enabled} set={(v) => setW('wa', { enabled: v })} title="Tombol WhatsApp melayang" desc="Selalu terlihat di pojok layar." />
        {w.wa?.enabled && <>
          {!content.seo.whatsapp && <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">Isi nomor WhatsApp di tab Atur.</p>}
          <div><label className="label">Teks tombol (opsional)</label><input className="input" value={w.wa.label ?? ''} placeholder="Chat kami" onChange={(e) => setW('wa', { label: e.target.value })} /></div>
          <div><label className="label">Pesan pembuka</label><input className="input" value={w.wa.text ?? ''} placeholder="Halo, saya mau tanya…" onChange={(e) => setW('wa', { text: e.target.value })} /></div>
          <div><label className="label">Posisi</label><Seg value={w.wa.position ?? 'right'} options={[['right', 'Kanan'], ['left', 'Kiri']]} onChange={(v) => setW('wa', { position: v })} /></div>
        </>}
      </div>
      <div className={box}>
        <Toggle on={w.stickyBar?.enabled} set={(v) => setW('stickyBar', { enabled: v, cta: w.stickyBar?.cta || 'Pesan sekarang', link: w.stickyBar?.link || 'wa' })} title="Bar tombol menempel di bawah" desc="Tombol aksi selalu terlihat saat pengunjung menggulir — efektif di HP." />
        {w.stickyBar?.enabled && <>
          <div><label className="label">Teks singkat (opsional)</label><input className="input" value={w.stickyBar.text ?? ''} placeholder="Promo berakhir Minggu ini" onChange={(e) => setW('stickyBar', { text: e.target.value })} /></div>
          <div><label className="label">Teks tombol</label><input className="input" value={w.stickyBar.cta ?? ''} onChange={(e) => setW('stickyBar', { cta: e.target.value })} /></div>
          <div><label className="label">Tujuan tombol</label><LinkInput value={w.stickyBar.link ?? 'wa'} onChange={(v) => setW('stickyBar', { link: v })} /></div>
          <div><label className="label">Tampil di</label><Seg value={w.stickyBar.show ?? 'mobile'} options={[['mobile', 'HP saja'], ['all', 'Semua']]} onChange={(v) => setW('stickyBar', { show: v })} /></div>
          <div><label className="label">Muncul setelah digulir</label><Seg value={w.stickyBar.after ?? '0'} options={[['0', 'Langsung'], ['300', '300px'], ['700', '700px']]} onChange={(v) => setW('stickyBar', { after: v })} /></div>
        </>}
      </div>
      <div className={box}>
        <Toggle on={w.popup?.enabled} set={(v) => setW('popup', { enabled: v, title: w.popup?.title || 'Diskon 10% untuk pesanan pertama', cta: w.popup?.cta || 'Ambil diskon', link: w.popup?.link || 'wa', trigger: w.popup?.trigger || 'delay', delay: w.popup?.delay || '8' })} title="Popup penawaran" desc="Tampil setelah beberapa detik, saat akan keluar, atau setelah digulir." />
        {w.popup?.enabled && <>
          <div><label className="label">Kapan muncul</label><Seg value={w.popup.trigger ?? 'delay'} options={[['delay', 'Waktu'], ['exit', 'Mau keluar'], ['scroll', 'Digulir']]} onChange={(v) => setW('popup', { trigger: v })} /></div>
          {(w.popup.trigger ?? 'delay') === 'delay' && <div><label className="label">Setelah (detik)</label><input type="number" min={1} className="input" value={w.popup.delay ?? '8'} onChange={(e) => setW('popup', { delay: e.target.value })} /></div>}
          {w.popup.trigger === 'scroll' && <div><label className="label">Setelah digulir (%)</label><input type="number" min={5} max={95} className="input" value={w.popup.scroll ?? '50'} onChange={(e) => setW('popup', { scroll: e.target.value })} /></div>}
          <div><label className="label">Judul</label><input className="input" value={w.popup.title ?? ''} onChange={(e) => setW('popup', { title: e.target.value })} /></div>
          <div><label className="label">Teks</label><textarea className="input" rows={2} value={w.popup.text ?? ''} onChange={(e) => setW('popup', { text: e.target.value })} /></div>
          <div><label className="label">Gambar (opsional)</label><ImageInput value={w.popup.image ?? ''} onChange={(v) => setW('popup', { image: v })} /></div>
          <div><label className="label">Teks tombol</label><input className="input" value={w.popup.cta ?? ''} onChange={(e) => setW('popup', { cta: e.target.value })} /></div>
          <div><label className="label">Tujuan tombol</label><LinkInput value={w.popup.link ?? 'wa'} onChange={(v) => setW('popup', { link: v })} /></div>
          <div><label className="label">Frekuensi</label><Seg value={w.popup.frequency ?? 'session'} options={[['session', 'Sekali/kunjungan'], ['day', 'Sekali/hari'], ['always', 'Selalu']]} onChange={(v) => setW('popup', { frequency: v })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Mulai</label><input type="datetime-local" className="input px-2 text-xs" value={w.popup.start ?? ''} onChange={(e) => setW('popup', { start: e.target.value })} /></div>
            <div><label className="label">Sampai</label><input type="datetime-local" className="input px-2 text-xs" value={w.popup.end ?? ''} onChange={(e) => setW('popup', { end: e.target.value })} /></div>
          </div>
          <p className="text-xs text-neutral-500">Popup hanya tampil di halaman terbit, tidak di editor.</p>
        </>}
      </div>
      <div className={box}>
        <Toggle on={cart.enabled} set={(v) => setCart({ enabled: v })} title="Keranjang & pemesanan" desc="Tombol di Katalog Produk menjadi 'Tambah ke keranjang'. Pesanan tercatat di Leads lalu lanjut ke WhatsApp." />
        {cart.enabled && <>
          <div><label className="label">Metode pembayaran (pisahkan koma)</label><input className="input" value={cart.methods ?? ''} placeholder="Transfer bank, QRIS, COD" onChange={(e) => setCart({ methods: e.target.value })} /></div>
          <div><label className="label">Ongkos kirim</label><Seg value={cart.shipping ?? 'wa'} options={[['wa', 'Via WA'], ['flat', 'Tarif tetap'], ['free', 'Gratis'], ['none', 'Tanpa kirim']]} onChange={(v) => setCart({ shipping: v })} /></div>
          {cart.shipping === 'flat' && (
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">Tarif (Rp)</label><input type="number" className="input" value={cart.flatFee ?? ''} placeholder="15000" onChange={(e) => setCart({ flatFee: e.target.value })} /></div>
              <div><label className="label">Gratis min. (Rp)</label><input type="number" className="input" value={cart.minFree ?? ''} placeholder="200000" onChange={(e) => setCart({ minFree: e.target.value })} /></div>
            </div>
          )}
          <div><label className="label">Kode kupon (opsional)</label><textarea className="input font-mono text-xs" rows={3} value={cart.coupons ?? ''} placeholder={'HEMAT10 | 10%\nRAMADHAN | Rp25.000 | min 200000'} onChange={(e) => setCart({ coupons: e.target.value })} />
            <p className="mt-1 text-xs text-neutral-500">Satu kupon per baris: kode | potongan (% atau Rp) | min belanja (opsional). Kupon dipakai untuk promo yang dibagikan terbuka; potongan tercatat di pesanan.</p></div>
          <div><label className="label">Minta alamat</label><Seg value={cart.askAddress ?? 'yes'} options={[['yes', 'Ya'], ['no', 'Tidak']]} onChange={(v) => setCart({ askAddress: v })} /></div>
          <div><label className="label">Catatan di keranjang (opsional)</label><input className="input" value={cart.note ?? ''} placeholder="Pesanan diproses H+1 setelah pembayaran." onChange={(e) => setCart({ note: e.target.value })} /></div>
          <p className="text-xs text-neutral-500">Pembayaran online otomatis (QRIS/VA) dapat diaktifkan admin bila payment gateway sudah tersambung.</p>
        </>}
      </div>
      <div className={box}>
        <Toggle on={ab.enabled} set={(v) => setAb({ enabled: v, blockId: ab.blockId || heroes[0]?.id })} title="A/B test judul hero" desc="Separuh pengunjung melihat versi B. Hasilnya tampil di Analitik." />
        {ab.enabled && (heroes.length === 0 ? <p className="text-xs text-amber-700">Tambahkan blok Hero dulu.</p> : <>
          {heroes.length > 1 && (
            <div><label className="label">Hero yang diuji</label>
              <select className="input" value={ab.blockId} onChange={(e) => setAb({ blockId: e.target.value })}>
                {heroes.map((h, i) => <option key={h.id} value={h.id}>{BLOCKS.hero.name} {i + 1}: {String(h.props.title).slice(0, 30)}</option>)}
              </select>
            </div>
          )}
          <p className="rounded bg-neutral-50 p-2 text-xs text-neutral-600"><b>Versi A</b> (sekarang): {String(heroes.find((h) => h.id === ab.blockId)?.props.title ?? '').slice(0, 80)}</p>
          <div><label className="label">Judul versi B</label><textarea className="input" rows={2} value={ab.title ?? ''} onChange={(e) => setAb({ title: e.target.value })} /></div>
          <div><label className="label">Subjudul versi B (opsional)</label><textarea className="input" rows={2} value={ab.subtitle ?? ''} onChange={(e) => setAb({ subtitle: e.target.value })} /></div>
          <div><label className="label">Tombol versi B (opsional)</label><input className="input" value={ab.cta ?? ''} onChange={(e) => setAb({ cta: e.target.value })} /></div>
        </>)}
      </div>
    </div>
  )
}
