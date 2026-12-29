import { useEffect, useRef, useState } from 'react'
import { Check, Monitor, Smartphone, X } from 'lucide-react'
import Renderer from '../blocks/Renderer'
import type { PageContent } from '../types'

/** Pratinjau halaman penuh sebuah template (desktop / HP) sebelum dipilih */
export default function TemplatePreview({ name, description, content, onUse, onClose, useLabel = 'Pakai template ini' }: {
  name: string
  description?: string
  content: PageContent
  onUse: () => void
  onClose: () => void
  useLabel?: string
}) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el); setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [onClose])

  // desktop: halaman 1280px diperkecil agar muat; HP: 390px apa adanya
  const pageW = device === 'desktop' ? 1280 : 390
  const zoom = device === 'desktop' && w ? Math.min(1, (w - 32) / pageW) : 1
  const view: PageContent = { ...content, theme: { ...content.theme, anim: 'none' } }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-neutral-950/70 text-neutral-900 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal aria-label={`Pratinjau template ${name}`}>
      <div className="flex items-center gap-3 border-b border-white/10 bg-white px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{name}</div>
          {description && <div className="truncate text-xs text-neutral-500">{description}</div>}
        </div>
        <div className="flex rounded-lg bg-neutral-100 p-0.5" role="group" aria-label="Ukuran layar">
          <button type="button" onClick={() => setDevice('desktop')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${device === 'desktop' ? 'bg-white shadow-sm' : 'text-neutral-500'}`}><Monitor className="h-3.5 w-3.5" />Desktop</button>
          <button type="button" onClick={() => setDevice('mobile')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${device === 'mobile' ? 'bg-white shadow-sm' : 'text-neutral-500'}`}><Smartphone className="h-3.5 w-3.5" />HP</button>
        </div>
        <button type="button" onClick={onUse} className="btn-primary hidden gap-1.5 sm:inline-flex"><Check className="h-4 w-4" />{useLabel}</button>
        <button type="button" onClick={onClose} className="btn-ghost p-1.5" aria-label="Tutup pratinjau"><X className="h-5 w-5" /></button>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto overscroll-contain px-4 py-6" onClick={(e) => e.stopPropagation()}>
        <div className={`mx-auto overflow-hidden bg-white shadow-2xl ${device === 'mobile' ? 'rounded-[28px] ring-8 ring-neutral-900' : 'rounded-xl'}`}
          style={{ width: pageW * zoom }}>
          <div style={{ width: pageW, zoom }} inert>
            <Renderer content={view} preview widgets={false} />
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 bg-white p-3 sm:hidden" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onUse} className="btn-primary w-full gap-1.5"><Check className="h-4 w-4" />{useLabel}</button>
      </div>
    </div>
  )
}
