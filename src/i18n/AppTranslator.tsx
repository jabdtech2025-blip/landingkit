import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Languages } from 'lucide-react'
import { APP_PATTERNS, getAppLang, setAppLang, startTranslator, type Lang } from './index'

/** Halaman publik pelanggan punya bahasanya sendiri (diatur per halaman) */
const isPublic = (path: string) => path.startsWith('/p/') || path.startsWith('/simulasi-bayar')

/** Menerjemahkan antarmuka aplikasi bila bahasa Inggris dipilih (kamus dimuat hanya saat dibutuhkan) */
export function AppTranslator() {
  const { pathname } = useLocation()
  const pub = isPublic(pathname)
  useEffect(() => {
    if (pub) return
    const lang = getAppLang()
    document.documentElement.lang = lang
    if (lang !== 'en') return
    let stop: (() => void) | undefined
    let alive = true
    import('./en-app.json').then((m) => { if (alive) stop = startTranslator(document.body, m.default as Record<string, string>, APP_PATTERNS, true) })
    return () => { alive = false; stop?.() }
  }, [pub])
  return null
}

/** Tombol ganti bahasa antarmuka (Indonesia ⇄ English) */
export function LangSwitch({ className = '' }: { className?: string }) {
  const lang = getAppLang()
  const next: Lang = lang === 'en' ? 'id' : 'en'
  return (
    <button type="button" data-no-tr onClick={() => { setAppLang(next); location.reload() }}
      className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-neutral-500 hover:text-neutral-900 ${className}`}
      title={lang === 'en' ? 'Ganti ke Bahasa Indonesia' : 'Switch to English'}>
      <Languages className="h-3.5 w-3.5" />{lang === 'en' ? 'Bahasa Indonesia' : 'English'}
    </button>
  )
}
