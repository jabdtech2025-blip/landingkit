import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '../lib/monitor'
import { isChunkError, reloadOnce } from '../lib/chunkReload'

interface Props {
  children: ReactNode
  /** Tampilan pengganti. Fungsi menerima error & fungsi coba lagi */
  fallback?: ReactNode | ((error: Error, retry: () => void) => ReactNode)
  /** Ganti nilai ini untuk mereset boundary (mis. saat data berubah) */
  resetKey?: unknown
  onError?: (error: Error) => void
}

/** Menangkap error render agar satu bagian rusak tidak membuat seluruh layar putih */
export default class ErrorBoundary extends Component<Props, { error: Error | null; key: unknown }> {
  state = { error: null as Error | null, key: this.props.resetKey }

  static getDerivedStateFromError(error: Error) { return { error } }

  static getDerivedStateFromProps(props: Props, state: { error: Error | null; key: unknown }) {
    if (props.resetKey !== state.key) return { error: null, key: props.resetKey }
    return null
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // versi lama di tab setelah rilis baru: muat ulang sekali, tanpa melaporkan sebagai galat
    if (isChunkError(error) && reloadOnce()) return
    console.error('[LandingKit] Error tertangkap:', error, info.componentStack)
    reportError(error, { componentStack: info.componentStack })
    this.props.onError?.(error)
  }

  retry = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const fb = this.props.fallback
    if (typeof fb === 'function') return fb(error, this.retry)
    if (fb !== undefined) return fb
    return <AppCrash error={error} onRetry={this.retry} />
  }
}

export function AppCrash({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="text-4xl">⚠️</div>
      <h1 className="text-lg font-bold">Terjadi kesalahan saat menampilkan bagian ini</h1>
      <p className="max-w-md text-sm text-neutral-500">Data Anda aman. Coba muat ulang; bila masih terjadi, kirimkan pesan di bawah ini ke tim kami.</p>
      <code className="max-w-md break-all rounded bg-neutral-100 px-2 py-1 text-xs text-neutral-600">{error.message}</code>
      <div className="flex gap-2">
        {onRetry && <button onClick={onRetry} className="btn-outline">Coba lagi</button>}
        <button onClick={() => location.reload()} className="btn-primary">Muat ulang</button>
      </div>
    </div>
  )
}
