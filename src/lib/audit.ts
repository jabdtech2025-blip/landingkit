import type { Block, PageContent } from '../types'
import { BLOCKS, formFieldsOf } from '../blocks/schema'
import { contrast, resolvePalette } from './theme'

export interface AuditIssue {
  level: 'error' | 'warn'
  message: string
  /** blok yang perlu diperbaiki (untuk tombol "Perbaiki") */
  blockId?: string
  /** tab editor tujuan bila bukan blok */
  tab?: 'settings' | 'theme'
}

/** Teks contoh yang sering lupa diganti */
const PLACEHOLDERS = [
  /tulis ulasan nyata/i, /^nama pelanggan$/i, /ceritakan siapa anda/i, /jelaskan keunggulan/i, /^brand anda$/i, /^nama penulis$/i,
  /alamat atau slogan singkat/i, /^alamat lengkap cabang$/i, /^pertanyaan (pertama|kedua|ketiga)\?$/i, /lorem ipsum/i, /^kota$/i, /0812[-\s]?3456[-\s]?7890/, /jl\.? merdeka no/i, /^judul (halaman|bagian)$/i,
  // penanda isian dari template bawaan
  /\[(isi|ganti|sesuaikan)\b[^\]]*\]/i, /^tuliskan\b/i, /jl\.? contoh/i, /\bkota anda\b/i, /^0{6,}$/, /\bnama (dokter|pengajar|pengurus|pembicara|orang tua|mempelai|penerima)\b/i,
  /isi angka asli|isi data asli|ganti dengan ulasan asli/i, /^alamat penerima kado$/i,
  /^rp\s*…$/i, /^isi fitur/i, /^nama (anda|usaha|klien|anggota tim|produk anda)$/i, /^speaker name$/i, /^(layanan|fitur) (pertama|kedua|ketiga|keempat)$/i,
  /^nama proyek\b/i, /^keterangan karya$/i, /^poin hasil/i, /add real data|add a short/i,
]
/**
 * Isian bawaan yang memang contoh (wajib diganti). Judul bagian umum seperti "Pertanyaan umum"
 * atau "Kenapa memilih kami?" sah dipakai apa adanya, jadi tidak dianggap teks contoh.
 */
const PLACEHOLDER_FIELDS: Record<string, string[]> = {
  hero: ['title', 'subtitle'], about: ['text'], text: ['body'], contact: ['address'], footer: ['text'], cover: ['subtitle'],
}
const DEFAULT_WA = /^(62|0)8123456789\d?$/

function texts(b: Block): { path: string; value: string }[] {
  const out: { path: string; value: string }[] = []
  for (const [k, v] of Object.entries(b.props)) {
    if (typeof v === 'string') out.push({ path: k, value: v })
    else if (Array.isArray(v)) v.forEach((it, i) => Object.entries(it).forEach(([f, x]) => out.push({ path: `${k}.${i}.${f}`, value: x })))
  }
  return out
}

const usesWa = (c: PageContent) => JSON.stringify(c.blocks).includes('"wa"') || !!c.widgets?.wa?.enabled

/**
 * Periksa halaman sebelum terbit: teks contoh, SEO bawaan, gambar kosong, kontras, kontak.
 * Template dimuat terpisah (dynamic import) supaya editor tetap ringan.
 */
export async function auditContent(c: PageContent): Promise<AuditIssue[]> {
  const issues: AuditIssue[] = []
  const { templates } = await import('../templates')
  const tplSeo = new Set(templates.map((t) => t.content.seo.title).filter(Boolean))
  const tplQuotes = new Set(templates.flatMap((t) => t.content.blocks.filter((b) => b.type === 'testimonials')
    .flatMap((b) => (Array.isArray(b.props.items) ? b.props.items.map((x) => x.quote) : []))).filter(Boolean))

  // --- SEO & kontak ---
  if (!c.seo.title.trim()) issues.push({ level: 'warn', message: 'Judul SEO kosong — judul ini tampil di Google & saat link dibagikan.', tab: 'settings' })
  else if (tplSeo.has(c.seo.title)) issues.push({ level: 'error', message: `Judul SEO masih bawaan template: "${c.seo.title}".`, tab: 'settings' })
  if (!c.seo.description.trim()) issues.push({ level: 'warn', message: 'Deskripsi SEO kosong — isi 1–2 kalimat tentang usaha Anda.', tab: 'settings' })
  const wa = c.seo.whatsapp.replace(/\D/g, '')
  if (usesWa(c) && !wa) issues.push({ level: 'error', message: 'Ada tombol WhatsApp, tetapi nomor WhatsApp belum diisi.', tab: 'settings' })
  else if (DEFAULT_WA.test(wa)) issues.push({ level: 'error', message: 'Nomor WhatsApp masih nomor contoh (0812-3456-7890).', tab: 'settings' })

  // --- per blok ---
  let hasContact = usesWa(c)
  for (const b of c.blocks) {
    if (b.hidden || b.globalId) continue
    const name = BLOCKS[b.type]?.name ?? b.type
    if (b.type === 'form' || b.type === 'contact') hasContact = true
    const defs = BLOCKS[b.type]?.defaults ?? {}
    let placeholder = (PLACEHOLDER_FIELDS[b.type] ?? []).some((k) => typeof defs[k] === 'string' && b.props[k] === defs[k])
    for (const t of placeholder ? [] : texts(b)) {
      if (!t.value || typeof t.value !== 'string') continue
      if (PLACEHOLDERS.some((r) => r.test(t.value.trim()))) { placeholder = true; break }
    }
    if (placeholder) issues.push({ level: 'warn', message: `${name}: masih ada teks contoh yang belum diganti.`, blockId: b.id })
    if (b.type === 'testimonials' && Array.isArray(b.props.items) && b.props.items.some((x) => tplQuotes.has(x.quote)))
      issues.push({ level: 'error', message: 'Testimoni masih contoh dari template. Ganti dengan ulasan asli pelanggan — testimoni fiktif bisa menyesatkan konsumen.', blockId: b.id })
    if (b.type === 'hero' && (b.props.layout === 'split' || b.props.layout === 'split-reverse') && !b.props.image && b.style?.bg !== 'image')
      issues.push({ level: 'warn', message: 'Hero: gambar belum diisi.', blockId: b.id })
    if (b.type === 'quiz' && Array.isArray(b.props.items)) {
      const wrong = b.props.items.filter((x) => {
        const opts = String(x.options ?? '').split('\n').map((o) => o.trim().toLowerCase()).filter(Boolean)
        return x.question && !opts.includes(String(x.answer ?? '').trim().toLowerCase())
      }).length
      if (wrong) issues.push({ level: 'error', message: `Kuis: ${wrong} pertanyaan jawaban benarnya tidak sama persis dengan salah satu pilihan.`, blockId: b.id })
    }
    if (b.type === 'form' && formFieldsOf(b.props).some((f) => f.type === 'file') && formFieldsOf(b.props).some((f) => f.type === 'file' && f.required !== 'no') && b.props.afterSubmit === 'wa')
      issues.push({ level: 'warn', message: 'Formulir: berkas unggahan tidak ikut terkirim ke chat WhatsApp — berkas tersimpan di menu Leads.', blockId: b.id })
    if ((b.type === 'gallery' || b.type === 'products' || b.type === 'slider') && Array.isArray(b.props.items)) {
      const empty = b.props.items.filter((x) => !x.image).length
      if (empty) issues.push({ level: 'warn', message: `${name}: ${empty} foto masih kosong.`, blockId: b.id })
    }
    if ((b.type === 'about' || (b.type === 'form' && b.props.layout === 'split')) && !b.props.image)
      issues.push({ level: 'warn', message: `${name}: gambar belum diisi.`, blockId: b.id })
    if (b.type === 'countdown' && typeof b.props.until === 'string' && b.props.until) {
      const d = new Date(b.props.until.replace(' ', 'T'))
      if (!isNaN(d.getTime()) && d.getTime() < Date.now()) issues.push({ level: 'warn', message: 'Hitung mundur sudah lewat tanggalnya.', blockId: b.id })
    }
    if (b.type === 'form' && formFieldsOf(b.props).length === 0) issues.push({ level: 'error', message: 'Formulir tidak punya kolom.', blockId: b.id })
    if (b.style?.bg === 'image' && !b.style.bgImage) issues.push({ level: 'warn', message: `${name}: latar gambar dipilih tetapi gambarnya kosong.`, blockId: b.id })
    if (b.style?.bg === 'image' && b.style.bgVideo && !/^https:\/\/\S+\.(mp4|webm)(\?\S*)?$/i.test(b.style.bgVideo.trim()))
      issues.push({ level: 'warn', message: `${name}: tautan video latar harus berkas .mp4/.webm (https), bukan tautan YouTube.`, blockId: b.id })
    // judul hero yang sangat panjang memenuhi layar HP dan mendorong tombol keluar dari layar pertama
    if (b.type === 'hero') {
      const t = String(b.props.title ?? '').replace(/\s+/g, ' ').trim()
      const size = String(b.props.titleSize ?? 'md')
      const limit = size === 'xl' ? 45 : size === 'lg' ? 60 : 80
      if (t.length > limit && b.style?.titleScaleMobile !== 'sm')
        issues.push({ level: 'warn', message: `Hero: judul ${t.length} karakter — terlalu panjang untuk layar HP. Persingkat, atau di Gaya → Khusus tampilan HP pilih ukuran judul Kecil.`, blockId: b.id })
    }
    if (b.type === 'beforeafter' && (!b.props.before || !b.props.after))
      issues.push({ level: 'warn', message: 'Sebelum–sesudah: kedua foto perlu diisi.', blockId: b.id })
    if (b.type === 'compare' && (!Array.isArray(b.props.items) || b.props.items.length === 0))
      issues.push({ level: 'warn', message: 'Tabel perbandingan belum punya baris.', blockId: b.id })
  }
  if (!hasContact) issues.push({ level: 'warn', message: 'Belum ada cara pengunjung menghubungi Anda (formulir, kontak, atau tombol WhatsApp).' })
  if (c.blocks.length === 0) issues.push({ level: 'error', message: 'Halaman masih kosong.' })

  // --- kontras tema ---
  const pal = resolvePalette(c.theme)
  if (contrast(pal.text, pal.bg) < 4.5) issues.push({ level: 'warn', message: 'Kontras teks dan latar rendah — sulit dibaca.', tab: 'theme' })
  else if (contrast(pal.muted, pal.bg) < 3) issues.push({ level: 'warn', message: 'Warna teks sekunder (abu-abu) terlalu pudar di atas latar — sulit dibaca orang tua & di layar terang.', tab: 'theme' })
  if (/^#[0-9a-f]{6}$/i.test(c.theme.primary) && contrast(c.theme.primary, pal.bg) < 2.2)
    issues.push({ level: 'warn', message: 'Warna utama hampir sama terangnya dengan latar — judul berwarna & tombol garis tepi sulit terlihat.', tab: 'theme' })

  // --- aksesibilitas per bagian ---
  for (const b of c.blocks) {
    if (b.hidden) continue
    const name = BLOCKS[b.type]?.name ?? b.type
    // teks di atas foto tanpa lapisan gelap: sulit dibaca
    if (b.style?.bg === 'image' && b.style.bgImage && Number(b.style.overlay ?? 0) < 25 && b.style.text !== 'dark')
      issues.push({ level: 'warn', message: `${name}: teks di atas foto latar tanpa lapisan gelap yang cukup (atur "Gelapkan gambar" minimal 30%).`, blockId: b.id })
    // label tombol yang tidak menjelaskan tujuan
    const labels = [b.props.cta, b.props.cta2, b.props.button].filter((x): x is string => typeof x === 'string')
    if (labels.some((x) => /^(klik( di)? ?sini|di ?sini|here|click here|link)$/i.test(x.trim())))
      issues.push({ level: 'warn', message: `${name}: tombol "klik di sini" tidak menjelaskan tujuannya — tulis aksinya, mis. "Lihat paket".`, blockId: b.id })
  }
  return issues
}
