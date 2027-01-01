import { ArrowUpRight, Star } from 'lucide-react'
import { publicUrl } from '../lib/urls'
import type { GalleryCard } from '../types'

const host = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '')

/** Kartu halaman pelanggan di galeri "Dibuat dengan Lamankit" (gaya gelap beranda) */
export function GalleryItemCard({ item }: { item: GalleryCard }) {
  const url = publicUrl(item)
  return (
    <a href={`${url}${url.includes('?') ? '&' : '?'}utm_source=lamankit&utm_medium=galeri`} target="_blank" rel="noopener"
      className="group block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.06]">
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-white/10 to-white/[0.02]">
        {item.image
          ? <img src={item.image} alt={`Tampilan halaman ${item.title}`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
          : <div className="grid h-full place-items-center px-6 text-center text-2xl font-extrabold tracking-tight text-white/70">{item.title}</div>}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
        {item.category && <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{item.category}</span>}
        {item.featured && <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-white text-neutral-950" title="Pilihan tim"><Star className="h-3.5 w-3.5" fill="currentColor" /></span>}
      </div>
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="truncate font-bold text-white">{item.title}</div>
          {item.description
            ? <p className="mt-1 line-clamp-2 text-sm text-neutral-400">{item.description}</p>
            : <p className="mt-1 truncate text-sm text-neutral-500">{host(url)}</p>}
        </div>
        <ArrowUpRight className="mt-0.5 h-5 w-5 shrink-0 text-neutral-500 transition group-hover:text-white" />
      </div>
    </a>
  )
}

export function GalleryGrid({ items }: { items: GalleryCard[] }) {
  return (
    <div className={`grid gap-5 ${items.length === 1 ? 'mx-auto max-w-xl' : items.length === 2 ? 'sm:grid-cols-2 lg:mx-auto lg:max-w-4xl' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
      {items.map((it) => <GalleryItemCard key={it.id} item={it} />)}
    </div>
  )
}
