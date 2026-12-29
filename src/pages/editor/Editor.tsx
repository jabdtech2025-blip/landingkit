import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Lock, PlayCircle,
  ArrowDown, ArrowLeft, ArrowUp, BookmarkPlus, FlaskConical, QrCode, CalendarClock, ChevronDown, ClipboardCopy, Keyboard, Loader2, Tablet, Copy, ExternalLink, Eye, EyeOff, Globe2, GripVertical, History, Layers, Link2,
  Link2Off, MailPlus, MessageSquare, Monitor, Palette, Plug, Plus, Redo2, Rocket, Send, Settings, Smartphone, Trash2, Undo2, X, Zap,
} from 'lucide-react'
import { useGuide } from '../../components/GuideVideo'
import { EDITOR_TAB_GUIDE } from '../../lib/guides'
import Renderer, { ANCHORS, resolveBlocks } from '../../blocks/Renderer'
import FieldEditor, { FieldEnvContext, type FieldEnv } from '../../components/FieldEditor'
import ErrorBoundary from '../../components/ErrorBoundary'
import { BLOCKS, makeBlock } from '../../blocks/schema'
import { api } from '../../lib/api'
import { normalizeContent, sameContent } from '../../lib/content'
import { auditContent, type AuditIssue } from '../../lib/audit'
import { useMedia, useWidth } from '../../lib/useMedia'
import SectionLibrary, { copyBlockToClipboard, readClipboard } from './SectionLibrary'
import ShareTools from './ShareTools'
import { BlockComments, CommentsTab, openCountByBlock } from './Comments'
import PublishCheck from './PublishCheck'
import { applyBrandToContent, applyBrandToTheme, brandHasStyle, touchesBrandStyle } from '../../lib/brand'
import { usePlans } from '../../lib/plans'
import { useAuth } from '../../lib/auth'
import { inAppUrl, publicUrl } from '../../lib/urls'
import type { Block, BlockStyle, Collection, CollectionData, Entry, GlobalSection, Page, PageComment, PageContent, SiteInfo } from '../../types'
import GuestLinks from './GuestLinks'
import { ConversionTab, HistoryTab, IntegrationsTab, Locked, SettingsTab, StyleEditor } from './panels'
import ThemePanel from './ThemePanel'

type Tab = 'blocks' | 'theme' | 'conversion' | 'settings' | 'integrations' | 'comments' | 'history'
/** Lebar kanvas sungguhan per perangkat — kanvas diperkecil agar muat, bukan dipersempit */
const DEVICES = { desktop: 1280, tablet: 820, mobile: 390 } as const

/** Penanda singkat isi bagian di daftar blok (judul/merek/nama), agar bagian sejenis mudah dibedakan */
function blockLabel(b: Block | undefined): string {
  if (!b) return ''
  const p = b.props as Record<string, unknown>
  const raw = [p.title, p.brand, p.eyebrow, p.name, p.label].find((v) => typeof v === 'string' && v.trim()) as string | undefined
  if (!raw) return ''
  const t = raw.replace(/<[^>]+>/g, '').replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim()
  return t.length > 28 ? `${t.slice(0, 27)}…` : t
}

/** Riwayat undo/redo untuk konten editor */
function useHistory(initial: PageContent | null) {
  const [present, setPresent] = useState<PageContent | null>(initial)
  const cur = useRef<PageContent | null>(initial)
  const past = useRef<PageContent[]>([])
  const future = useRef<PageContent[]>([])
  const lastPush = useRef(0)
  const [, tick] = useState(0)
  const commit = (c: PageContent | null) => { cur.current = c; setPresent(c); tick((n) => n + 1) }

  const set = useCallback((next: PageContent, opts?: { merge?: boolean }) => {
    if (cur.current) {
      // ketikan beruntun (<700ms) digabung jadi satu langkah undo
      const merge = opts?.merge ?? Date.now() - lastPush.current < 700
      if (!merge || past.current.length === 0) past.current = [...past.current.slice(-80), cur.current]
      lastPush.current = Date.now()
    }
    future.current = []
    commit(next)
  }, [])
  const reset = useCallback((c: PageContent) => { past.current = []; future.current = []; commit(c) }, [])
  const undo = useCallback(() => {
    const prev = past.current.pop(); if (!prev || !cur.current) return
    future.current.push(cur.current); lastPush.current = 0; commit(prev)
  }, [])
  const redo = useCallback(() => {
    const next = future.current.pop(); if (!next || !cur.current) return
    past.current.push(cur.current); lastPush.current = 0; commit(next)
  }, [])
  // eslint-disable-next-line react-hooks/refs
  return { content: present, set, reset, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0 }
}

function setPath(props: Block['props'], path: string, value: string): Block['props'] {
  const [k, i, f] = path.split('.')
  if (i === undefined) return { ...props, [k]: value }
  const list = Array.isArray(props[k]) ? [...(props[k] as Record<string, string>[])] : []
  list[Number(i)] = { ...list[Number(i)], [f]: value }
  return { ...props, [k]: list }
}

export default function Editor() {
  const { id } = useParams()
  const nav = useNavigate()
  const { profile } = useAuth()
  const plan = usePlans().planFor(profile)
  const [page, setPage] = useState<Page | null>(null)
  const h = useHistory(null)
  const content = h.content
  const [title, setTitle] = useState('')
  const [globals, setGlobals] = useState<Record<string, GlobalSection>>({})
  const [collections, setCollections] = useState<Collection[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('blocks')
  const openGuide = useGuide()
  const [propTab, setPropTab] = useState<'content' | 'style'>('content')
  const [device, setDevice] = useState<keyof typeof DEVICES>('desktop')
  const [zoom, setZoom] = useState(0) // 0 = pas otomatis
  const isDesktop = useMedia('(min-width: 1024px)')
  const [canvasEl, setCanvasEl] = useState<HTMLElement | null>(null)
  const canvasW = useWidth(canvasEl)
  const selectFrom = useRef<'canvas' | 'other'>('other')
  const [checking, setChecking] = useState(false)
  const [issues, setIssues] = useState<AuditIssue[] | null>(null)
  const [tplName, setTplName] = useState('')
  const [styleClip, setStyleClip] = useState<BlockStyle | null>(null)
  const [help, setHelp] = useState(false)
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit')
  const [guestOpen, setGuestOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  /** posisi sisip dari tombol "+ Tambah bagian" di kanvas (null = otomatis sebelum footer) */
  const [insertAt, setInsertAt] = useState<number | null>(null)
  const [comments, setComments] = useState<PageComment[]>([])
  const pageId = page?.id
  const loadComments = useCallback(() => { if (pageId) api.listComments(pageId).then(setComments).catch(() => {}) }, [pageId])
  useEffect(() => { loadComments() }, [loadComments])
  const [drag, setDrag] = useState<{ from: number; at: number | null } | null>(null)
  const [status, setStatus] = useState<'saved' | 'dirty' | 'saving' | 'error'>('saved')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [menu, setMenu] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [scheduleAt, setScheduleAt] = useState('')
  const loaded = useRef(false)
  const globalTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const [allPages, setAllPages] = useState<Page[]>([])

  useEffect(() => {
    if (!id) return
    api.getPage(id).then((p) => {
      if (!p) { nav('/dashboard'); return }
      // data rusak/lama dinormalisasi agar editor tidak pernah layar putih
      const c = normalizeContent(p.content)
      setPage({ ...p, content: c }); h.reset(c); setTitle(p.title)
    })
    api.listGlobals().then((gs) => setGlobals(Object.fromEntries(gs.map((g) => [g.id, g]))))
    api.listPages().then(setAllPages).catch(() => {})
    api.listCollections().then(setCollections)
    api.listEntries().then(setEntries)
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // simpan draf otomatis 800ms setelah perubahan terakhir
  useEffect(() => {
    if (!page || !content) return
    if (!loaded.current) { loaded.current = true; return }
    setStatus('dirty')
    const t = setTimeout(async () => {
      setStatus('saving')
      try { setPage(await api.updatePage(page.id, { content, title })); setStatus('saved'); setError('') }
      catch (e) { setError((e as Error).message); setStatus('error') }
    }, 800)
    return () => clearTimeout(t)
  }, [content, title]) // eslint-disable-line react-hooks/exhaustive-deps

  // pintasan keyboard (diproses lewat ref agar selalu memakai state terbaru)
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // kanvas otomatis bergulir ke blok yang dipilih dari daftar / pintasan / blok baru
  useEffect(() => {
    if (!selected) return
    if (selectFrom.current === 'canvas') { selectFrom.current = 'other'; return }
    const t = setTimeout(() => canvasEl?.querySelector(`[data-block-id="${selected}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    return () => clearTimeout(t)
  }, [selected, canvasEl])

  const collectionData = useMemo<Record<string, CollectionData>>(() => Object.fromEntries(collections.map((c) => [c.id, {
    collection: c, entries: entries.filter((e) => e.collection_id === c.id && e.status === 'published').sort((a, b) => a.sort - b.sort),
  }])), [collections, entries])
  const globalBlocks = useMemo(() => Object.fromEntries(Object.entries(globals).map(([k, g]) => [k, g.block])), [globals])

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2400) }

  if (!page || !content) return <div className="flex min-h-screen items-center justify-center text-neutral-400">Memuat editor…</div>

  const blocks = content.blocks
  const resolved = resolveBlocks(blocks, globalBlocks)
  const selIdx = blocks.findIndex((b) => b.id === selected)
  const sel = selIdx >= 0 ? resolved[selIdx] : null
  const setBlocks = (b: Block[], typing = false) => h.set({ ...content, blocks: b }, typing ? undefined : { merge: false })

  /** Ubah isi/gaya blok — otomatis ke bagian global bila blok terhubung */
  /** Bagian yang dikunci pemilik (paket agensi) tidak bisa diubah anggota tim — juga dicegah di database */
  const lockedForMe = (blockId: string) => {
    const b = blocks.find((x) => x.id === blockId)
    if (!b?.locked || !profile || profile.id === page?.owner_id) return false
    flash('Bagian ini dikunci pemilik halaman dan tidak bisa diubah.')
    return true
  }
  const updateBlock = (blockId: string, fn: (b: Block) => Block, typing = true) => {
    const local = blocks.find((b) => b.id === blockId); if (!local) return
    if (lockedForMe(blockId)) return
    if (local.globalId && globals[local.globalId]) {
      const gid = local.globalId
      const g = globals[gid]
      const next = { ...g, block: fn(g.block) }
      setGlobals((all) => ({ ...all, [gid]: next }))
      clearTimeout(globalTimers.current[gid])
      setStatus('saving')
      globalTimers.current[gid] = setTimeout(() => api.updateGlobal(gid, { block: next.block }).then(() => setStatus('saved')), 700)
      return
    }
    setBlocks(blocks.map((b) => (b.id === blockId ? fn(b) : b)), typing)
  }
  const onInlineEdit = (blockId: string, path: string, value: string, typing?: boolean) => updateBlock(blockId, (b) => ({ ...b, props: setPath(b.props, path, value) }), !!typing)

  const moveTo = (from: number, to: number) => {
    if (from === to || to < 0 || to >= blocks.length) return
    const n = [...blocks]; const [x] = n.splice(from, 1); n.splice(to, 0, x); setBlocks(n)
  }
  /** Pindahkan ke posisi sisip (0..n) — dipakai seret & lepas */
  const moveInsert = (from: number, at: number) => moveTo(from, at > from ? at - 1 : at)
  const select = (bid: string | null, fromCanvas = false) => { selectFrom.current = fromCanvas ? 'canvas' : 'other'; setSelected(bid) }
  const remove = (bid: string) => { if (lockedForMe(bid)) return; setBlocks(blocks.filter((b) => b.id !== bid)); if (selected === bid) setSelected(null); flash('Blok dihapus — tekan Urungkan untuk mengembalikan') }
  const toggleHide = (bid: string) => { if (lockedForMe(bid)) return; setBlocks(blocks.map((b) => (b.id === bid ? { ...b, hidden: !b.hidden } : b))) }
  const duplicate = (i: number) => {
    const src = resolved[i]
    const c = { ...makeBlock(src.type, src.props), style: structuredClone(src.style) }
    const n = [...blocks]; n.splice(i + 1, 0, c); setBlocks(n); select(c.id)
  }
  const insert = (b: Block, at: number | null = insertAt) => {
    const footerIdx = blocks.findIndex((x) => x.type === 'footer')
    const n = [...blocks]
    if (b.type === 'navbar') n.unshift(b)
    else if (b.type === 'footer') n.push(b)
    else if (at != null && at >= 0) {
      // jangan sisipkan sebelum navigasi atau setelah footer
      const navEnd = n[0]?.type === 'navbar' ? 1 : 0
      n.splice(Math.min(Math.max(at, navEnd), footerIdx >= 0 ? footerIdx : n.length), 0, b)
    }
    else if (footerIdx >= 0) n.splice(footerIdx, 0, b); else n.push(b)
    setBlocks(n); select(b.id); setAdding(false); setInsertAt(null)
  }
  const insertGlobal = (g: GlobalSection) => insert({ ...makeBlock(g.block.type, g.block.props), style: g.block.style, globalId: g.id })

  async function makeGlobal(b: Block) {
    const name = `${BLOCKS[b.type].name} — ${title}`
    const g = await api.createGlobal(name, b)
    setGlobals((all) => ({ ...all, [g.id]: g }))
    setBlocks(blocks.map((x) => (x.id === b.id ? { ...x, globalId: g.id } : x)))
    flash('Dijadikan bagian global — bisa dipakai di halaman lain')
  }
  function detachGlobal(b: Block) {
    const r = resolved.find((x) => x.id === b.id)!
    setBlocks(blocks.map((x) => (x.id === b.id ? { ...x, props: structuredClone(r.props), style: structuredClone(r.style), globalId: undefined } : x)))
    flash('Dilepas dari bagian global — sekarang hanya untuk halaman ini')
  }

  const run = async (fn: () => Promise<Page>, msg: string) => {
    setStatus('saving'); setMenu(false)
    try {
      await api.updatePage(page.id, { content, title }) // pastikan draf terbaru tersimpan
      setPage(await fn()); setStatus('saved'); setError(''); flash(msg)
    } catch (e) { setError((e as Error).message); setStatus('error') }
  }
  const isOwner = !!profile && profile.id === page.owner_id
  /** Ajukan ke pemilik (anggota tim saat pemilik mewajibkan review) */
  const askReview = async () => {
    const note = window.prompt('Halaman ini perlu persetujuan pemilik sebelum terbit.\nTulis catatan singkat untuk pemilik (opsional):', '')
    if (note === null) return
    try {
      await api.updatePage(page.id, { content, title })
      await api.requestReview(page.id, note)
      setPage({ ...page, content, title, review_requested_at: new Date().toISOString(), review_requested_by: profile?.id ?? null })
      setStatus('saved'); setError(''); loadComments(); flash('Diajukan ke pemilik untuk diterbitkan')
    } catch (e) { setError((e as Error).message); setStatus('error') }
  }
  const doPublish = async () => {
    setIssues(null); setMenu(false); setStatus('saving')
    try {
      await api.updatePage(page.id, { content, title })
      setPage(await api.publishPage(page.id)); setStatus('saved'); setError(''); loadComments(); flash('Perubahan diterbitkan 🎉')
    } catch (e) {
      const m = (e as Error).message
      if (/persetujuan pemilik/i.test(m)) { setStatus('saved'); await askReview(); return }
      setError(m); setStatus('error')
    }
  }
  const returnToEditor = async () => {
    const note = window.prompt('Catatan untuk anggota tim (apa yang perlu diperbaiki):', '')
    if (note === null) return
    try { await api.returnReview(page.id, note); setPage({ ...page, review_requested_at: null, review_requested_by: null }); loadComments(); flash('Ajuan dikembalikan dengan catatan') }
    catch (e) { setError((e as Error).message); setStatus('error') }
  }
  const openCounts = openCountByBlock(comments)
  // situs multi-halaman: menu otomatis di kanvas menampilkan semua subhalaman (termasuk draf)
  const rootPage = page.parent_id ? allPages.find((x) => x.id === page.parent_id) : page
  const siteInfo: SiteInfo | undefined = rootPage ? {
    root_slug: rootPage.slug, root_title: rootPage.title,
    pages: allPages.filter((x) => x.parent_id === rootPage.id).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.created_at.localeCompare(b.created_at))
      .map((x) => ({ title: x.id === page.id ? title : x.title, path: x.sub_path ?? '' })),
  } : undefined
  const reviewLink = `${inAppUrl(page.slug)}?pratinjau=${page.preview_token}&review=1`
  /** Periksa halaman dulu; terbit langsung bila tidak ada catatan */
  const publish = async () => {
    setChecking(true)
    try {
      const found = await auditContent(content)
      if (found.length === 0) doPublish(); else setIssues(found)
    } catch { doPublish() } finally { setChecking(false) }
  }
  const fixIssue = (i: AuditIssue) => {
    setIssues(null)
    if (i.blockId) { setTab('blocks'); setPropTab('content'); select(i.blockId); if (!isDesktop) setMobileView('edit') }
    else if (i.tab) { setTab(i.tab); setSelected(null); if (!isDesktop) setMobileView('edit') }
  }
  async function saveAsTemplate() {
    const name = tplName.trim() || title
    try { await api.saveMyTemplate(name, content!); setTplName(''); setMenu(false); flash('Disimpan ke "Template saya" — pakai saat membuat halaman baru') }
    catch (e) { flash((e as Error).message) }
  }
  const unpublish = () => run(() => api.unpublishPage(page.id), 'Halaman kembali menjadi draf')
  const schedule = (at: string | null) => run(() => api.schedulePage(page.id, at), at ? 'Terbit terjadwal disimpan' : 'Jadwal dibatalkan')
  const previewLink = `${inAppUrl(page.slug)}?pratinjau=${page.preview_token}`

  keyRef.current = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    const el = document.activeElement as HTMLElement | null
    if (el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable)) return // biarkan kolom teks bekerja normal
    const mod = e.ctrlKey || e.metaKey
    if (mod && (k === 'z' || k === 'y')) { e.preventDefault(); if (k === 'y' || e.shiftKey) h.redo(); else h.undo(); return }
    if (mod && k === 's') {
      e.preventDefault()
      if (!page || !content) return
      setStatus('saving')
      api.updatePage(page.id, { content, title }).then((pg) => { setPage(pg); setStatus('saved'); flash('Draf tersimpan') }, (err) => { setError((err as Error).message); setStatus('error') })
      return
    }
    if (mod && k === 'v') {
      const clip = readClipboard(); if (!clip) return
      e.preventDefault()
      const at = selected ? blocks.findIndex((b) => b.id === selected) + 1 : null
      insert({ ...makeBlock(clip.type, structuredClone(clip.props)), style: structuredClone(clip.style) }, at)
      flash('Blok ditempel')
      return
    }
    if (e.key === '?') { e.preventDefault(); setHelp(true); return }
    if (!selected) return
    const i = blocks.findIndex((b) => b.id === selected)
    if (i < 0) return
    if (mod && k === 'd') { e.preventDefault(); duplicate(i) }
    else if (k === 'delete' || k === 'backspace') { e.preventDefault(); remove(selected) }
    else if (k === 'escape') setSelected(null)
    else if (mod && k === 'c') { copyBlockToClipboard(resolved[i]); flash('Blok disalin — tempel dengan Ctrl+V, juga di halaman lain') }
    else if (e.altKey && k === 'arrowup' && i > 0) { e.preventDefault(); moveTo(i, i - 1) }
    else if (e.altKey && k === 'arrowdown' && i < blocks.length - 1) { e.preventDefault(); moveTo(i, i + 1) }
    else if (!e.altKey && k === 'arrowup' && i > 0) { e.preventDefault(); select(blocks[i - 1].id) }
    else if (!e.altKey && k === 'arrowdown' && i < blocks.length - 1) { e.preventDefault(); select(blocks[i + 1].id) }
  }

  // dibandingkan tanpa terpengaruh urutan kunci (jsonb Postgres mengurutkan ulang kunci)
  const unpublished = page.published && !sameContent(content, page.published_content)
  const statusText = { saved: 'Draf tersimpan', dirty: 'Belum disimpan', saving: 'Menyimpan…', error: 'Gagal menyimpan' }[status]
  const TABS = [
    ['blocks', Layers, 'Blok'], ['theme', Palette, 'Tema'], ['conversion', Zap, 'Konversi'], ['settings', Settings, 'Atur'], ['integrations', Plug, 'Integrasi'], ['comments', MessageSquare, 'Komentar'], ['history', History, 'Riwayat'],
  ] as const
  const globalList = Object.values(globals)
  const anchors = resolved.map((b) => ({ id: b.style?.anchor || ANCHORS[b.type] || '', label: BLOCKS[b.type].name })).filter((a, i, arr) => a.id && arr.findIndex((x) => x.id === a.id) === i)
  const fieldEnv: FieldEnv = {
    anchors,
    ai: api.aiEnabled ? (label, current) => api.aiWrite({ kind: 'field', label, current, context: `${title}. ${content.seo.description}` }) : undefined,
  }
  const devW = DEVICES[device]
  const fit = zoom === 0 ? Math.min(1, Math.max(0.2, (canvasW - (isDesktop ? 48 : 24)) / devW)) : zoom / 100

  const leftPanel = (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-7 border-b border-neutral-200">
        {TABS.map(([k, Icon, l]) => {
          const n = k === 'comments' ? Object.values(openCounts).reduce((a, b) => a + b, 0) + comments.filter((c) => !c.block_id && c.kind === 'comment' && !c.resolved).length : 0
          return (
            <button key={k} onClick={() => setTab(k)} className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[9.5px] font-semibold ${tab === k ? 'border-b-2 border-neutral-900 text-neutral-900' : 'text-neutral-500'}`}>
              <Icon className="h-4 w-4" />{l}
              {n > 0 && <span className="absolute right-1 top-1 min-w-[16px] rounded-full bg-amber-500 px-1 text-[9px] leading-4 text-white">{n}</span>}
            </button>
          )
        })}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'blocks' && (
          <div className="space-y-1.5">
            <p className="mb-2 text-xs text-neutral-500">Seret untuk mengurutkan. Klik teks di pratinjau untuk mengetik — <b>Enter</b> selesai, <b>Shift+Enter</b> baris baru.</p>
            <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (drag && drag.at !== null) moveInsert(drag.from, drag.at); setDrag(null) }}>
              {resolved.map((b, i) => (
                <div key={b.id} className="relative py-[3px]"
                  onDragOver={(e) => {
                    if (!drag) return
                    e.preventDefault()
                    const r = e.currentTarget.getBoundingClientRect()
                    const at = e.clientY < r.top + r.height / 2 ? i : i + 1
                    if (at !== drag.at) setDrag({ ...drag, at })
                  }}>
                  {drag && drag.at === i && drag.from !== i && drag.from !== i - 1 && <div className="pointer-events-none absolute -top-px left-0 right-0 h-0.5 rounded bg-indigo-500" />}
                  <div draggable
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', b.id); setDrag({ from: i, at: null }) }}
                    onDragEnd={() => setDrag(null)}
                    onClick={() => select(b.id)}
                    className={`group flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-2 text-sm ${drag?.from === i ? 'opacity-40' : ''} ${selected === b.id ? 'border-neutral-800 bg-neutral-100' : 'border-neutral-200 bg-white hover:border-neutral-300'}`}>
                    <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-neutral-300" />
                    {b.globalId && <Globe2 className="h-3.5 w-3.5 shrink-0 text-violet-600" />}
                    <span className={`flex-1 truncate font-medium ${b.hidden ? 'text-neutral-400 line-through' : ''}`}>
                      {b.globalId ? globals[b.globalId]?.name ?? BLOCKS[b.type].name : BLOCKS[b.type].name}
                      {!b.globalId && blockLabel(resolved[i]) && <span className="ml-1.5 font-normal text-neutral-400">· {blockLabel(resolved[i])}</span>}
                    </span>
                    <div className="flex opacity-60 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => moveTo(i, i - 1)} disabled={i === 0} className="rounded p-1 hover:bg-neutral-200 disabled:opacity-30 lg:hidden" title="Naikkan"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button onClick={() => moveTo(i, i + 1)} disabled={i === resolved.length - 1} className="rounded p-1 hover:bg-neutral-200 disabled:opacity-30 lg:hidden" title="Turunkan"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button onClick={() => toggleHide(b.id)} className="rounded p-1 hover:bg-neutral-200" title={b.hidden ? 'Tampilkan' : 'Sembunyikan'}>{b.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                      <button onClick={() => duplicate(i)} className="rounded p-1 hover:bg-neutral-200" title="Duplikat"><Copy className="h-3.5 w-3.5" /></button>
                      <button onClick={() => remove(b.id)} className="rounded p-1 text-red-500 hover:bg-red-50" title="Hapus"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
              {drag && drag.at === resolved.length && drag.from !== resolved.length - 1 && <div className="h-0.5 rounded bg-indigo-500" />}
            </div>
            <button onClick={() => setAdding(true)} className="btn-outline mt-3 w-full border-dashed"><Plus className="h-4 w-4" />Tambah bagian</button>
          </div>
        )}

        {tab === 'theme' && (
          <>
            {profile?.brand && Object.values(profile.brand).some(Boolean) ? (
              <button onClick={() => { h.set(applyBrandToContent(content, profile.brand!), { merge: false }); flash('Merek diterapkan: warna, font, logo, WhatsApp & kontak') }}
                className="mb-4 w-full rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-left text-xs text-indigo-900 hover:bg-indigo-100">
                <b className="block text-sm">Terapkan merek saya</b>Warna, font, logo, nomor WA & kontak dari pengaturan akun.
              </button>
            ) : (
              <Link to="/dashboard/akun" className="mb-4 block rounded-lg border border-dashed border-neutral-300 px-3 py-2 text-xs text-neutral-500 hover:border-neutral-500">Simpan identitas merek sekali di <b>Akun</b>, lalu terapkan ke semua halaman dengan satu klik.</Link>
            )}
            {brandHasStyle(profile?.brand) && (
              <label className={`mb-4 flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${content.theme.followBrand ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-neutral-200 text-neutral-600'}`}>
                <input type="checkbox" className="mt-0.5" checked={!!content.theme.followBrand}
                  onChange={(e) => {
                    const on = e.target.checked
                    h.set({ ...content, theme: on ? { ...applyBrandToTheme(content.theme, profile!.brand!), followBrand: true } : { ...content.theme, followBrand: false } })
                    flash(on ? 'Halaman ini mengikuti gaya merek — ikut berubah saat merek diubah di Akun' : 'Halaman ini tidak lagi mengikuti gaya merek')
                  }} />
                <span><b className="block text-sm">Ikuti gaya merek akun</b>Warna, font, sudut, dan tombol halaman ini ikut berubah otomatis setiap gaya merek diubah di Akun — juga di halaman yang sudah terbit.</span>
              </label>
            )}
            <ThemePanel theme={content.theme} flash={flash} logo={String(resolved.find((x) => x.type === 'navbar')?.props.logo ?? '') || profile?.brand?.logo || undefined} onChange={(t) => {
              // mengubah warna/font/tombol secara manual memutus ikatan dengan gaya merek
              if (content.theme.followBrand && touchesBrandStyle(content.theme, t)) {
                h.set({ ...content, theme: { ...t, followBrand: false } })
                flash('Gaya halaman ini diubah manual — tidak lagi mengikuti gaya merek')
              } else h.set({ ...content, theme: t })
            }} />
          </>
        )}
        {tab === 'conversion' && <ConversionTab content={content} setContent={(c) => h.set(c)} blocks={resolved} />}

        {tab === 'settings' && <SettingsTab page={page} setPage={setPage} title={title} setTitle={setTitle} content={content} setContent={(c) => h.set(c)} plan={plan} />}
        {tab === 'integrations' && <IntegrationsTab page={page} setPage={setPage} content={content} setContent={(c) => h.set(c)} plan={plan} />}
        {tab === 'comments' && (
          <CommentsTab pageId={page.id} blocks={resolved} comments={comments} meId={profile?.id} canModerate={isOwner}
            onChanged={loadComments} onJump={(bid) => { select(bid); setTab('blocks'); if (!isDesktop) setMobileView('edit') }} reviewLink={reviewLink} />
        )}
        {tab === 'history' && <HistoryTab page={page} title={title} content={content} plan={plan} onRestore={(v) => { h.set(v.content, { merge: false }); setTitle(v.title); flash('Versi dipulihkan ke draf — bisa diurungkan') }} />}
      </div>
    </div>
  )

  const localSel = selIdx >= 0 ? blocks[selIdx] : null
  /** Toolbar melayang di blok terpilih (dibalik zoom kanvas agar ukurannya tetap) */
  const canvasTools = (b: Block, i: number) => {
    const btn = 'rounded-md p-1.5 hover:bg-white/15 disabled:opacity-30'
    const local = blocks[i]
    return (
      <div style={{ zoom: 1 / fit }} className="flex items-center gap-0.5 rounded-lg bg-neutral-900/95 p-1 text-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <span className="flex max-w-[9rem] items-center gap-1 truncate px-2 text-xs font-semibold">{local?.locked && <Lock className="h-3 w-3 shrink-0" />}{BLOCKS[b.type].name}</span>
        <button type="button" className={btn} onClick={() => moveTo(i, i - 1)} disabled={i === 0} title="Naikkan (Alt+↑)"><ArrowUp className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => moveTo(i, i + 1)} disabled={i === blocks.length - 1} title="Turunkan (Alt+↓)"><ArrowDown className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => duplicate(i)} title="Gandakan (Ctrl+D)"><Copy className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => toggleHide(b.id)} title={local?.hidden ? 'Tampilkan' : 'Sembunyikan'}>{local?.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
        <button type="button" className={btn} onClick={() => { setPropTab('style'); setTab('blocks') }} title="Atur gaya bagian"><Palette className="h-4 w-4" /></button>
        <button type="button" className={`${btn} text-red-300`} onClick={() => remove(b.id)} title="Hapus (Delete)"><Trash2 className="h-4 w-4" /></button>
      </div>
    )
  }
  const canvasInserter = (at: number) => (
    <button type="button" style={{ zoom: 1 / fit }} onClick={(e) => { e.stopPropagation(); setInsertAt(at); setAdding(true) }}
      className="flex items-center gap-1 whitespace-nowrap rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-lg ring-2 ring-white hover:bg-indigo-700" title="Sisipkan bagian baru di sini">
      <Plus className="h-3.5 w-3.5" />Tambah bagian
    </button>
  )
  const propsPanel = sel && localSel ? (
    <div className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-bold">{BLOCKS[sel.type].name}</h3>
        <div className="flex">
          <button onClick={() => moveTo(selIdx, selIdx - 1)} disabled={selIdx === 0} className="btn-ghost p-1" title="Naikkan (Alt+↑)"><ArrowUp className="h-4 w-4" /></button>
          <button onClick={() => moveTo(selIdx, selIdx + 1)} disabled={selIdx === blocks.length - 1} className="btn-ghost p-1" title="Turunkan (Alt+↓)"><ArrowDown className="h-4 w-4" /></button>
          <button onClick={() => duplicate(selIdx)} className="btn-ghost p-1" title="Duplikat (Ctrl+D)"><Copy className="h-4 w-4" /></button>
          <button onClick={() => { copyBlockToClipboard(sel); flash('Blok disalin — tempel lewat Tambah bagian, juga di halaman lain') }} className="btn-ghost p-1" title="Salin ke halaman lain (Ctrl+C)"><ClipboardCopy className="h-4 w-4" /></button>
          <button onClick={() => remove(sel.id)} className="btn-ghost p-1 text-red-500" title="Hapus (Delete)"><Trash2 className="h-4 w-4" /></button>
          <button onClick={() => setSelected(null)} className="btn-ghost p-1" title="Tutup (Esc)"><X className="h-4 w-4" /></button>
        </div>
      </div>
      {localSel.globalId ? (
        <div className="mb-4 rounded-lg bg-violet-50 p-3 text-xs text-violet-900">
          <div className="flex items-center gap-1.5 font-semibold"><Globe2 className="h-3.5 w-3.5" />Bagian global: {globals[localSel.globalId]?.name}</div>
          <p className="mt-1">Perubahan langsung berlaku di semua halaman yang memakai bagian ini, termasuk halaman yang sudah live.</p>
          <button onClick={() => detachGlobal(localSel)} className="mt-2 inline-flex items-center gap-1 font-semibold underline"><Link2Off className="h-3.5 w-3.5" />Lepas, jadikan lokal</button>
        </div>
      ) : (
        <button onClick={() => makeGlobal(localSel)} className="btn-outline mb-2 w-full py-1.5 text-xs"><Link2 className="h-3.5 w-3.5" />Jadikan bagian global (tersinkron di semua halaman)</button>
      )}
      {isOwner && (plan.agency || localSel.locked) && (
        <label className="mb-2 flex items-start gap-2 rounded-lg border border-neutral-200 p-2 text-xs">
          <input type="checkbox" className="mt-0.5" checked={!!localSel.locked}
            onChange={(e) => { const v = e.target.checked; setBlocks(blocks.map((b) => (b.id === localSel.id ? { ...b, locked: v || undefined } : b))); flash(v ? 'Bagian dikunci — anggota tim tidak bisa mengubahnya' : 'Kunci bagian dibuka') }} />
          <span><b className="inline-flex items-center gap-1"><Lock className="h-3 w-3" />Kunci bagian</b><span className="block text-neutral-500">Anggota tim & klien tidak bisa mengubah, menyembunyikan, atau menghapus bagian ini.</span></span>
        </label>
      )}
      {!isOwner && localSel.locked && <p className="mb-2 flex items-center gap-1.5 rounded-lg bg-amber-50 p-2 text-xs text-amber-900"><Lock className="h-3.5 w-3.5" />Dikunci pemilik — hanya bisa dilihat.</p>}
      {!localSel.globalId && (() => {
        const bOf = blocks.find((x) => x.style?.abOf === localSel.id)
        const aBlock = localSel.style?.abOf ? blocks.find((x) => x.id === localSel.style!.abOf) : undefined
        if (aBlock) return (
          <div className="mb-2 rounded-lg border border-violet-200 bg-violet-50 p-2 text-xs text-violet-900">
            <b>Versi B (A/B test)</b> — separuh pengunjung melihat bagian ini sebagai ganti "{BLOCKS[aBlock.type].name}" di atasnya. Hasil di Analitik.
            <div className="mt-2 flex gap-2">
              <button className="btn-outline px-2 py-1 text-xs" onClick={() => { setBlocks(blocks.filter((x) => x.id !== aBlock.id).map((x) => (x.id === localSel.id ? { ...x, style: { ...x.style, abOf: undefined } } : x))); flash('Versi B dipakai untuk semua pengunjung') }}>Pakai versi B</button>
              <button className="btn-ghost px-2 py-1 text-xs text-red-600" onClick={() => { setBlocks(blocks.filter((x) => x.id !== localSel.id)); setSelected(aBlock.id); flash('Versi B dihapus — A/B test bagian ini selesai') }}>Hapus versi B</button>
            </div>
          </div>
        )
        if (bOf) return <p className="mb-2 rounded-lg border border-violet-200 bg-violet-50 p-2 text-xs text-violet-900"><b>Versi A (A/B test)</b> — versi B ada tepat di bawahnya. Pilih versi B untuk memakai atau menghapusnya.</p>
        if (localSel.type === 'navbar' || localSel.type === 'footer') return null
        return (
          <button onClick={() => {
            const i = blocks.findIndex((x) => x.id === localSel.id)
            const c = { ...makeBlock(localSel.type, structuredClone(localSel.props)), style: { ...structuredClone(localSel.style ?? {}), abOf: localSel.id, anchor: undefined } }
            const n = [...blocks]; n.splice(i + 1, 0, c); setBlocks(n); select(c.id)
            flash('Versi B dibuat — ubah judul, gambar, atau tombolnya. Separuh pengunjung akan melihat versi ini.')
          }} className="btn-outline mb-2 w-full py-1.5 text-xs"><FlaskConical className="h-3.5 w-3.5" />Buat versi B untuk A/B test</button>
        )
      })()}
      <button onClick={async () => {
        try { await api.saveMySection(`${BLOCKS[sel.type].name} — ${title}`.slice(0, 80), sel); flash('Disimpan ke "Bagian saya" — pakai lewat Tambah bagian di halaman mana pun') }
        catch (e) { flash((e as Error).message) }
      }} className="btn-outline mb-4 w-full py-1.5 text-xs"><BookmarkPlus className="h-3.5 w-3.5" />Simpan ke Bagian saya (salinan bebas diubah)</button>
      <BlockComments pageId={page.id} block={sel} comments={comments} meId={profile?.id} canModerate={isOwner} onChanged={loadComments} />
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-neutral-100 p-1">
        {([['content', 'Konten'], ['style', 'Gaya']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setPropTab(k)} className={`rounded-md py-1.5 text-sm font-semibold ${propTab === k ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500'}`}>{l}</button>
        ))}
      </div>
      {propTab === 'content' ? (
        <FieldEditor
          fields={BLOCKS[sel.type].fields}
          values={sel.props}
          collections={collections}
          onChange={(k, v) => updateBlock(sel.id, (b) => ({ ...b, props: { ...b.props, [k]: v } }), typeof v === 'string')}
        />
      ) : (
        <StyleEditor style={sel.style ?? {}} primary={content.theme.primary} clipboard={styleClip}
          onCopy={() => { setStyleClip(structuredClone(sel.style ?? {})); flash('Gaya disalin') }}
          onPaste={() => { if (styleClip) { updateBlock(sel.id, (b) => ({ ...b, style: structuredClone(styleClip) }), false); flash('Gaya ditempel') } }}
          onChange={(st: BlockStyle) => updateBlock(sel.id, (b) => ({ ...b, style: st }), false)} />
      )}
    </div>
  ) : (
    <div className="space-y-3 p-6 text-center text-sm text-neutral-500">
      <p>Klik sebuah blok di pratinjau atau di daftar untuk mengeditnya.</p>
      <p className="text-xs">Tip: klik langsung pada judul atau teks di pratinjau untuk mengetik. <kbd className="rounded bg-neutral-100 px-1">Enter</kbd> selesai, <kbd className="rounded bg-neutral-100 px-1">Shift+Enter</kbd> baris baru.</p>
    </div>
  )

  return (
    <div className="flex h-screen flex-col bg-neutral-100">
      <header className="flex items-center gap-2 border-b border-neutral-200 bg-white px-3 py-2">
        <Link to="/dashboard" className="btn-ghost px-2"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="min-w-0 flex-1">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full max-w-[14rem] rounded px-2 py-0.5 font-semibold outline-none hover:bg-neutral-100 focus:bg-neutral-100" />
          <div className="flex items-center gap-2 px-2 text-[11px]">
            <span className={`font-semibold ${!page.published ? 'text-neutral-500' : unpublished ? 'text-amber-600' : 'text-emerald-600'}`}>
              {!page.published ? '● Draf' : unpublished ? '● Live · ada perubahan belum terbit' : '● Live'}
            </span>
            <span className={`hidden md:inline ${status === 'error' ? 'text-red-600' : 'text-neutral-400'}`} title={error}>{statusText}</span>
            {page.scheduled_at && <span className="hidden items-center gap-1 text-neutral-900 md:inline-flex"><CalendarClock className="h-3 w-3" />Terjadwal {new Date(page.scheduled_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</span>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={h.undo} disabled={!h.canUndo} className="btn-ghost px-2" title="Urungkan (Ctrl+Z)"><Undo2 className="h-4 w-4" /></button>
          <button onClick={h.redo} disabled={!h.canRedo} className="btn-ghost px-2" title="Ulangi (Ctrl+Shift+Z)"><Redo2 className="h-4 w-4" /></button>
          <div className="hidden rounded-lg bg-neutral-100 p-0.5 lg:flex">
            {([['desktop', Monitor, 'Desktop'], ['tablet', Tablet, 'Tablet'], ['mobile', Smartphone, 'HP']] as const).map(([d, Icon, l]) => (
              <button key={d} onClick={() => setDevice(d)} className={`rounded-md p-1.5 ${device === d ? 'bg-white shadow-sm' : 'text-neutral-500'}`} title={l}><Icon className="h-4 w-4" /></button>
            ))}
          </div>
          <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="hidden rounded-lg border-0 bg-neutral-100 px-2 py-1.5 text-xs font-semibold outline-none xl:block" title="Zoom pratinjau">
            <option value={0}>Pas ({Math.round(fit * 100)}%)</option>
            {[50, 67, 75, 90, 100].map((z) => <option key={z} value={z}>{z}%</option>)}
          </select>
          <button onClick={() => openGuide(EDITOR_TAB_GUIDE[tab] ?? 2)} className="btn-ghost px-2" title="Video panduan untuk bagian ini" aria-label="Video panduan"><PlayCircle className="h-4 w-4" /></button>
          <div className="relative hidden lg:block">
            <button onClick={() => setHelp(!help)} className="btn-ghost px-2" title="Pintasan keyboard"><Keyboard className="h-4 w-4" /></button>
            {help && (
              <div className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-neutral-200 bg-white p-3 text-xs shadow-xl" onClick={() => setHelp(false)}>
                <div className="mb-2 font-bold">Pintasan keyboard</div>
                {[['Ctrl+Z / Ctrl+Shift+Z', 'Urungkan / ulangi'], ['Ctrl+D', 'Duplikat blok'], ['Delete', 'Hapus blok'], ['↑ / ↓', 'Pilih blok sebelum/berikut'], ['Alt+↑ / Alt+↓', 'Pindahkan blok'], ['Ctrl+C / Ctrl+V', 'Salin / tempel blok (antarhalaman)'], ['Ctrl+S', 'Simpan draf sekarang'], ['?', 'Buka daftar ini'], ['Esc', 'Batal pilih'], ['Enter', 'Selesai mengetik'], ['Shift+Enter', 'Baris baru']].map(([k, d]) => (
                  <div key={k} className="flex justify-between gap-2 py-1"><kbd className="rounded bg-neutral-100 px-1.5 font-mono">{k}</kbd><span className="text-neutral-500">{d}</span></div>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => setMobileView(mobileView === 'edit' ? 'preview' : 'edit')} className="btn-outline px-3 lg:hidden">
            {mobileView === 'edit' ? <Eye className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
          </button>
          <a href={previewLink} target="_blank" rel="noreferrer" className="btn-ghost hidden px-2 sm:inline-flex" title="Pratinjau draf (tautan rahasia)"><ExternalLink className="h-4 w-4" /></a>
          <div className="relative flex">
            <button onClick={publish} disabled={checking || (page.published && !unpublished && !page.scheduled_at)} className="btn-primary rounded-r-none">
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}<span className="hidden sm:inline">{page.published ? 'Terbitkan perubahan' : 'Terbitkan'}</span>
            </button>
            <button onClick={() => setMenu(!menu)} aria-label="Menu terbit" className="btn-primary rounded-l-none border-l border-neutral-800 px-2"><ChevronDown className="h-4 w-4" /></button>
            {menu && (
              <div className="absolute right-0 top-11 z-50 w-72 rounded-xl border border-neutral-200 bg-white p-3 shadow-xl">
                <div className="mb-3">
                  <label className="label">Jadwalkan terbit</label>
                  {plan.schedule ? (
                    <div className="flex gap-2">
                      <input type="datetime-local" className="input" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
                      <button disabled={!scheduleAt} onClick={() => schedule(new Date(scheduleAt).toISOString())} className="btn-outline shrink-0 px-2"><CalendarClock className="h-4 w-4" /></button>
                    </div>
                  ) : <Locked text="Jadwal terbit tersedia di paket Pro." />}
                  {page.scheduled_at && <button onClick={() => schedule(null)} className="mt-2 text-xs font-semibold text-red-600">Batalkan jadwal</button>}
                </div>
                <div className="mb-2 border-b border-neutral-100 pb-3">
                  <label className="label">Simpan sebagai template saya</label>
                  <div className="flex gap-2">
                    <input className="input py-1.5 text-sm" placeholder={title} value={tplName} onChange={(e) => setTplName(e.target.value)} />
                    <button onClick={saveAsTemplate} className="btn-outline shrink-0 px-2" title="Simpan template"><BookmarkPlus className="h-4 w-4" /></button>
                  </div>
                </div>
                <button onClick={() => { navigator.clipboard?.writeText(previewLink).catch(() => {}); setMenu(false); flash('Tautan pratinjau disalin') }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-100">
                  <Link2 className="h-4 w-4" />Salin tautan pratinjau draf
                </button>
                <button onClick={() => { navigator.clipboard?.writeText(reviewLink).catch(() => {}); setMenu(false); flash('Tautan review klien disalin — klien bisa berkomentar & menyetujui tanpa akun') }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-100">
                  <MessageSquare className="h-4 w-4" />Salin tautan review klien
                </button>
                {!isOwner && !page.review_requested_at && (
                  <button onClick={() => { setMenu(false); askReview() }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-100">
                    <Send className="h-4 w-4" />Ajukan untuk terbit ke pemilik
                  </button>
                )}
                <button onClick={() => { setMenu(false); setGuestOpen(true) }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-100">
                  <MailPlus className="h-4 w-4" />Link tamu undangan (WhatsApp)
                </button>
                {page.published && <a href={publicUrl(page, rootPage)} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-neutral-100"><ExternalLink className="h-4 w-4" />Buka halaman live</a>}
                {page.published && <button onClick={() => { setMenu(false); setShareOpen(true) }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-100"><QrCode className="h-4 w-4" />Bagikan: link UTM & kode QR</button>}
                {unpublished && <button onClick={() => { h.set(page.published_content!, { merge: false }); setMenu(false); flash('Draf dikembalikan ke versi live') }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-100"><Undo2 className="h-4 w-4" />Buang perubahan draf</button>}
                {page.published && <button onClick={unpublish} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-red-600 hover:bg-red-50"><EyeOff className="h-4 w-4" />Batalkan terbit (offline)</button>}
              </div>
            )}
          </div>
        </div>
      </header>
      {guestOpen && <GuestLinks page={page} onClose={() => setGuestOpen(false)} />}
      {shareOpen && <ShareTools url={new URL(publicUrl(page, rootPage), location.href).toString()} title={title} onClose={() => setShareOpen(false)} />}
      {status === 'error' && <div className="bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
      {page.review_requested_at && (
        <div className="flex flex-wrap items-center gap-2 bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
          <MessageSquare className="h-4 w-4" />
          <span className="flex-1">Halaman ini <b>diajukan untuk terbit</b> {new Date(page.review_requested_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. {isOwner ? 'Periksa lalu terbitkan, atau kembalikan dengan catatan.' : 'Menunggu persetujuan pemilik.'}</span>
          <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setTab('comments')}>Lihat catatan</button>
          {isOwner && <><button className="btn-outline px-2 py-1 text-xs" onClick={returnToEditor}>Kembalikan</button><button className="btn-primary px-2 py-1 text-xs" onClick={() => publish()}>Setujui & terbitkan</button></>}
        </div>
      )}

      <div className="flex min-h-0 flex-1" onClick={() => menu && setMenu(false)}>
        <aside className={`w-full shrink-0 overflow-y-auto border-r border-neutral-200 bg-white lg:block lg:w-80 ${mobileView === 'edit' ? 'block' : 'hidden'}`}>
          <FieldEnvContext.Provider value={fieldEnv}>{leftPanel}</FieldEnvContext.Provider>
        </aside>
        <main ref={setCanvasEl} className={`min-w-0 flex-1 overflow-auto p-3 lg:block lg:p-6 ${mobileView === 'preview' ? 'block' : 'hidden'}`}>
          <div className="mx-auto overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-neutral-200" style={{ width: devW, zoom: fit }}>
            <ErrorBoundary resetKey={content} fallback={(e, retry) => (
              <div className="p-10 text-center text-sm text-red-700">Pratinjau gagal ditampilkan: {e.message}<br /><button onClick={retry} className="btn-outline mt-3">Coba lagi</button> <button onClick={h.undo} className="btn-outline mt-3">Urungkan perubahan terakhir</button></div>
            )}>
              <Renderer content={content} globals={globalBlocks} collections={collectionData} preview selectedId={selected} site={siteInfo}
                onSelect={(bid) => { select(bid, true); setTab('blocks') }} onEdit={onInlineEdit} tools={canvasTools} inserter={canvasInserter}
                badge={(b) => openCounts[b.id] ? <span style={{ zoom: 1 / fit }} className="flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white shadow"><MessageSquare className="h-3 w-3" />{openCounts[b.id]}</span> : null} />
            </ErrorBoundary>
          </div>
        </main>
        {isDesktop && (
          <aside className="w-80 shrink-0 overflow-y-auto border-l border-neutral-200 bg-white">
            <FieldEnvContext.Provider value={fieldEnv}>{propsPanel}</FieldEnvContext.Provider>
          </aside>
        )}
      </div>
      {/* HP & tablet: panel pengaturan blok sebagai lembar dari bawah */}
      {!isDesktop && sel && localSel && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-neutral-900/30" onClick={() => setSelected(null)}>
          <div className="max-h-[78vh] overflow-y-auto rounded-t-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex justify-center bg-white pb-1 pt-2"><span className="h-1.5 w-10 rounded-full bg-neutral-300" /></div>
            <FieldEnvContext.Provider value={fieldEnv}>{propsPanel}</FieldEnvContext.Provider>
          </div>
        </div>
      )}
      {adding && (
        <SectionLibrary theme={content.theme} globals={globalList} onClose={() => { setAdding(false); setInsertAt(null) }}
          onAdd={(b) => insert(b)} onAddGlobal={(g) => insertGlobal(g)} />
      )}
      {issues && <PublishCheck issues={issues} onFix={fixIssue} onPublish={doPublish} onClose={() => setIssues(null)} />}
      {toast && <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-neutral-900 px-4 py-2 text-sm text-white shadow-lg">{toast}</div>}
    </div>
  )
}
