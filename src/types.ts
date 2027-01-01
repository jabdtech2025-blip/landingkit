export type BlockType =
  | 'navbar'
  | 'hero'
  | 'features'
  | 'about'
  | 'stats'
  | 'products'
  | 'collection'
  | 'gallery'
  | 'video'
  | 'countdown'
  | 'pricing'
  | 'testimonials'
  | 'faq'
  | 'cta'
  | 'form'
  | 'contact'
  | 'footer'
  | 'text'
  | 'steps'
  | 'logos'
  | 'team'
  | 'embed'
  | 'spacer'
  | 'cover'
  | 'music'
  | 'gift'
  | 'eventinfo'
  | 'wishes'
  | 'compare'
  | 'tabs'
  | 'beforeafter'
  | 'slider'
  | 'quiz'
  | 'schedule'
  | 'table'
  | 'downloads'
  | 'locations'
  | 'calculator'
  | 'share'

export type Item = Record<string, string>

export interface BlockStyle {
  bg?: 'default' | 'muted' | 'primary' | 'dark' | 'image' | 'custom' | 'gradient'
  bgImage?: string
  /** video latar (mp4/webm, https) — diputar tanpa suara di atas gambar latar */
  bgVideo?: string
  /** 'no' = di layar HP hanya gambar latar (hemat kuota) */
  bgVideoMobile?: 'yes' | 'no'
  overlay?: string // 0–90 (%)
  bgColor?: string
  gradFrom?: string
  gradTo?: string
  gradAngle?: string
  text?: 'auto' | 'light' | 'dark'
  width?: 'auto' | 'narrow' | 'normal' | 'wide' | 'full'
  divider?: 'none' | 'top' | 'bottom' | 'both'
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  align?: 'auto' | 'left' | 'center'
  anim?: 'none' | 'fade' | 'up' | 'zoom'
  show?: 'all' | 'desktop' | 'mobile'
  anchor?: string
  /** A/B test bagian: bagian ini adalah versi B dari bagian ber-id ini */
  abOf?: string
  /** warna teks bebas (hex) */
  textColor?: string
  /** warna judul bagian (hex) */
  headingColor?: string
  /** warna tombol utama khusus bagian ini (hex) */
  btnColor?: string
  /** ukuran judul khusus bagian ini */
  /** ukuran judul khusus HP */
  titleScaleMobile?: 'auto' | 'sm' | 'md' | 'lg'
  /** perataan khusus HP */
  alignMobile?: 'auto' | 'left' | 'center'
  titleScale?: 'auto' | 'sm' | 'md' | 'lg' | 'xl'
  /** jarak atas-bawah khusus HP */
  paddingMobile?: 'auto' | 'none' | 'sm' | 'md' | 'lg'
  /** tinggi minimum bagian */
  minH?: 'auto' | 'sm' | 'md' | 'lg' | 'screen'
  /** sudut membulat + jarak tepi (bagian tampil seperti kartu) */
  rounded?: 'none' | 'md' | 'xl'
  /** gambar latar tetap saat scroll */
  parallax?: 'yes' | 'no'
}

export interface Block {
  id: string
  type: BlockType
  hidden?: boolean
  /** Jika diisi, isi & gaya diambil dari bagian global (dipakai bersama banyak halaman) */
  globalId?: string
  style?: BlockStyle
  /** Dikunci pemilik (paket agensi): anggota tim tidak bisa mengubah/menghapus */
  locked?: boolean
  props: Record<string, string | Item[]>
}

export interface ThemeColors {
  bg?: string
  surface?: string
  text?: string
  muted?: string
  border?: string
  accent?: string
}

export interface ButtonTheme {
  shape?: 'square' | 'rounded' | 'pill'
  style?: 'solid' | 'outline' | 'soft' | 'gradient'
  size?: 'sm' | 'md' | 'lg'
  shadow?: boolean
  uppercase?: boolean
}

export interface Theme {
  primary: string
  /** tombol terang/gelap untuk pengunjung (mode lawan memakai palet bawaan + warna utama) */
  visitorDark?: boolean
  /** Font isi */
  font: string
  headingFont?: string
  radius: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  mode: 'light' | 'dark'
  colors?: ThemeColors
  scale?: 'sm' | 'md' | 'lg' | 'xl'
  headingWeight?: '500' | '600' | '700' | '800' | '900'
  headingTracking?: 'tight' | 'normal' | 'wide'
  headingCase?: 'normal' | 'upper'
  lineHeight?: 'tight' | 'normal' | 'relaxed'
  button?: ButtonTheme
  card?: 'flat' | 'bordered' | 'shadow' | 'glass'
  container?: 'narrow' | 'normal' | 'wide' | 'full'
  spacing?: 'compact' | 'normal' | 'airy'
  anim?: 'none' | 'fade' | 'up' | 'zoom'
  pattern?: 'none' | 'dots' | 'grid' | 'glow'
  /** ikut berubah saat gaya merek akun diubah */
  followBrand?: boolean
}

export interface Seo {
  title: string
  description: string
  whatsapp: string
  /** WhatsApp bergilir: nomor admin tambahan, satu per baris ("Nama | 6281…" atau nomor saja) */
  waTeam?: string
  ogImage?: string
  favicon?: string
  /** jangan tampil di mesin pencari */
  noindex?: boolean
  /** pemilik mengizinkan halaman tampil di galeri "Dibuat dengan Lamankit" (tetap dikurasi admin) */
  gallery?: boolean
}

/** Widget konversi tingkat halaman */
export interface Widgets {
  /** Tombol WhatsApp melayang */
  wa?: { enabled?: boolean; text?: string; label?: string; position?: 'right' | 'left' }
  /** Bar tombol menempel di bawah layar */
  stickyBar?: { enabled?: boolean; text?: string; cta?: string; link?: string; show?: 'mobile' | 'all'; after?: string }
  /** Popup */
  popup?: {
    enabled?: boolean
    trigger?: 'delay' | 'exit' | 'scroll'
    delay?: string
    scroll?: string
    title?: string
    text?: string
    image?: string
    cta?: string
    link?: string
    frequency?: 'session' | 'day' | 'always'
    start?: string
    end?: string
  }
}

/** A/B test judul hero */
export interface AbTest {
  enabled?: boolean
  blockId?: string
  title?: string
  subtitle?: string
  cta?: string
}

/** Keranjang & pemesanan langsung dari katalog */
export interface CartSettings {
  enabled?: boolean
  /** metode bayar yang ditawarkan, dipisah koma */
  methods?: string
  /** ongkir: 'wa' (dihitung via WA), 'flat', 'free' */
  shipping?: 'wa' | 'flat' | 'free' | 'none'
  flatFee?: string
  minFree?: string
  note?: string
  askAddress?: 'yes' | 'no'
  /** kode kupon, satu per baris: "HEMAT10 | 10%" atau "ONGKIR | Rp15.000 | min 150000" */
  coupons?: string
}

export interface Tracking {
  metaPixel?: string
  ga4?: string
  tiktokPixel?: string
  /** Google Tag Manager, mis. GTM-ABC123 */
  gtm?: string
  /** minta persetujuan cookie dulu; piksel baru dimuat setelah pengunjung setuju */
  consent?: boolean
  consentText?: string
  /** link kebijakan privasi di banner */
  consentLink?: string
}

export interface PageContent {
  theme: Theme
  seo: Seo
  tracking?: Tracking
  customCss?: string
  /** kode tambahan di <head> (meta verifikasi, live chat). Hanya aktif di domain sendiri yang terverifikasi */
  headCode?: string
  widgets?: Widgets
  abtest?: AbTest
  /** Bahasa teks sistem halaman publik (v9). Bawaan: Indonesia */
  lang?: 'id' | 'en'
  cart?: CartSettings
  /** (halaman utama situs) pengalihan, satu per baris: "/lama -> /baru" atau "/promo -> https://…" */
  redirects?: string
  /** (halaman utama situs) isi halaman 404 */
  notFound?: { title?: string; text?: string; cta?: string }
  blocks: Block[]
}

export interface Page {
  id: string
  owner_id: string
  title: string
  slug: string
  /** hash kata sandi halaman (bcrypt); kosong = terbuka untuk umum */
  access_hash?: string | null
  /** Draf yang sedang diedit */
  content: PageContent
  /** Versi yang tampil ke publik */
  published_content: PageContent | null
  published: boolean
  published_at: string | null
  scheduled_content: PageContent | null
  scheduled_at: string | null
  preview_token: string
  custom_domain: string | null
  /** domain sudah diverifikasi lewat DNS TXT */
  domain_verified?: boolean
  domain_token?: string | null
  /** diajukan anggota tim untuk diterbitkan */
  review_requested_at?: string | null
  review_requested_by?: string | null
  webhook_url: string | null
  views: number
  created_at: string
  updated_at: string
  /** Subhalaman situs: halaman utama & alamat /path (null = halaman utama/tunggal) */
  parent_id?: string | null
  sub_path?: string | null
  sort?: number
}

export type PlanId = string

/** Paket langganan — dikelola superadmin (tabel plans) */
export interface Plan {
  id: PlanId
  name: string
  tagline: string
  price: number
  /** Jumlah bulan yang dibayar untuk langganan 12 bulan (10 = hemat 2 bulan) */
  yearly_months: number
  sort: number
  highlight: boolean
  active: boolean
  pages: number
  /** Subhalaman per situs (v9) */
  subpages?: number
  collections: number
  entries: number
  versions: number
  badge: boolean
  custom_domain: boolean
  csv: boolean
  sources: boolean
  integrations: boolean
  custom_css: boolean
  schedule: boolean
  /** fitur agensi: kunci bagian (v9) */
  agency?: boolean
  features: string[]
  /** Jumlah anggota tim yang bisa diundang */
  team_seats?: number
  /** 'monthly' = langganan; 'once' = bayar sekali untuk once_days hari (mis. undangan per acara) */
  billing?: 'monthly' | 'once'
  once_days?: number
  /** Harga promo per bulan (null = tidak ada promo) */
  promo_price: number | null
  promo_label: string
  promo_until: string | null
}

export interface Voucher {
  id: string
  code: string
  description: string
  kind: 'percent' | 'fixed'
  value: number
  max_discount: number | null
  /** Kosong = semua paket berbayar */
  plans: string[]
  period: 'any' | 'monthly' | 'yearly'
  starts_at: string | null
  ends_at: string | null
  max_uses: number | null
  per_user: number
  new_customers_only: boolean
  active: boolean
  created_at: string
}

export interface VoucherQuote {
  ok: boolean
  message?: string
  code?: string
  label?: string
  normal?: number
  subtotal?: number
  discount?: number
  total?: number
}

export interface Profile {
  id: string
  email: string
  full_name: string
  plan: PlanId
  plan_until: string | null
  is_admin: boolean
  suspended: boolean
  created_at: string
  brand?: Brand | null
  notify?: NotifySettings | null
  trial_used?: boolean
  /** anggota tim harus mengajukan review sebelum terbit */
  require_review?: boolean
}

/** Identitas merek akun — dipakai untuk semua halaman baru */
export interface Brand {
  name?: string
  logo?: string
  favicon?: string
  primary?: string
  accent?: string
  font?: string
  headingFont?: string
  whatsapp?: string
  email?: string
  address?: string
  instagram?: string
  /** gaya merek global: dipakai halaman yang "mengikuti gaya merek" */
  radius?: Theme['radius']
  buttonShape?: ButtonTheme['shape']
  buttonStyle?: ButtonTheme['style']
  headingWeight?: Theme['headingWeight']
  card?: Theme['card']
}

/** Notifikasi lead baru (dikirim server, butuh layanan WA/email dikonfigurasi admin) */
export interface NotifySettings {
  email?: string
  wa?: string
  onLead?: boolean
  onOrder?: boolean
}

export interface TeamMember {
  owner_id: string
  member_id: string | null
  email: string
  role: 'editor' | 'viewer'
  status: 'pending' | 'active'
  created_at: string
}

/** Ruang kerja yang bisa diakses pengguna (milik sendiri atau sebagai anggota tim) */
export interface Workspace {
  owner_id: string
  name: string
  email: string
  role: 'owner' | 'editor' | 'viewer'
}

export interface AbuseReport {
  id: string
  page_id: string
  page_slug: string
  page_title: string
  reason: string
  detail: string
  contact: string
  status: 'open' | 'resolved'
  created_at: string
}

export interface PageComment {
  id: string
  page_id?: string
  block_id: string | null
  author_id?: string | null
  author_name: string
  /** comment = komentar biasa · approval = klien menyetujui · review = diajukan terbit · return = dikembalikan pemilik */
  kind: 'comment' | 'approval' | 'review' | 'return'
  body: string
  resolved: boolean
  created_at: string
}

export interface UserSection {
  id: string
  owner_id: string
  name: string
  block: Block
  created_at: string
}

export interface UserTemplate {
  id: string
  owner_id: string
  name: string
  content: PageContent
  created_at: string
  /** dibagikan ke galeri komunitas (v9) */
  shared?: boolean
  description?: string
  category?: string
  author_name?: string
  uses?: number
}

/** Template di galeri komunitas (salinan publik yang sudah dibersihkan) */
/** Kartu galeri "Dibuat dengan Lamankit" (v9.11) */
export interface GalleryCard {
  id: string; slug: string; custom_domain: string | null; domain_verified?: boolean
  title: string; description: string; image: string; category: string; featured: boolean
}
export type GalleryStatus = 'pending' | 'shown' | 'hidden'
export interface AdminGalleryItem extends GalleryCard {
  status: GalleryStatus; sort: number; eligible: boolean; owner_email: string | null; published_at: string | null
}

export interface CommunityTemplate {
  id: string; name: string; description: string; category: string; author_name: string; uses: number; content: PageContent; mine: boolean
}

export interface ReferralInfo { code: string; reward_days: number; signups: number; rewarded: number; days_earned: number; bonus_pending: number }

export type LeadStatus = 'baru' | 'dihubungi' | 'negosiasi' | 'deal' | 'batal'

export interface Lead {
  id: string
  page_id: string
  owner_id: string
  data: Record<string, string>
  status: LeadStatus
  notes: string
  source: string
  created_at: string
}

export type EventType = 'view' | 'click' | 'lead'

export interface PageEvent {
  id: string
  page_id: string
  type: EventType
  source: string
  label: string
  created_at: string
}

export interface PageVersion {
  id: string
  page_id: string
  title: string
  label: string
  content: PageContent
  created_at: string
}

export interface Invoice {
  id: string
  number: string
  user_id: string
  email: string
  plan: PlanId
  months: number
  amount: number
  status: 'unpaid' | 'paid' | 'cancelled'
  gateway?: 'manual' | 'midtrans'
  subtotal?: number | null
  discount?: number
  voucher_code?: string | null
  payment_url?: string | null
  gateway_status?: string | null
  created_at: string
  paid_at: string | null
}

export interface AuditLog {
  id: string
  actor_email: string
  action: string
  detail: string
  created_at: string
}

export interface PlatformSettings {
  announcement: string
  /** masa coba untuk pengguna baru (0 = nonaktif) */
  trial_days?: number
  /** paket yang dicoba */
  trial_plan?: string
  /** formulir publik hanya diterima lewat verifikasi Cloudflare Turnstile */
  turnstile_required?: boolean
  /** identitas penagih di invoice & kuitansi (v9) */
  billing_name?: string
  billing_address?: string
  billing_email?: string
  billing_phone?: string
  billing_tax_id?: string
  billing_note?: string
}

/** Ringkasan bisnis untuk dasbor admin (v9) */
export interface AdminOverview {
  users_total: number; users_new_30d: number; users_new_7d: number; paying: number; trials: number
  by_plan: { plan: string; n: number }[]
  revenue_this_month: number; revenue_last_month: number; mrr: number
  revenue_12m: { month: string; amount: number }[]; signups_12w: { week: string; n: number }[]
  invoices_unpaid: number; invoices_unpaid_amount: number; pages_total: number; pages_published: number
  leads_30d: number; views_30d: number; reports_open: number; churn_30d: number
}

export interface GlobalSection {
  id: string
  owner_id: string
  name: string
  block: Block
  updated_at: string
}

export interface MediaItem {
  id: string
  owner_id: string
  url: string
  storage?: 'supabase' | 'r2'
  path: string
  name: string
  size: number
  created_at: string
}

export type FieldKind = 'text' | 'longtext' | 'number' | 'price' | 'image' | 'url' | 'date' | 'boolean'

export interface CollectionField {
  key: string
  label: string
  type: FieldKind
}

export interface Collection {
  id: string
  owner_id: string
  name: string
  slug: string
  fields: CollectionField[]
  created_at: string
}

export interface Entry {
  id: string
  collection_id: string
  owner_id: string
  slug: string
  data: Record<string, string>
  status: 'draft' | 'published'
  sort: number
  created_at: string
  updated_at: string
}

export interface CollectionData {
  collection: Collection
  entries: Entry[]
}

/** Halaman publik: konten yang tampil + data pendukung */
/** Navigasi situs multi-halaman */
export interface SiteInfo { root_slug: string; root_title: string; pages: { title: string; path: string }[] }

export interface PublicPage {
  page: Pick<Page, 'id' | 'title' | 'slug' | 'owner_id'> & { content: PageContent; sub_path?: string | null }
  show_badge: boolean
  globals: Record<string, Block>
  collections: Record<string, CollectionData>
  preview?: boolean
  site?: SiteInfo
  /** halaman berkata sandi dan sandi belum benar: hanya judul yang dikirim */
  locked?: boolean
}

/** Halaman daftar koleksi (mis. /blog) */
export interface PublicCollection {
  page: PublicPage['page']
  show_badge: boolean
  globals: Record<string, Block>
  collection: Collection
  entries: Entry[]
  total: number
  page_no: number
  per_page: number
  site?: SiteInfo
}

export interface PublicEntry {
  page: PublicPage['page']
  show_badge: boolean
  globals: Record<string, Block>
  collection: Collection
  entry: Entry
  related: Entry[]
  site?: SiteInfo
}

/** Ucapan & doa tamu pada halaman undangan */
export interface Wish {
  id: string
  name: string
  message: string
  created_at: string
  hidden?: boolean
}
