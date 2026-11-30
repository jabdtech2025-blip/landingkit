import type { LeadStatus, Plan } from './types'

export const APP_NAME = 'LandingKit'
export const STUDIO_NAME = 'SyababHacks Studio'
export const ROOT_DOMAIN = (import.meta.env.VITE_ROOT_DOMAIN as string) || 'landingkit.id'
/** Payment gateway aktif: 'midtrans' atau kosong (hanya transfer manual) */
export const PAYMENT_GATEWAY = ((import.meta.env.VITE_PAYMENT_GATEWAY as string) || '').toLowerCase()
export const ADMIN_WA = (import.meta.env.VITE_ADMIN_WA as string) || '6281234567890'

// Rekening tujuan transfer untuk tagihan (ubah sesuai milik Anda)
export const BANK = {
  name: (import.meta.env.VITE_BANK_NAME as string) || 'BSI',
  account: (import.meta.env.VITE_BANK_ACCOUNT as string) || '7123456789',
  holder: (import.meta.env.VITE_BANK_HOLDER as string) || 'SyababHacks Studio',
}

/** Paket bawaan — dipakai saat database belum berisi paket & sebagai data awal demo.
 *  Setelah aplikasi berjalan, paket dikelola di Superadmin → Paket. */
export const DEFAULT_PLANS: Plan[] = [
  {
    id: 'free', name: 'Gratis', tagline: 'Untuk mencoba & usaha baru', price: 0, yearly_months: 10, sort: 0, highlight: false, active: true,
    pages: 1, collections: 1, entries: 20, versions: 3,
    badge: true, custom_domain: false, csv: false, sources: false, integrations: false, custom_css: false, schedule: false,
    features: ['1 landing page', 'Subdomain gratis', 'Form leads + CRM', 'Analitik dasar', '1 koleksi konten (20 entri)', 'Riwayat 3 versi', 'Badge "Dibuat dengan LandingKit"'],
    promo_price: null, promo_label: '', promo_until: null,
  },
  {
    id: 'pro', name: 'Pro', tagline: 'Untuk bisnis yang serius beriklan', price: 49000, yearly_months: 10, sort: 1, highlight: true, active: true,
    pages: 5, collections: 10, entries: 500, versions: 30,
    badge: false, custom_domain: true, csv: true, sources: true, integrations: true, custom_css: true, schedule: true,
    features: ['5 landing page', 'Tanpa badge', 'Domain sendiri', '10 koleksi konten (500 entri)', 'Jadwal terbit & CSS kustom', 'Sumber trafik & klik tombol', 'Meta Pixel, GA4, webhook', 'Ekspor CSV', 'Riwayat 30 versi'],
    promo_price: null, promo_label: '', promo_until: null,
  },
  {
    id: 'bisnis', name: 'Bisnis', tagline: 'Untuk agensi & multi-brand', price: 149000, yearly_months: 10, sort: 2, highlight: false, active: true,
    pages: 25, collections: 50, entries: 5000, versions: 30,
    badge: false, custom_domain: true, csv: true, sources: true, integrations: true, custom_css: true, schedule: true,
    features: ['25 landing page', 'Semua fitur Pro', '50 koleksi (5.000 entri)', 'Cocok untuk agensi', 'Prioritas dukungan'],
    promo_price: null, promo_label: '', promo_until: null,
  },
]

type PricePart = Pick<Plan, 'price' | 'yearly_months'> & Partial<Pick<Plan, 'promo_price' | 'promo_until'>>

/** Apakah promo paket sedang berlaku (sama dengan plan_current_price() di database) */
export const promoActive = (plan: PricePart) =>
  plan.promo_price != null && plan.promo_price < plan.price && (!plan.promo_until || new Date(plan.promo_until) > new Date())

/** Harga untuk 1 atau 12 bulan — sudah termasuk promo bila aktif */
export const priceFor = (plan: PricePart, months: number) =>
  (promoActive(plan) ? plan.promo_price! : plan.price) * (months >= 12 ? plan.yearly_months : months)

/** Harga normal (tanpa promo) untuk ditampilkan dicoret */
export const normalPriceFor = (plan: PricePart, months: number) => plan.price * (months >= 12 ? plan.yearly_months : months)

/** Fitur yang bisa dinyalakan per paket (untuk editor superadmin) */
export const PLAN_FLAGS: { key: keyof Plan; label: string; hint: string }[] = [
  { key: 'custom_domain', label: 'Domain sendiri', hint: 'Halaman tampil di domain milik pelanggan' },
  { key: 'integrations', label: 'Integrasi', hint: 'Meta Pixel, GA4, webhook leads' },
  { key: 'sources', label: 'Analitik lanjutan', hint: 'Sumber trafik, tombol terpopuler, konversi per sumber' },
  { key: 'csv', label: 'Ekspor CSV', hint: 'Unduh leads ke spreadsheet' },
  { key: 'schedule', label: 'Jadwal terbit', hint: 'Halaman berganti otomatis pada waktu tertentu' },
  { key: 'custom_css', label: 'CSS kustom', hint: 'Tambahan gaya bebas per halaman' },
  { key: 'badge', label: 'Tampilkan badge LandingKit', hint: 'Badge kecil "Dibuat dengan LandingKit" di halaman' },
]

export const PLAN_LIMITS: { key: 'pages' | 'collections' | 'entries' | 'versions'; label: string }[] = [
  { key: 'pages', label: 'Landing page' }, { key: 'collections', label: 'Koleksi' },
  { key: 'entries', label: 'Entri koleksi' }, { key: 'versions', label: 'Riwayat versi / halaman' },
]

export const LEAD_STATUSES: { id: LeadStatus; label: string; cls: string }[] = [
  { id: 'baru', label: 'Baru', cls: 'bg-sky-100 text-sky-800' },
  { id: 'dihubungi', label: 'Dihubungi', cls: 'bg-violet-100 text-violet-800' },
  { id: 'negosiasi', label: 'Negosiasi', cls: 'bg-amber-100 text-amber-800' },
  { id: 'deal', label: 'Deal', cls: 'bg-emerald-100 text-emerald-800' },
  { id: 'batal', label: 'Batal', cls: 'bg-slate-200 text-slate-600' },
]

export const rupiah = (n: number) => (n === 0 ? 'Rp0' : 'Rp' + n.toLocaleString('id-ID'))

export const RESERVED_SLUGS = ['www', 'app', 'admin', 'api', 'dashboard', 'login', 'mail', 'p']
