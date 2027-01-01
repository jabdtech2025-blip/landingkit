import { RESERVED_SUB, SUB_PATH_RE, subpageSlug } from '../site'
import { UNSPLASH_KEY, searchUnsplashLegacy, toEnglishQuery } from '../stock'
import { applyBrandToTheme } from '../brand'
import type { Api } from './types'
import type { AbuseReport, AdminGalleryItem, GalleryCard, GalleryStatus, PageComment, SiteInfo, TeamMember, UserSection, UserTemplate } from '../../types'
import type { AuditLog, Plan, Voucher, VoucherQuote, Block, Collection, Entry, GlobalSection, Invoice, Lead, MediaItem, Page, PageContent, PageEvent, PageVersion, PlanId, Profile, PublicPage, Wish } from '../../types'
import { makeBlock } from '../../blocks/schema'
import { DEFAULT_PLANS, normalPriceFor, priceFor } from '../../config'
import { templates } from '../../templates'
import { blobToDataUrl, compressImage, effectivePlan, validateSlug } from './util'

interface DemoDB {
  users: (Profile & { password: string })[]
  pages: Page[]
  leads: Lead[]
  wishes?: (Wish & { page_id: string; owner_id: string })[]
  events: PageEvent[]
  versions: (PageVersion & { owner_id: string })[]
  invoices: Invoice[]
  audit: AuditLog[]
  globals: GlobalSection[]
  plans: Plan[]
  vouchers: Voucher[]
  media: MediaItem[]
  collections: Collection[]
  entries: Entry[]
  settings: { announcement: string; trial_days?: number; trial_plan?: string; turnstile_required?: boolean }
  session: string | null
  userTemplates?: UserTemplate[]
  userSections?: UserSection[]
  comments?: (PageComment & { page_id: string })[]
  reports?: AbuseReport[]
  team?: TeamMember[]
  gallery?: { page_id: string; status: GalleryStatus; featured: boolean; sort: number; category: string }[]
}

/** Sama dengan gallery_eligible() di database */
function galleryEligible(db: DemoDB, p: Page) {
  const seo = p.published_content?.seo
  return p.published && !p.parent_id && !!seo?.gallery && !seo?.noindex && !p.access_hash && !db.users.find((u) => u.id === p.owner_id)?.suspended
}
function galleryImage(c: PageContent | null | undefined) {
  if (c?.seo?.ogImage) return c.seo.ogImage
  for (const b of c?.blocks ?? []) {
    if (b.hidden) continue
    const items = Array.isArray(b.props?.items) ? b.props.items as { image?: string }[] : []
    const v = [typeof b.props?.image === 'string' ? b.props.image : '', b.style?.bg === 'image' ? b.style?.bgImage ?? '' : '', items.find((i) => /^https?:\/\//.test(i.image ?? ''))?.image ?? '']
      .find((x) => /^https?:\/\//.test(x))
    if (v) return v
  }
  return ''
}
function galleryCard(p: Page, e?: { category: string; featured: boolean }): GalleryCard {
  const c = p.published_content
  return { id: p.id, slug: p.slug, custom_domain: p.custom_domain ?? null, domain_verified: p.domain_verified, title: c?.seo?.title || p.title,
    description: (c?.seo?.description ?? '').slice(0, 160), image: galleryImage(c), category: e?.category ?? '', featured: e?.featured ?? false }
}

const KEY = 'landingkit-demo-v5'
const uuid = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)
const now = () => new Date().toISOString()
let memoryDb: DemoDB | null = null

function load(): DemoDB {
  if (memoryDb) return memoryDb
  try { const raw = localStorage.getItem(KEY); if (raw) return (memoryDb = JSON.parse(raw)) } catch { /* abaikan */ }
  return seed()
}
function save(db: DemoDB) {
  memoryDb = db
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch (e) {
    if ((e as Error).name === 'QuotaExceededError') throw new Error('Penyimpanan demo penuh (batas browser). Hapus beberapa gambar.')
  }
}

function seed(): DemoDB {
  const adminId = uuid(), userId = uuid()
  const day = 864e5
  // koleksi artikel + bagian global navbar
  const colId = uuid(), navId = uuid()
  const navBlock = makeBlock('navbar', { brand: 'Studio Web Anda', logo: '', sticky: 'yes', cta: 'Konsultasi', ctaLink: 'wa', links: [
    { label: 'Layanan', link: '#fitur' }, { label: 'Portofolio', link: '#galeri' }, { label: 'Harga', link: '#harga' }, { label: 'Artikel', link: '#koleksi' },
  ] })
  const content: PageContent = structuredClone(templates.find((t) => t.id === 'jasa')!.content)
  content.blocks = [
    { ...makeBlock('navbar', navBlock.props), globalId: navId },
    ...content.blocks.filter((b) => b.type !== 'navbar').map((b) => ({ ...makeBlock(b.type, b.props), style: b.style })),
  ]
  const faqIdx = content.blocks.findIndex((b) => b.type === 'faq')
  content.blocks.splice(faqIdx, 0, { ...makeBlock('collection', { title: 'Artikel & tips terbaru', subtitle: 'Panduan praktis supaya website Anda menghasilkan.', collection: colId, layout: 'grid', columns: '3', limit: '3', link: 'detail', button: 'Baca selengkapnya' }), style: { bg: 'muted' } })
  const page: Page = {
    id: uuid(), owner_id: adminId, title: 'Contoh: Jasa Website', slug: 'contoh-jasa',
    content, published_content: structuredClone(content), published: true, published_at: new Date(Date.now() - 30 * day).toISOString(),
    scheduled_content: null, scheduled_at: null, preview_token: uuid(),
    custom_domain: null, webhook_url: null, views: 0,
    created_at: new Date(Date.now() - 32 * day).toISOString(), updated_at: now(),
  }
  const db: DemoDB = {
    users: [
      { id: adminId, email: 'demo@lamankit.web.id', password: 'demo123', full_name: 'Admin Demo', plan: 'bisnis',
        plan_until: new Date(Date.now() + 365 * day).toISOString(), is_admin: true, suspended: false, created_at: page.created_at },
      { id: userId, email: 'rina@tokokue.id', password: 'demo123', full_name: 'Rina (pengguna gratis)', plan: 'free',
        plan_until: null, is_admin: false, suspended: false, created_at: new Date(Date.now() - 5 * day).toISOString() },
    ],
    pages: [page], leads: [], events: [], versions: [], invoices: [], audit: [],
    plans: structuredClone(DEFAULT_PLANS).map((p) => p.id === 'pro'
      ? { ...p, promo_price: 39000, promo_label: 'Promo akhir tahun', promo_until: new Date(Date.now() + 7 * day).toISOString() } : p),
    vouchers: [
      { id: uuid(), code: 'HEMAT20', description: 'Diskon 20% untuk semua paket', kind: 'percent', value: 20, max_discount: 50000, plans: [], period: 'any',
        starts_at: null, ends_at: new Date(Date.now() + 30 * day).toISOString(), max_uses: 100, per_user: 1, new_customers_only: false, active: true, created_at: now() },
      { id: uuid(), code: 'TAHUNAN100K', description: 'Potongan Rp100.000 langganan tahunan Bisnis', kind: 'fixed', value: 100000, max_discount: null, plans: ['bisnis'], period: 'yearly',
        starts_at: null, ends_at: null, max_uses: null, per_user: 1, new_customers_only: false, active: true, created_at: now() },
    ],
    globals: [{ id: navId, owner_id: adminId, name: 'Navbar utama', block: { ...navBlock, globalId: undefined }, updated_at: now() }],
    media: [],
    collections: [{ id: colId, owner_id: adminId, name: 'Artikel', slug: 'artikel', created_at: now(), fields: [
      { key: 'judul', label: 'Judul', type: 'text' }, { key: 'gambar', label: 'Gambar sampul', type: 'image' },
      { key: 'tanggal', label: 'Tanggal', type: 'date' }, { key: 'ringkasan', label: 'Ringkasan', type: 'text' }, { key: 'isi', label: 'Isi artikel', type: 'longtext' },
    ] }],
    entries: [
      ['5 tanda website bisnis Anda kehilangan pelanggan', 'Kecepatan, kejelasan penawaran, dan tombol aksi yang tersembunyi adalah penyebab paling umum.'],
      ['Cara menulis judul landing page yang menjual', 'Rumus sederhana: hasil yang diinginkan + waktu + tanpa rasa sakit.'],
      ['Berapa biaya membuat website UMKM di 2026?', 'Rincian biaya domain, hosting, desain, dan perawatan — plus cara menghemat.'],
    ].map(([judul, ringkasan], i) => ({
      id: uuid(), collection_id: colId, owner_id: adminId, slug: judul.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60),
      status: 'published' as const, sort: i, created_at: now(), updated_at: now(),
      data: { judul, gambar: '', tanggal: new Date(Date.now() - (i * 6 + 2) * day).toISOString().slice(0, 10), ringkasan,
        isi: `## Kenapa ini penting\nPengunjung memutuskan dalam hitungan detik apakah halaman Anda layak dibaca. Karena itu **kejelasan** lebih penting daripada hiasan.\n\n## Langkah praktis\n- Tulis satu janji utama di judul\n- Tampilkan bukti (angka, testimoni, portofolio)\n- Letakkan tombol aksi di atas dan di bawah halaman\n\nButuh bantuan? Hubungi kami lewat tombol WhatsApp.` },
    })),
    settings: { announcement: '' }, session: null,
  }
  // data analitik 30 hari terakhir
  const sources = ['instagram', 'instagram', 'instagram', 'langsung', 'langsung', 'google', 'whatsapp', 'facebook', 'tiktok']
  const clicks = ['Konsultasi gratis', 'Pilih Bisnis', 'Lihat paket', 'Pilih Starter', 'Diskusikan']
  for (let d = 29; d >= 0; d--) {
    const n = Math.round(12 + 10 * Math.sin(d / 4) + Math.random() * 14 + (29 - d) * 0.6)
    for (let i = 0; i < n; i++) {
      const t = new Date(Date.now() - d * day - Math.random() * day).toISOString()
      const source = sources[Math.floor(Math.random() * sources.length)]
      db.events.push({ id: uuid(), page_id: page.id, type: 'view', source, label: '', created_at: t })
      if (Math.random() < 0.18) db.events.push({ id: uuid(), page_id: page.id, type: 'click', source, label: clicks[Math.floor(Math.random() * clicks.length)], created_at: t })
    }
  }
  page.views = db.events.filter((e) => e.type === 'view').length
  const people: [string, string, string, Lead['status'], string][] = [
    ['Budi Santoso', 'budi@contoh.com', 'Butuh website untuk toko kue, budget 3 jt.', 'baru', 'instagram'],
    ['Sari Wulandari', 'sari@klinik.id', 'Website klinik gigi + booking.', 'dihubungi', 'google'],
    ['Agus Pratama', 'agus@kontraktor.id', 'Company profile kontraktor.', 'negosiasi', 'instagram'],
    ['Dewi Lestari', 'dewi@butik.id', 'Landing page koleksi lebaran.', 'deal', 'whatsapp'],
    ['Hendra', 'hendra@mail.com', 'Tanya harga saja.', 'batal', 'langsung'],
  ]
  people.forEach(([nama, email, pesan, status, source], i) => {
    const t = new Date(Date.now() - (i * 3 + 1) * day).toISOString()
    db.leads.push({ id: uuid(), page_id: page.id, owner_id: adminId, status, notes: status === 'deal' ? 'DP 50% sudah masuk.' : '', source, created_at: t,
      data: { nama, email, whatsapp: '0812' + (10000000 + i * 1234567), pesan } })
    db.events.push({ id: uuid(), page_id: page.id, type: 'lead', source, label: '', created_at: t })
  })
  db.versions.push({ id: uuid(), page_id: page.id, owner_id: adminId, title: page.title, label: 'Terbit pertama', content: structuredClone(page.content), created_at: page.created_at })
  db.invoices.push({ id: uuid(), number: 'INV-DEMO-RINA1', user_id: userId, email: 'rina@tokokue.id', plan: 'pro', months: 1, amount: 49317, status: 'unpaid', created_at: new Date(Date.now() - 3600e3).toISOString(), paid_at: null })
  save(db)
  return db
}

export function demoApi(): Api {
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())
  const me = (db: DemoDB) => db.users.find((u) => u.id === db.session) ?? null
  const strip = ({ password: _p, ...rest }: Profile & { password: string }): Profile => rest
  const mustMe = (db: DemoDB) => { const u = me(db); if (!u) throw new Error('Silakan masuk dulu.'); return u }
  const requireAdmin = (db: DemoDB) => { if (!me(db)?.is_admin) throw new Error('Khusus admin'); return me(db)! }
  const planOf = (db: DemoDB, uid: string) => effectivePlan(db.users.find((u) => u.id === uid) ?? null)
  const planRow = (db: DemoDB, uid: string): Plan => {
    const id = planOf(db, uid)
    const row = db.plans.find((p) => p.id === id) ?? db.plans.find((p) => p.id === 'free') ?? DEFAULT_PLANS[0]
    // data demo lama (sebelum v9) belum punya kuota subhalaman
    return row.subpages === undefined ? { ...row, subpages: DEFAULT_PLANS.find((d) => d.id === row.id)?.subpages ?? 0 } : row
  }
  const log = (db: DemoDB, action: string, detail: string) =>
    db.audit.unshift({ id: uuid(), actor_email: me(db)?.email ?? 'sistem', action, detail, created_at: now() })
  const delay = () => new Promise((r) => setTimeout(r, 100))
  const addVersion = (db: DemoDB, p: Page, label: string) => {
    db.versions.push({ id: uuid(), page_id: p.id, owner_id: p.owner_id, title: p.title, label, content: structuredClone(p.content), created_at: now() })
    const limit = planRow(db, p.owner_id).versions
    const mine = db.versions.filter((v) => v.page_id === p.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
    const drop = new Set(mine.slice(limit).map((v) => v.id))
    db.versions = db.versions.filter((v) => !drop.has(v.id))
  }
  const runDue = (db: DemoDB) => {
    let changed = false
    db.pages.forEach((p) => {
      if (p.scheduled_at && new Date(p.scheduled_at) <= new Date() && p.scheduled_content) {
        Object.assign(p, { published: true, published_content: p.scheduled_content, published_at: p.scheduled_at, scheduled_content: null, scheduled_at: null })
        addVersion(db, p, 'Terbit terjadwal'); changed = true
      }
    })
    if (changed) save(db)
  }
  const findPublished = (db: DemoDB, slug?: string, domain?: string) => {
    const p = db.pages.find((x) => x.published && !x.parent_id && ((slug && x.slug === slug) || (domain && x.custom_domain === domain)))
    const owner = p && db.users.find((u) => u.id === p.owner_id)
    return p && owner && !owner.suspended ? p : null
  }
  const payload = (db: DemoDB, p: Page, content: PageContent, badge: boolean): PublicPage => {
    const globals: Record<string, Block> = {}
    content.blocks.forEach((b) => { const g = b.globalId && db.globals.find((x) => x.id === b.globalId); if (g) globals[g.id] = g.block })
    const colIds = new Set([...content.blocks, ...Object.values(globals)].map((b) => String(b.props.collection ?? '')).filter(Boolean))
    const collections: PublicPage['collections'] = {}
    db.collections.filter((c) => c.owner_id === p.owner_id && colIds.has(c.id)).forEach((c) => {
      collections[c.id] = { collection: c, entries: db.entries.filter((e) => e.collection_id === c.id && e.status === 'published').sort((a, b) => a.sort - b.sort) }
    })
    return structuredClone({ page: { id: p.id, title: p.title, slug: p.slug, owner_id: p.owner_id, content }, show_badge: badge, globals, collections })
  }
  const site = (db: DemoDB, root: Page): SiteInfo => ({
    root_slug: root.slug, root_title: root.title,
    pages: db.pages.filter((x) => x.parent_id === root.id && x.published)
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.created_at.localeCompare(b.created_at))
      .map((x) => ({ title: x.title, path: x.sub_path ?? '' })),
  })
  /** mode demo: bukan kriptografi, cukup agar sandi tidak tersimpan polos */
  const demoHash = (pw?: string) => (pw ? 'demo$' + [...pw].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7).toString(36) : '')
  const lockedDemo = (db: DemoDB, p: Page, root: Page): PublicPage => {
    const c = p.published_content ?? p.content
    return { locked: true, page: { id: p.id, title: p.title, slug: p.slug, owner_id: p.owner_id, sub_path: p.sub_path,
      content: { theme: c.theme, seo: { title: c.seo.title, description: 'Halaman ini dilindungi kata sandi.', whatsapp: '', noindex: true }, blocks: [] } as PageContent },
      show_badge: planRow(db, p.owner_id).badge, globals: {}, collections: {}, site: site(db, root) }
  }
  /** Sama dengan voucher_quote() di database */
  const quote = (db: DemoDB, rawCode: string | undefined, planId: string, months: number, userId: string | null): VoucherQuote => {
    const pl = db.plans.find((x) => x.id === planId && x.active && x.price > 0)
    if (!pl || ![1, 12].includes(months)) return { ok: false, message: 'Paket tidak tersedia' }
    const base = priceFor(pl, months), normal = normalPriceFor(pl, months)
    const code = (rawCode ?? '').trim().toUpperCase()
    if (!code) return { ok: true, normal, subtotal: base, discount: 0, total: base }
    const v = db.vouchers.find((x) => x.code === code)
    const t = Date.now()
    if (!v || !v.active) return { ok: false, message: 'Kode promo tidak ditemukan' }
    if (v.starts_at && new Date(v.starts_at).getTime() > t) return { ok: false, message: 'Kode promo belum berlaku' }
    if (v.ends_at && new Date(v.ends_at).getTime() < t) return { ok: false, message: 'Kode promo sudah berakhir' }
    if (v.plans.length && !v.plans.includes(planId)) return { ok: false, message: `Kode promo tidak berlaku untuk paket ${pl.name}` }
    if (v.period === 'monthly' && months !== 1) return { ok: false, message: 'Kode promo hanya untuk langganan bulanan' }
    if (v.period === 'yearly' && months !== 12) return { ok: false, message: 'Kode promo hanya untuk langganan tahunan' }
    const live = db.invoices.filter((i) => i.voucher_code === v.code && i.status !== 'cancelled')
    if (v.max_uses && live.length >= v.max_uses) return { ok: false, message: 'Kuota kode promo sudah habis' }
    if (userId) {
      if (live.filter((i) => i.user_id === userId).length >= v.per_user) return { ok: false, message: 'Kode promo sudah Anda gunakan' }
      if (v.new_customers_only && db.invoices.some((i) => i.user_id === userId && i.status === 'paid')) return { ok: false, message: 'Kode promo khusus pelanggan baru' }
    }
    let disc = v.kind === 'percent' ? Math.floor(base * v.value / 100) : v.value
    if (v.kind === 'percent' && v.max_discount) disc = Math.min(disc, v.max_discount)
    disc = Math.min(disc, base)
    return { ok: true, code: v.code, label: v.description, normal, subtotal: base, discount: disc, total: base - disc }
  }
  const ownPage = (db: DemoDB, id: string) => {
    const p = db.pages.find((x) => x.id === id)
    if (!p || (p.owner_id !== db.session && !me(db)?.is_admin)) throw new Error('Halaman tidak ditemukan')
    return p
  }

  return {
    demo: true,
    gatewayEnabled: true,
    async currentUserId() { return load().session },
    onAuthChange(cb) { listeners.add(cb); return () => { listeners.delete(cb) } },
    async signUp(email, password, full_name) {
      await delay(); const db = load()
      if (db.users.some((u) => u.email === email.toLowerCase())) throw new Error('Email sudah terdaftar.')
      if (password.length < 8) throw new Error('Kata sandi minimal 8 karakter.')
      const u = { id: uuid(), email: email.toLowerCase(), password, full_name, plan: 'free' as PlanId, plan_until: null, is_admin: false, suspended: false, created_at: now() }
      db.users.push(u); db.session = u.id; save(db); emit()
    },
    async signIn(email, password) {
      await delay(); const db = load()
      const u = db.users.find((x) => x.email === email.toLowerCase() && x.password === password)
      if (!u) throw new Error('Email atau kata sandi salah.')
      db.session = u.id; save(db); emit()
    },
    async requestPasswordReset(email) {
      await delay(); if (!load().users.some((u) => u.email === email.toLowerCase())) return
      // mode demo tidak mengirim email
    },
    async updatePassword(password) {
      await delay(); if (password.length < 8) throw new Error('Kata sandi minimal 8 karakter.')
      const db = load(); mustMe(db).password = password; save(db)
    },
    async signInWithGoogle() { throw new Error('Masuk dengan Google tidak tersedia di mode demo.') },
    async authProviders() { return { google: false } },
    async signOut() { const db = load(); db.session = null; save(db); emit() },
    async getProfile() { const u = me(load()); return u ? strip(u) : null },
    async updateProfile(patch) { const db = load(); Object.assign(mustMe(db), patch); save(db) },
    async applyBrandStyle() {
      const db = load(); const u = mustMe(db); const b = u.brand ?? {}
      let n = 0
      for (const p of db.pages.filter((x) => x.owner_id === u.id && x.content.theme?.followBrand)) {
        p.content = { ...p.content, theme: applyBrandToTheme(p.content.theme, b) }
        if (p.published_content?.theme?.followBrand) p.published_content = { ...p.published_content, theme: applyBrandToTheme(p.published_content.theme, b) }
        n++
      }
      save(db); return n
    },
    async listComments(pageId) { return (load().comments ?? []).filter((c) => c.page_id === pageId) },
    async addComment(pageId, blockId, body) {
      const db = load(); const u = mustMe(db)
      db.comments = [...(db.comments ?? []), { id: uuid(), page_id: pageId, block_id: blockId, author_id: u.id, author_name: u.full_name || u.email, kind: 'comment', body: body.trim(), resolved: false, created_at: now() }]
      save(db)
    },
    async resolveComment(id, resolved) { const db = load(); const c = (db.comments ?? []).find((x) => x.id === id); if (c) c.resolved = resolved; save(db) },
    async deleteComment(id) { const db = load(); db.comments = (db.comments ?? []).filter((c) => c.id !== id); save(db) },
    async requestReview(pageId, note) {
      const db = load(); const u = mustMe(db); const p = db.pages.find((x) => x.id === pageId); if (!p) throw new Error('Halaman tidak ditemukan')
      Object.assign(p, { review_requested_at: now(), review_requested_by: u.id })
      db.comments = [...(db.comments ?? []), { id: uuid(), page_id: pageId, block_id: null, author_id: u.id, author_name: u.full_name || u.email, kind: 'review', body: note.trim() || 'Mengajukan halaman ini untuk diterbitkan.', resolved: false, created_at: now() }]
      save(db)
    },
    async returnReview(pageId, note) {
      const db = load(); const u = mustMe(db); const p = db.pages.find((x) => x.id === pageId); if (!p) throw new Error('Halaman tidak ditemukan')
      Object.assign(p, { review_requested_at: null, review_requested_by: null })
      db.comments = [...(db.comments ?? []), { id: uuid(), page_id: pageId, block_id: null, author_id: u.id, author_name: u.full_name || u.email, kind: 'return', body: note.trim() || 'Perlu diperbaiki dulu.', resolved: false, created_at: now() }]
      save(db)
    },
    async reviewComments(slug, token) {
      const db = load(); const p = db.pages.find((x) => x.slug === slug && x.preview_token === token)
      return p ? (db.comments ?? []).filter((c) => c.page_id === p.id && !c.author_id) : [] // hanya catatan klien
    },
    async addReviewComment(slug, token, blockId, name, body, kind = 'comment') {
      const db = load(); const p = db.pages.find((x) => x.slug === slug && x.preview_token === token)
      if (!p) throw new Error('Tautan review tidak berlaku lagi')
      if (!name.trim()) throw new Error('Isi nama Anda dulu')
      db.comments = [...(db.comments ?? []), { id: uuid(), page_id: p.id, block_id: blockId, author_id: null, author_name: `${name.trim().slice(0, 60)} (klien)`, kind, body: kind === 'approval' ? (body.trim() || 'Halaman disetujui.') : body.trim(), resolved: false, created_at: now() }]
      save(db)
    },
    async getSettings() { return { trial_days: 14, trial_plan: 'pro', ...load().settings } },
    async startTrial() {
      const db = load(); const u = mustMe(db)
      if (u.trial_used) throw new Error('Masa coba sudah pernah dipakai.')
      if (u.plan !== 'free') throw new Error('Anda sudah berlangganan.')
      const days = db.settings.trial_days ?? 14
      Object.assign(u, { plan: db.settings.trial_plan ?? 'pro', plan_until: new Date(Date.now() + days * 864e5).toISOString(), trial_used: true })
      save(db); emit()
    },
    async verifyDomain(id) {
      await delay(); const db = load(); const p = ownPage(db, id)
      if (!p.custom_domain) throw new Error('Isi domain dulu.')
      p.domain_verified = true; save(db)
      return { verified: true, message: 'Mode demo: domain dianggap terverifikasi.' }
    },
    async listMyTemplates() { const db = load(); return (db.userTemplates ?? []).filter((t) => t.owner_id === db.session) },
    async saveMyTemplate(name, content) {
      const db = load(); const u = mustMe(db)
      const t: UserTemplate = { id: uuid(), owner_id: u.id, name, content: structuredClone(content), created_at: now() }
      db.userTemplates = [t, ...(db.userTemplates ?? [])]; save(db); return t
    },
    async shareTemplate(id, shared, meta = {}) {
      const db = load(); const u = mustMe(db)
      const t = (db.userTemplates ?? []).find((x) => x.id === id && x.owner_id === u.id); if (!t) throw new Error('Template tidak ditemukan.')
      Object.assign(t, { shared, description: (meta.description ?? '').slice(0, 200), category: meta.category || 'lainnya', author_name: (meta.author || u.full_name || '').slice(0, 60) })
      save(db)
    },
    async listCommunityTemplates(category, q) {
      const db = load(); const term = q?.trim().toLowerCase()
      return (db.userTemplates ?? []).filter((t) => t.shared && (!category || t.category === category) && (!term || `${t.name} ${t.description}`.toLowerCase().includes(term)))
        .sort((a, b) => (b.uses ?? 0) - (a.uses ?? 0))
        .map((t) => ({ id: t.id, name: t.name, description: t.description ?? '', category: t.category ?? 'lainnya', author_name: t.author_name ?? '', uses: t.uses ?? 0, mine: t.owner_id === db.session,
          content: (() => { const c = structuredClone(t.content); delete c.tracking; delete c.headCode; delete c.abtest; delete c.cart; c.seo = { ...c.seo, whatsapp: '' }; return c })() }))
    },
    async useCommunityTemplate(id) {
      const db = load(); mustMe(db)
      const t = (db.userTemplates ?? []).find((x) => x.id === id && x.shared); if (!t) throw new Error('Template tidak tersedia.')
      if (t.owner_id !== db.session) t.uses = (t.uses ?? 0) + 1
      save(db)
      const c = structuredClone(t.content); delete c.tracking; delete c.headCode; delete c.abtest; delete c.cart; c.seo = { ...c.seo, whatsapp: '' }
      return c
    },
    async galleryPublic(limit) {
      const db = load()
      return (db.gallery ?? []).filter((e) => e.status === 'shown')
        .map((e) => ({ e, p: db.pages.find((x) => x.id === e.page_id) }))
        .filter((x): x is { e: NonNullable<DemoDB['gallery']>[number]; p: Page } => !!x.p && galleryEligible(db, x.p))
        .sort((a, b) => Number(b.e.featured) - Number(a.e.featured) || a.e.sort - b.e.sort || (b.p.published_at ?? '').localeCompare(a.p.published_at ?? ''))
        .slice(0, limit ?? 60).map(({ p, e }) => galleryCard(p, e))
    },
    async adminGalleryList() {
      const db = load(); requireAdmin(db)
      const rows = db.pages.filter((p) => !p.parent_id && p.published && (p.published_content?.seo?.gallery || (db.gallery ?? []).some((e) => e.page_id === p.id)))
      return rows.map((p): AdminGalleryItem => {
        const e = (db.gallery ?? []).find((x) => x.page_id === p.id)
        return { ...galleryCard(p, e), status: e?.status ?? 'pending', sort: e?.sort ?? 0, eligible: galleryEligible(db, p),
          owner_email: db.users.find((u) => u.id === p.owner_id)?.email ?? null, published_at: p.published_at ?? null }
      }).sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || Number(b.featured) - Number(a.featured) || a.sort - b.sort)
    },
    async adminGallerySet(pageId, v) {
      const db = load(); requireAdmin(db)
      db.gallery = (db.gallery ?? []).filter((e) => e.page_id !== pageId)
      db.gallery.push({ page_id: pageId, status: v.status, featured: v.featured, sort: v.sort, category: v.category.slice(0, 40) })
      save(db)
    },
    async adminHideTemplate(id, hidden) { const db = load(); requireAdmin(db); const t = (db.userTemplates ?? []).find((x) => x.id === id); if (t) t.shared = !hidden; save(db) },
    async myReferral() {
      const db = load(); const u = mustMe(db)
      return { code: u.id.slice(0, 7), reward_days: 30, signups: 0, rewarded: 0, days_earned: 0, bonus_pending: 0 }
    },
    async claimReferral() { return false },
    async deleteMyTemplate(id) { const db = load(); db.userTemplates = (db.userTemplates ?? []).filter((t) => t.id !== id); save(db) },
    async listMySections() { const db = load(); return (db.userSections ?? []).filter((t) => t.owner_id === db.session) },
    async saveMySection(name, block) {
      await delay(); const db = load(); if (!db.session) throw new Error('Silakan masuk dulu')
      const sec: UserSection = { id: uuid(), owner_id: db.session, name: name.slice(0, 80), block: structuredClone({ ...block, globalId: undefined }), created_at: now() }
      db.userSections = [sec, ...(db.userSections ?? [])]; save(db); return sec
    },
    async deleteMySection(id) { const db = load(); db.userSections = (db.userSections ?? []).filter((t) => t.id !== id); save(db) },
    async listWorkspaces() { const u = mustMe(load()); return [{ owner_id: u.id, name: u.full_name || 'Ruang kerja saya', email: u.email, role: 'owner' as const }] },
    currentWorkspace() { return null },
    setWorkspace() { /* demo: satu ruang kerja */ },
    async listTeam() { const db = load(); return (db.team ?? []).filter((t) => t.owner_id === db.session) },
    async inviteMember(email, role) {
      const db = load(); const u = mustMe(db)
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Email tidak valid.')
      if (email.toLowerCase() === u.email) throw new Error('Itu email Anda sendiri.')
      db.team = [...(db.team ?? []).filter((t) => !(t.owner_id === u.id && t.email === email)), { owner_id: u.id, member_id: null, email, role, status: 'pending', created_at: now() }]
      save(db)
    },
    async removeMember(email) { const db = load(); db.team = (db.team ?? []).filter((t) => !(t.owner_id === db.session && t.email === email)); save(db) },
    aiEnabled: false,
    async aiWrite() { throw new Error('Penulis AI belum diaktifkan admin.') },
    async reportPage(pageId, reason, detail, contact) {
      const db = load(); const p = db.pages.find((x) => x.id === pageId); if (!p) throw new Error('Halaman tidak ditemukan')
      db.reports = [{ id: uuid(), page_id: p.id, page_slug: p.slug, page_title: p.title, reason, detail, contact, status: 'open', created_at: now() }, ...(db.reports ?? [])]
      save(db)
    },
    async listPlans() { return structuredClone(load().plans) },

    async listPages() {
      const db = load()
      return db.pages.filter((p) => p.owner_id === db.session).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    },
    async getPage(id) { try { return structuredClone(ownPage(load(), id)) } catch { return null } },
    async createPage(title, slug, content) {
      await delay(); const db = load(); const u = mustMe(db)
      const err = validateSlug(slug, { admin: u.is_admin }); if (err) throw new Error(err)
      if (db.pages.some((p) => p.slug === slug)) throw new Error('Slug sudah dipakai halaman lain.')
      if (db.pages.filter((p) => p.owner_id === u.id && !p.parent_id).length >= planRow(db, u.id).pages)
        throw new Error('Batas halaman paket Anda sudah tercapai. Silakan upgrade.')
      const p: Page = { id: uuid(), owner_id: u.id, title, slug, content, published_content: null, published: false, published_at: null,
        scheduled_content: null, scheduled_at: null, preview_token: uuid(), custom_domain: null, webhook_url: null, views: 0, created_at: now(), updated_at: now() }
      db.pages.push(p); save(db); return structuredClone(p)
    },
    async createSubpage(parent, title, path, content) {
      await delay(); const db = load(); mustMe(db)
      const root = ownPage(db, parent.id)
      if (root.parent_id) throw new Error('Subhalaman tidak bisa punya subhalaman lagi.')
      if (!SUB_PATH_RE.test(path)) throw new Error('Alamat subhalaman hanya boleh huruf kecil, angka, dan tanda hubung (mis. tentang-kami).')
      if (RESERVED_SUB.includes(path)) throw new Error(`Alamat "/${path}" tidak tersedia.`)
      if (db.pages.some((x) => x.parent_id === root.id && x.sub_path === path)) throw new Error('Alamat ini sudah dipakai subhalaman lain di situs ini.')
      if (db.pages.filter((x) => x.parent_id === root.id).length >= (planRow(db, root.owner_id).subpages ?? 0))
        throw new Error('Batas subhalaman paket Anda sudah tercapai. Silakan upgrade.')
      const p: Page = { id: uuid(), owner_id: root.owner_id, title, slug: subpageSlug(root.slug, path), content, published_content: null, published: false, published_at: null,
        scheduled_content: null, scheduled_at: null, preview_token: uuid(), custom_domain: null, webhook_url: null, views: 0, created_at: now(), updated_at: now(),
        parent_id: root.id, sub_path: path, sort: db.pages.filter((x) => x.parent_id === root.id).length }
      db.pages.push(p); save(db); return structuredClone(p)
    },
    async updatePage(id, patch) {
      await delay(); const db = load(); const p = ownPage(db, id)
      const plan = planRow(db, p.owner_id)
      if (patch.slug && patch.slug !== p.slug) {
        const err = validateSlug(patch.slug, { admin: !!me(db)?.is_admin }); if (err) throw new Error(err)
        if (db.pages.some((x) => x.slug === patch.slug)) throw new Error('Slug sudah dipakai halaman lain.')
      }
      if (patch.custom_domain) {
        if (!plan.custom_domain) throw new Error('Domain sendiri hanya tersedia di paket Pro/Bisnis')
        if (db.pages.some((x) => x.id !== id && x.custom_domain === patch.custom_domain)) throw new Error('Domain sudah dipakai halaman lain.')
      }
      if (patch.sub_path !== undefined && p.parent_id && patch.sub_path !== p.sub_path) {
        if (!SUB_PATH_RE.test(patch.sub_path ?? '') || RESERVED_SUB.includes(patch.sub_path ?? '')) throw new Error('Alamat subhalaman tidak valid.')
        if (db.pages.some((x) => x.parent_id === p.parent_id && x.id !== p.id && x.sub_path === patch.sub_path)) throw new Error('Alamat ini sudah dipakai subhalaman lain.')
      }
      if (patch.webhook_url) {
        if (!plan.integrations) throw new Error('Webhook hanya tersedia di paket Pro/Bisnis')
        if (!/^https:\/\//.test(patch.webhook_url)) throw new Error('URL webhook harus diawali https://')
      }
      const next = structuredClone(patch)
      if (next.content && !plan.integrations) delete next.content.tracking
      if (next.content && !plan.custom_css) delete next.content.customCss
      if (next.custom_domain !== undefined && next.custom_domain !== p.custom_domain) Object.assign(next, { domain_verified: false, domain_token: uuid().slice(0, 18) })
      Object.assign(p, next, { updated_at: now() })
      if (p.custom_domain === '') p.custom_domain = null
      if (p.webhook_url === '') p.webhook_url = null
      save(db); return structuredClone(p)
    },
    async deletePage(id) {
      const db = load(); ownPage(db, id)
      db.pages = db.pages.filter((p) => p.id !== id)
      db.leads = db.leads.filter((l) => l.page_id !== id)
      db.events = db.events.filter((e) => e.page_id !== id)
      db.versions = db.versions.filter((v) => v.page_id !== id)
      save(db)
    },
    async publishPage(id) {
      const db = load(); const p = ownPage(db, id)
      Object.assign(p, { published: true, published_content: structuredClone(p.content), published_at: now(), scheduled_content: null, scheduled_at: null, review_requested_at: null, review_requested_by: null })
      addVersion(db, p, 'Diterbitkan'); save(db); return structuredClone(p)
    },
    async unpublishPage(id) {
      const db = load(); const p = ownPage(db, id)
      Object.assign(p, { published: false, scheduled_content: null, scheduled_at: null }); save(db); return structuredClone(p)
    },
    async schedulePage(id, at) {
      const db = load(); const p = ownPage(db, id)
      if (at && !planRow(db, p.owner_id).schedule) throw new Error('Jadwal terbit hanya tersedia di paket Pro/Bisnis')
      if (at && new Date(at) <= new Date()) throw new Error('Waktu jadwal harus di masa depan')
      p.scheduled_at = at ? new Date(at).toISOString() : null
      p.scheduled_content = at ? structuredClone(p.content) : null
      save(db); return structuredClone(p)
    },

    async uploadImage(file) {
      const db = load(); const u = mustMe(db)
      if (file.size > 10 * 1024 * 1024) throw new Error('Maksimal 10 MB.')
      // demo: disimpan sebagai data URL yang diperkecil (PDF apa adanya, maks. 1 MB agar penyimpanan peramban cukup)
      if (file.type === 'application/pdf' && file.size > 1024 * 1024) throw new Error('Di mode demo, PDF maksimal 1 MB.')
      const blob = file.type === 'application/pdf' ? file : await compressImage(file, 1200, 0.75)
      const url = await blobToDataUrl(blob)
      db.media.unshift({ id: uuid(), owner_id: u.id, url, path: '', name: file.name.slice(0, 120), size: blob.size, created_at: now() })
      save(db); return url
    },
    async stockStatus() { return !!UNSPLASH_KEY },
    async stockSearch(q) { return { results: await searchUnsplashLegacy(toEnglishQuery(q)), total_pages: 1 } },
    async stockUsed() { /* demo: tidak ada server */ },
    async r2Status() { return false },
    async adminMediaStats() {
      const db = load()
      return { supabase_files: db.media.length, supabase_bytes: db.media.reduce((a, m) => a + (m.size || 0), 0), r2_files: 0, r2_bytes: 0 }
    },
    async migrateMediaToR2() { throw new Error('Mode demo: R2 hanya tersedia dengan Supabase.') },
    async listMedia() { const db = load(); return db.media.filter((m) => m.owner_id === db.session) },
    async deleteMedia(id) { const db = load(); db.media = db.media.filter((m) => !(m.id === id && m.owner_id === db.session)); save(db) },

    async listGlobals() { const db = load(); return structuredClone(db.globals.filter((g) => g.owner_id === db.session)) },
    async createGlobal(name, block) {
      const db = load(); const u = mustMe(db)
      const { globalId: _g, ...clean } = structuredClone(block)
      const g: GlobalSection = { id: uuid(), owner_id: u.id, name, block: clean, updated_at: now() }
      db.globals.unshift(g); save(db); return structuredClone(g)
    },
    async updateGlobal(id, patch) {
      const db = load(); const g = db.globals.find((x) => x.id === id && x.owner_id === db.session); if (!g) return
      if (patch.name) g.name = patch.name
      if (patch.block) { const { globalId: _g, ...clean } = structuredClone(patch.block); g.block = clean }
      g.updated_at = now(); save(db)
    },
    async deleteGlobal(id) {
      const db = load(); const g = db.globals.find((x) => x.id === id && x.owner_id === db.session); if (!g) return
      // halaman yang memakai bagian ini menyimpan salinan lokal terakhir
      db.pages.forEach((p) => [p.content, p.published_content].forEach((c) => c?.blocks.forEach((b) => {
        if (b.globalId === id) { b.props = structuredClone(g.block.props); b.style = structuredClone(g.block.style); delete b.globalId }
      })))
      db.globals = db.globals.filter((x) => x.id !== id); save(db)
    },

    async listCollections() { const db = load(); return structuredClone(db.collections.filter((c) => c.owner_id === db.session)) },
    async createCollection(name, slug, fields) {
      const db = load(); const u = mustMe(db)
      if (!/^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$/.test(slug)) throw new Error('Slug koleksi tidak valid.')
      if (db.collections.some((c) => c.owner_id === u.id && c.slug === slug)) throw new Error('Slug koleksi sudah dipakai.')
      if (db.collections.filter((c) => c.owner_id === u.id).length >= planRow(db, u.id).collections) throw new Error('Batas koleksi paket Anda sudah tercapai. Silakan upgrade.')
      const c: Collection = { id: uuid(), owner_id: u.id, name, slug, fields, created_at: now() }
      db.collections.push(c); save(db); return structuredClone(c)
    },
    async updateCollection(id, patch) {
      const db = load(); const c = db.collections.find((x) => x.id === id && x.owner_id === db.session); if (!c) return
      if (patch.slug && patch.slug !== c.slug && db.collections.some((x) => x.owner_id === c.owner_id && x.slug === patch.slug)) throw new Error('Slug koleksi sudah dipakai.')
      Object.assign(c, structuredClone(patch)); save(db)
    },
    async deleteCollection(id) {
      const db = load()
      db.collections = db.collections.filter((c) => !(c.id === id && c.owner_id === db.session))
      db.entries = db.entries.filter((e) => e.collection_id !== id); save(db)
    },
    async listEntries(collectionId) {
      const db = load()
      return structuredClone(db.entries.filter((e) => e.owner_id === db.session && (!collectionId || e.collection_id === collectionId))
        .sort((a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at)))
    },
    async saveEntry(e) {
      const db = load(); const u = mustMe(db)
      if (!e.slug || !/^[a-z0-9]([a-z0-9-]{0,78}[a-z0-9])?$/.test(e.slug)) throw new Error('Slug entri tidak valid (huruf kecil, angka, tanda hubung).')
      if (db.entries.some((x) => x.collection_id === e.collection_id && x.slug === e.slug && x.id !== e.id)) throw new Error('Slug sudah dipakai di koleksi ini.')
      if (e.id) {
        const x = db.entries.find((y) => y.id === e.id && y.owner_id === u.id); if (!x) throw new Error('Entri tidak ditemukan')
        Object.assign(x, structuredClone(e), { updated_at: now() }); save(db); return structuredClone(x)
      }
      if (db.entries.filter((x) => x.owner_id === u.id).length >= planRow(db, u.id).entries) throw new Error('Batas entri paket Anda sudah tercapai. Silakan upgrade.')
      const minSort = Math.min(0, ...db.entries.filter((x) => x.collection_id === e.collection_id).map((x) => x.sort))
      const n: Entry = { id: uuid(), owner_id: u.id, slug: e.slug, data: e.data ?? {}, status: e.status ?? 'draft', sort: minSort - 1, collection_id: e.collection_id, created_at: now(), updated_at: now() }
      db.entries.push(n); save(db); return structuredClone(n)
    },
    async deleteEntry(id) { const db = load(); db.entries = db.entries.filter((e) => !(e.id === id && e.owner_id === db.session)); save(db) },
    async reorderEntries(ids) {
      const db = load(); ids.forEach((id, i) => { const e = db.entries.find((x) => x.id === id && x.owner_id === db.session); if (e) e.sort = i }); save(db)
    },

    async listVersions(pageId) {
      const db = load(); ownPage(db, pageId)
      return db.versions.filter((v) => v.page_id === pageId).sort((a, b) => b.created_at.localeCompare(a.created_at))
    },
    async saveVersion(page, label) {
      const db = load(); const p = ownPage(db, page.id)
      addVersion(db, { ...p, title: page.title, content: page.content }, label); save(db)
    },

    async getPublicPage({ slug, domain, password }) {
      const db = load(); runDue(db)
      const p = findPublished(db, slug, domain)
      if (!p) return null
      if (p.access_hash && p.access_hash !== demoHash(password)) return lockedDemo(db, p, p)
      return { ...payload(db, p, p.published_content ?? p.content, planRow(db, p.owner_id).badge), site: site(db, p) }
    },
    async getPreviewPage(slug, token) {
      const db = load(); const p = db.pages.find((x) => x.slug === slug && x.preview_token === token)
      if (!p) return null
      return { ...payload(db, p, p.content, false), preview: true }
    },
    async getPublicEntry({ slug, domain, collection, entry }) {
      const db = load(); const p = findPublished(db, slug, domain); if (!p) return null
      const c = db.collections.find((x) => x.owner_id === p.owner_id && x.slug === collection); if (!c) return null
      const e = db.entries.find((x) => x.collection_id === c.id && x.slug === entry && x.status === 'published'); if (!e) return null
      const base = payload(db, p, p.published_content ?? p.content, planRow(db, p.owner_id).badge)
      const related = db.entries.filter((x) => x.collection_id === c.id && x.status === 'published' && x.id !== e.id).sort((a, b) => a.sort - b.sort).slice(0, 3)
      return { page: base.page, show_badge: base.show_badge, globals: base.globals, collection: structuredClone(c), entry: structuredClone(e), related: structuredClone(related), site: site(db, p) }
    },
    async getPublicSubpage({ slug, domain, sub, password }) {
      const db = load(); runDue(db)
      const root = findPublished(db, slug, domain); if (!root) return null
      const p = db.pages.find((x) => x.parent_id === root.id && x.sub_path === sub && x.published); if (!p) return null
      if (p.access_hash && p.access_hash !== demoHash(password)) return lockedDemo(db, p, root)
      const base = payload(db, p, p.published_content ?? p.content, planRow(db, p.owner_id).badge)
      return { ...base, page: { ...base.page, sub_path: p.sub_path }, site: site(db, root) }
    },
    async getPublicCollection({ slug, domain, collection, page = 1, q }) {
      const db = load(); const root = findPublished(db, slug, domain); if (!root) return null
      const c = db.collections.find((x) => x.owner_id === root.owner_id && x.slug === collection); if (!c) return null
      const term = q?.trim().toLowerCase()
      const all = db.entries.filter((x) => x.collection_id === c.id && x.status === 'published' && (!term || JSON.stringify(x.data).toLowerCase().includes(term)))
        .sort((a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at))
      const base = payload(db, root, root.published_content ?? root.content, planRow(db, root.owner_id).badge)
      const n = Math.max(1, page)
      return { page: base.page, show_badge: base.show_badge, globals: base.globals, collection: structuredClone(c),
        entries: structuredClone(all.slice((n - 1) * 12, n * 12)), total: all.length, page_no: n, per_page: 12, site: site(db, root) }
    },
    async track(pageId, type, source, label = '') {
      const db = load(); const p = db.pages.find((x) => x.id === pageId && x.published); if (!p) return
      db.events.push({ id: uuid(), page_id: pageId, type, source: source || 'langsung', label, created_at: now() })
      if (type === 'view') p.views++
      save(db)
    },
    async setPagePassword(pageId, password) {
      await delay(); const db = load(); const p = ownPage(db, pageId)
      if (password.trim() && password.length < 4) throw new Error('Kata sandi minimal 4 karakter')
      p.access_hash = password.trim() ? demoHash(password) : null
      save(db)
    },
    async uploadLeadFile(_pageId, file) {
      await delay()
      if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.')
      // mode demo: berkas kecil disimpan sebagai data URL agar bisa dibuka lagi; yang besar hanya namanya
      if (file.size > 300 * 1024) return `berkas:demo/${file.name}`
      const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(file) })
      return `berkas:demo/${file.name}|${url}`
    },
    async leadFileUrl(ref) {
      const i = ref.indexOf('|')
      if (i < 0) throw new Error('Di mode demo, berkas di atas 300 KB tidak disimpan isinya.')
      return ref.slice(i + 1)
    },
    async submitLead(pageId, data, source) {
      await delay(); const db = load(); const p = db.pages.find((x) => x.id === pageId && x.published)
      if (!p) throw new Error('Halaman tidak ditemukan')
      if (data._hp) return // jebakan bot, sama seperti server
      data = Object.fromEntries(Object.entries(data).filter(([k]) => !['_hp', '_t', '_ts'].includes(k)))
      const t = now()
      db.leads.unshift({ id: uuid(), page_id: pageId, owner_id: p.owner_id, data, status: 'baru', notes: '', source: source || 'langsung', created_at: t })
      db.events.push({ id: uuid(), page_id: pageId, type: 'lead', source: source || 'langsung', label: '', created_at: t })
      save(db)
      if (p.webhook_url && planRow(db, p.owner_id).integrations) {
        fetch(p.webhook_url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'lead.created', page: p.title, page_id: p.id, source, data, created_at: t }) }).catch(() => {})
      }
    },

    async listPublicWishes(pageId) {
      const db = load(); return (db.wishes ?? []).filter((w) => w.page_id === pageId && !w.hidden).slice(0, 50)
    },
    async submitWish(pageId, name, message) {
      await delay(); const db = load(); const p = db.pages.find((x) => x.id === pageId && x.published)
      if (!p) throw new Error('Halaman tidak ditemukan')
      if (!name.trim() || !message.trim()) throw new Error('Nama dan ucapan wajib diisi')
      db.wishes = db.wishes ?? []
      db.wishes.unshift({ id: uuid(), page_id: pageId, owner_id: p.owner_id, name: name.trim().slice(0, 60), message: message.trim().slice(0, 400), hidden: false, created_at: now() })
      save(db)
    },
    async listWishes() { const db = load(); return (db.wishes ?? []).filter((w) => w.owner_id === db.session) },
    async updateWish(id, patch) {
      const db = load(); const w = (db.wishes ?? []).find((x) => x.id === id && x.owner_id === db.session)
      if (w) Object.assign(w, patch); save(db)
    },
    async deleteWish(id) { const db = load(); db.wishes = (db.wishes ?? []).filter((w) => !(w.id === id && w.owner_id === db.session)); save(db) },
    async listLeads() { const db = load(); return db.leads.filter((l) => l.owner_id === db.session) },
    async updateLead(id, patch) {
      const db = load(); const l = db.leads.find((x) => x.id === id && x.owner_id === db.session)
      if (l) Object.assign(l, patch); save(db)
    },
    async deleteLead(id) { const db = load(); db.leads = db.leads.filter((l) => !(l.id === id && l.owner_id === db.session)); save(db) },
    async listEvents(days) {
      const db = load(); const since = Date.now() - days * 864e5
      const mine = new Set(db.pages.filter((p) => p.owner_id === db.session).map((p) => p.id))
      return db.events.filter((e) => mine.has(e.page_id) && new Date(e.created_at).getTime() >= since)
    },

    async createInvoice(plan, months, gateway: 'manual' | 'midtrans' = 'manual', voucher?: string) {
      const db = load(); const u = mustMe(db)
      if (db.invoices.some((i) => i.user_id === u.id && i.status === 'unpaid')) throw new Error('Masih ada tagihan yang belum dibayar.')
      const q = quote(db, voucher, plan, months, u.id)
      if (!q.ok) throw new Error(q.message)
      let amount = q.total!
      if (gateway === 'manual' && amount > 0) amount += Math.floor(Math.random() * 999) + 1
      const inv: Invoice = {
        id: uuid(), number: `INV-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        user_id: u.id, email: u.email, plan, months, amount, gateway, subtotal: q.subtotal, discount: q.discount ?? 0, voucher_code: q.code ?? null,
        status: 'unpaid', created_at: now(), paid_at: null,
      }
      db.invoices.unshift(inv)
      if (amount === 0) {
        inv.status = 'paid'; inv.paid_at = now()
        const base = Math.max(Date.now(), u.plan_until ? new Date(u.plan_until).getTime() : 0)
        u.plan = plan; u.plan_until = new Date(base + 30 * months * 864e5).toISOString()
        log(db, 'invoice.paid', `${inv.number} · ${u.email} · voucher ${inv.voucher_code}`)
      }
      save(db); emit(); return structuredClone(inv)
    },
    async checkVoucher(code, plan, months) { const db = load(); return quote(db, code, plan, months, db.session) },
    async getInvoice(number) {
      const db = load(); const u = mustMe(db)
      const i = db.invoices.find((x) => x.number === number)
      return i && (i.user_id === u.id || u.is_admin) ? structuredClone(i) : null
    },
    async adminOverview() {
      const db = load(); requireAdmin(db)
      const t = Date.now(), day = 864e5
      const paid = db.invoices.filter((i) => i.status === 'paid' && i.paid_at)
      const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const nowD = new Date(); const thisM = monthKey(nowD); const lastM = monthKey(new Date(nowD.getFullYear(), nowD.getMonth() - 1, 1))
      const active = db.users.filter((u) => u.plan !== 'free' && u.plan_until && new Date(u.plan_until).getTime() > t)
      const payers = new Set(paid.map((i) => i.user_id))
      const sum = (xs: Invoice[]) => xs.reduce((a, i) => a + i.amount, 0)
      return {
        users_total: db.users.length,
        users_new_30d: db.users.filter((u) => t - new Date(u.created_at).getTime() < 30 * day).length,
        users_new_7d: db.users.filter((u) => t - new Date(u.created_at).getTime() < 7 * day).length,
        paying: active.filter((u) => payers.has(u.id)).length, trials: active.filter((u) => !payers.has(u.id)).length,
        by_plan: Object.entries(active.reduce<Record<string, number>>((a, u) => ({ ...a, [u.plan]: (a[u.plan] ?? 0) + 1 }), {})).map(([plan, n]) => ({ plan, n })),
        revenue_this_month: sum(paid.filter((i) => monthKey(new Date(i.paid_at!)) === thisM)),
        revenue_last_month: sum(paid.filter((i) => monthKey(new Date(i.paid_at!)) === lastM)),
        mrr: Math.round(paid.filter((i) => active.some((u) => u.id === i.user_id) && t - new Date(i.paid_at!).getTime() < i.months * 30 * day).reduce((a, i) => a + i.amount / i.months, 0)),
        revenue_12m: Array.from({ length: 12 }, (_, k) => { const d = new Date(nowD.getFullYear(), nowD.getMonth() - 11 + k, 1); const m = monthKey(d); return { month: m, amount: sum(paid.filter((i) => monthKey(new Date(i.paid_at!)) === m)) } }),
        signups_12w: Array.from({ length: 12 }, (_, k) => { const end = t - (11 - k) * 7 * day; return { week: new Date(end - 7 * day).toISOString().slice(0, 10), n: db.users.filter((u) => { const c = new Date(u.created_at).getTime(); return c > end - 7 * day && c <= end }).length } }),
        invoices_unpaid: db.invoices.filter((i) => i.status === 'unpaid').length,
        invoices_unpaid_amount: sum(db.invoices.filter((i) => i.status === 'unpaid')),
        pages_total: db.pages.length, pages_published: db.pages.filter((p) => p.published).length,
        leads_30d: db.leads.filter((l) => t - new Date(l.created_at).getTime() < 30 * day).length,
        views_30d: db.events.filter((e) => e.type === 'view' && t - new Date(e.created_at).getTime() < 30 * day).length,
        reports_open: (db.reports ?? []).filter((r) => r.status === 'open').length,
        churn_30d: db.users.filter((u) => payers.has(u.id) && u.plan_until && new Date(u.plan_until).getTime() < t && t - new Date(u.plan_until).getTime() < 30 * day).length,
      }
    },
    async listMyInvoices() { const db = load(); return db.invoices.filter((i) => i.user_id === db.session) },
    async startGatewayPayment(plan, months, voucher) {
      const db = load(); const u = mustMe(db)
      db.invoices.filter((i) => i.user_id === u.id && i.status === 'unpaid').forEach((i) => { i.status = 'cancelled' })
      save(db)
      const inv = await this.createInvoice(plan, months, 'midtrans', voucher)
      if (inv.status === 'paid') return { paid: true, number: inv.number }
      const url = `${location.origin}${location.pathname}#/simulasi-bayar/${inv.number}`
      const d2 = load(); const i2 = d2.invoices.find((x) => x.id === inv.id); if (i2) i2.payment_url = url; save(d2)
      return { redirect_url: url, number: inv.number }
    },
    async demoSettle(number) {
      const db = load(); const i = db.invoices.find((x) => x.number === number)
      if (!i) throw new Error('Tagihan tidak ditemukan')
      if (i.status === 'paid') return
      i.status = 'paid'; i.paid_at = now(); i.gateway_status = 'settlement'
      const u = db.users.find((x) => x.id === i.user_id)!
      const base = Math.max(Date.now(), u.plan_until ? new Date(u.plan_until).getTime() : 0)
      u.plan = i.plan; u.plan_until = new Date(base + 30 * i.months * 864e5).toISOString()
      log(db, 'invoice.paid', `${i.number} · ${i.email} · midtrans (simulasi)`); save(db); emit()
    },
    async cancelInvoice(id) {
      const db = load(); const i = db.invoices.find((x) => x.id === id && x.user_id === db.session && x.status === 'unpaid')
      if (i) i.status = 'cancelled'; save(db)
    },

    async adminListProfiles() { const db = load(); requireAdmin(db); return db.users.map(strip) },
    async adminListPages() { const db = load(); requireAdmin(db); return db.pages },
    async adminListInvoices() { const db = load(); requireAdmin(db); return db.invoices },
    async adminMarkInvoice(id, paid) {
      const db = load(); requireAdmin(db)
      const i = db.invoices.find((x) => x.id === id && x.status === 'unpaid')
      if (!i) throw new Error('Tagihan tidak ditemukan / sudah diproses')
      i.status = paid ? 'paid' : 'cancelled'; i.paid_at = paid ? now() : null
      if (paid) {
        const u = db.users.find((x) => x.id === i.user_id)!
        const base = Math.max(Date.now(), u.plan_until ? new Date(u.plan_until).getTime() : 0)
        u.plan = i.plan; u.plan_until = new Date(base + 30 * i.months * 864e5).toISOString()
      }
      log(db, paid ? 'invoice.paid' : 'invoice.cancelled', `${i.number} · ${i.email}`); save(db); emit()
    },
    async adminSetPlan(userId, plan, days) {
      const db = load(); requireAdmin(db); const u = db.users.find((x) => x.id === userId)!
      u.plan = plan; u.plan_until = plan === 'free' ? null : new Date(Date.now() + days * 864e5).toISOString()
      log(db, 'user.plan', `${u.email} → ${plan}`); save(db); emit()
    },
    async adminSetSuspended(userId, value) {
      const db = load(); requireAdmin(db); const u = db.users.find((x) => x.id === userId)!
      u.suspended = value; log(db, value ? 'user.suspend' : 'user.unsuspend', u.email); save(db)
    },
    async adminSetAnnouncement(text) {
      const db = load(); requireAdmin(db); db.settings.announcement = text.slice(0, 500)
      log(db, 'settings.announcement', text.slice(0, 120)); save(db); emit()
    },
    async adminListAudit() { const db = load(); requireAdmin(db); return db.audit },
    async adminListReports() { const db = load(); requireAdmin(db); return db.reports ?? [] },
    async adminResolveReport(id, unpublish) {
      const db = load(); requireAdmin(db)
      const r = (db.reports ?? []).find((x) => x.id === id); if (!r) return
      r.status = 'resolved'
      if (unpublish) { const p = db.pages.find((x) => x.id === r.page_id); if (p) p.published = false }
      save(db)
    },
    async adminSaveSettings(patch) { const db = load(); requireAdmin(db); Object.assign(db.settings, patch); save(db) },
    async adminSavePlan(plan, isNew) {
      const db = load(); requireAdmin(db)
      if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(plan.id)) throw new Error('ID paket hanya huruf kecil, angka, dan tanda hubung (2–31 karakter).')
      const next = structuredClone(plan)
      if (next.id === 'free') { next.price = 0; next.active = true; next.promo_price = null }
      if (next.promo_price != null && next.promo_price >= next.price) next.promo_price = null
      if (isNew) {
        if (db.plans.some((p) => p.id === next.id)) throw new Error('ID paket sudah dipakai.')
        db.plans.push(next); log(db, 'plan.create', `${next.id} · ${next.name} · Rp${next.price}`)
      } else {
        const i = db.plans.findIndex((p) => p.id === next.id); if (i < 0) throw new Error('Paket tidak ditemukan')
        db.plans[i] = next; log(db, 'plan.update', `${next.id} · ${next.name} · Rp${next.price}`)
      }
      save(db); emit()
    },
    async adminListVouchers() { const db = load(); requireAdmin(db); return structuredClone(db.vouchers) },
    async adminSaveVoucher(v, isNew) {
      const db = load(); requireAdmin(db)
      const code = v.code.trim().toUpperCase()
      if (!/^[A-Z0-9][A-Z0-9_-]{2,29}$/.test(code)) throw new Error('Kode promo: 3–30 karakter huruf besar, angka, - atau _.')
      if (v.kind === 'percent' && v.value > 100) throw new Error('Persentase maksimal 100%.')
      if (v.value <= 0) throw new Error('Nilai potongan harus lebih dari 0.')
      const next = { ...structuredClone(v), code }
      if (isNew) {
        if (db.vouchers.some((x) => x.code === code)) throw new Error('Kode promo sudah ada.')
        db.vouchers.unshift({ ...next, id: uuid(), created_at: now() }); log(db, 'voucher.insert', code)
      } else {
        const i = db.vouchers.findIndex((x) => x.id === v.id); if (i < 0) throw new Error('Voucher tidak ditemukan')
        if (db.vouchers.some((x) => x.code === code && x.id !== v.id)) throw new Error('Kode promo sudah ada.')
        db.vouchers[i] = next; log(db, 'voucher.update', code)
      }
      save(db)
    },
    async adminDeleteVoucher(id) {
      const db = load(); requireAdmin(db); const v = db.vouchers.find((x) => x.id === id)
      db.vouchers = db.vouchers.filter((x) => x.id !== id); if (v) log(db, 'voucher.delete', v.code); save(db)
    },
    async adminDeletePlan(id) {
      const db = load(); requireAdmin(db)
      if (id === 'free') throw new Error('Paket gratis (free) tidak bisa dihapus')
      if (db.users.some((u) => u.plan === id)) throw new Error('Paket masih dipakai pengguna. Nonaktifkan saja, atau pindahkan penggunanya dulu.')
      db.plans = db.plans.filter((p) => p.id !== id); log(db, 'plan.delete', id); save(db); emit()
    },
  }
}
