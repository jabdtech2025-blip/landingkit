/**
 * Terjemahan Bahasa Inggris.
 *
 * Teks antarmuka ditulis dalam Bahasa Indonesia di kode. Saat bahasa Inggris dipilih, penerjemah DOM mengganti setiap
 * teks yang persis ada di kamus (teks, placeholder, title, aria-label) — termasuk teks yang muncul belakangan.
 * Isi milik pelanggan tidak ikut diterjemahkan: area kanvas editor ([data-lk-root]), kolom input, dan
 * elemen bertanda [data-no-tr] dilewati.
 */
export type Lang = 'id' | 'en'
export type Dict = Record<string, string>

const KEY = 'lk-lang'
export function getAppLang(): Lang {
  try { const v = localStorage.getItem(KEY); if (v === 'en' || v === 'id') return v } catch { /* abaikan */ }
  return 'id'
}
export function setAppLang(l: Lang) {
  try { localStorage.setItem(KEY, l) } catch { /* abaikan */ }
}

/** Pola untuk teks dengan angka/nama di dalamnya */
type Pattern = [RegExp, (...m: string[]) => string]
const PLAN_EN: Record<string, string> = { Gratis: 'Free', Bisnis: 'Business', Undangan: 'Invitation' }
const plan = (n: string) => PLAN_EN[n] ?? n
export const APP_PATTERNS: Pattern[] = [
  [/^(\d+) dari (\d+) halaman · paket (.+)$/, (_, a, b, c) => `${a} of ${b} pages · ${plan(c)} plan`],
  [/^(\d+) kunjungan$/, (_, a) => `${a} visits`],
  [/^(\d+) foto pilihan dari Unsplash — boleh dipakai komersial\.$/, (_, a) => `${a} curated photos from Unsplash — free for commercial use.`],
  [/^Subhalaman \((\d+)\)$/, (_, a) => `Subpages (${a})`],
  [/^Batas (\d+) tercapai$/, (_, a) => `Limit of ${a} reached`],
  [/^Pindahkan (\d+) foto lama ke R2$/, (_, a) => `Move ${a} old photos to R2`],
  [/^(\d+) saran agar halaman lebih meyakinkan\.$/, (_, a) => `${a} suggestions to make the page more convincing.`],
  [/^Alamat "\/(.+)" tidak tersedia\.$/, (_, a) => `The address "/${a}" is not available.`],
  [/^Alamat \/(.+) tidak tersedia\.$/, (_, a) => `The address /${a} is not available.`],
  [/^Paket (.+)$/, (_, a) => `${plan(a)} plan`],
  [/^Ajak teman, dapat (\d+) hari gratis$/, (_, a) => `Invite friends, get ${a} free days`],
  [/^oleh (.+) · dipakai (\d+)×(.*)$/, (_, a, b, c) => `by ${a} · used ${b}×${c.replace(' · milik Anda', ' · yours')}`],
  [/^(\d+) dari (\d+) selesai · $/, (_, a, b) => `${a} of ${b} done · `],
  [/^Tanggal: (.+)$/, (_, a) => `Date: ${a}`],
  [/^Dibayar (.+)$/, (_, a) => `Paid ${a}`],
  [/^Periode (.+)$/, (_, a) => `Period ${a.replace(' bulan', ' month(s)').replace(' hari (sekali bayar)', ' days (one-time)')}`],
  [/^Langganan (.+) — paket (.+)$/, (_, a, b) => `${a} subscription — ${plan(b)} plan`],
  [/^Coba paket (.+) gratis (\d+) hari$/, (_, a, b) => `Try the ${plan(a)} plan free for ${b} days`],
  [/^(.+) \(pengguna gratis\)$/, (_, a) => `${a} (free user)`],
]
export const SITE_PATTERNS: Pattern[] = [
  [/^(\d+) tulisan$/, (_, a) => `${a} ${a === '1' ? 'post' : 'posts'}`],
  [/^Semua (.+)$/, (_, a) => `All ${a}`],
  [/^Lainnya dari (.+)$/, (_, a) => `More from ${a}`],
  [/^Belum ada tulisan( yang cocok)?\.$/, (_, a) => (a ? 'No matching posts.' : 'No posts yet.')],
  [/^Langkah (\d+) dari (\d+)$/, (_, a, b) => `Step ${a} of ${b}`],
  [/^Soal (\d+)\/(\d+)$/, (_, a, b) => `Question ${a}/${b}`],
  [/^(\d+) bln$/, (_, a) => `${a} mo`],
  [/^(\d+) bulan$/, (_, a) => `${a} months`],
  [/^Kupon (.+)$/, (_, a) => `Coupon ${a}`],
]

const ATTRS = ['placeholder', 'title', 'aria-label'] as const
const ORIG = new WeakMap<Node, string>()
const ORIG_ATTR = new WeakMap<Element, Record<string, string>>()

function translate(text: string, dict: Dict, patterns: Pattern[]): string | null {
  const t = text.trim()
  if (!t || t.length > 400) return null
  let out = dict[t]
  if (out === undefined) {
    for (const [re, fn] of patterns) { const m = t.match(re); if (m) { out = fn(...m); break } }
  }
  if (out === undefined) return null
  // pertahankan spasi di awal/akhir (React memecah teks di sekitar {ekspresi})
  return text.replace(t, out)
}

function skip(el: Element | null, skipCanvas: boolean): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (e.hasAttribute('data-no-tr') || (e as HTMLElement).isContentEditable) return true
    if (skipCanvas && e.hasAttribute('data-lk-root')) return true
    const tag = e.tagName
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'CODE' || tag === 'PRE') return true
  }
  return false
}

/**
 * Pasang penerjemah pada `root`. Mengembalikan fungsi untuk melepas dan mengembalikan teks asli.
 * skipCanvas=true untuk aplikasi (isi halaman pelanggan di kanvas tidak diterjemahkan).
 */
export function startTranslator(root: HTMLElement, dict: Dict, patterns: Pattern[], skipCanvas: boolean): () => void {
  const touched = new Set<Node>()
  const doText = (n: Text) => {
    if (skip(n.parentElement, skipCanvas)) return
    const cur = n.nodeValue ?? ''
    // terjemahan khusus konteks: <span data-tr="Sign up">Daftar</span>
    const forced = n.parentElement?.getAttribute('data-tr')
    if (forced) { if (cur.trim() && cur.trim() !== forced) { ORIG.set(n, cur); touched.add(n); n.nodeValue = forced } return }
    const base = ORIG.has(n) && translate(ORIG.get(n)!, dict, patterns) === cur ? ORIG.get(n)! : cur
    const out = translate(base, dict, patterns)
    if (out !== null && out !== cur) { ORIG.set(n, base); touched.add(n); n.nodeValue = out }
  }
  const doEl = (el: Element) => {
    if (skip(el, skipCanvas)) return
    for (const a of ATTRS) {
      const v = el.getAttribute(a); if (!v) continue
      const saved = ORIG_ATTR.get(el) ?? {}
      const base = saved[a] !== undefined && translate(saved[a], dict, patterns) === v ? saved[a] : v
      const out = translate(base, dict, patterns)
      if (out !== null && out !== v) { saved[a] = base; ORIG_ATTR.set(el, saved); touched.add(el); el.setAttribute(a, out) }
    }
  }
  // teks yang dipecah React di sekitar {ekspresi}: "Coba paket ", "Pro", " gratis ", "14", " hari"
  const doJoined = (el: Element | null) => {
    if (!el || el.childNodes.length < 2 || skip(el, skipCanvas)) return
    const nodes = Array.from(el.childNodes)
    if (!nodes.every((n) => n.nodeType === 3)) return
    const orig = nodes.map((n) => (ORIG.has(n) ? ORIG.get(n)! : n.nodeValue ?? ''))
    const out = translate(orig.join(''), dict, patterns)
    if (out === null) return
    nodes.forEach((n, i) => { ORIG.set(n, orig[i]); touched.add(n); const v = i === 0 ? out : ''; if (n.nodeValue !== v) n.nodeValue = v })
  }
  const walk = (node: Node) => {
    if (node.nodeType === 3) { doText(node as Text); return }
    if (node.nodeType !== 1) return
    const el = node as Element
    if (skipCanvas && el.hasAttribute('data-lk-root')) return
    doEl(el); doJoined(el)
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (n.nodeType === 3) doText(n as Text); else { doEl(n as Element); doJoined(n as Element) }
    }
  }
  let busy = false
  const obs = new MutationObserver((list) => {
    if (busy) return
    busy = true
    try {
      for (const m of list) {
        if (m.type === 'characterData') {
          // React menulis teks asli baru ke node ini: lupakan catatan lama, terjemahkan ulang
          const parent = (m.target as Text).parentElement
          if (parent && parent.childNodes.length > 1 && Array.from(parent.childNodes).every((n) => n.nodeType === 3)) { ORIG.delete(m.target); doJoined(parent) }
          else doText(m.target as Text)
        } else if (m.type === 'attributes') doEl(m.target as Element)
        else { m.addedNodes.forEach(walk); doJoined(m.target as Element) }
      }
    } finally { busy = false; obs.takeRecords() }
  })
  walk(root)
  obs.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] })
  return () => {
    obs.disconnect()
    for (const n of touched) {
      if (n.nodeType === 3) { const o = ORIG.get(n); if (o !== undefined) n.nodeValue = o }
      else { const s = ORIG_ATTR.get(n as Element); if (s) for (const [a, v] of Object.entries(s)) (n as Element).setAttribute(a, v) }
    }
  }
}

/** Locale tanggal/angka mengikuti <html lang> yang dipasang halaman */
export const dateLocale = () => (typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en-US' : 'id-ID')
