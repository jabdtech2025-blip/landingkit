import type { ReactNode } from 'react'

/** Markdown ringan & aman (tanpa HTML mentah): ## judul, ### subjudul, - daftar, 1. daftar, > kutipan, **tebal**, *miring*, [tautan](url) */
export function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g
  let last = 0, m: RegExpExecArray | null, i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const t = m[0]
    if (t.startsWith('**')) out.push(<strong key={`${keyBase}-${i++}`}>{t.slice(2, -2)}</strong>)
    else if (t.startsWith('[')) {
      const mm = t.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)!
      const url = /^(https?:|mailto:|tel:|#|\/)/.test(mm[2]) ? mm[2] : '#'
      out.push(<a key={`${keyBase}-${i++}`} href={url} target={url.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="font-semibold text-[var(--p)] underline">{mm[1]}</a>)
    } else out.push(<em key={`${keyBase}-${i++}`}>{t.slice(1, -1)}</em>)
    last = m.index + t.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes: ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let para: string[] = []
  const flushPara = () => {
    if (para.length) nodes.push(<p key={`p${nodes.length}`} className="leading-relaxed">{inline(para.join(' '), `p${nodes.length}`)}</p>)
    para = []
  }
  const flushList = () => {
    if (!list) return
    const Tag = list.ordered ? 'ol' : 'ul'
    nodes.push(
      <Tag key={`l${nodes.length}`} className={`space-y-1 pl-6 ${list.ordered ? 'list-decimal' : 'list-disc'}`}>
        {list.items.map((it, i) => <li key={i}>{inline(it, `li${nodes.length}-${i}`)}</li>)}
      </Tag>,
    )
    list = null
  }
  lines.forEach((raw) => {
    const line = raw.trimEnd()
    const ul = line.match(/^\s*[-*]\s+(.*)$/), ol = line.match(/^\s*\d+[.)]\s+(.*)$/)
    if (ul || ol) {
      flushPara()
      const ordered = !!ol
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] } }
      list.items.push((ul ?? ol)![1]); return
    }
    flushList()
    if (!line.trim()) { flushPara(); return }
    const h = line.match(/^(#{2,3})\s+(.*)$/)
    if (h) { flushPara(); nodes.push(h[1].length === 2
      ? <h2 key={`h${nodes.length}`} className="pt-4 text-2xl font-extrabold tracking-tight">{inline(h[2], `h${nodes.length}`)}</h2>
      : <h3 key={`h${nodes.length}`} className="pt-2 text-xl font-bold">{inline(h[2], `h${nodes.length}`)}</h3>); return }
    const q = line.match(/^>\s?(.*)$/)
    if (q) { flushPara(); nodes.push(<blockquote key={`q${nodes.length}`} className="border-l-4 border-[var(--p)] pl-4 italic text-[var(--muted)]">{inline(q[1], `q${nodes.length}`)}</blockquote>); return }
    para.push(line.trim())
  })
  flushPara(); flushList()
  return <div className="space-y-4">{nodes}</div>
}

export const stripMarkdown = (t: string) => t.replace(/[#>*_[\]]|\(([^)]+)\)/g, '').replace(/\s+/g, ' ').trim()
