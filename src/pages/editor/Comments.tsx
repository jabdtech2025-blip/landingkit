import { useState } from 'react'
import { Check, CheckCircle2, CornerUpLeft, Loader2, Send, ThumbsUp, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { BLOCKS } from '../../blocks/schema'
import type { Block, PageComment } from '../../types'

const when = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const KIND: Record<PageComment['kind'], { label: string; cls: string }> = {
  comment: { label: '', cls: '' },
  approval: { label: 'Menyetujui halaman', cls: 'bg-emerald-50 text-emerald-800' },
  review: { label: 'Mengajukan untuk terbit', cls: 'bg-indigo-50 text-indigo-800' },
  return: { label: 'Mengembalikan ajuan', cls: 'bg-amber-50 text-amber-900' },
}

/** Jumlah komentar terbuka per blok (untuk lencana di kanvas) */
export function openCountByBlock(comments: PageComment[]) {
  const m: Record<string, number> = {}
  for (const c of comments) if (c.block_id && c.kind === 'comment' && !c.resolved) m[c.block_id] = (m[c.block_id] ?? 0) + 1
  return m
}

function Item({ c, blockName, meId, canModerate, onChanged, onJump }: {
  c: PageComment; blockName?: string; meId?: string; canModerate: boolean; onChanged: () => void; onJump?: () => void
}) {
  const k = KIND[c.kind]
  const [busy, setBusy] = useState(false)
  const act = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); onChanged() } catch (e) { window.alert((e as Error).message) } finally { setBusy(false) } }
  return (
    <div className={`rounded-lg border p-3 text-sm ${c.resolved ? 'border-neutral-100 opacity-60' : 'border-neutral-200'} ${k.cls}`}>
      <div className="mb-1 flex items-center gap-2 text-xs">
        <b className="truncate">{c.author_name}</b>
        <span className="text-neutral-400">{when(c.created_at)}</span>
        {blockName && onJump && <button onClick={onJump} className="ml-auto truncate rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-600 hover:bg-neutral-200">{blockName}</button>}
      </div>
      {k.label && <div className="mb-1 flex items-center gap-1 text-xs font-semibold">{c.kind === 'approval' && <ThumbsUp className="h-3.5 w-3.5" />}{k.label}</div>}
      <p className="whitespace-pre-line break-words">{c.body}</p>
      {c.kind === 'comment' && c.id && (
        <div className="mt-2 flex items-center gap-1">
          {(canModerate || c.author_id === meId) && (
            <button disabled={busy} onClick={() => act(() => api.resolveComment(c.id, !c.resolved))} className="btn-ghost px-2 py-1 text-xs">
              {c.resolved ? <><CornerUpLeft className="h-3.5 w-3.5" />Buka lagi</> : <><Check className="h-3.5 w-3.5" />Selesai</>}
            </button>
          )}
          {(c.author_id === meId || canModerate) && (
            <button disabled={busy} onClick={() => { if (window.confirm('Hapus komentar ini?')) act(() => api.deleteComment(c.id)) }} className="btn-ghost ml-auto p-1 text-red-500" title="Hapus"><Trash2 className="h-3.5 w-3.5" /></button>
          )}
        </div>
      )}
    </div>
  )
}

function Composer({ onSend, placeholder }: { onSend: (body: string) => Promise<void>; placeholder: string }) {
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const send = async () => {
    if (!v.trim()) return
    setBusy(true); setErr('')
    try { await onSend(v.trim()); setV('') } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div>
      <div className="flex gap-2">
        <textarea className="input min-h-[60px] flex-1 text-sm" rows={2} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send() }} />
        <button disabled={busy || !v.trim()} onClick={send} className="btn-primary self-end px-3" title="Kirim (Ctrl+Enter)">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</button>
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  )
}

/** Komentar untuk satu blok (di panel properti) */
export function BlockComments({ pageId, block, comments, meId, canModerate, onChanged }: {
  pageId: string; block: Block; comments: PageComment[]; meId?: string; canModerate: boolean; onChanged: () => void
}) {
  const list = comments.filter((c) => c.block_id === block.id)
  const open = list.filter((c) => !c.resolved && c.kind === 'comment').length
  return (
    <details className="mb-4 rounded-lg border border-neutral-200" open={open > 0}>
      <summary className="cursor-pointer select-none px-3 py-2 text-sm font-semibold">Komentar bagian ini {list.length > 0 && <span className="text-neutral-400">({open} terbuka)</span>}</summary>
      <div className="space-y-2 border-t border-neutral-100 p-3">
        {list.map((c) => <Item key={c.id} c={c} meId={meId} canModerate={canModerate} onChanged={onChanged} />)}
        <Composer placeholder="Tulis masukan untuk bagian ini…" onSend={async (body) => { await api.addComment(pageId, block.id, body); onChanged() }} />
      </div>
    </details>
  )
}

/** Tab Komentar: semua komentar halaman + ajuan terbit */
export function CommentsTab({ pageId, blocks, comments, meId, canModerate, onChanged, onJump, reviewLink }: {
  pageId: string; blocks: Block[]; comments: PageComment[]; meId?: string; canModerate: boolean
  onChanged: () => void; onJump: (blockId: string) => void; reviewLink: string
}) {
  const [all, setAll] = useState(false)
  const name = (id: string | null) => (id ? (() => { const b = blocks.find((x) => x.id === id); return b ? BLOCKS[b.type]?.name ?? b.type : 'Bagian dihapus' })() : undefined)
  const shown = [...comments].reverse().filter((c) => all || !c.resolved)
  const open = comments.filter((c) => c.kind === 'comment' && !c.resolved).length
  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-neutral-50 p-3 text-xs text-neutral-600">
        Klik sebuah bagian di pratinjau lalu buka <b>Komentar bagian ini</b> di panel kanan untuk memberi masukan tepat di bagian itu.
        Untuk klien tanpa akun, bagikan <button className="font-semibold text-indigo-700 underline" onClick={() => { navigator.clipboard?.writeText(reviewLink).catch(() => {}); window.alert('Tautan review klien disalin. Klien bisa berkomentar per bagian dan menekan "Setujui halaman" tanpa membuat akun.') }}>tautan review klien</button>.
      </div>
      <div className="flex items-center justify-between">
        <b className="text-sm">{open} komentar terbuka</b>
        <label className="flex items-center gap-1.5 text-xs text-neutral-500"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Tampilkan yang selesai</label>
      </div>
      <Composer placeholder="Catatan umum untuk halaman ini…" onSend={async (body) => { await api.addComment(pageId, null, body); onChanged() }} />
      <div className="space-y-2">
        {shown.length === 0 ? <p className="py-6 text-center text-sm text-neutral-400"><CheckCircle2 className="mx-auto mb-2 h-6 w-6" />Tidak ada komentar terbuka.</p>
          : shown.map((c) => <Item key={c.id} c={c} blockName={name(c.block_id)} meId={meId} canModerate={canModerate} onChanged={onChanged} onJump={c.block_id ? () => onJump(c.block_id!) : undefined} />)}
      </div>
    </div>
  )
}
