import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { initMonitoring } from './lib/monitor'
import { isChunkError, reloadOnce } from './lib/chunkReload'

void initMonitoring()

// Setelah rilis baru, tab yang masih memegang daftar file lama gagal memuat potongan kode (nama file berubah):
// muat ulang sekali secara otomatis agar pengunjung langsung mendapat versi baru, bukan layar galat.
window.addEventListener('vite:preloadError', (e) => { if (reloadOnce()) e.preventDefault() })
window.addEventListener('unhandledrejection', (e) => { if (isChunkError(e.reason)) reloadOnce() })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
