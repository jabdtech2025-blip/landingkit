/**
 * Foto stok gratis (Unsplash License — boleh dipakai komersial tanpa atribusi).
 * Daftar ini dikurasi dari foto berlisensi gratis (bukan Unsplash+). Pencarian langsung lewat Edge Function stock-search.
 */
import { MORE } from './stock-more'

export interface StockPhoto { id: string; cat: string; alt: string; tags?: string }

export const STOCK_CATEGORIES = [
  'Kopi & kafe', 'Minuman & jus', 'Makanan', 'Kuliner nusantara', 'Kue & dessert', 'Pernikahan', 'Salon & barber',
  'Kecantikan & spa', 'Skincare & kosmetik', 'Klinik', 'Properti & interior', 'Konstruksi & renovasi', 'Umrah & religi',
  'Pendidikan', 'Anak & keluarga', 'Kebugaran', 'Fashion & toko', 'Kerajinan & batik', 'Kantor & teknologi', 'Bisnis & tim',
  'Kreatif & fotografi', 'Acara', 'Wisata', 'Hotel & penginapan', 'Otomotif', 'Logistik & pengiriman', 'Pertanian & kebun',
  'Hewan peliharaan', 'Alam', 'Latar & tekstur',
] as const

const P = (cat: (typeof STOCK_CATEGORIES)[number], list: [string, string][]): StockPhoto[] => list.map(([id, alt]) => ({ id, cat, alt }))

const BASE: StockPhoto[] = [
  ...P('Kopi & kafe', [
    ['1511537190424-bbbab87ac5eb', 'Mesin sangrai kopi'], ['1447933601403-0c6688de566e', 'Biji kopi'], ['1559056199-641a0ac8b55e', 'Kemasan kopi'],
    ['1511920170033-f8396924c348', 'Portafilter & bubuk kopi'], ['1442512595331-e89e73853f31', 'Seduh manual pour-over'], ['1497935586351-b67a49e012bf', 'Papan cicip kopi'],
    ['1461023058943-07fcbe16d735', 'Es kopi'], ['1517701604599-bb29b565090c', 'Es kopi susu'], ['1506372023823-741c83b836fe', 'Cappuccino latte art'],
    ['1507133750040-4a8f57021571', 'Dua cangkir latte art'], ['1494314671902-399b18174975', 'Kopi hitam & daun'], ['1495474472287-4d71bcdd2085', 'Bersulang kopi'],
    ['1442975631115-c4f7b05b8a2c', 'Bar kafe'], ['1554118811-1e0d58224f24', 'Interior kafe'], ['1600093463592-8e36ae95ef56', 'Kafe dengan tanaman'],
    ['1521017432531-fbd92d768814', 'Ruang kafe luas'], ['1453614512568-c4024d13c247', 'Rak bar kopi'], ['1501339847302-ac426a4a7cbb', 'Papan nama kafe'],
  ]),
  ...P('Makanan', [
    ['1504674900247-0877df9cc836', 'Aneka hidangan'], ['1565299624946-b28f40a0ae38', 'Pizza'], ['1546069901-ba9599a7e63c', 'Salad bowl'],
    ['1555939594-58d7cb561ad1', 'Panggangan daging'], ['1414235077428-338989a2e8c0', 'Sajian restoran'], ['1517248135467-4c7edcad34c4', 'Interior restoran'],
  ]),
  ...P('Kue & dessert', [['1488477181946-6428a0291777', 'Dessert stroberi'], ['1578985545062-69928b1d9587', 'Kue cokelat']]),
  ...P('Pernikahan', [
    ['1511285560929-80b456fea0bc', 'Pasangan pengantin'], ['1519741497674-611481863552', 'Buket pengantin'], ['1465495976277-4387d4b0b4c6', 'Tangan bercincin'],
    ['1606800052052-a08af7148866', 'Cincin pernikahan'], ['1519225421980-715cb0215aed', 'Meja resepsi'],
  ]),
  ...P('Salon & barber', [
    ['1560066984-138dadb4c035', 'Interior salon'], ['1503951914875-452162b0f3f1', 'Barber memangkas rambut'], ['1585747860715-2ba37e788b70', 'Interior barbershop'],
    ['1522335789203-aabd1fc54bc9', 'Produk makeup'],
  ]),
  ...P('Klinik', [['1576091160399-112ba8d25d1d', 'Dokter'], ['1588776814546-1ffcf47267a5', 'Dokter gigi memeriksa rontgen'], ['1629909613654-28e377c37b09', 'Ruang klinik gigi']]),
  ...P('Properti & interior', [
    ['1600596542815-ffad4c1539a9', 'Rumah modern dengan kolam'], ['1568605114967-8130f3a36994', 'Rumah di malam hari'], ['1600585154340-be6161a56a0c', 'Rumah modern & taman'],
    ['1560448204-e02f11c3d0e2', 'Ruang tamu'], ['1586023492125-27b2c045efd7', 'Interior minimalis'],
  ]),
  ...P('Umrah & religi', [
    ['1591604129939-f1efa4d9f7fa', 'Masjid Nabawi'], ['1564769625905-50e93615e769', 'Ka\'bah'], ['1584551246679-0daf3d275d0f', 'Masjid megah senja'],
    ['1542816417-0983c9c9ad53', 'Mushaf Al-Qur\'an'],
  ]),
  ...P('Pendidikan', [['1503676260728-1c00da094a0b', 'Buku & apel'], ['1427504494785-3a9ca7044f45', 'Perpustakaan']]),
  ...P('Kebugaran', [['1534438327276-14e5300c3a48', 'Ruang gym'], ['1517836357463-d25dfeac3438', 'Latihan beban']]),
  ...P('Fashion & toko', [
    ['1441986300917-64674bd600d8', 'Toko pakaian'], ['1483985988355-763728e1935b', 'Belanja fashion'], ['1607082348824-0a96f2a4b9da', 'Tas belanja'],
    ['1556742049-0cfed4f6a45d', 'Kasir toko'],
  ]),
  ...P('Kantor & teknologi', [
    ['1522071820081-009f0129c71c', 'Tim bekerja dengan laptop'], ['1521737604893-d14cc237f11d', 'Rapat tim'], ['1556761175-b413da4baf72', 'Ruang kerja bersama'],
    ['1551434678-e076c223a692', 'Kolaborasi kantor'], ['1600880292203-757bb62b4baf', 'Tim merayakan'], ['1542744173-8e7e53415bb0', 'Diskusi di meja'],
    ['1498050108023-c5249f4df085', 'Laptop dengan kode'], ['1460925895917-afdab827c52f', 'Grafik analitik'], ['1519389950473-47ba0277781c', 'Meja kerja tim'],
    ['1497366216548-37526070297c', 'Kantor modern'],
  ]),
  ...P('Acara', [['1492684223066-81342ee5ff30', 'Konser & konfeti'], ['1540575467063-178a50c2df87', 'Seminar'], ['1529156069898-49953e39b3ac', 'Kebersamaan']]),
  ...P('Alam', [['1506905925346-21bda4d32df4', 'Pegunungan'], ['1470071459604-3b5ec3a7fe05', 'Lembah hijau']]),
]

/** Koleksi lengkap (±500 foto, 30 kategori): koleksi awal v8 + tambahan v9 */
export const STOCK: StockPhoto[] = [
  ...BASE,
  ...Object.entries(MORE).flatMap(([cat, rows]) => rows.map(([id, alt, tags]) => ({ id, cat, alt, tags }))),
].filter((p, i, a) => a.findIndex((q) => q.id === p.id) === i)

export const stockUrl = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`

/** Foto pertama dari kategori (untuk preset & template) */
export const stockOf = (cat: (typeof STOCK_CATEGORIES)[number], i = 0, w = 1200) => {
  const list = STOCK.filter((p) => p.cat === cat)
  return list.length ? stockUrl(list[i % list.length].id, w) : ''
}

export interface StockResult {
  id: string; url: string; thumb: string; alt: string; color?: string | null
  credit: string; creditUrl?: string; photoUrl?: string; download?: string
}

/** Kata pencarian Indonesia → Inggris (Unsplash jauh lebih banyak hasil dalam bahasa Inggris) */
const ID_EN: Record<string, string> = {
  kopi: 'coffee', kafe: 'cafe', makanan: 'food', makan: 'food', kue: 'cake', roti: 'bread', nasi: 'rice', sate: 'satay', bakso: 'meatball soup',
  minuman: 'drink', teh: 'tea', jus: 'juice', pernikahan: 'wedding', nikah: 'wedding', pengantin: 'bride', salon: 'hair salon', rambut: 'hair',
  klinik: 'clinic', dokter: 'doctor', gigi: 'dentist', rumah: 'house', properti: 'real estate', kamar: 'bedroom', dapur: 'kitchen',
  masjid: 'mosque', umrah: 'mecca', haji: 'mecca', sekolah: 'school', siswa: 'student', guru: 'teacher', belajar: 'study', buku: 'books',
  olahraga: 'workout', gym: 'gym', baju: 'clothing', pakaian: 'clothing', toko: 'shop', kantor: 'office', laptop: 'laptop', rapat: 'meeting',
  acara: 'event', konser: 'concert', alam: 'nature', pantai: 'beach', gunung: 'mountain', sawah: 'rice field', hutan: 'forest', bunga: 'flowers',
  mobil: 'car', motor: 'motorcycle', bengkel: 'auto repair', anak: 'kids', bayi: 'baby', keluarga: 'family', hewan: 'pet', kucing: 'cat', anjing: 'dog',
  pertanian: 'farming', tani: 'farmer', ikan: 'fish', kecantikan: 'beauty', kosmetik: 'cosmetics', perhiasan: 'jewelry', kerajinan: 'handicraft',
  batik: 'batik', jahit: 'sewing', foto: 'photography', musik: 'music', perjalanan: 'travel', wisata: 'travel', hotel: 'hotel', pesawat: 'airplane',
  uang: 'money', bisnis: 'business', tim: 'team', orang: 'people', wanita: 'woman', pria: 'man', senyum: 'smile', tangan: 'hands', malam: 'night',
}
export const toEnglishQuery = (q: string) => q.toLowerCase().split(/\s+/).map((w) => ID_EN[w] ?? w).join(' ')

/** Kunci lama di browser (v8). Tidak disarankan: kunci terlihat publik. Gunakan secret UNSPLASH_ACCESS_KEY di Edge Function. */
export const UNSPLASH_KEY = (import.meta.env.VITE_UNSPLASH_KEY as string | undefined) || ''

export async function searchUnsplashLegacy(q: string): Promise<StockResult[]> {
  if (!UNSPLASH_KEY || !q.trim()) return []
  const r = await fetch(`https://api.unsplash.com/search/photos?per_page=24&query=${encodeURIComponent(q)}`, { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` } })
  if (!r.ok) throw new Error('Pencarian Unsplash gagal')
  const j = await r.json() as { results: { id: string; urls: { regular: string; small: string }; alt_description: string | null; user: { name: string; links: { html: string } }; links: { download_location: string } }[] }
  return j.results.map((x) => ({ id: x.id, url: x.urls.regular, thumb: x.urls.small, alt: x.alt_description ?? '', credit: x.user.name, creditUrl: `${x.user.links.html}?utm_source=landingkit&utm_medium=referral` }))
}
