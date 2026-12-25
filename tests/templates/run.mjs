// Pemeriksaan kualitas semua template bawaan: dijalankan di CI (npm run test:templates)
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
const fails = []
try {
  const { templates } = await server.ssrLoadModule('/src/templates.ts')
  const { subpageTemplates } = await server.ssrLoadModule('/src/templatesSub.ts')
  const { ICONS } = await server.ssrLoadModule('/src/blocks/icons.ts')
  const { BLOCKS } = await server.ssrLoadModule('/src/blocks/schema.ts')
  const { FONTS } = await server.ssrLoadModule('/src/lib/theme.ts')
  const { ANCHORS } = await server.ssrLoadModule('/src/blocks/Renderer.tsx')
  const fontNames = new Set(FONTS.map((f) => f.name))
  const ids = new Set()
  const all = [...templates.map((t) => ({ ...t, kind: 'page' })), ...subpageTemplates.map((t) => ({ ...t, kind: 'sub' }))]

  for (const t of all) {
    const bad = (m) => fails.push(`${t.kind === 'sub' ? 'subhalaman/' : ''}${t.id}: ${m}`)
    if (ids.has(t.kind + t.id)) bad('id ganda'); ids.add(t.kind + t.id)
    if (!t.name || !t.description) bad('nama/deskripsi kosong')
    const c = t.content, th = c.theme
    if (t.id === 'kosong') continue
    const visible = c.blocks.filter((x) => !x.hidden)
    const min = t.kind === 'sub' ? 4 : 7
    if (visible.length < min) bad(`hanya ${visible.length} bagian tampil (minimal ${min})`)
    for (const f of [th.font, th.headingFont].filter(Boolean)) if (!fontNames.has(f)) bad(`font tidak dikenal: ${f}`)
    if (!th.headingFont || !th.button || !th.colors) bad('tema belum lengkap (headingFont/button/colors)')
    if (c.seo?.whatsapp) bad('seo.whatsapp harus kosong (nomor diisi pengguna)')
    if (t.kind === 'page' && !c.seo?.title) bad('seo.title kosong')

    // jangkar yang tersedia di halaman
    const anchors = new Set()
    for (const x of visible) { const a = x.style?.anchor || ANCHORS[x.type]; if (a) anchors.add(a) }
    let photos = 0
    for (const x of c.blocks) {
      if (!BLOCKS[x.type]) { bad(`jenis bagian tidak dikenal: ${x.type}`); continue }
      const p = x.props
      if (x.type === 'testimonials' && !x.hidden) bad('testimoni contoh harus disembunyikan')
      const json = JSON.stringify(p)
      if (/lorem ipsum/i.test(json)) bad(`lorem ipsum di ${x.type}`)
      if (/0812[-\s]?3456[-\s]?7890|6281234567890/.test(json)) bad(`nomor WA palsu di ${x.type}`)
      // ikon
      const icons = [p.icon, ...(Array.isArray(p.items) ? p.items.map((i) => i.icon) : [])].filter((v) => typeof v === 'string' && v)
      for (const i of icons) if (!ICONS[i]) bad(`ikon tidak valid "${i}" di ${x.type}`)
      // gambar wajib
      const need = []
      if (x.type === 'hero' && /split/.test(p.layout ?? '')) need.push(['image', p.image])
      if (x.type === 'about') need.push(['image', p.image])
      if (x.type === 'cover') need.push(['image', p.image])
      if (x.type === 'form' && p.layout === 'split') need.push(['image', p.image])
      if (x.type === 'beforeafter') need.push(['before', p.before], ['after', p.after])
      for (const key of ['gallery', 'products', 'team', 'slider']) if (x.type === key) (p.items ?? []).forEach((it, i) => need.push([`items.${i}.image`, it.image]))
      if (x.type === 'tabs') (p.items ?? []).forEach((it, i) => need.push([`items.${i}.image`, it.image]))
      if (x.style?.bg === 'image') need.push(['style.bgImage', x.style.bgImage])
      for (const [k, v] of need) { if (!v) bad(`gambar kosong: ${x.type}.${k}`); else photos++ }
      for (const m of json.matchAll(/https?:\/\/[^"\s]+/g)) if (/\.(jpe?g|png|webp)|images\.unsplash/.test(m[0]) && !m[0].startsWith('https://images.unsplash.com/photo-')) bad(`gambar bukan Unsplash: ${m[0]}`)
      // tautan #bagian harus ada
      const links = []
      // hanya tautan yang benar-benar tampil (punya label tombol/menu)
      const LABEL = { ctaLink: 'cta', cta2Link: 'cta2', link2: 'cta2', announceLink: 'announce' }
      const walk = (o) => {
        if (!o || typeof o !== 'object') return
        for (const [k, v] of Object.entries(o)) {
          if (typeof v === 'string' && /^(link|ctaLink|cta2Link|link2|announceLink)$/.test(k) && v.startsWith('#')) {
            const label = k === 'link' ? (o.label ?? o.cta ?? o.name ?? o.title) : o[LABEL[k]]
            if (label) links.push(v)
          } else if (typeof v === 'object') walk(v)
        }
      }
      if (!x.hidden) walk(p)
      for (const l of links) if (l.length > 1 && !anchors.has(l.slice(1))) bad(`tautan ${l} di ${x.type} tidak menuju bagian mana pun`)
    }
    if (t.kind === 'page' && photos < 3) bad(`hanya ${photos} foto (minimal 3)`)
  }
  console.log(`${all.length} template diperiksa`)
} finally { await server.close() }

if (fails.length) { console.error(`\n${fails.length} masalah:\n- ` + fails.join('\n- ')); process.exit(1) }
console.log('Semua template lolos pemeriksaan kualitas.')
