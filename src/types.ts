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

export type Item = Record<string, string>

export interface BlockStyle {
  bg?: 'default' | 'muted' | 'primary' | 'dark' | 'image' | 'custom' | 'gradient'
  bgImage?: string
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
  /** warna teks bebas (hex) */
  textColor?: string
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
}

export interface Seo {
  title: string
  description: string
  whatsapp: string
  ogImage?: string
}

export interface Tracking {
  metaPixel?: string
  ga4?: string
}

export interface PageContent {
  theme: Theme
  seo: Seo
  tracking?: Tracking
  customCss?: string
  blocks: Block[]
}

export interface Page {
  id: string
  owner_id: string
  title: string
  slug: string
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
  webhook_url: string | null
  views: number
  created_at: string
  updated_at: string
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
  features: string[]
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
}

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
export interface PublicPage {
  page: Pick<Page, 'id' | 'title' | 'slug' | 'owner_id'> & { content: PageContent }
  show_badge: boolean
  globals: Record<string, Block>
  collections: Record<string, CollectionData>
  preview?: boolean
}

export interface PublicEntry {
  page: PublicPage['page']
  show_badge: boolean
  globals: Record<string, Block>
  collection: Collection
  entry: Entry
  related: Entry[]
}

/** Ucapan & doa tamu pada halaman undangan */
export interface Wish {
  id: string
  name: string
  message: string
  created_at: string
  hidden?: boolean
}
