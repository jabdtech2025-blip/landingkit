import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ADMIN_WA, APP_NAME, STUDIO_NAME } from '../config'
import { Logo } from './Home'

const UPDATED = '13 Desember 2026'

const TERMS: [string, string[]][] = [
  ['1. Penerimaan', [`Dengan membuat akun atau menggunakan ${APP_NAME} ("Layanan") yang dikelola ${STUDIO_NAME} ("kami"), Anda menyetujui Syarat & Ketentuan ini beserta Kebijakan Privasi. Jika tidak setuju, mohon tidak menggunakan Layanan.`]],
  ['2. Akun & anggota tim', ['Anda bertanggung jawab atas kerahasiaan kata sandi dan seluruh aktivitas di akun Anda, termasuk aktivitas anggota tim yang Anda undang.', 'Informasi pendaftaran harus benar dan diperbarui bila berubah.', 'Pemilik akun dapat mencabut akses anggota tim kapan saja.']],
  ['3. Konten pengguna', ['Anda tetap memiliki seluruh konten yang Anda unggah (teks, gambar, data leads & pesanan). Anda memberi kami izin terbatas untuk menyimpan, memproses, dan menampilkannya semata-mata untuk menjalankan Layanan.', 'Anda menjamin berhak atas konten tersebut, termasuk foto, logo, dan merek dagang, serta bertanggung jawab atas kebenarannya.', 'Testimoni, angka, dan klaim di halaman Anda harus jujur dan dapat dipertanggungjawabkan. Fitur pemeriksaan sebelum terbit hanyalah alat bantu dan tidak menggantikan tanggung jawab Anda.', 'Foto stok yang disediakan berasal dari Unsplash dan tunduk pada lisensi Unsplash.']],
  ['4. Penggunaan yang dilarang', ['Penipuan, phishing, atau halaman yang meniru bank, instansi pemerintah, merek, atau orang lain.', 'Konten yang melanggar hukum Indonesia, hak kekayaan intelektual, atau mengandung SARA, pornografi, perjudian, dan narkotika.', 'Penjualan barang/jasa terlarang atau yang memerlukan izin khusus tanpa izin yang sah.', 'Spam, malware, atau upaya mengganggu keamanan Layanan.', 'Kami dapat menangguhkan, menurunkan halaman, atau menutup akun yang melanggar — termasuk berdasarkan laporan pengunjung — dengan atau tanpa pemberitahuan sebelumnya.']],
  ['5. Transaksi dengan pelanggan Anda', ['Formulir, keranjang, dan tombol WhatsApp di halaman Anda hanya meneruskan pesanan kepada Anda. Kami bukan pihak dalam transaksi antara Anda dan pembeli Anda dan tidak memegang dana pembeli.', 'Anda bertanggung jawab atas harga, pengiriman, pengembalian, pajak, dan perlindungan konsumen sesuai peraturan yang berlaku.']],
  ['6. Paket, masa coba & pembayaran', ['Paket langganan ditagih di muka per bulan atau per tahun. Paket sekali bayar (mis. Undangan) aktif selama masa yang tertera dan tidak diperpanjang otomatis.', 'Masa coba gratis dapat dipakai satu kali per akun; setelah berakhir akun kembali ke paket Gratis kecuali Anda berlangganan.', 'Paket aktif setelah pembayaran dikonfirmasi. Tidak ada pengembalian dana untuk periode yang sudah berjalan, kecuali diwajibkan hukum.', 'Saat paket berakhir, akun kembali ke paket Gratis; data tidak dihapus, namun fitur berbayar (mis. domain sendiri) berhenti.']],
  ['7. Domain sendiri', ['Anda wajib memiliki atau berhak memakai domain yang dihubungkan. Domain hanya aktif setelah verifikasi DNS berhasil.']],
  ['8. Fitur AI', ['Teks dari penulis AI adalah saran otomatis dan dapat keliru. Periksa dan sesuaikan sebelum diterbitkan; Anda bertanggung jawab atas teks yang diterbitkan.']],
  ['9. Ketersediaan', ['Kami berupaya menjaga Layanan selalu tersedia, namun tidak menjamin bebas gangguan. Pemeliharaan terjadwal akan diumumkan di dashboard bila memungkinkan.']],
  ['10. Batasan tanggung jawab', ['Layanan disediakan "sebagaimana adanya". Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung, kehilangan keuntungan, atau kehilangan data akibat penggunaan Layanan. Tanggung jawab kami paling banyak sebesar biaya yang Anda bayarkan dalam 3 bulan terakhir.']],
  ['11. Pengakhiran', ['Anda dapat berhenti dan meminta penghapusan akun kapan saja. Kami dapat mengakhiri akun yang melanggar Syarat ini.']],
  ['12. Perubahan', ['Kami dapat memperbarui Syarat ini. Perubahan penting akan diberitahukan melalui dashboard atau email sebelum berlaku.']],
  ['13. Hukum & penyelesaian sengketa', ['Syarat ini tunduk pada hukum Republik Indonesia. Sengketa diupayakan diselesaikan secara musyawarah terlebih dahulu.']],
]

const PRIVACY: [string, string[]][] = [
  ['1. Peran kami', ['Untuk data akun Anda, kami adalah pengendali data.', 'Untuk data leads, pesanan, dan ucapan tamu yang dikirim pengunjung lewat halaman Anda, Anda adalah pengendali data dan kami memprosesnya atas nama Anda (prosesor data) sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.']],
  ['2. Data yang kami kumpulkan', ['Data akun: nama, email, kata sandi (disimpan terenkripsi oleh penyedia autentikasi), identitas merek, serta email/nomor WhatsApp untuk notifikasi yang Anda isi.', 'Konten yang Anda buat: halaman, koleksi, gambar, template.', 'Data yang dikirim pengunjung lewat formulir/keranjang di halaman Anda, termasuk sumber kampanye (UTM) dan halaman rujukan.', 'Data analitik: jumlah kunjungan, klik tombol, sumber trafik, dan varian A/B — tanpa menyimpan alamat IP pengunjung.', 'Laporan penyalahgunaan dari pengunjung, termasuk kontak pelapor bila diisi.']],
  ['3. Penggunaan data', ['Menjalankan dan meningkatkan Layanan, memproses pembayaran, mengirim notifikasi yang Anda aktifkan, menanggapi laporan, dan mencegah penyalahgunaan.', 'Kami tidak menjual data pribadi Anda maupun data pengunjung Anda kepada pihak mana pun.']],
  ['4. Penyimpanan & keamanan', ['Data disimpan di database terkelola dengan isolasi per akun (Row Level Security) dan koneksi terenkripsi (HTTPS).', 'Data disimpan selama akun aktif. Setelah akun dihapus, data dihapus dari sistem utama dalam 30 hari dan dari cadangan sesuai siklus cadangan penyedia.', 'Bila terjadi kegagalan pelindungan data pribadi, kami memberi tahu pihak terdampak paling lambat 3×24 jam sesuai UU PDP.']],
  ['5. Pihak ketiga (subprosesor)', ['Penyedia infrastruktur: hosting web dan database/penyimpanan.', 'Bila diaktifkan admin platform: penyedia pembayaran (Midtrans), pengiriman email notifikasi, WhatsApp gateway, dan penyedia AI untuk fitur penulis AI (teks yang Anda kirim ke fitur AI diproses oleh penyedia tersebut).', 'Integrasi yang Anda pasang sendiri (Meta Pixel, Google Analytics, webhook) tunduk pada kebijakan masing-masing penyedia; Anda wajib memberi tahu pengunjung Anda.']],
  ['6. Hak Anda & pengunjung', ['Mengakses, memperbaiki, mengekspor, membatasi pemrosesan, dan menghapus data sesuai UU PDP.', 'Pengunjung yang ingin mengakses atau menghapus datanya dapat menghubungi pemilik halaman; kami membantu pemilik halaman memenuhi permintaan tersebut.']],
  ['7. Cookie & penyimpanan lokal', ['Kami memakai penyimpanan browser untuk sesi masuk, preferensi, isi keranjang, varian A/B, dan frekuensi popup. Halaman pelanggan dapat memakai cookie dari integrasi yang mereka pasang.']],
  ['8. Kontak', [`Pertanyaan atau permintaan terkait privasi: hubungi ${STUDIO_NAME} melalui WhatsApp ${ADMIN_WA}.`]],
]

export default function Legal({ kind }: { kind: 'terms' | 'privacy' }) {
  const title = kind === 'terms' ? 'Syarat & Ketentuan' : 'Kebijakan Privasi'
  const sections = kind === 'terms' ? TERMS : PRIVACY
  useEffect(() => { document.title = `${title} — ${APP_NAME}`; window.scrollTo(0, 0) }, [title])
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-neutral-100"><div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5"><Link to="/"><Logo /></Link><Link to="/" className="btn-ghost"><ArrowLeft className="h-4 w-4" />Beranda</Link></div></header>
      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-neutral-500">Terakhir diperbarui: {UPDATED}</p>
        <div className="mt-8 space-y-8">
          {sections.map(([h, ps]) => (
            <section key={h}>
              <h2 className="mb-2 text-lg font-bold">{h}</h2>
              {ps.length === 1 ? <p className="text-neutral-700">{ps[0]}</p> : <ul className="list-disc space-y-1.5 pl-5 text-neutral-700">{ps.map((p) => <li key={p}>{p}</li>)}</ul>}
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
