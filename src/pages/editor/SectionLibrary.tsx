import { useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardPaste, Search, Trash2, X } from 'lucide-react'
import { api } from '../../lib/api'
import Renderer from '../../blocks/Renderer'
import { BLOCKS, makeBlock } from '../../blocks/schema'
import { SECTION_PRESETS } from '../../blocks/sections'
import type { Block, BlockType, GlobalSection, PageContent, UserSection } from '../../types'
import { Globe2 } from 'lucide-react'

const CATEGORIES: { name: string; types: BlockType[] }[] = [
  { name: 'Struktur', types: ['navbar', 'hero', 'footer'] },
  { name: 'Konten', types: ['text', 'features', 'steps', 'tabs', 'about', 'stats', 'team', 'gallery', 'slider', 'video', 'schedule'] },
  { name: 'Jualan', types: ['products', 'collection', 'pricing', 'compare', 'calculator', 'countdown', 'cta'] },
  { name: 'Kepercayaan', types: ['logos', 'testimonials', 'beforeafter', 'faq'] },
  { name: 'Kontak', types: ['form', 'quiz', 'contact', 'locations', 'share'] },
  { name: 'Undangan & acara', types: ['cover', 'music', 'eventinfo', 'gift', 'wishes'] },
  { name: 'Lanjutan', types: ['table', 'downloads', 'embed', 'spacer'] },
]
const CLIP_KEY = 'lk-block-clipboard'

export function copyBlockToClipboard(b: Block) {
  try { localStorage.setItem(CLIP_KEY, JSON.stringify({ ...b, globalId: undefined })) } catch { /* abaikan */ }
}
export function readClipboard(): Block | null {
  try { const raw = localStorage.getItem(CLIP_KEY); return raw ? (JSON.parse(raw) as Block) : null } catch { return null }
}

/** Pratinjau blok sungguhan, diperkecil (dirender hanya saat terlihat) */
export function BlockThumb({ block, theme, width = 1280, height = 150 }: { block: Block; theme: PageContent['theme']; width?: number; height?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [box, setBox] = useState(0)
  useEffect(() => {
    const el = ref.current; if (!el) return
    setBox(el.clientWidth)
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect() } }, { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const scale = box ? box / width : 0.2
  const content = useMemo<PageContent>(() => ({ theme: { ...theme, anim: 'none' }, seo: { title: '', description: '', whatsapp: '' }, blocks: [block] }), [block, theme])
  return (
    <div ref={ref} className="pointer-events-none relative w-full overflow-hidden bg-white" style={{ height }} aria-hidden>
      {visible && box > 0 && (
        <div style={{ width, zoom: scale }} inert>
          <Renderer content={content} preview widgets={false} />
        </div>
      )}
    </div>
  )
}

export default function SectionLibrary({ theme, globals, onAdd, onAddGlobal, onClose }: {
  theme: PageContent['theme']
  globals: GlobalSection[]
  onAdd: (b: Block) => void
  onAddGlobal: (g: GlobalSection) => void
  onClose: () => void
}) {
  const [tab, setTab] = useState<'designs' | 'blocks' | 'mine' | 'globals'>('designs')
  const [mine, setMine] = useState<UserSection[] | null>(null)
  const [mineErr, setMineErr] = useState('')
  useEffect(() => { api.listMySections().then(setMine).catch((e) => { setMine([]); setMineErr((e as Error).message) }) }, [])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<BlockType | 'all'>('all')
  const clip = useMemo(readClipboard, [])
  const ql = q.toLowerCase()
  const presets = useMemo(() => SECTION_PRESETS.map((p) => ({ ...p, block: p.make() })), [])
  const shown = presets.filter((p) => (cat === 'all' || p.type === cat) && (!ql || `${p.name} ${BLOCKS[p.type].name}`.toLowerCase().includes(ql)))
  const presetTypes = [...new Set(SECTION_PRESETS.map((p) => p.type))]

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-neutral-900/50 sm:items-center sm:p-4" onClick={onClose}>
      <div className="flex h-[88vh] w-full max-w-5xl flex-col rounded-t-2xl bg-white sm:h-[82vh] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 p-3">
          <div className="flex rounded-lg bg-neutral-100 p-0.5 text-sm font-semibold">
            {([['designs', 'Desain siap pakai'], ['blocks', 'Blok kosong'], ['mine', `Bagian saya${mine ? ` (${mine.length})` : ''}`], ['globals', `Bagian global (${globals.length})`]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 ${tab === k ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>{l}</button>
            ))}
          </div>
          <div className="relative min-w-[10rem] flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <input autoFocus className="input py-2 pl-8 text-sm" placeholder="Cari… (mis. harga, testimoni, form)" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {clip && BLOCKS[clip.type] && (
            <button onClick={() => onAdd({ ...makeBlock(clip.type, clip.props), style: clip.style })} className="btn-outline py-2 text-sm" title="Tempel blok yang disalin (bisa dari halaman lain)">
              <ClipboardPaste className="h-4 w-4" />Tempel: {BLOCKS[clip.type].name}
            </button>
          )}
          <button onClick={onClose} className="btn-ghost px-2" aria-label="Tutup"><X className="h-5 w-5" /></button>
        </div>

        {tab === 'designs' && (
          <div className="flex min-h-0 flex-1">
            <nav className="hidden w-44 shrink-0 overflow-y-auto border-r border-neutral-100 p-2 sm:block">
              {(['all', ...presetTypes] as const).map((t) => (
                <button key={t} onClick={() => setCat(t)} className={`block w-full rounded-md px-2.5 py-1.5 text-left text-sm ${cat === t ? 'bg-neutral-900 font-semibold text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
                  {t === 'all' ? 'Semua' : BLOCKS[t].name}
                </button>
              ))}
            </nav>
            <div className="grid flex-1 content-start gap-3 overflow-y-auto p-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex gap-1.5 overflow-x-auto sm:hidden">
                {(['all', ...presetTypes] as const).map((t) => (
                  <button key={t} onClick={() => setCat(t)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${cat === t ? 'bg-neutral-900 text-white' : 'bg-neutral-100'}`}>{t === 'all' ? 'Semua' : BLOCKS[t].name}</button>
                ))}
              </div>
              {shown.map((p) => (
                <button key={p.id} onClick={() => onAdd(p.make())} className="group overflow-hidden rounded-xl border border-neutral-200 text-left transition hover:border-neutral-900 hover:shadow-lg">
                  <BlockThumb block={p.block} theme={theme} />
                  <div className="border-t border-neutral-100 px-3 py-2">
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-[11px] text-neutral-500">{BLOCKS[p.type].name}</div>
                  </div>
                </button>
              ))}
              {shown.length === 0 && <p className="col-span-full p-8 text-center text-sm text-neutral-500">Tidak ditemukan. Coba tab <b>Blok kosong</b>.</p>}
            </div>
          </div>
        )}

        {tab === 'blocks' && (
          <div className="flex-1 overflow-y-auto p-3">
            {CATEGORIES.map((c) => {
              const list = c.types.filter((t) => !ql || `${BLOCKS[t].name} ${BLOCKS[t].description}`.toLowerCase().includes(ql))
              if (!list.length) return null
              return (
                <div key={c.name} className="mb-4">
                  <div className="px-1 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">{c.name}</div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((t) => (
                      <button key={t} onClick={() => onAdd(makeBlock(t))} className="rounded-lg border border-neutral-200 px-3 py-2 text-left hover:border-neutral-900">
                        <div className="text-sm font-semibold">{BLOCKS[t].name}</div>
                        <div className="text-xs text-neutral-500">{BLOCKS[t].description}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {tab === 'mine' && (
          <div className="flex-1 overflow-y-auto p-3">
            {mineErr && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{mineErr}</p>}
            {mine === null ? <p className="p-6 text-center text-sm text-neutral-500">Memuat…</p> : mine.length === 0 ? (
              <p className="p-6 text-center text-sm text-neutral-500">Belum ada. Pilih sebuah bagian di editor yang sudah Anda desain, lalu klik <b>Simpan ke Bagian saya</b>. Bagian itu bisa dipakai lagi di halaman mana pun, dan tetap bisa diubah di tiap halaman.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {mine.filter((m) => !ql || `${m.name} ${BLOCKS[m.block.type]?.name ?? ''}`.toLowerCase().includes(ql)).filter((m) => BLOCKS[m.block.type]).map((m) => (
                  <div key={m.id} className="group relative overflow-hidden rounded-xl border border-neutral-200 hover:border-neutral-900">
                    <button onClick={() => onAdd({ ...makeBlock(m.block.type, m.block.props), style: m.block.style })} className="block w-full text-left">
                      <BlockThumb block={m.block} theme={theme} />
                      <div className="border-t border-neutral-100 px-3 py-2">
                        <div className="text-sm font-semibold">{m.name}</div>
                        <div className="text-[11px] text-neutral-500">{BLOCKS[m.block.type].name}</div>
                      </div>
                    </button>
                    <button title="Hapus dari Bagian saya" onClick={async () => { await api.deleteMySection(m.id); setMine((l) => (l ?? []).filter((x) => x.id !== m.id)) }}
                      className="absolute right-2 top-2 rounded-md bg-white/90 p-1.5 text-red-600 opacity-0 shadow group-hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'globals' && (
          <div className="flex-1 overflow-y-auto p-3">
            {globals.length === 0 ? (
              <p className="p-6 text-center text-sm text-neutral-500">Belum ada. Pilih sebuah blok lalu klik <b>Jadikan bagian global</b> agar bisa dipakai ulang di halaman lain (mis. navbar & footer).</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {globals.filter((g) => !ql || g.name.toLowerCase().includes(ql)).map((g) => (
                  <button key={g.id} onClick={() => onAddGlobal(g)} className="overflow-hidden rounded-xl border border-neutral-200 text-left hover:border-neutral-900">
                    <BlockThumb block={g.block} theme={theme} />
                    <div className="flex items-start gap-2 border-t border-neutral-100 px-3 py-2">
                      <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                      <div><div className="text-sm font-semibold">{g.name}</div><div className="text-[11px] text-neutral-500">{BLOCKS[g.block.type].name} · disinkronkan</div></div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
