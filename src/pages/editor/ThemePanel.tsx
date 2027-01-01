import { useEffect, useState, type ReactNode } from 'react'
import { Check, ChevronDown, RotateCcw, Copy, ClipboardPaste, Shuffle } from 'lucide-react'
import type { ButtonTheme, Theme, ThemeColors } from '../../types'
import { FONTS, THEME_PRESETS, basePalette, contrast, ensureFonts, fontStack, readableOn, resolvePalette } from '../../lib/theme'

const PRIMARIES = ['#0a0a0a', '#4f46e5', '#2563eb', '#0891b2', '#059669', '#65a30d', '#ca8a04', '#ea580c', '#e11d48', '#db2777', '#9333ea', '#7c2d12']

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, ReactNode][]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1 rounded-lg bg-neutral-100 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map(([v, l]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className={`flex items-center justify-center rounded-md px-1 py-1.5 text-xs font-semibold ${value === v ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-500 hover:text-neutral-800'}`}>{l}</button>
      ))}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-sm">
      <span>{label}</span>
      <button type="button" onClick={() => onChange(!checked)} className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-neutral-950' : 'bg-neutral-300'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </label>
  )
}

export function ColorInput({ value, onChange, placeholder, onReset }: { value: string; onChange: (v: string) => void; placeholder?: string; onReset?: () => void }) {
  const [txt, setTxt] = useState(value)
  useEffect(() => setTxt(value), [value])
  const shown = value || placeholder || '#000000'
  return (
    <div className="flex items-center gap-2">
      <label className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-neutral-300" style={{ background: shown }}>
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(shown) ? shown : '#000000'} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <input className="input py-1.5 font-mono text-xs uppercase" value={txt} placeholder={placeholder}
        onChange={(e) => { setTxt(e.target.value); if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value) }} />
      {onReset && value && <button type="button" onClick={onReset} className="btn-ghost shrink-0 p-1.5" title="Kembalikan otomatis"><RotateCcw className="h-3.5 w-3.5" /></button>}
    </div>
  )
}

function Section({ title, children, open: initial = false }: { title: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="border-b border-neutral-200 last:border-0">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-3 text-left text-sm font-bold">
        {title}<ChevronDown className={`h-4 w-4 text-neutral-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="space-y-4 pb-5">{children}</div>}
    </div>
  )
}

const Label = ({ children, hint }: { children: ReactNode; hint?: ReactNode }) => (
  <div className="mb-1.5 flex items-baseline justify-between"><span className="label mb-0">{children}</span>{hint && <span className="text-[11px] text-neutral-400">{hint}</span>}</div>
)

function ContrastBadge({ fg, bg }: { fg: string; bg: string }) {
  const r = contrast(fg, bg)
  const ok = r >= 4.5, mid = r >= 3
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${ok ? 'bg-emerald-100 text-emerald-700' : mid ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700'}`}>{r.toFixed(1)}:1 {ok ? 'AA' : mid ? 'besar saja' : 'rendah'}</span>
}

/** Dua warna paling menonjol (jenuh, tidak terlalu terang/gelap) dari gambar logo */
async function logoColors(src: string): Promise<[string, string]> {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(new Error('load')); img.src = src.replace(/#fp=.*$/, '') })
  const size = 64, cv = document.createElement('canvas')
  cv.width = size; cv.height = size
  const g = cv.getContext('2d')!
  g.drawImage(img, 0, 0, size, size)
  const d = g.getImageData(0, 0, size, size).data // melempar bila CORS menolak
  const bins = new Map<number, { n: number; r: number; g: number; b: number; sat: number }>()
  for (let i = 0; i < d.length; i += 4) {
    const [r, gg, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]]
    if (a < 128) continue
    const max = Math.max(r, gg, b), min = Math.min(r, gg, b), l = (max + min) / 510, sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255))
    if (sat < 0.25 || l < 0.12 || l > 0.9) continue
    const key = ((r >> 5) << 6) | ((gg >> 5) << 3) | (b >> 5)
    const x = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0, sat: 0 }
    x.n++; x.r += r; x.g += gg; x.b += b; x.sat += sat; bins.set(key, x)
  }
  const hex = (x: { n: number; r: number; g: number; b: number }) => '#' + [x.r, x.g, x.b].map((v) => Math.round(v / x.n).toString(16).padStart(2, '0')).join('')
  const ranked = [...bins.values()].filter((x) => x.n >= 6).sort((p, q) => q.n * (q.sat / q.n) - p.n * (p.sat / p.n))
  const first = ranked[0]
  if (!first) return ['', '']
  const far = ranked.find((x) => Math.abs(x.r / x.n - first.r / first.n) + Math.abs(x.g / x.n - first.g / first.n) + Math.abs(x.b / x.n - first.b / first.n) > 120)
  return [hex(first), far ? hex(far) : '']
}

export default function ThemePanel({ theme, onChange, flash, logo }: { theme: Theme; onChange: (t: Theme) => void; flash: (m: string) => void; logo?: string }) {
  const set = (patch: Partial<Theme>) => onChange({ ...theme, ...patch })
  const setColor = (k: keyof ThemeColors, v: string | undefined) => {
    const colors = { ...(theme.colors ?? {}) }
    if (v) colors[k] = v; else delete colors[k]
    set({ colors })
  }
  const setBtn = (patch: Partial<ButtonTheme>) => set({ button: { ...(theme.button ?? {}), ...patch } })
  const pal = resolvePalette(theme)
  const base = basePalette(theme.mode === 'dark')
  const btn = theme.button ?? {}
  useEffect(() => { ensureFonts(FONTS.map((f) => f.name)) }, []) // pratinjau nama font di daftar

  function shuffle() {
    const p = THEME_PRESETS[Math.floor(Math.random() * THEME_PRESETS.length)].theme
    const prim = PRIMARIES[Math.floor(Math.random() * PRIMARIES.length)]
    onChange({ ...p, primary: prim, colors: { ...(p.colors ?? {}), accent: undefined } })
  }
  async function copyTheme() {
    try { await navigator.clipboard.writeText(JSON.stringify(theme)); flash('Tema disalin — tempel di halaman lain') } catch { flash('Tidak bisa menyalin di browser ini') }
  }
  async function pasteTheme() {
    try {
      const t = JSON.parse(await navigator.clipboard.readText())
      if (!t || typeof t.primary !== 'string' || typeof t.font !== 'string') throw new Error()
      onChange(t); flash('Tema ditempel')
    } catch { flash('Clipboard tidak berisi tema Lamankit') }
  }

  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-1.5">
        <button type="button" onClick={shuffle} className="btn-outline px-2 py-1.5 text-xs"><Shuffle className="h-3.5 w-3.5" />Acak</button>
        <button type="button" onClick={copyTheme} className="btn-outline px-2 py-1.5 text-xs"><Copy className="h-3.5 w-3.5" />Salin</button>
        <button type="button" onClick={pasteTheme} className="btn-outline px-2 py-1.5 text-xs"><ClipboardPaste className="h-3.5 w-3.5" />Tempel</button>
      </div>

      <Section title="Preset tema" open>
        <div className="grid grid-cols-2 gap-2">
          {THEME_PRESETS.map((p) => {
            const pp = resolvePalette(p.theme)
            const active = theme.primary === p.theme.primary && theme.font === p.theme.font && theme.headingFont === p.theme.headingFont
            return (
              <button key={p.name} type="button" onClick={() => onChange(structuredClone(p.theme))}
                className={`overflow-hidden rounded-xl border text-left transition hover:shadow-sm ${active ? 'border-neutral-950 ring-2 ring-neutral-950/10' : 'border-neutral-200'}`}>
                <div className="flex h-14 items-end gap-1 p-2" style={{ background: pp.bg }}>
                  <span className="text-lg leading-none" style={{ fontFamily: fontStack(p.theme.headingFont), color: pp.text, fontWeight: Number(p.theme.headingWeight ?? 800) }}>Aa</span>
                  <span className="ml-auto h-4 w-4 rounded-full" style={{ background: p.theme.primary }} />
                  <span className="h-4 w-4 rounded-full" style={{ background: pp.accent || pp.surface, boxShadow: `inset 0 0 0 1px ${pp.border}` }} />
                </div>
                <div className="p-2"><div className="text-xs font-bold">{p.name}</div><div className="text-[10px] text-neutral-500">{p.desc}</div></div>
              </button>
            )
          })}
        </div>
      </Section>

      <Section title="Warna" open>
        <div><Label>Mode dasar</Label><Seg value={theme.mode} options={[['light', 'Terang'], ['dark', 'Gelap']]} onChange={(v) => set({ mode: v, colors: { accent: theme.colors?.accent } })} /></div>
        <div>
          <Label hint={<>teks tombol: <b>{readableOn(theme.primary) === '#ffffff' ? 'putih' : 'hitam'}</b></>}>Warna utama</Label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {PRIMARIES.map((c) => (
              <button key={c} type="button" onClick={() => set({ primary: c })} className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: c, boxShadow: theme.primary === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : 'inset 0 0 0 1px rgba(0,0,0,.08)' }}>
                {theme.primary === c && <Check className="h-3.5 w-3.5" style={{ color: readableOn(c) }} />}
              </button>
            ))}
          </div>
          <ColorInput value={theme.primary} onChange={(v) => set({ primary: v })} />
          {logo && <button type="button" className="mt-2 text-xs font-medium text-indigo-600 hover:underline" onClick={async () => {
            try {
              const [a, b] = await logoColors(logo)
              if (!a) { flash('Logo tidak punya warna yang menonjol (mungkin hitam-putih).'); return }
              onChange({ ...theme, primary: a, colors: { ...(theme.colors ?? {}), accent: b || undefined } })
              flash('Warna utama & aksen diambil dari logo')
            } catch { flash('Gagal membaca logo (server gambar menolak akses). Unggah logo ke Pustaka lalu coba lagi.') }
          }}>Ambil warna dari logo</button>}
        </div>
        <Toggle checked={!!theme.visitorDark} onChange={(v) => set({ visitorDark: v || undefined })} label="Tombol mode terang/gelap untuk pengunjung" />
        <div><Label hint="untuk gradien & sorotan">Warna aksen</Label><ColorInput value={theme.colors?.accent ?? ''} placeholder="otomatis" onChange={(v) => setColor('accent', v)} onReset={() => setColor('accent', undefined)} /></div>
        <div className="space-y-3 rounded-lg border border-neutral-200 p-3">
          <div className="text-xs font-bold text-neutral-600">Palet kustom</div>
          {([['bg', 'Latar halaman'], ['surface', 'Permukaan (kartu)'], ['text', 'Teks'], ['muted', 'Teks redup'], ['border', 'Garis']] as [keyof ThemeColors, string][]).map(([k, l]) => (
            <div key={k}>
              <Label hint={k === 'text' ? <ContrastBadge fg={pal.text} bg={pal.bg} /> : k === 'muted' ? <ContrastBadge fg={pal.muted} bg={pal.bg} /> : undefined}>{l}</Label>
              <ColorInput value={theme.colors?.[k] ?? ''} placeholder={base[k as keyof typeof base]} onChange={(v) => setColor(k, v)} onReset={() => setColor(k, undefined)} />
            </div>
          ))}
          <div className="flex items-center justify-between text-[11px] text-neutral-500">
            <span>Tombol utama vs latar</span><ContrastBadge fg={theme.primary} bg={pal.bg} />
          </div>
        </div>
      </Section>

      <Section title="Tipografi">
        <div>
          <Label>Font judul</Label>
          <select className="input" value={theme.headingFont || theme.font} onChange={(e) => set({ headingFont: e.target.value })} style={{ fontFamily: theme.headingFont || theme.font }}>
            {['sans', 'display', 'serif'].map((k) => (
              <optgroup key={k} label={{ sans: 'Sans-serif', display: 'Display', serif: 'Serif' }[k]}>
                {FONTS.filter((f) => f.kind === k).map((f) => <option key={f.name} value={f.name} style={{ fontFamily: f.name }}>{f.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <Label>Font isi</Label>
          <select className="input" value={theme.font} onChange={(e) => set({ font: e.target.value })} style={{ fontFamily: theme.font }}>
            {['sans', 'display', 'serif'].map((k) => (
              <optgroup key={k} label={{ sans: 'Sans-serif', display: 'Display', serif: 'Serif' }[k]}>
                {FONTS.filter((f) => f.kind === k).map((f) => <option key={f.name} value={f.name} style={{ fontFamily: f.name }}>{f.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="rounded-lg border border-neutral-200 p-3" style={{ background: pal.bg, color: pal.text }}>
          <div style={{ fontFamily: fontStack(theme.headingFont || theme.font), fontWeight: Number(theme.headingWeight ?? 800), letterSpacing: { tight: '-0.025em', normal: '0', wide: '0.02em' }[theme.headingTracking ?? 'tight'], textTransform: theme.headingCase === 'upper' ? 'uppercase' : 'none' }} className="text-xl leading-tight">Judul yang menjual</div>
          <div style={{ fontFamily: fontStack(theme.font), color: pal.muted }} className="mt-1 text-xs">Paragraf isi untuk menjelaskan penawaran Anda dengan jelas.</div>
        </div>
        <div><Label>Ukuran judul</Label><Seg value={theme.scale ?? 'md'} options={[['sm', 'Kecil'], ['md', 'Normal'], ['lg', 'Besar'], ['xl', 'Jumbo']]} onChange={(v) => set({ scale: v })} /></div>
        <div><Label>Ketebalan judul</Label><Seg value={theme.headingWeight ?? '800'} options={[['500', '500'], ['600', '600'], ['700', '700'], ['800', '800'], ['900', '900']]} onChange={(v) => set({ headingWeight: v })} /></div>
        <div><Label>Jarak huruf judul</Label><Seg value={theme.headingTracking ?? 'tight'} options={[['tight', 'Rapat'], ['normal', 'Normal'], ['wide', 'Lebar']]} onChange={(v) => set({ headingTracking: v })} /></div>
        <div><Label>Tinggi baris teks</Label><Seg value={theme.lineHeight ?? 'normal'} options={[['tight', 'Rapat'], ['normal', 'Normal'], ['relaxed', 'Lega']]} onChange={(v) => set({ lineHeight: v })} /></div>
        <Toggle checked={theme.headingCase === 'upper'} onChange={(v) => set({ headingCase: v ? 'upper' : 'normal' })} label="Judul huruf kapital" />
      </Section>

      <Section title="Tombol">
        <div className="flex justify-center rounded-lg border border-neutral-200 p-4" style={{ background: pal.bg }}>
          <span className={`inline-flex items-center font-semibold ${btn.uppercase ? 'uppercase tracking-wider' : ''} ${{ sm: 'px-4 py-2 text-xs', md: 'px-6 py-3 text-sm', lg: 'px-8 py-4 text-base' }[btn.size ?? 'md']}`}
            style={{
              borderRadius: { square: 0, rounded: 8, pill: 999 }[btn.shape ?? 'rounded'],
              background: btn.style === 'outline' ? 'transparent' : btn.style === 'soft' ? `color-mix(in srgb, ${theme.primary} 15%, transparent)` : btn.style === 'gradient' ? `linear-gradient(90deg, ${theme.primary}, ${pal.accent || theme.primary})` : theme.primary,
              color: btn.style === 'outline' || btn.style === 'soft' ? theme.primary : readableOn(theme.primary),
              border: btn.style === 'outline' ? `2px solid ${theme.primary}` : undefined,
              boxShadow: btn.shadow ? `0 10px 20px -8px ${theme.primary}88` : undefined,
            }}>Mulai sekarang</span>
        </div>
        <div><Label>Bentuk</Label><Seg value={btn.shape ?? 'rounded'} options={[['square', 'Kotak'], ['rounded', 'Membulat'], ['pill', 'Kapsul']]} onChange={(v) => setBtn({ shape: v })} /></div>
        <div><Label>Gaya</Label><Seg value={btn.style ?? 'solid'} options={[['solid', 'Penuh'], ['outline', 'Garis'], ['soft', 'Lembut'], ['gradient', 'Gradien']]} onChange={(v) => setBtn({ style: v })} /></div>
        <div><Label>Ukuran</Label><Seg value={btn.size ?? 'md'} options={[['sm', 'Kecil'], ['md', 'Sedang'], ['lg', 'Besar']]} onChange={(v) => setBtn({ size: v })} /></div>
        <Toggle checked={!!btn.shadow} onChange={(v) => setBtn({ shadow: v })} label="Bayangan berwarna" />
        <Toggle checked={!!btn.uppercase} onChange={(v) => setBtn({ uppercase: v })} label="Huruf kapital" />
      </Section>

      <Section title="Kartu & sudut">
        <div><Label>Sudut elemen</Label><Seg value={theme.radius} options={[['none', '0'], ['sm', 'S'], ['md', 'M'], ['lg', 'L'], ['xl', 'XL']]} onChange={(v) => set({ radius: v })} /></div>
        <div>
          <Label>Gaya kartu</Label>
          <div className="grid grid-cols-4 gap-1.5">
            {([['flat', 'Datar'], ['bordered', 'Garis'], ['shadow', 'Bayang'], ['glass', 'Kaca']] as const).map(([v, l]) => (
              <button key={v} type="button" onClick={() => set({ card: v })} className={`rounded-lg p-1.5 text-[10px] font-semibold ${(theme.card ?? 'bordered') === v ? 'bg-neutral-950 text-white' : 'bg-neutral-100 text-neutral-600'}`}>
                <span className={`mb-1 block h-6 rounded ${v === 'flat' ? 'bg-neutral-300' : v === 'bordered' ? 'border border-neutral-400 bg-white' : v === 'shadow' ? 'bg-white shadow-md' : 'border border-white/60 bg-white/50 backdrop-blur'}`} />{l}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Tata letak & efek">
        <div><Label>Lebar konten</Label><Seg value={theme.container ?? 'normal'} options={[['narrow', 'Sempit'], ['normal', 'Normal'], ['wide', 'Lebar'], ['full', 'Penuh']]} onChange={(v) => set({ container: v })} /></div>
        <div><Label>Jarak antar bagian</Label><Seg value={theme.spacing ?? 'normal'} options={[['compact', 'Rapat'], ['normal', 'Normal'], ['airy', 'Lega']]} onChange={(v) => set({ spacing: v })} /></div>
        <div><Label>Pola latar</Label><Seg value={theme.pattern ?? 'none'} options={[['none', 'Polos'], ['dots', 'Titik'], ['grid', 'Kisi'], ['glow', 'Cahaya']]} onChange={(v) => set({ pattern: v })} /></div>
        <div><Label hint="bisa ditimpa per bagian">Animasi default</Label><Seg value={theme.anim ?? 'none'} options={[['none', 'Tidak'], ['fade', 'Pudar'], ['up', 'Naik'], ['zoom', 'Zoom']]} onChange={(v) => set({ anim: v })} /></div>
      </Section>
    </div>
  )
}
