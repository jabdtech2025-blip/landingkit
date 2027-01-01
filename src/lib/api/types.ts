import type { StockResult } from '../stock'
import type { AdminGalleryItem, AdminOverview, CommunityTemplate, GalleryCard, GalleryStatus, ReferralInfo, PublicCollection,
  Collection, CollectionField, Entry, GlobalSection, MediaItem, PublicEntry, Block,
  AuditLog, Invoice, Plan, Voucher, VoucherQuote, Lead, LeadStatus, Page, PageContent, PageEvent, PageVersion, PlanId, PlatformSettings, Profile, PublicPage, Wish,
  AbuseReport, PageComment, TeamMember, UserSection, UserTemplate, Workspace,
} from '../../types'

/** Tugas penulis AI */
export interface AiTask {
  kind: 'field' | 'page'
  /** label kolom, mis. "Judul" (kind=field) */
  label?: string
  current?: string
  /** deskripsi usaha / konteks halaman */
  context?: string
}

export type PagePatch = Partial<Pick<Page, 'title' | 'slug' | 'content' | 'custom_domain' | 'webhook_url' | 'sub_path' | 'sort'>>

export interface Api {
  demo: boolean
  // auth
  currentUserId(): Promise<string | null>
  onAuthChange(cb: () => void): () => void
  /** captchaToken: token Turnstile untuk CAPTCHA bawaan Supabase Auth (diabaikan bila CAPTCHA di Supabase mati) */
  signUp(email: string, password: string, fullName: string, captchaToken?: string): Promise<void>
  signIn(email: string, password: string, captchaToken?: string): Promise<void>
  /** Kirim email tautan atur ulang kata sandi; redirectTo = halaman "Atur sandi baru" */
  requestPasswordReset(email: string, redirectTo: string, captchaToken?: string): Promise<void>
  /** Ganti kata sandi pengguna yang sedang masuk (termasuk sesi pemulihan dari email) */
  updatePassword(password: string): Promise<void>
  /** Masuk lewat Google (OAuth); halaman akan dialihkan */
  signInWithGoogle(redirectTo: string): Promise<void>
  /** Penyedia login luar yang aktif di server (tombol Google hanya tampil bila aktif) */
  authProviders(): Promise<{ google: boolean }>
  signOut(): Promise<void>
  getProfile(): Promise<Profile | null>
  updateProfile(patch: Partial<Pick<Profile, 'full_name' | 'brand' | 'notify' | 'require_review'>>): Promise<void>
  /** terapkan gaya merek ke semua halaman yang mengikutinya (draf & versi terbit); jumlah halaman */
  applyBrandStyle(): Promise<number>
  /** komentar tim per halaman */
  listComments(pageId: string): Promise<PageComment[]>
  addComment(pageId: string, blockId: string | null, body: string): Promise<void>
  resolveComment(id: string, resolved: boolean): Promise<void>
  deleteComment(id: string): Promise<void>
  /** review sebelum terbit */
  requestReview(pageId: string, note: string): Promise<void>
  returnReview(pageId: string, note: string): Promise<void>
  /** review klien lewat tautan pratinjau (tanpa login) */
  reviewComments(slug: string, token: string): Promise<PageComment[]>
  addReviewComment(slug: string, token: string, blockId: string | null, name: string, body: string, kind?: 'comment' | 'approval'): Promise<void>
  /** Mulai masa coba paket berbayar (sekali per akun) */
  startTrial(): Promise<void>
  getSettings(): Promise<PlatformSettings>
  listPlans(): Promise<Plan[]>
  // pages
  listPages(): Promise<Page[]>
  getPage(id: string): Promise<Page | null>
  createPage(title: string, slug: string, content: PageContent): Promise<Page>
  /** Subhalaman situs (v9): /tentang, /layanan, … di bawah halaman utama */
  createSubpage(parent: Page, title: string, subPath: string, content: PageContent): Promise<Page>
  updatePage(id: string, patch: PagePatch): Promise<Page>
  deletePage(id: string): Promise<void>
  publishPage(id: string): Promise<Page>
  unpublishPage(id: string): Promise<Page>
  schedulePage(id: string, at: string | null): Promise<Page>
  /** Periksa DNS TXT domain sendiri; bila cocok, domain diaktifkan */
  verifyDomain(pageId: string): Promise<{ verified: boolean; message: string }>
  // template pribadi
  listMyTemplates(): Promise<UserTemplate[]>
  saveMyTemplate(name: string, content: PageContent): Promise<UserTemplate>
  deleteMyTemplate(id: string): Promise<void>
  /** Galeri template komunitas (v9) */
  shareTemplate(id: string, shared: boolean, meta?: { description?: string; category?: string; author?: string }): Promise<void>
  listCommunityTemplates(category?: string, q?: string): Promise<CommunityTemplate[]>
  useCommunityTemplate(id: string): Promise<PageContent>
  adminHideTemplate(id: string, hidden: boolean): Promise<void>
  /** Galeri "Dibuat dengan Lamankit" (v9.11): publik + kurasi superadmin */
  galleryPublic(limit?: number): Promise<GalleryCard[]>
  adminGalleryList(): Promise<AdminGalleryItem[]>
  adminGallerySet(pageId: string, v: { status: GalleryStatus; featured: boolean; sort: number; category: string }): Promise<void>
  /** Referral (v9) */
  myReferral(): Promise<ReferralInfo | null>
  claimReferral(code: string): Promise<boolean>
  /** Bagian saya: bagian yang disimpan untuk dipakai ulang */
  listMySections(): Promise<UserSection[]>
  saveMySection(name: string, block: Block): Promise<UserSection>
  deleteMySection(id: string): Promise<void>
  // tim & ruang kerja
  listWorkspaces(): Promise<Workspace[]>
  /** owner_id ruang kerja aktif */
  currentWorkspace(): string | null
  setWorkspace(ownerId: string | null): void
  listTeam(): Promise<TeamMember[]>
  inviteMember(email: string, role: 'editor' | 'viewer'): Promise<void>
  removeMember(email: string): Promise<void>
  // AI (aktif bila admin memasang kunci API di server)
  aiEnabled: boolean
  aiWrite(task: AiTask): Promise<string>
  // laporan penyalahgunaan
  reportPage(pageId: string, reason: string, detail: string, contact: string): Promise<void>
  // media
  uploadImage(file: File): Promise<string>
  listMedia(): Promise<MediaItem[]>
  deleteMedia(id: string): Promise<void>
  /** Foto stok lewat server (Edge Function stock-search). enabled=false bila UNSPLASH_ACCESS_KEY belum dipasang. */
  stockStatus(): Promise<boolean>
  stockSearch(q: string, page?: number): Promise<{ results: StockResult[]; total_pages: number }>
  stockUsed(download: string): Promise<void>
  /** Penyimpanan media (admin) */
  r2Status(): Promise<boolean>
  adminMediaStats(): Promise<{ supabase_files: number; supabase_bytes: number; r2_files: number; r2_bytes: number } | null>
  migrateMediaToR2(limit?: number): Promise<{ moved: number; pages: number; failed: string[]; remaining: number }>
  // bagian global
  listGlobals(): Promise<GlobalSection[]>
  createGlobal(name: string, block: Block): Promise<GlobalSection>
  updateGlobal(id: string, patch: { name?: string; block?: Block }): Promise<void>
  deleteGlobal(id: string): Promise<void>
  // koleksi
  listCollections(): Promise<Collection[]>
  createCollection(name: string, slug: string, fields: CollectionField[]): Promise<Collection>
  updateCollection(id: string, patch: { name?: string; slug?: string; fields?: CollectionField[] }): Promise<void>
  deleteCollection(id: string): Promise<void>
  listEntries(collectionId?: string): Promise<Entry[]>
  saveEntry(entry: Partial<Entry> & { collection_id: string }): Promise<Entry>
  deleteEntry(id: string): Promise<void>
  reorderEntries(ids: string[]): Promise<void>
  // versions
  listVersions(pageId: string): Promise<PageVersion[]>
  saveVersion(page: Page, label: string): Promise<void>
  // public
  getPublicPage(q: { slug?: string; domain?: string; password?: string }): Promise<PublicPage | null>
  getPreviewPage(slug: string, token: string): Promise<PublicPage | null>
  getPublicEntry(q: { slug?: string; domain?: string; collection: string; entry: string }): Promise<PublicEntry | null>
  getPublicSubpage(q: { slug?: string; domain?: string; sub: string; password?: string }): Promise<PublicPage | null>
  /** pasang kata sandi halaman; kosong = lepas */
  setPagePassword(pageId: string, password: string): Promise<void>
  getPublicCollection(q: { slug?: string; domain?: string; collection: string; page?: number; q?: string }): Promise<PublicCollection | null>
  track(pageId: string, type: 'view' | 'click', source: string, label?: string): Promise<void>
  submitLead(pageId: string, data: Record<string, string>, source: string): Promise<void>
  /** Unggah berkas pengunjung dari formulir (maks. 5 MB) → rujukan "berkas:…" yang disimpan di lead */
  uploadLeadFile(pageId: string, file: File): Promise<string>
  /** Tautan sementara untuk membuka berkas lead (hanya pemilik) */
  leadFileUrl(ref: string): Promise<string>
  // ucapan tamu
  listPublicWishes(pageId: string): Promise<Wish[]>
  submitWish(pageId: string, name: string, message: string): Promise<void>
  listWishes(): Promise<(Wish & { page_id: string })[]>
  updateWish(id: string, patch: { hidden: boolean }): Promise<void>
  deleteWish(id: string): Promise<void>
  // leads & analytics
  listLeads(): Promise<Lead[]>
  updateLead(id: string, patch: { status?: LeadStatus; notes?: string }): Promise<void>
  deleteLead(id: string): Promise<void>
  listEvents(sinceDays: number): Promise<PageEvent[]>
  // billing
  createInvoice(plan: PlanId, months: 1 | 12, gateway?: 'manual' | 'midtrans', voucher?: string): Promise<Invoice>
  checkVoucher(code: string, plan: PlanId, months: 1 | 12): Promise<VoucherQuote>
  listMyInvoices(): Promise<Invoice[]>
  /** Invoice/kuitansi untuk dicetak (milik sendiri; admin: semua) */
  getInvoice(number: string): Promise<Invoice | null>
  adminOverview(): Promise<AdminOverview | null>
  cancelInvoice(id: string): Promise<void>
  /** Buat transaksi payment gateway, kembalikan URL halaman bayar */
  startGatewayPayment(plan: PlanId, months: 1 | 12, voucher?: string): Promise<{ redirect_url?: string; number: string; paid?: boolean }>
  /** Hanya demo: simulasi pembayaran berhasil */
  demoSettle?(number: string): Promise<void>
  gatewayEnabled: boolean
  // admin
  adminListProfiles(): Promise<Profile[]>
  adminListPages(): Promise<Page[]>
  adminListInvoices(): Promise<Invoice[]>
  adminMarkInvoice(id: string, paid: boolean): Promise<void>
  adminSetPlan(userId: string, plan: PlanId, days: number): Promise<void>
  adminSetSuspended(userId: string, value: boolean): Promise<void>
  adminSetAnnouncement(text: string): Promise<void>
  adminListAudit(): Promise<AuditLog[]>
  adminSavePlan(plan: Plan, isNew: boolean): Promise<void>
  adminDeletePlan(id: string): Promise<void>
  adminListReports(): Promise<AbuseReport[]>
  adminResolveReport(id: string, unpublish: boolean): Promise<void>
  adminSaveSettings(patch: Partial<PlatformSettings>): Promise<void>
  adminListVouchers(): Promise<Voucher[]>
  adminSaveVoucher(v: Voucher, isNew: boolean): Promise<void>
  adminDeleteVoucher(id: string): Promise<void>
}
