import { useEffect, useState } from 'react'
import { api } from './api'
import type { GalleryCard } from '../types'

/** Kategori galeri "Dibuat dengan Lamankit" (dipilih superadmin saat kurasi) */
export const GALLERY_CATEGORIES = ['Kuliner', 'Toko & produk', 'Jasa', 'Pendidikan', 'Lembaga & komunitas', 'Acara & undangan', 'Kesehatan & kecantikan', 'Travel', 'Portofolio', 'Lainnya']

/** Bagian galeri di beranda tampil bila sudah ada sejumlah ini halaman yang disetujui */
export const GALLERY_MIN_HOME = 1

export function useGallery(limit = 60) {
  const [list, setList] = useState<GalleryCard[] | null>(null)
  useEffect(() => {
    let alive = true
    api.galleryPublic(limit).then((l) => { if (alive) setList(l) }).catch(() => { if (alive) setList([]) })
    return () => { alive = false }
  }, [limit])
  return list
}
