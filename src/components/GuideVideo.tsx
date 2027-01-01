import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ExternalLink, PlayCircle, X } from 'lucide-react'
import { GUIDES, GUIDE_PLAYLIST, guideWatchUrl } from '../lib/guides'

// --- YouTube IFrame Player API (dimuat sekali, hanya saat video dibuka) ---
interface YTPlayer { playVideoAt(i: number): void; loadPlaylist(o: { listType: string; list: string; index: number }): void; destroy(): void }
declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, o: Record<string, unknown>) => YTPlayer }
    onYouTubeIframeAPIReady?: () => void
  }
}
let ytReady: Promise<void> | null = null
function loadYT() {
  if (window.YT?.Player) return Promise.resolve()
  ytReady ??= new Promise<void>((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => { prev?.(); res() }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.onerror = () => { ytReady = null; rej(new Error('YouTube tidak bisa dimuat')) }
    document.head.appendChild(s)
  })
  return ytReady
}

/** Jendela video panduan: memutar playlist "Panduan Lamankit" mulai dari episode n */
export function GuideVideoModal({ episode, onClose }: { episode: number; onClose: () => void }) {
  const [n, setN] = useState(episode)
  const [failed, setFailed] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const player = useRef<YTPlayer | null>(null)
  const ep = GUIDES.find((g) => g.n === n) ?? GUIDES[0]

  useEffect(() => {
    let alive = true
    loadYT().then(() => {
      if (!alive || !host.current || !window.YT) return
      const el = document.createElement('div'); host.current.appendChild(el)
      player.current = new window.YT.Player(el, {
        width: '100%', height: '100%',
        playerVars: { rel: 0, playsinline: 1 },
        // index playlist di API dihitung dari 0 → episode 1 = index 0
        events: { onReady: (e: { target: YTPlayer }) => e.target.loadPlaylist({ listType: 'playlist', list: GUIDE_PLAYLIST, index: episode - 1 }) },
      })
    }).catch(() => { if (alive) setFailed(true) })
    return () => { alive = false; player.current?.destroy(); player.current = null }
  }, [episode])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [onClose])

  const pick = (i: number) => { setN(i); player.current?.playVideoAt(i - 1) }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label="Video panduan">
      <div className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white text-neutral-900 shadow-2xl lg:flex-row" onClick={(e) => e.stopPropagation()}>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative aspect-video w-full bg-black [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:h-full [&_iframe]:w-full" ref={host}>
            {failed && (
              <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">
                <div>Video tidak bisa dimuat di sini.<br /><a href={guideWatchUrl(n)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 font-semibold underline">Tonton di YouTube<ExternalLink className="h-3.5 w-3.5" /></a></div>
              </div>
            )}
          </div>
          <div className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">Panduan Lamankit · Episode {ep.n}</div>
              <div className="font-bold">{ep.title}</div>
              <p className="text-sm text-neutral-500">{ep.text}</p>
            </div>
            <a href={guideWatchUrl(n)} target="_blank" rel="noreferrer" className="btn-outline shrink-0 px-3 py-1.5 text-xs">YouTube<ExternalLink className="h-3.5 w-3.5" /></a>
          </div>
        </div>
        <div className="flex max-h-60 flex-col border-t border-neutral-200 lg:max-h-none lg:w-72 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
            <span className="text-sm font-bold">Semua episode</span>
            <button onClick={onClose} className="btn-ghost px-2" aria-label="Tutup video"><X className="h-4 w-4" /></button>
          </div>
          <ol className="min-h-0 flex-1 overflow-y-auto p-2">
            {GUIDES.map((g) => (
              <li key={g.n}>
                <button onClick={() => pick(g.n)} className={`flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-sm ${g.n === n ? 'bg-neutral-100 font-semibold' : 'hover:bg-neutral-50'}`}>
                  <span className="mt-0.5 w-5 shrink-0 text-right text-xs text-neutral-400">{g.n}</span>
                  <span className="min-w-0 flex-1">{g.title}</span>
                  <span className="shrink-0 text-xs text-neutral-400">{g.dur}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}

// --- Akses dari mana saja: openGuide(n) ---
const Ctx = createContext<(n: number) => void>(() => {})
export const useGuide = () => useContext(Ctx)

export function GuideProvider({ children }: { children: ReactNode }) {
  const [ep, setEp] = useState<number | null>(null)
  const open = useCallback((n: number) => setEp(n), [])
  return (
    <Ctx.Provider value={open}>
      {children}
      {ep !== null && <GuideVideoModal episode={ep} onClose={() => setEp(null)} />}
    </Ctx.Provider>
  )
}

/** Tautan kecil "▶ Tonton panduan" */
export function GuideLink({ n, label = 'Tonton panduan', className = '' }: { n: number; label?: string; className?: string }) {
  const open = useGuide()
  return (
    <button type="button" onClick={() => open(n)} className={`inline-flex items-center gap-1 text-xs font-semibold text-neutral-600 hover:text-neutral-900 ${className}`}>
      <PlayCircle className="h-3.5 w-3.5" />{label}
    </button>
  )
}
