/** Seri video "Panduan Lamankit" di YouTube (kanal JAbd Tech) */
export const GUIDE_PLAYLIST = (import.meta.env.VITE_GUIDE_PLAYLIST as string) || 'PLCGLo-I8msQc'
export const GUIDE_PLAYLIST_URL = `https://www.youtube.com/playlist?list=${GUIDE_PLAYLIST}`

export interface GuideEpisode { n: number; title: string; text: string; dur: string }

export const GUIDES: GuideEpisode[] = [
  { n: 1, title: 'Daftar & masuk', text: 'Buat akun dengan Google atau email, keluar, dan lupa kata sandi.', dur: '1:35' },
  { n: 2, title: 'Halaman pertama dalam 5 menit', text: 'Pilih template, isi nama usaha & WhatsApp, lalu terbitkan.', dur: '1:40' },
  { n: 3, title: 'Mengubah teks & foto', text: 'Klik untuk mengetik, ganti foto, ubah harga, Ctrl+Z.', dur: '1:25' },
  { n: 4, title: 'Menambah & mengatur bagian', text: 'Desain siap pakai, pindah urutan, sembunyikan, duplikat, hapus.', dur: '1:35' },
  { n: 5, title: 'Tema & warna', text: 'Preset tema, warna merek, mode gelap, huruf, bentuk tombol.', dur: '1:38' },
  { n: 6, title: 'Tombol WhatsApp & keranjang', text: 'WhatsApp melayang, bar promo, keranjang pesanan, WA bergilir.', dur: '1:46' },
  { n: 7, title: 'Subhalaman & menu navigasi', text: 'Tentang Kami, Kontak, dan menu yang tersambung otomatis.', dur: '1:24' },
  { n: 8, title: 'Alamat, SEO & berbagi', text: 'Alamat pendek, tampilan di Google, gambar pratinjau, kode QR.', dur: '1:39' },
  { n: 9, title: 'Leads & analitik', text: 'Pesanan masuk, status tindak lanjut, sumber trafik, konversi.', dur: '1:44' },
  { n: 10, title: 'Pustaka & template saya', text: 'Simpan foto, bagian, dan halaman untuk dipakai ulang.', dur: '1:26' },
]

/** Buka di YouTube mulai dari episode n (index di URL tonton dihitung dari 1) */
export const guideWatchUrl = (n: number) => `https://www.youtube.com/watch?list=${GUIDE_PLAYLIST}&index=${n}`

/** Episode yang paling cocok untuk tab editor yang sedang dibuka */
export const EDITOR_TAB_GUIDE: Record<string, number> = {
  blocks: 3, theme: 5, conversion: 6, settings: 8, integrations: 8, comments: 4, history: 3,
}
