import type { SupabaseClient } from '@supabase/supabase-js'
import type { Api, AiTask } from './types'
import type { AbuseReport, AdminGalleryItem, AdminOverview, CommunityTemplate, GalleryCard, PageContent, ReferralInfo, PageComment, PublicCollection, PlatformSettings, TeamMember, UserSection, UserTemplate, Workspace } from '../../types'
import type { AuditLog, Plan, Voucher, VoucherQuote, Collection, Entry, GlobalSection, Invoice, Lead, MediaItem, Page, PageEvent, PageVersion, Profile, PublicEntry, PublicPage, Wish } from '../../types'
import { compressImage, imageExt } from './util'
import { subpageSlug } from '../site'
import { reportError } from '../monitor'
import { UNSPLASH_KEY, searchUnsplashLegacy, toEnglishQuery, type StockResult } from '../stock'
import { PAYMENT_GATEWAY } from '../../config'

/** Pesan ramah bila migrasi v9_03 (tim & review) belum dijalankan */
const MISSING = /page_comments|apply_brand_style|request_review|return_review|add_review_comment|review_comments|schema cache|does not exist|Could not find the function/i
function v903<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error && MISSING.test(r.error.message)) throw new Error('Fitur ini belum aktif: admin perlu menjalankan migrasi v9_03_tim.sql di Supabase.')
  if (r.error) throw new Error(r.error.message)
  return r.data
}

function translate(msg: string) {
  if (/duplicate key.*vouchers_code/i.test(msg)) return 'Kode promo sudah ada.'
  if (/vouchers_code_check/i.test(msg)) return 'Kode promo: 3–30 karakter huruf besar, angka, - atau _.'
  if (/duplicate key.*plans_pkey/i.test(msg)) return 'ID paket sudah dipakai.'
  if (/plans_id_check/i.test(msg)) return 'ID paket hanya huruf kecil, angka, dan tanda hubung (2–31 karakter).'
  if (/duplicate key.*(collections|entries)/i.test(msg)) return 'Slug sudah dipakai di koleksi ini.'
  if (/Invalid login credentials/i.test(msg)) return 'Email atau kata sandi salah.'
  if (/already registered/i.test(msg)) return 'Email sudah terdaftar.'
  if (/duplicate key.*slug/i.test(msg)) return 'Slug sudah dipakai halaman lain.'
  if (/duplicate key.*custom_domain/i.test(msg)) return 'Domain sudah dipakai halaman lain.'
  if (/Email not confirmed/i.test(msg)) return 'Email belum dikonfirmasi. Cek kotak masuk Anda.'
  return msg
}

export function supabaseApi(sb: SupabaseClient): Api {
  const uid = async () => (await sb.auth.getSession()).data.session?.user.id ?? null
  const must = <T,>(r: { data: unknown; error: { message: string } | null }): T => {
    if (r.error) throw new Error(translate(r.error.message))
    return r.data as T
  }
  const me = async () => { const id = await uid(); if (!id) throw new Error('Silakan masuk dulu.'); return id }
  /** Ruang kerja aktif: milik sendiri, atau pemilik tim tempat pengguna menjadi anggota */
  const WS_KEY = 'lk-workspace'
  const ws = async () => { try { return localStorage.getItem(WS_KEY) || await me() } catch { return me() } }
  /** Panggil Edge Function & terjemahkan pesan error-nya */
  const fn = async <T,>(name: string, body: object): Promise<T> => {
    const { data, error } = await sb.functions.invoke(name, { body: body as Record<string, unknown> })
    if (error) {
      let msg = error.message
      try { const b = await (error as { context?: Response }).context?.json(); if (b?.error) msg = b.error } catch { /* abaikan */ }
      throw new Error(msg)
    }
    return data as T
  }

  /** null = belum dicek, true/false = R2 aktif/tidak (disimpan selama tab terbuka) */
  let r2State: boolean | null = null
  let stockState: boolean | null = null

  const api: Api = {
    demo: false,
    gatewayEnabled: PAYMENT_GATEWAY === 'midtrans',
    currentUserId: uid,
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange(() => cb())
      return () => data.subscription.unsubscribe()
    },
    async signUp(email, password, full_name, captchaToken) { must(await sb.auth.signUp({ email, password, options: { data: { full_name }, captchaToken: captchaToken || undefined } })) },
    async signIn(email, password, captchaToken) { must(await sb.auth.signInWithPassword({ email, password, options: { captchaToken: captchaToken || undefined } })) },
    async requestPasswordReset(email, redirectTo, captchaToken) { must(await sb.auth.resetPasswordForEmail(email, { redirectTo, captchaToken: captchaToken || undefined })) },
    async updatePassword(password) { must(await sb.auth.updateUser({ password })) },
    async signInWithGoogle(redirectTo) { must(await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })) },
    async authProviders() {
      try {
        const url = import.meta.env.VITE_SUPABASE_URL as string, key = import.meta.env.VITE_SUPABASE_ANON_KEY as string
        const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
        const j = await r.json() as { external?: Record<string, boolean> }
        return { google: !!j.external?.google }
      } catch { return { google: false } }
    },
    async signOut() { await sb.auth.signOut() },
    async getProfile() {
      const id = await uid(); if (!id) return null
      return must<Profile | null>(await sb.from('profiles').select('*').eq('id', id).maybeSingle())
    },
    async updateProfile(patch) { must(await sb.from('profiles').update(patch).eq('id', await me())) },
    async applyBrandStyle() { return v903(await sb.rpc('apply_brand_style')) as number },
    async listComments(pageId) {
      const r = await sb.from('page_comments').select('*').eq('page_id', pageId).order('created_at')
      if (r.error && MISSING.test(r.error.message)) return []
      return must<PageComment[]>(r)
    },
    async addComment(pageId, blockId, body) {
      const prof = await this.getProfile()
      v903(await sb.from('page_comments').insert({ page_id: pageId, owner_id: prof!.id, block_id: blockId, author_id: prof!.id, author_name: prof!.full_name || prof!.email, body }))
    },
    async resolveComment(id, resolved) { v903(await sb.from('page_comments').update({ resolved }).eq('id', id)) },
    async deleteComment(id) { v903(await sb.from('page_comments').delete().eq('id', id)) },
    async requestReview(pageId, note) { v903(await sb.rpc('request_review', { p_page: pageId, p_note: note })) },
    async returnReview(pageId, note) { v903(await sb.rpc('return_review', { p_page: pageId, p_note: note })) },
    async reviewComments(slug, token) {
      const r = await sb.rpc('review_comments', { p_slug: slug, p_token: token })
      if (r.error) return []
      return (r.data ?? []) as PageComment[]
    },
    async addReviewComment(slug, token, blockId, name, body, kind = 'comment') {
      v903(await sb.rpc('add_review_comment', { p_slug: slug, p_token: token, p_block: blockId, p_name: name, p_body: body, p_kind: kind }))
    },
    async getSettings() {
      const r = await sb.from('platform_settings').select('*').eq('id', 1).maybeSingle()
      const d = (r.data ?? {}) as Partial<PlatformSettings>
      return { announcement: d.announcement ?? '', trial_days: d.trial_days ?? 0, trial_plan: d.trial_plan ?? 'pro', turnstile_required: !!d.turnstile_required }
    },
    async startTrial() { must(await sb.rpc('start_trial')) },
    async verifyDomain(page_id) { return fn<{ verified: boolean; message: string }>('domain-verify', { page_id }) },

    async listMyTemplates() { return must<UserTemplate[]>(await sb.from('user_templates').select('*').eq('owner_id', await ws()).order('created_at', { ascending: false })) },
    async saveMyTemplate(name, content) { return must<UserTemplate>(await sb.from('user_templates').insert({ owner_id: await ws(), name: name.slice(0, 80), content }).select().single()) },
    async deleteMyTemplate(id) { must(await sb.from('user_templates').delete().eq('id', id)) },
    async listMySections() {
      const r = await sb.from('user_sections').select('*').eq('owner_id', await ws()).order('created_at', { ascending: false })
      if (r.error && /user_sections|schema cache|does not exist/i.test(r.error.message)) return [] // migrasi v9_02 belum dijalankan
      return must<UserSection[]>(r)
    },
    async saveMySection(name, block) {
      const r = await sb.from('user_sections').insert({ owner_id: await ws(), name: name.slice(0, 80), block: { ...block, globalId: undefined } }).select().single()
      if (r.error && /user_sections|schema cache|does not exist/i.test(r.error.message)) throw new Error('Fitur "Bagian saya" belum aktif. Admin perlu menjalankan migrasi v9_02_editor.sql.')
      return must<UserSection>(r)
    },
    async deleteMySection(id) { must(await sb.from('user_sections').delete().eq('id', id)) },

    async listWorkspaces() {
      const mine = await me()
      const p = must<Profile | null>(await sb.from('profiles').select('*').eq('id', mine).maybeSingle())
      const others = must<{ owner_id: string; role: 'editor' | 'viewer'; owner_email: string; owner_name: string }[]>(await sb.rpc('my_workspaces')) ?? []
      return [
        { owner_id: mine, name: p?.full_name || 'Ruang kerja saya', email: p?.email ?? '', role: 'owner' as const },
        ...others.map((o): Workspace => ({ owner_id: o.owner_id, name: o.owner_name || o.owner_email, email: o.owner_email, role: o.role })),
      ]
    },
    currentWorkspace() { try { return localStorage.getItem(WS_KEY) } catch { return null } },
    setWorkspace(owner) { try { if (owner) localStorage.setItem(WS_KEY, owner); else localStorage.removeItem(WS_KEY) } catch { /* abaikan */ } },
    async listTeam() { return must<TeamMember[]>(await sb.from('team_members').select('*').eq('owner_id', await me()).order('created_at')) },
    async inviteMember(p_email, p_role) { must(await sb.rpc('invite_member', { p_email: p_email.trim().toLowerCase(), p_role })) },
    async removeMember(email) { must(await sb.from('team_members').delete().eq('owner_id', await me()).eq('email', email)) },

    aiEnabled: (import.meta.env.VITE_AI_ENABLED as string | undefined) === 'true',
    async aiWrite(task: AiTask) { return (await fn<{ text: string }>('ai-generate', task)).text },

    async reportPage(p_page, p_reason, p_detail, p_contact) { must(await sb.rpc('report_page', { p_page, p_reason, p_detail, p_contact })) },

    async listPlans() {
      return must<Plan[]>(await sb.from('plans').select('*').order('sort').order('price'))
    },
    async listPages() {
      return must<Page[]>(await sb.from('pages').select('*').eq('owner_id', await ws()).order('updated_at', { ascending: false }))
    },
    async getPage(id) { return must<Page | null>(await sb.from('pages').select('*').eq('id', id).maybeSingle()) },
    async createPage(title, slug, content) {
      return must<Page>(await sb.from('pages').insert({ owner_id: await ws(), title, slug, content }).select().single())
    },
    async createSubpage(parent, title, sub_path, content) {
      const r = await sb.from('pages').insert({ owner_id: parent.owner_id, title, slug: subpageSlug(parent.slug, sub_path), content, parent_id: parent.id, sub_path }).select().single()
      if (r.error && /parent_id|sub_path/.test(r.error.message)) throw new Error('Fitur subhalaman belum aktif: admin perlu menjalankan migrasi v9_05_situs.sql di Supabase.')
      return must<Page>(r)
    },
    async updatePage(id, patch) { return must<Page>(await sb.from('pages').update(patch).eq('id', id).select().single()) },
    async deletePage(id) { must(await sb.from('pages').delete().eq('id', id)) },
    async publishPage(id) { return must<Page>(await sb.rpc('publish_page', { p_page: id })) },
    async unpublishPage(id) { return must<Page>(await sb.rpc('unpublish_page', { p_page: id })) },
    async schedulePage(id, at) { return must<Page>(await sb.rpc('schedule_page', { p_page: id, p_at: at })) },

    async uploadImage(file) {
      if (file.size > 10 * 1024 * 1024) throw new Error('Maksimal 10 MB.')
      const owner = await me()
      const name = file.name.slice(0, 120)
      if (file.type === 'application/pdf') {
        // PDF (brosur, katalog, formulir): langsung ke Supabase Storage tanpa diperkecil
        const path = `${owner}/${crypto.randomUUID()}.pdf`
        const up = await sb.storage.from('media').upload(path, file, { contentType: 'application/pdf', cacheControl: '31536000' })
        if (up.error && /mime|type|size|large/i.test(up.error.message)) throw new Error('Unggah PDF butuh pembaruan database (jalankan v9_10_editor_lengkap.sql). Maksimal 10 MB.')
        must(up)
        const url = sb.storage.from('media').getPublicUrl(path).data.publicUrl
        must(await sb.from('media').insert({ owner_id: await ws(), url, path, name, size: file.size }))
        return url
      }
      const blob = await compressImage(file)
      // 1) Cloudflare R2 bila sudah diaktifkan admin (secret R2_* di Edge Function media-r2)
      if (r2State !== false) {
        try {
          const workspace = await ws()
          const s = await fn<{ enabled: boolean; url?: string; key?: string; publicUrl?: string }>('media-r2', { action: 'sign', workspace, type: blob.type, size: blob.size })
          r2State = s.enabled
          if (s.enabled && s.url && s.publicUrl) {
            const put = await fetch(s.url, { method: 'PUT', headers: { 'content-type': blob.type }, body: blob })
            if (!put.ok) throw new Error(`Unggah ke R2 gagal (${put.status})`)
            const row = { owner_id: workspace, url: s.publicUrl, path: s.key, name, size: blob.size, storage: 'r2' }
            const ins = await sb.from('media').insert(row)
            if (ins.error && /storage/.test(ins.error.message)) {
              // migrasi v9_04 belum dijalankan: simpan tanpa kolom storage (URL tetap dari R2)
              const { storage: _s, ...rest } = row; void _s
              must(await sb.from('media').insert(rest))
            } else must(ins)
            return s.publicUrl
          }
        } catch (e) {
          const m = (e as Error).message
          if (/tidak punya akses|maksimal|tidak didukung/i.test(m)) throw e
          // fungsi belum dideploy / jaringan gagal → pakai Supabase Storage, catat agar admin tahu
          if (!/Failed to send|not found|404/i.test(m)) reportError(e, { where: 'upload-r2' })
          r2State = false
        }
      }
      // 2) Supabase Storage (bawaan)
      const ext = imageExt(blob.type)
      const path = `${owner}/${crypto.randomUUID()}.${ext}`
      must(await sb.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }))
      const url = sb.storage.from('media').getPublicUrl(path).data.publicUrl
      must(await sb.from('media').insert({ owner_id: await ws(), url, path, name, size: blob.size }))
      return url
    },
    async listMedia() {
      return must<MediaItem[]>(await sb.from('media').select('*').eq('owner_id', await ws()).order('created_at', { ascending: false }))
    },
    async deleteMedia(id) {
      const m = must<MediaItem | null>(await sb.from('media').select('*').eq('id', id).maybeSingle())
      if (m?.storage === 'r2') { await fn('media-r2', { action: 'delete', id }); return }
      if (m?.path) await sb.storage.from('media').remove([m.path])
      must(await sb.from('media').delete().eq('id', id))
    },

    async stockStatus() {
      if (stockState !== null) return stockState
      try { stockState = (await fn<{ enabled: boolean }>('stock-search', { action: 'status' })).enabled } catch { stockState = false }
      if (!stockState && UNSPLASH_KEY) stockState = true // kunci lama di browser (v8)
      return stockState
    },
    async stockSearch(q, page = 1) {
      const query = toEnglishQuery(q)
      try {
        const r = await fn<{ enabled?: boolean; results?: StockResult[]; total_pages?: number }>('stock-search', { action: 'search', q: query, page })
        if (r.enabled !== false) return { results: r.results ?? [], total_pages: r.total_pages ?? 0 }
      } catch (e) {
        if (!UNSPLASH_KEY) throw e
      }
      const results = await searchUnsplashLegacy(query)
      return { results, total_pages: 1 }
    },
    async stockUsed(download) {
      if (!download) return
      try { await fn('stock-search', { action: 'download', download }) } catch { /* tidak menghalangi pengguna */ }
    },
    async r2Status() {
      try { return (await fn<{ enabled: boolean }>('media-r2', { action: 'status' })).enabled } catch { return false }
    },
    async adminMediaStats() {
      const { data, error } = await sb.rpc('admin_media_stats')
      if (error) return null
      return data as { supabase_files: number; supabase_bytes: number; r2_files: number; r2_bytes: number }
    },
    async migrateMediaToR2(limit = 15) {
      return fn<{ moved: number; pages: number; failed: string[]; remaining: number }>('media-r2', { action: 'migrate', limit })
    },

    async listGlobals() {
      return must<GlobalSection[]>(await sb.from('global_sections').select('*').eq('owner_id', await ws()).order('updated_at', { ascending: false }))
    },
    async createGlobal(name, block) {
      return must<GlobalSection>(await sb.from('global_sections').insert({ owner_id: await ws(), name, block }).select().single())
    },
    async updateGlobal(id, patch) {
      must(await sb.from('global_sections').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id))
    },
    async deleteGlobal(id) { must(await sb.from('global_sections').delete().eq('id', id)) },

    async listCollections() {
      return must<Collection[]>(await sb.from('collections').select('*').eq('owner_id', await ws()).order('created_at'))
    },
    async createCollection(name, slug, fields) {
      return must<Collection>(await sb.from('collections').insert({ owner_id: await ws(), name, slug, fields }).select().single())
    },
    async updateCollection(id, patch) { must(await sb.from('collections').update(patch).eq('id', id)) },
    async deleteCollection(id) { must(await sb.from('collections').delete().eq('id', id)) },
    async listEntries(collectionId) {
      let q = sb.from('entries').select('*').eq('owner_id', await ws())
      if (collectionId) q = q.eq('collection_id', collectionId)
      return must<Entry[]>(await q.order('sort').order('created_at', { ascending: false }))
    },
    async saveEntry(e) {
      const row = { collection_id: e.collection_id, slug: e.slug, data: e.data ?? {}, status: e.status ?? 'draft', sort: e.sort ?? 0, updated_at: new Date().toISOString() }
      if (e.id) return must<Entry>(await sb.from('entries').update(row).eq('id', e.id).select().single())
      return must<Entry>(await sb.from('entries').insert({ ...row, owner_id: await ws() }).select().single())
    },
    async deleteEntry(id) { must(await sb.from('entries').delete().eq('id', id)) },
    async reorderEntries(ids) {
      await Promise.all(ids.map((id, i) => sb.from('entries').update({ sort: i }).eq('id', id)))
    },

    async listVersions(pageId) {
      return must<PageVersion[]>(await sb.from('page_versions').select('*').eq('page_id', pageId).order('created_at', { ascending: false }))
    },
    async saveVersion(page, label) {
      must(await sb.from('page_versions').insert({ page_id: page.id, owner_id: page.owner_id, title: page.title, label, content: page.content }))
    },

    async getPublicPage({ slug, domain, password }) {
      // p_password hanya dikirim bila ada, agar tetap jalan sebelum migrasi v9_10 dipasang
      return must<PublicPage | null>(await sb.rpc('get_public_page', { p_slug: slug ?? null, p_domain: domain ?? null, ...(password ? { p_password: password } : {}) })) ?? null
    },
    async setPagePassword(p_page, p_password) {
      const r = await sb.rpc('set_page_password', { p_page, p_password })
      if (r.error && /set_page_password/.test(r.error.message)) throw new Error('Fitur kata sandi butuh pembaruan database (jalankan v9_10_editor_lengkap.sql).')
      must(r)
    },
    async getPreviewPage(p_slug, p_token) {
      return must<PublicPage | null>(await sb.rpc('get_preview_page', { p_slug, p_token })) ?? null
    },
    async getPublicEntry({ slug, domain, collection, entry }) {
      return must<PublicEntry | null>(await sb.rpc('get_public_entry', { p_slug: slug ?? null, p_domain: domain ?? null, p_collection: collection, p_entry: entry })) ?? null
    },
    async getPublicSubpage({ slug, domain, sub, password }) {
      const r = await sb.rpc('get_public_subpage', { p_slug: slug ?? null, p_domain: domain ?? null, p_sub: sub, ...(password ? { p_password: password } : {}) })
      if (r.error && /get_public_subpage/.test(r.error.message)) return null
      return must<PublicPage | null>(r) ?? null
    },
    async getPublicCollection({ slug, domain, collection, page = 1, q }) {
      const r = await sb.rpc('get_public_collection', { p_slug: slug ?? null, p_domain: domain ?? null, p_collection: collection, p_page: page, p_q: q ?? null })
      if (r.error && /get_public_collection/.test(r.error.message)) return null
      return must<PublicCollection | null>(r) ?? null
    },
    async track(p_page, p_type, p_source, p_label = '') { await sb.rpc('track_event', { p_page, p_type, p_source, p_label }) },
    async submitLead(p_page, p_data, p_source) {
      // dengan token Turnstile → lewat Edge Function yang memverifikasinya; tanpa token → langsung ke database
      if (p_data._ts) { await fn('lead-submit', { page_id: p_page, data: p_data, source: p_source, token: p_data._ts }); return }
      must(await sb.rpc('submit_lead', { p_page, p_data, p_source }))
    },

    async uploadLeadFile(pageId, file) {
      if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.')
      const safe = file.name.normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').slice(-80) || 'berkas'
      const path = `${pageId}/${crypto.randomUUID()}-${safe}`
      const { error } = await sb.storage.from('lead-files').upload(path, file, { contentType: file.type || 'application/octet-stream' })
      if (error) throw new Error(/mime|type/i.test(error.message) ? 'Jenis berkas tidak didukung. Gunakan foto, PDF, Word, atau Excel.' : /size|large/i.test(error.message) ? 'Ukuran berkas maksimal 5 MB.' : 'Gagal mengunggah berkas. Coba lagi.')
      return `berkas:${path}`
    },
    async leadFileUrl(ref) {
      const path = ref.replace(/^berkas:/, '')
      const { data, error } = await sb.storage.from('lead-files').createSignedUrl(path, 3600)
      if (error || !data) throw new Error('Berkas tidak ditemukan atau Anda tidak punya akses.')
      return data.signedUrl
    },

    async listPublicWishes(p_page) { return must<Wish[]>(await sb.rpc('list_wishes', { p_page, p_limit: 50 })) ?? [] },
    async submitWish(p_page, p_name, p_message) { must(await sb.rpc('submit_wish', { p_page, p_name, p_message })) },
    async listWishes() {
      return must<(Wish & { page_id: string })[]>(await sb.from('wishes').select('*').eq('owner_id', await ws()).order('created_at', { ascending: false }).limit(1000))
    },
    async updateWish(id, patch) { must(await sb.from('wishes').update(patch).eq('id', id)) },
    async deleteWish(id) { must(await sb.from('wishes').delete().eq('id', id)) },
    async listLeads() {
      return must<Lead[]>(await sb.from('leads').select('*').eq('owner_id', await ws()).order('created_at', { ascending: false }).limit(2000))
    },
    async updateLead(id, patch) { must(await sb.from('leads').update(patch).eq('id', id)) },
    async deleteLead(id) { must(await sb.from('leads').delete().eq('id', id)) },
    async listEvents(days) {
      const since = new Date(Date.now() - days * 864e5).toISOString()
      return must<PageEvent[]>(await sb.from('events').select('id,page_id,type,source,label,created_at')
        .eq('owner_id', await ws()).gte('created_at', since).order('created_at', { ascending: false }).limit(50000))
    },

    async createInvoice(p_plan, p_months, p_gateway = 'manual', voucher) {
      return must<Invoice>(await sb.rpc('create_invoice', { p_plan, p_months, p_gateway, p_voucher: voucher?.trim() || null }))
    },
    async checkVoucher(p_code, p_plan, p_months) { return must<VoucherQuote>(await sb.rpc('check_voucher', { p_code, p_plan, p_months })) },
    async shareTemplate(id, shared, meta = {}) {
      const r = await sb.rpc('share_template', { p_id: id, p_shared: shared, p_description: meta.description ?? '', p_category: meta.category ?? 'lainnya', p_author: meta.author ?? '' })
      if (r.error && /share_template/.test(r.error.message)) throw new Error('Galeri komunitas belum aktif: admin perlu menjalankan migrasi v9_07_pertumbuhan.sql.')
      must(r)
    },
    async listCommunityTemplates(category, q) {
      const r = await sb.rpc('list_community_templates', { p_category: category ?? null, p_q: q ?? null })
      if (r.error && /list_community_templates/.test(r.error.message)) return []
      return must<CommunityTemplate[]>(r) ?? []
    },
    async useCommunityTemplate(id) { return must<PageContent>(await sb.rpc('use_community_template', { p_id: id })) },
    async adminHideTemplate(id, hidden) { must(await sb.rpc('admin_hide_template', { p_id: id, p_hidden: hidden })) },
    async galleryPublic(limit) {
      const r = await sb.rpc('gallery_public', { p_limit: limit ?? 60 })
      if (r.error) return [] // migrasi v9_11 belum dijalankan → galeri disembunyikan
      return (r.data as GalleryCard[]) ?? []
    },
    async adminGalleryList() {
      const r = await sb.rpc('admin_gallery_list')
      if (r.error && /admin_gallery_list/.test(r.error.message)) throw new Error('Galeri belum aktif: jalankan migrasi supabase/migrations/v9_11_galeri.sql di SQL Editor.')
      return must<AdminGalleryItem[]>(r) ?? []
    },
    async adminGallerySet(pageId, v) {
      must(await sb.rpc('admin_gallery_set', { p_page: pageId, p_status: v.status, p_featured: v.featured, p_sort: v.sort, p_category: v.category }))
    },
    async myReferral() {
      const r = await sb.rpc('my_referral')
      if (r.error && /my_referral/.test(r.error.message)) return null
      return must<ReferralInfo>(r)
    },
    async claimReferral(code) {
      const r = await sb.rpc('claim_referral', { p_code: code })
      return !r.error && r.data === true
    },
    async getInvoice(number) {
      return must<Invoice | null>(await sb.from('invoices').select('*').eq('number', number).maybeSingle())
    },
    async adminOverview() {
      const r = await sb.rpc('admin_overview')
      if (r.error && /admin_overview/.test(r.error.message)) return null
      return must<AdminOverview>(r)
    },
    async listMyInvoices() {
      return must<Invoice[]>(await sb.from('invoices').select('*').eq('user_id', await me()).order('created_at', { ascending: false }))
    },
    async startGatewayPayment(plan, months, voucher) {
      const { data, error } = await sb.functions.invoke('midtrans-create', { body: { plan, months, voucher: voucher?.trim() || null } })
      if (error) {
        let msg = error.message
        try { const b = await (error as { context?: Response }).context?.json(); if (b?.error) msg = b.error } catch { /* abaikan */ }
        throw new Error(msg)
      }
      if (!data?.redirect_url && !data?.paid) throw new Error('Gagal membuat pembayaran')
      return data as { redirect_url?: string; number: string; paid?: boolean }
    },
    async cancelInvoice(id) { must(await sb.rpc('cancel_my_invoice', { p_invoice: id })) },

    async adminListProfiles() { return must<Profile[]>(await sb.from('profiles').select('*').order('created_at', { ascending: false })) },
    async adminListPages() { return must<Page[]>(await sb.from('pages').select('*').order('updated_at', { ascending: false })) },
    async adminListInvoices() { return must<Invoice[]>(await sb.from('invoices').select('*').order('created_at', { ascending: false }).limit(500)) },
    async adminMarkInvoice(id, paid) { must(await sb.rpc('mark_invoice', { p_invoice: id, p_paid: paid })) },
    async adminSetPlan(p_user, p_plan, p_days) { must(await sb.rpc('admin_set_plan', { p_user, p_plan, p_days })) },
    async adminSetSuspended(p_user, p_value) { must(await sb.rpc('admin_set_suspended', { p_user, p_value })) },
    async adminSetAnnouncement(p_text) { must(await sb.rpc('admin_set_announcement', { p_text })) },
    async adminSavePlan(plan, isNew) {
      const { id, ...rest } = plan
      const save = (row: Partial<typeof plan>) => (isNew ? sb.from('plans').insert({ id, ...row }) : sb.from('plans').update(row).eq('id', id))
      const r = await save(rest)
      // migrasi v9_05 belum dijalankan: simpan tanpa kolom subpages
      // migrasi v9 belum dijalankan: simpan tanpa kolom baru
      if (r.error && /subpages|agency/.test(r.error.message)) { const { subpages: _x, agency: _y, ...old } = rest; void _x; void _y; must(await save(old)) } else must(r)
    },
    async adminListReports() { return must<AbuseReport[]>(await sb.rpc('admin_list_reports')) ?? [] },
    async adminResolveReport(p_id, p_unpublish) { must(await sb.rpc('admin_resolve_report', { p_id, p_unpublish })) },
    async adminSaveSettings(patch) { must(await sb.rpc('admin_save_settings', { p_patch: patch })) },
    async adminListVouchers() { return must<Voucher[]>(await sb.from('vouchers').select('*').order('created_at', { ascending: false })) },
    async adminSaveVoucher(v, isNew) {
      const { id, created_at: _c, ...rest } = v
      if (isNew) must(await sb.from('vouchers').insert(rest))
      else must(await sb.from('vouchers').update(rest).eq('id', id))
    },
    async adminDeleteVoucher(id) { must(await sb.from('vouchers').delete().eq('id', id)) },
    async adminDeletePlan(id) { must(await sb.from('plans').delete().eq('id', id)) },
    async adminListAudit() { return must<AuditLog[]>(await sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(300)) },
  }
  return api
}
