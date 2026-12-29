import { LangSwitch } from '../i18n/AppTranslator'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FileStack, Newspaper, MessageSquare, Users, Images, Languages, LayoutTemplate, Gift,
  ArrowRight, BarChart3, Building2, CalendarClock, Check, ChevronDown, Database, Globe, GraduationCap, History, Inbox, Layers, Lock,
  Menu, MessageCircle, Ticket, MousePointerClick, Palette, Plug, Rocket, Server, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Store, X,
} from 'lucide-react'
import { ADMIN_WA, APP_NAME, ROOT_DOMAIN, STUDIO_NAME, normalPriceFor, priceFor, promoActive, rupiah } from '../config'
import { planBullets, usePlans } from '../lib/plans'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'
import { GALLERY_MIN_HOME, useGallery } from '../lib/gallery'
import { GalleryGrid } from '../components/GalleryGrid'

/** Tanda logo "Blok L": sidebar + footer membentuk L, plus satu blok modul */
export function LogoMark({ size = 32, inverted = false, className = '' }: { size?: number; inverted?: boolean; className?: string }) {
  const bg = inverted ? '#ffffff' : '#0a0a0a', fg = inverted ? '#0a0a0a' : '#ffffff'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="15" fill={bg} />
      <path d="M18.5 14H22.5Q26 14 26 17.5V36.5Q26 39 28.5 39H45.5Q49 39 49 42.5V46.5Q49 50 45.5 50H18.5Q15 50 15 46.5V17.5Q15 14 18.5 14Z" fill={fg} />
      <rect x="31" y="14" width="18" height="20" rx="3.5" fill={fg} />
    </svg>
  )
}

export function Logo({ className = '', inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={`flex items-center gap-2 text-[17px] font-extrabold tracking-tight ${className}`} aria-label={APP_NAME}>
      <LogoMark size={30} inverted={inverted} />
      <span>Laman<span className={inverted ? 'text-neutral-400' : 'text-neutral-500'}>in</span></span>
    </span>
  )
}

const NAV = [['Produk', '#produk'], ['Galeri', '/galeri'], ['Cara kerja', '#cara-kerja'], ['Solusi', '#solusi'], ['Harga', '#harga'], ['FAQ', '#faq']]

function go(e: React.MouseEvent, id: string) {
  if (!id.startsWith('#')) return // tautan halaman biasa (mis. /galeri)
  e.preventDefault()
  document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' })
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">{children}</div>
}

/** Ilustrasi editor (HTML/CSS, bukan gambar) — tema gelap monokrom */
function EditorMock() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 text-neutral-100 shadow-2xl shadow-black/60 ring-1 ring-white/5">
      <div className="flex items-center gap-2 border-b border-white/10 bg-neutral-950 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-neutral-700" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-700" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-700" />
        <div className="mx-auto rounded-md bg-white/5 px-3 py-0.5 text-[11px] text-neutral-400 ring-1 ring-white/10">tokoanda.{ROOT_DOMAIN}</div>
      </div>
      <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[170px_1fr_170px]">
        <div className="space-y-1.5 border-r border-white/10 p-3 text-[11px]">
          {['Navigasi', 'Hero', 'Katalog Produk', 'Daftar Koleksi', 'Testimoni', 'Formulir'].map((b, i) => (
            <div key={b} className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 ${i === 1 ? 'border-white/40 bg-white/10 font-semibold text-white' : 'border-white/10 text-neutral-400'}`}>
              <span className="text-neutral-600">⋮⋮</span>{b}{i === 0 && <span className="ml-auto rounded bg-white/10 px-1 text-[9px] font-bold text-neutral-300">GLOBAL</span>}
            </div>
          ))}
        </div>
        <div className="bg-neutral-950 p-3">
          <div className="rounded-lg bg-black p-4 ring-2 ring-white/70">
            <div className="mb-2 inline-block rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[9px] font-bold text-neutral-300">Gratis ongkir</div>
            <div className="text-lg font-extrabold leading-tight text-white">Kue rumahan, <span className="rounded bg-white/10 px-0.5 ring-1 ring-white/50">rasa bintang lima|</span></div>
            <div className="mt-1.5 h-2 w-4/5 rounded bg-white/10" /><div className="mt-1 h-2 w-3/5 rounded bg-white/10" />
            <div className="mt-3 flex gap-2"><span className="rounded-md bg-white px-3 py-1.5 text-[10px] font-bold text-neutral-950">Lihat menu</span><span className="rounded-md px-3 py-1.5 text-[10px] font-bold text-neutral-200 ring-1 ring-white/20">Chat WA</span></div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {['from-neutral-700 to-neutral-900', 'from-neutral-600 to-neutral-800', 'from-neutral-800 to-neutral-950'].map((g) => <div key={g} className={`aspect-[4/3] rounded-md bg-gradient-to-br ${g} ring-1 ring-white/10`} />)}
          </div>
        </div>
        <div className="hidden space-y-2.5 border-l border-white/10 p-3 text-[10px] sm:block">
          <div className="grid grid-cols-2 gap-1 rounded-md bg-white/5 p-0.5 font-semibold"><span className="rounded bg-white py-1 text-center text-neutral-950">Konten</span><span className="py-1 text-center text-neutral-500">Gaya</span></div>
          <div><div className="mb-1 font-bold uppercase text-neutral-500">Latar</div><div className="grid grid-cols-4 gap-1">{['bg-white', 'bg-neutral-500', 'bg-neutral-800', 'bg-black'].map((c, i) => <span key={c} className={`h-5 rounded ring-1 ring-white/15 ${c} ${i === 3 ? 'ring-2 ring-white' : ''}`} />)}</div></div>
          <div><div className="mb-1 font-bold uppercase text-neutral-500">Animasi</div><div className="rounded border border-white/10 bg-white/5 px-2 py-1 text-neutral-200">Naik saat muncul</div></div>
          <div className="rounded-md bg-emerald-500/10 p-2 font-semibold text-emerald-400 ring-1 ring-emerald-500/20">● Live · tersimpan</div>
        </div>
      </div>
    </div>
  )
}

function CrmMock() {
  const cols = [['Baru', 'bg-white/10 text-neutral-200', ['Budi · toko kue', 'Rina · katering']], ['Negosiasi', 'bg-white/10 text-neutral-200', ['Agus · kontraktor']], ['Deal', 'bg-white text-neutral-950', ['Dewi · butik']]] as const
  return (
    <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-neutral-900 p-3 text-neutral-100 shadow-xl">
      {cols.map(([t, c, list]) => (
        <div key={t} className="space-y-2">
          <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${c}`}>{t}</span>
          {list.map((x) => (
            <div key={x} className="rounded-lg bg-neutral-950 p-2 text-[11px] ring-1 ring-white/10">
              <div className="font-semibold">{x}</div><div className="mt-1 text-[9px] text-neutral-500">via instagram</div>
              <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-400"><MessageCircle className="h-2.5 w-2.5" />WhatsApp</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function AnalyticsMock() {
  const bars = [30, 42, 38, 55, 48, 62, 58, 71, 66, 80, 74, 88]
  return (
    <div className="rounded-2xl border border-white/10 bg-neutral-900 p-4 text-neutral-100 shadow-xl">
      <div className="mb-3 grid grid-cols-3 gap-2 text-[10px]">
        {[['Kunjungan', '2.418'], ['Leads', '57'], ['Konversi', '2,4%']].map(([k, v]) => <div key={k} className="rounded-lg bg-white/5 p-2"><div className="text-neutral-500">{k}</div><div className="text-base font-extrabold">{v}</div></div>)}
      </div>
      <div className="flex h-24 items-end gap-1">{bars.map((h, i) => <div key={i} className="flex-1 rounded-t bg-white" style={{ height: `${h}%`, opacity: i === bars.length - 1 ? 1 : 0.55 }} />)}</div>
      <div className="mt-3 space-y-1.5 text-[10px]">
        {[['Instagram', 46], ['Google', 24], ['WhatsApp', 18]].map(([k, v]) => (
          <div key={k}><div className="flex justify-between"><span>{k}</span><span className="text-neutral-500">{v}%</span></div><div className="h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-white" style={{ width: `${v}%` }} /></div></div>
        ))}
      </div>
    </div>
  )
}

function CollectionMock() {
  return (
    <div className="rounded-2xl border border-white/10 bg-neutral-900 text-neutral-100 shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 p-3 text-xs"><span className="font-bold">Koleksi · Artikel</span><span className="rounded-md bg-white px-2 py-1 text-[10px] font-bold text-neutral-950">+ Entri baru</span></div>
      {[['5 tanda website kehilangan pelanggan', 'Terbit'], ['Cara menulis judul yang menjual', 'Terbit'], ['Biaya website UMKM 2026', 'Draf']].map(([t, st]) => (
        <div key={t} className="flex items-center gap-3 border-b border-white/5 p-3 text-[11px] last:border-0">
          <div className="h-8 w-11 shrink-0 rounded bg-gradient-to-br from-neutral-600 to-neutral-800" />
          <div className="min-w-0 flex-1"><div className="truncate font-semibold">{t}</div><div className="text-[9px] text-neutral-500">/artikel/…</div></div>
          <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${st === 'Terbit' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/10 text-neutral-400'}`}>{st}</span>
        </div>
      ))}
    </div>
  )
}

const DEEP = [
  { eyebrow: 'Editor & CMS', title: 'Ketik langsung di halaman. Lihat hasilnya saat itu juga.', mock: <EditorMock />, points: [
    'Klik judul atau paragraf di pratinjau, lalu ketik — tanpa formulir terpisah',
    '17 blok siap pakai: navigasi, katalog, galeri, video, hitung mundur, peta, form builder',
    'Gaya per bagian: latar warna/gambar, jarak, animasi muncul, tampil di HP atau desktop saja',
    'Undo/redo, riwayat versi, dan pulihkan versi lama kapan pun',
  ] },
  { eyebrow: 'Koleksi konten', title: 'Satu tempat untuk artikel, produk, dan portofolio.', mock: <CollectionMock />, points: [
    'Buat struktur sendiri: teks, harga, gambar, tanggal, tautan, markdown',
    'Setiap entri otomatis punya halaman detail yang bisa dibagikan & terindeks',
    'Tampilkan di halaman mana pun dengan blok Daftar Koleksi — kartu atau daftar',
    'Status draf/terbit per entri, urutkan sesuka Anda',
  ] },
  { eyebrow: 'CRM leads', title: 'Setiap calon pembeli tercatat. Tidak ada yang terlewat.', mock: <CrmMock />, points: [
    'Form builder dengan kolom bebas, lanjut WhatsApp otomatis setelah kirim',
    'Pipeline Baru → Dihubungi → Negosiasi → Deal, dengan catatan follow-up',
    'Papan kanban, pencarian, dan ekspor CSV',
    'Webhook ke Google Sheets, n8n, Make, atau bot Telegram',
  ] },
  { eyebrow: 'Analitik', title: 'Tahu iklan mana yang menghasilkan, bukan sekadar ramai.', mock: <AnalyticsMock />, points: [
    'Kunjungan & leads harian, rasio klik tombol, konversi per sumber',
    'Sumber trafik otomatis dari UTM & referrer: Instagram, Google, TikTok, WA',
    'Meta Pixel & GA4 terpasang tanpa menyentuh kode',
    'Tombol mana yang paling sering diklik',
  ] },
]

const USE_CASES = [
  { id: 'umkm', icon: Store, label: 'UMKM & toko', title: 'Katalog yang langsung jadi pesanan WhatsApp', text: 'Tampilkan produk dengan harga & foto, pembeli klik "Pesan" dan pesan otomatis terisi. Ganti harga sendiri kapan saja dari HP.', blocks: ['Katalog Produk', 'Testimoni', 'Kontak & Peta', 'Hitung mundur promo'] },
  { id: 'jasa', icon: Building2, label: 'Bisnis jasa', title: 'Ubah pengunjung jadi jadwal konsultasi', text: 'Portofolio, paket harga, dan formulir konsultasi dalam satu halaman. Setiap lead masuk ke CRM dengan sumbernya.', blocks: ['Galeri portofolio', 'Harga', 'Formulir Leads', 'FAQ'] },
  { id: 'kreator', icon: Sparkles, label: 'Kreator & produk digital', title: 'Halaman jualan e-book, kelas, dan template', text: 'Hitung mundur diskon, daftar isi produk, dan form yang langsung membawa pembeli ke WhatsApp untuk pembayaran.', blocks: ['Hero', 'Hitung Mundur', 'Formulir → WA', 'Testimoni'] },
  { id: 'event', icon: GraduationCap, label: 'Event & lembaga', title: 'Pendaftaran acara dan program tanpa ribet', text: 'Profil pemateri, agenda, kuota, dan formulir pendaftaran dengan kolom yang Anda tentukan sendiri.', blocks: ['Tentang', 'Fitur/Agenda', 'Form builder', 'Kontak'] },
  { id: 'agensi', icon: Layers, label: 'Agensi', title: 'Kelola puluhan halaman klien dari satu akun', text: 'Paket Bisnis untuk 25 halaman, bagian global untuk navbar & footer, domain sendiri per klien, dan laporan konversi.', blocks: ['Bagian global', 'Domain sendiri', 'Analitik', 'Riwayat versi'] },
]

const COMPARE: [string, string, string, string][] = [
  ['Waktu sampai online', '± 10 menit', 'Berhari-hari belajar', '1–4 minggu'],
  ['Biaya awal', 'Mulai Rp0', 'Langganan + template', 'Jutaan rupiah'],
  ['Ubah teks & harga sendiri', 'Ya, langsung di halaman', 'Ya, tapi rumit', 'Biasanya lewat developer'],
  ['CRM leads & pipeline', 'Bawaan', 'Plugin tambahan', 'Dibuat terpisah'],
  ['Order via WhatsApp', 'Bawaan', 'Plugin tambahan', 'Tergantung developer'],
  ['Analitik konversi per sumber', 'Bawaan', 'Perlu GA dll.', 'Perlu GA dll.'],
  ['Bahasa & dukungan', 'Indonesia', 'Umumnya Inggris', 'Tergantung vendor'],
]

const FAQS = [
  ['Apakah benar-benar gratis untuk mulai?', 'Ya. Paket Gratis memberi 1 landing page, subdomain, formulir leads + CRM, dan 1 koleksi konten tanpa batas waktu. Upgrade hanya jika butuh lebih.'],
  ['Saya tidak bisa coding. Apakah bisa?', 'Bisa. Semua dilakukan dengan klik dan mengetik langsung di halaman. CSS kustom hanya opsional untuk yang membutuhkan.'],
  ['Bisakah memakai domain sendiri?', `Bisa di paket Pro dan Bisnis. Arahkan CNAME domain Anda, halaman tampil di domain Anda. Paket Gratis memakai alamat namaanda.${ROOT_DOMAIN}.`],
  ['Bagaimana cara pembayaran?', 'Transfer bank sesuai tagihan (dengan kode unik agar mudah dicocokkan). Paket aktif setelah pembayaran dikonfirmasi. Tidak ada kontrak — berhenti kapan saja.'],
  ['Apa yang terjadi jika paket berakhir?', 'Akun kembali ke paket Gratis. Data tidak dihapus; fitur berbayar seperti domain sendiri dan integrasi berhenti sampai Anda memperpanjang.'],
  ['Apakah data leads saya aman?', 'Data disimpan di database PostgreSQL dengan Row Level Security — setiap akun hanya bisa membaca datanya sendiri. Anda bisa mengekspor leads kapan saja (Pro).'],
  ['Bisakah menjadwalkan perubahan halaman?', 'Bisa (Pro). Siapkan draf promo, atur tanggal & jam, dan halaman otomatis berganti tepat waktu. Draf juga bisa dipratinjau lewat tautan rahasia.'],
  ['Apakah cocok untuk agensi?', 'Ya. Paket Agensi memuat 100 situs klien, 15 anggota tim, kunci bagian agar klien tidak merusak desain, review klien tanpa akun, dan domain sendiri per klien.'],
  ['Bisakah membuat website lebih dari satu halaman?', 'Bisa. Tambahkan subhalaman seperti /tentang atau /layanan — menu tersambung otomatis — dan blog di /blog yang terindeks Google lewat sitemap otomatis.'],
  ['Ada program ajak teman?', 'Ada. Bagikan tautan dari menu Paket & tagihan; setiap teman yang berlangganan menambah masa aktif paket Anda.'],
]

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-white/10">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-4 py-5 text-left font-semibold">
        {q}<ChevronDown className={`h-5 w-5 shrink-0 text-neutral-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="pb-5 text-neutral-400">{a}</p>}
    </div>
  )
}

export default function Home() {
  const { profile } = useAuth()
  const plans = usePlans()
  const [search] = useSearchParams()
  const [promoCode, setPromoCode] = useState(() => { try { return localStorage.getItem('lk-voucher') ?? '' } catch { return '' } })
  useEffect(() => {
    const k = search.get('kode')?.trim().toUpperCase()
    if (!k) return
    setPromoCode(k)
    try { localStorage.setItem('lk-voucher', k) } catch { /* abaikan */ }
  }, [search])
  const paid = plans.visible.filter((p) => p.price > 0)
  const freeMonths = [...new Set(paid.map((p) => 12 - p.yearly_months))].filter((n) => n > 0)
  const yearlyLabel = freeMonths.length === 1 ? `−${freeMonths[0]} bulan` : freeMonths.length ? 'hemat' : ''
  const [menu, setMenu] = useState(false)
  const [months, setMonths] = useState<1 | 12>(1)
  const [uc, setUc] = useState(USE_CASES[0].id)
  const start = profile ? '/dashboard' : '/daftar'
  const useCase = USE_CASES.find((u) => u.id === uc)!
  const gallery = useGallery(6)
  const showGallery = (gallery?.length ?? 0) >= GALLERY_MIN_HOME

  return (
    <div className="min-h-screen bg-neutral-950 text-white antialiased">
      {/* NAV */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-neutral-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo inverted />
          <nav className="hidden items-center gap-7 text-sm font-medium text-neutral-400 md:flex">
            {NAV.map(([l, h]) => <a key={h} href={h} onClick={(e) => go(e, h)} className="hover:text-white">{l}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <LangSwitch className="mr-1 hidden !text-neutral-400 hover:!text-white sm:inline-flex" />
            {profile ? <Link to="/dashboard" className="lk-btn-light">Dashboard</Link> : (
              <>
                <Link to="/masuk" className="lk-btn-ghost hidden sm:inline-flex">Masuk</Link>
                <Link to="/daftar" className="lk-btn-light">Mulai gratis</Link>
              </>
            )}
            <button onClick={() => setMenu(!menu)} className="lk-btn-ghost px-2 md:hidden" aria-label="Menu">{menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          </div>
        </div>
        {menu && (
          <nav className="border-t border-white/10 px-5 py-3 md:hidden">
            {NAV.map(([l, h]) => <a key={h} href={h} onClick={(e) => { go(e, h); setMenu(false) }} className="block rounded-lg px-2 py-2 font-medium hover:bg-white/5">{l}</a>)}
            {!profile && <Link to="/masuk" className="block rounded-lg px-2 py-2 font-medium hover:bg-white/5">Masuk</Link>}
          </nav>
        )}
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.10),transparent_60%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <a href="#produk" onClick={(e) => go(e, '#produk')} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-neutral-200">
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] text-neutral-950">BARU</span>Situs multi-halaman, blog, review klien & English<ArrowRight className="h-3 w-3" />
            </a>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
              Platform landing page yang <span className="bg-gradient-to-r from-white via-neutral-300 to-neutral-500 bg-clip-text text-transparent">mengubah kunjungan jadi pelanggan.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-400">
              Bangun halaman penjualan, kelola konten, tangkap leads, dan ukur hasil iklan — dari satu dashboard berbahasa Indonesia. Tanpa coding, tanpa developer.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to={start} className="lk-btn-light px-6 py-3 text-base">Mulai gratis<ArrowRight className="h-4 w-4" /></Link>
              <Link to="/p/contoh-jasa" className="lk-btn-dark px-6 py-3 text-base">Lihat contoh halaman</Link>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-neutral-500">
              {['Tanpa kartu kredit', 'Online dalam ±10 menit', 'Berhenti kapan saja'].map((t) => <span key={t} className="inline-flex items-center gap-1"><Check className="h-3.5 w-3.5 text-emerald-400" />{t}</span>)}
            </div>
            {api.demo && <p className="mt-4 text-xs text-neutral-500">Mode demo — masuk dengan <b>demo@lamanin.web.id</b> / <b>demo123</b></p>}
          </div>
          <div className="mx-auto mt-14 max-w-5xl"><EditorMock /></div>
        </div>
      </section>

      {/* FAKTA */}
      <section className="border-y border-white/10 bg-white/[0.02]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-white/10 px-5 py-8 text-center md:grid-cols-4 md:divide-x">
          {[['17', 'blok siap pakai'], ['5', 'template industri'], ['0', 'baris kode diperlukan'], ['1', 'dashboard untuk semuanya']].map(([v, l]) => (
            <div key={l} className="py-2"><div className="text-3xl font-extrabold tracking-tight">{v}</div><div className="text-sm text-neutral-500">{l}</div></div>
          ))}
        </div>
      </section>

      {/* GALERI: halaman asli pelanggan, dikurasi admin */}
      {showGallery && gallery && (
        <section id="galeri" className="scroll-mt-16 px-5 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <Eyebrow>Dibuat dengan {APP_NAME}</Eyebrow>
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Halaman asli dari pengguna kami</h2>
                <p className="mt-3 text-neutral-400">Kedai, jasa, lembaga, sampai undangan — semuanya dibuat sendiri tanpa coding. Klik untuk melihat langsung.</p>
              </div>
              <Link to="/galeri" className="lk-btn-dark">Lihat semua<ArrowRight className="h-4 w-4" /></Link>
            </div>
            <GalleryGrid items={gallery} />
          </div>
        </section>
      )}

      {/* MASALAH */}
      <section className="px-5 py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>Masalahnya</Eyebrow>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Iklan jalan, chat sepi. Atau ramai, tapi tidak tahu dari mana.</h2>
            <p className="mt-4 text-neutral-400">Banyak bisnis mengarahkan iklan ke profil media sosial atau website lama yang lambat. Penawaran tidak jelas, tombol aksi tersembunyi, dan tidak ada catatan siapa yang tertarik.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['Halaman lambat & berantakan', 'Pengunjung pergi sebelum membaca penawaran.'],
              ['Ubah harga harus minta tolong', 'Promo telat tayang, momen penjualan lewat.'],
              ['Leads tercecer di chat', 'Calon pembeli lupa di-follow-up.'],
              ['Tidak tahu iklan mana yang efektif', 'Anggaran habis di kanal yang tidak menghasilkan.'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-5">
                <X className="mb-2 h-5 w-5 text-red-500" /><div className="font-semibold">{t}</div><div className="mt-1 text-sm text-neutral-400">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CARA KERJA */}
      <section id="cara-kerja" className="scroll-mt-16 border-y border-white/10 bg-black px-5 py-20 text-white">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">Cara kerja</div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Dari ide ke halaman yang menghasilkan dalam tiga langkah</h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              [MousePointerClick, 'Pilih template', 'Jasa, toko, produk digital, event — atau mulai dari kosong. Semua sudah rapi di HP.'],
              [Palette, 'Ketik & sesuaikan', 'Klik teks untuk mengubahnya, atur warna dan gaya per bagian, tambahkan katalog atau formulir.'],
              [Rocket, 'Terbitkan & ukur', 'Satu klik online. Leads masuk ke CRM, analitik menunjukkan sumber yang paling menghasilkan.'],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof Rocket
              return (
                <div key={i} className="relative rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"><I className="h-5 w-5" /></div>
                    <span className="text-4xl font-extrabold text-white/10">0{i + 1}</span>
                  </div>
                  <div className="text-lg font-bold">{t as string}</div>
                  <p className="mt-2 text-sm text-neutral-500">{d as string}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* PRODUK */}
      <section id="produk" className="scroll-mt-16 px-5 py-20">
        <div className="mx-auto max-w-6xl space-y-24">
          {DEEP.map((d, i) => (
            <div key={d.eyebrow} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={i % 2 ? 'lg:order-2' : ''}>
                <Eyebrow>{d.eyebrow}</Eyebrow>
                <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{d.title}</h3>
                <ul className="mt-6 space-y-3">
                  {d.points.map((p) => <li key={p} className="flex gap-3 text-neutral-300"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10"><Check className="h-3 w-3 text-white" /></span>{p}</li>)}
                </ul>
              </div>
              <div className={i % 2 ? 'lg:order-1' : ''}>{d.mock}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FITUR LAIN */}
      <section className="border-y border-white/10 bg-white/[0.02] px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <Eyebrow>Semua yang dibutuhkan</Eyebrow>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Fitur kelas profesional, tetap sederhana</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [CalendarClock, 'Jadwal terbit', 'Siapkan promo hari ini, tayang otomatis besok jam 00.00.'],
              [Lock, 'Pratinjau rahasia', 'Bagikan draf ke klien atau atasan sebelum terbit.'],
              [Layers, 'Bagian global', 'Ubah navbar atau footer sekali, semua halaman ikut.'],
              [History, 'Riwayat versi', 'Kembali ke versi kemarin dalam satu klik.'],
              [Globe, 'Domain sendiri', `Atau subdomain gratis namaanda.${ROOT_DOMAIN}.`],
              [Smartphone, 'Rapi di semua layar', 'Pratinjau HP & atur bagian khusus HP/desktop.'],
              [ShoppingBag, 'Order via WhatsApp', 'Pesan otomatis berisi produk & data pembeli.'],
              [Plug, 'Integrasi', 'Meta Pixel, TikTok Pixel, GA4, GTM, dan webhook ke tools favorit.'],
              [FileStack, 'Situs multi-halaman', 'Tambah halaman Tentang, Layanan, Kontak — menu tersambung otomatis.'],
              [Newspaper, 'Blog siap SEO', 'Halaman /blog dengan pencarian, sitemap, dan data terstruktur Google.'],
              [MessageSquare, 'Review klien', 'Klien berkomentar & menyetujui langsung di halaman, tanpa akun.'],
              [Users, 'Kerja tim', 'Undang tim, wajibkan persetujuan sebelum terbit, kunci bagian penting.'],
              [Images, '494 foto gratis', 'Koleksi foto pilihan 30 kategori + pencarian jutaan foto Unsplash.'],
              [Languages, 'Bahasa Inggris', 'Dasbor & halaman berbahasa Inggris untuk pasar internasional.'],
              [LayoutTemplate, 'Galeri komunitas', 'Pakai template buatan pengguna lain, atau bagikan desain Anda.'],
              [Gift, 'Ajak teman', 'Dapat bonus masa aktif setiap teman yang berlangganan.'],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Rocket
              return (
                <div key={t as string} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                  <I className="h-5 w-5 text-white" />
                  <div className="mt-3 font-bold">{t as string}</div>
                  <p className="mt-1 text-sm text-neutral-400">{d as string}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* SOLUSI */}
      <section id="solusi" className="scroll-mt-16 px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <Eyebrow>Solusi</Eyebrow>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Dibuat untuk cara bisnis Indonesia berjualan</h2>
          </div>
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            {USE_CASES.map((u) => (
              <button key={u.id} onClick={() => setUc(u.id)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${uc === u.id ? 'bg-white text-neutral-950' : 'bg-white/5 text-neutral-400 hover:bg-white/10'}`}>
                <u.icon className="h-4 w-4" />{u.label}
              </button>
            ))}
          </div>
          <div className="grid items-center gap-8 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-8 md:grid-cols-[1.2fr_1fr] md:p-12">
            <div>
              <h3 className="text-2xl font-extrabold tracking-tight">{useCase.title}</h3>
              <p className="mt-3 text-neutral-400">{useCase.text}</p>
              <Link to={start} className="lk-btn-light mt-6">Coba untuk {useCase.label.toLowerCase()}<ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {useCase.blocks.map((b) => <div key={b} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm font-semibold"><Check className="mb-2 h-4 w-4 text-emerald-400" />{b}</div>)}
            </div>
          </div>
        </div>
      </section>

      {/* PERBANDINGAN */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <Eyebrow>Perbandingan</Eyebrow>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Kenapa tidak website builder biasa atau jasa developer?</h2>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="bg-white/[0.03] text-left">
                  <th className="p-4 font-semibold text-neutral-500" />
                  <th className="bg-white p-4 font-bold text-neutral-950">{APP_NAME}</th>
                  <th className="p-4 font-semibold text-neutral-300">Website builder umum</th>
                  <th className="p-4 font-semibold text-neutral-300">Jasa developer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {COMPARE.map(([k, a, b, c]) => (
                  <tr key={k}>
                    <td className="p-4 font-medium text-neutral-300">{k}</td>
                    <td className="bg-white/[0.06] p-4 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-white" />{a}</span></td>
                    <td className="p-4 text-neutral-400">{b}</td>
                    <td className="p-4 text-neutral-400">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-center text-xs text-neutral-500">Perbandingan umum berdasarkan kategori layanan, bukan produk tertentu.</p>
        </div>
      </section>

      {/* HARGA */}
      <section id="harga" className="scroll-mt-16 border-y border-white/10 bg-white/[0.02] px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>Harga</Eyebrow>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Harga transparan, tumbuh bersama bisnis Anda</h2>
            <p className="mt-3 text-neutral-400">Mulai gratis. Tanpa kontrak, tanpa biaya tersembunyi.</p>
            {promoCode && (
              <div className="mt-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-sm text-emerald-300">
                  <Ticket className="h-4 w-4" />Kode <b className="font-mono tracking-wider">{promoCode}</b> akan dipakai otomatis saat checkout
                </span>
              </div>
            )}
            <div className="mt-6 inline-flex items-center gap-1 rounded-full bg-white/5 p-1 ring-1 ring-white/10">
              <button onClick={() => setMonths(1)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${months === 1 ? 'bg-white text-neutral-950' : 'text-neutral-400'}`}>Bulanan</button>
              <button onClick={() => setMonths(12)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${months === 12 ? 'bg-white text-neutral-950' : 'text-neutral-400'}`}>Tahunan {yearlyLabel && <span className="text-emerald-500">{yearlyLabel}</span>}</button>
            </div>
          </div>
          <div className={`mt-10 grid gap-5 sm:grid-cols-2 ${plans.visible.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
            {plans.visible.map((p) => {
              const hl = p.highlight
              const price = priceFor(p, months)
              return (
                <div key={p.id} className={`relative flex flex-col rounded-2xl p-7 ${hl ? 'bg-white text-neutral-950 shadow-2xl shadow-white/10' : 'bg-white/[0.03] ring-1 ring-white/10'}`}>
                  {hl && <span className="absolute -top-3 left-7 rounded-full bg-neutral-950 px-3 py-1 text-xs font-bold text-white ring-1 ring-white/20">Rekomendasi</span>}
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold">{p.name}</h3>
                    {promoActive(p) && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{p.promo_label || 'Promo'}</span>}
                  </div>
                  <p className="text-sm text-neutral-500">{p.tagline}</p>
                  {promoActive(p) && <div className={`mt-4 text-sm line-through ${hl ? 'text-neutral-400' : 'text-neutral-500'}`}>{rupiah(normalPriceFor(p, months))}</div>}
                  <div className={`${promoActive(p) ? '' : 'mt-5'} flex flex-wrap items-baseline gap-x-1`}><span className={`${plans.visible.length >= 4 ? 'text-3xl' : 'text-4xl'} font-extrabold tracking-tight`}>{rupiah(price)}</span>{p.price > 0 && <span className="text-neutral-500">/{months === 12 ? 'tahun' : 'bulan'}</span>}</div>
                  {months === 12 && p.price > 0 && <div className="text-xs font-semibold text-emerald-500">setara {rupiah(Math.round(price / 12))}/bulan</div>}
                  {promoActive(p) && p.promo_until && <div className="mt-1 text-xs font-semibold text-red-500">Berakhir {new Date(p.promo_until).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}</div>}
                  <Link to={start} className={`mt-6 ${hl ? 'btn bg-neutral-950 text-white hover:bg-neutral-800' : 'lk-btn-light'} py-2.5`}>{p.price ? `Pilih ${p.name}` : 'Mulai gratis'}</Link>
                  <ul className="mt-6 space-y-2.5 text-sm">
                    {planBullets(p).map((f) => <li key={f} className="flex gap-2"><Check className={`h-4 w-4 shrink-0 ${hl ? 'text-neutral-950' : 'text-white'}`} />{f}</li>)}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* KEAMANAN */}
      <section className="px-5 py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <Eyebrow>Keamanan & keandalan</Eyebrow>
            <h2 className="text-3xl font-extrabold tracking-tight">Data bisnis Anda, terlindungi dengan standar yang tepat</h2>
            <p className="mt-4 text-neutral-400">Dibangun dan dikelola oleh {STUDIO_NAME}, dengan infrastruktur modern yang dipakai perusahaan teknologi.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              [ShieldCheck, 'Isolasi data per akun', 'Row Level Security di database: akun lain tidak bisa membaca data Anda.'],
              [Server, 'PostgreSQL terkelola', 'Database andal di infrastruktur cloud terkelola.'],
              [Lock, 'HTTPS di semua halaman', 'Sertifikat SSL otomatis untuk subdomain dan domain sendiri.'],
              [Database, 'Data milik Anda', 'Ekspor leads ke CSV dan sambungkan webhook kapan saja.'],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Rocket
              return <div key={t as string} className="rounded-xl border border-white/10 bg-white/[0.03] p-5"><I className="h-5 w-5 text-emerald-400" /><div className="mt-3 font-bold">{t as string}</div><p className="mt-1 text-sm text-neutral-400">{d as string}</p></div>
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-16 border-y border-white/10 bg-white/[0.02] px-5 py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <Eyebrow>FAQ</Eyebrow>
            <h2 className="text-3xl font-extrabold tracking-tight">Pertanyaan yang sering diajukan</h2>
            <p className="mt-4 text-neutral-400">Belum menemukan jawaban? Tim kami siap membantu.</p>
            <a href={`https://wa.me/${ADMIN_WA}`} target="_blank" rel="noreferrer" className="lk-btn-dark mt-5"><MessageCircle className="h-4 w-4" />Tanya via WhatsApp</a>
          </div>
          <div>{FAQS.map(([q, a]) => <Faq key={q} q={q} a={a} />)}</div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] px-8 py-16 text-center text-white">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Halaman pertama Anda bisa online hari ini.</h2>
            <p className="mx-auto mt-3 max-w-xl text-neutral-400">Mulai gratis, tanpa kartu kredit. Upgrade saat bisnis Anda siap tumbuh.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to={start} className="lk-btn-light px-6 py-3 text-base">Buat landing page gratis<ArrowRight className="h-4 w-4" /></Link>
              <a href={`https://wa.me/${ADMIN_WA}`} target="_blank" rel="noreferrer" className="lk-btn-dark px-6 py-3 text-base">Bicara dengan tim</a>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 px-5 py-14">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Logo inverted />
            <p className="mt-3 max-w-xs text-sm text-neutral-500">Platform landing page, CMS, dan CRM leads untuk UMKM, penyedia jasa, kreator, dan agensi di Indonesia.</p>
          </div>
          <div>
            <div className="mb-3 text-sm font-bold">Produk</div>
            <ul className="space-y-2 text-sm text-neutral-400">
              {[['Fitur', '#produk'], ['Cara kerja', '#cara-kerja'], ['Harga', '#harga'], ['Contoh halaman', '']].map(([l, h]) => (
                <li key={l}>{h ? <a href={h} onClick={(e) => go(e, h)} className="hover:text-white">{l}</a> : <Link to="/p/contoh-jasa" className="hover:text-white">{l}</Link>}</li>
              ))}
              <li><Link to="/galeri" className="hover:text-white">Galeri pengguna</Link></li>
              <li><Link to="/bantuan#video" className="hover:text-white">Video panduan</Link></li>
            </ul>
          </div>
          <div>
            <div className="mb-3 text-sm font-bold">Perusahaan</div>
            <ul className="space-y-2 text-sm text-neutral-400">
              <li>{STUDIO_NAME}</li>
              <li><a href={`https://wa.me/${ADMIN_WA}`} target="_blank" rel="noreferrer" className="hover:text-white">Hubungi kami</a></li>
              <li><Link to="/bantuan" className="hover:text-white">Pusat bantuan</Link></li>
            </ul>
          </div>
          <div>
            <div className="mb-3 text-sm font-bold">Legal</div>
            <ul className="space-y-2 text-sm text-neutral-400">
              <li><Link to="/syarat" className="hover:text-white">Syarat & Ketentuan</Link></li>
              <li><Link to="/privasi" className="hover:text-white">Kebijakan Privasi</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-6xl flex-wrap justify-between gap-2 border-t border-white/10 pt-6 text-xs text-neutral-500">
          <span>© {new Date().getFullYear()} {APP_NAME} · {STUDIO_NAME}. Hak cipta dilindungi.</span>
          <span className="inline-flex items-center gap-1"><Inbox className="h-3 w-3" /><BarChart3 className="h-3 w-3" />Dibuat di Indonesia</span>
        </div>
      </footer>
    </div>
  )
}
