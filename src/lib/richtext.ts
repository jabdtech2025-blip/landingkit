/**
 * Teks kaya sederhana untuk kolom teks panjang: **tebal**, *miring*, [tautan](https://…).
 * Disimpan sebagai markdown ringan (bukan HTML) — aman, ringkas, dan tetap terbaca di panel kanan.
 * Dipakai editor kanvas: markdown → HTML saat mulai mengedit, HTML → markdown saat mengetik/selesai.
 */
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const safeHref = (u: string) => (/^(https?:|mailto:|tel:|#|\/)/i.test(u.trim()) ? u.trim() : '')

/** markdown ringan → HTML untuk contentEditable (sudah di-escape) */
export function mdToHtml(md: string): string {
  let h = esc(md)
  h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t: string, u: string) => {
    const href = safeHref(u.replace(/&amp;/g, '&'))
    return href ? `<a href="${esc(href)}">${t}</a>` : t
  })
  h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>')
  return h.replace(/\n/g, '<br>')
}

/** isi contentEditable → markdown ringan */
export function htmlToMd(root: HTMLElement): string {
  const walk = (n: Node, first: boolean): string => {
    if (n.nodeType === Node.TEXT_NODE) return (n.textContent ?? '').replace(/\u00a0/g, ' ')
    if (n.nodeType !== Node.ELEMENT_NODE) return ''
    const el = n as HTMLElement
    const tag = el.tagName.toLowerCase()
    if (tag === 'br') return '\n'
    const inner = Array.from(el.childNodes).map((c, i) => walk(c, i === 0)).join('')
    const fw = el.style?.fontWeight
    const bold = tag === 'b' || tag === 'strong' || fw === 'bold' || Number(fw) >= 600
    const ital = tag === 'i' || tag === 'em' || el.style?.fontStyle === 'italic'
    let out = inner
    if (tag === 'a') {
      const href = safeHref(el.getAttribute('href') ?? '')
      out = href && inner.trim() ? `[${inner}](${href})` : inner
    } else {
      // tanda format diletakkan di dalam spasi agar markdown tetap valid ("**kata** lain")
      const wrap = (s: string, m: string) => {
        const lead = s.match(/^\s*/)![0], trail = s.match(/\s*$/)![0], core = s.trim()
        return core ? `${lead}${m}${core}${m}${trail}` : s
      }
      if (bold) out = wrap(out, '**')
      if (ital) out = wrap(out, '*')
    }
    // div/p dari Enter di beberapa browser = baris baru
    if ((tag === 'div' || tag === 'p') && !first) out = '\n' + out
    return out
  }
  return Array.from(root.childNodes).map((c, i) => walk(c, i === 0)).join('')
    .replace(/\*\*\*\*/g, '').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '')
}

/** buang tanda format — untuk teks polos (pesan WA, SEO, perbandingan dengan teks contoh) */
export function stripInline(md: string): string {
  return md.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
}
