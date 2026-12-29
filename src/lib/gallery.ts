import { useEffect, useState } from 'react'
import { api } from './api'
import type { GalleryCard } from '../types'

/** Kategori galeri "Dibuat dengan Lamanin" (dipilih superadmin saat kurasi) */
export const GALLERY_CATEGORIES = ['Kuliner', 'Toko & produk', 'Jasa', 'Pendidikan', 'Lembaga & komunitas', 'Acara & undangan', 'Kesehatan & kecantikan', 'Travel', 'Portofolio', 'Lainnya']

/** Bagian galeri di beranda baru tampil bila jumlah halaman yang disetujui mencapai angka ini */
export const GALLERY_MIN_HOME = 3

export function useGallery(limit = 60) {
  const [list, setList] = useState<GalleryCard[] | null>(null)
  useEffect(() => {
    let alive = true
    api.galleryPublic(limit).then((l) => { if (alive) setList(l) }).catch(() => { if (alive) setList([]) })
    return () => { alive = false }
  }, [limit])
  return list
}
