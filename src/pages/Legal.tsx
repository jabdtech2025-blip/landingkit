import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ADMIN_WA, APP_NAME, STUDIO_NAME } from '../config'
import { Logo } from './Home'

const UPDATED = '30 November 2026'

const TERMS: [string, string[]][] = [
  ['1. Penerimaan', [`Dengan membuat akun atau menggunakan ${APP_NAME} ("Layanan") yang dikelola ${STUDIO_NAME} ("kami"), Anda menyetujui Syarat & Ketentuan ini. Jika tidak setuju, mohon tidak menggunakan Layanan.`]],
  ['2. Akun', ['Anda bertanggung jawab atas kerahasiaan kata sandi dan seluruh aktivitas di akun Anda.', 'Informasi pendaftaran harus benar dan diperbarui bila berubah.']],
  ['3. Konten pengguna', ['Anda tetap memiliki seluruh konten yang Anda unggah (teks, gambar, data leads). Anda memberi kami izin terbatas untuk menyimpan dan menampilkannya semata-mata untuk menjalankan Layanan.', 'Anda menjamin berhak atas konten tersebut dan bertanggung jawab atas kebenarannya.']],
  ['4. Penggunaan yang dilarang', ['Penipuan, phishing, atau halaman yang meniru pihak lain.', 'Konten yang melanggar hukum Indonesia, hak kekayaan intelektual, atau mengandung SARA, pornografi, perjudian, dan narkotika.', 'Spam, malware, atau upaya mengganggu keamanan Layanan.', 'Kami dapat menangguhkan atau menurunkan halaman yang melanggar, dengan atau tanpa pemberitahuan sebelumnya.']],
  ['5. Paket & pembayaran', ['Paket berbayar ditagih di muka per bulan atau per tahun sesuai tagihan. Paket aktif setelah pembayaran dikonfirmasi.', 'Tidak ada pengembalian dana untuk periode yang sudah berjalan, kecuali diwajibkan hukum.', 'Saat masa paket berakhir, akun kembali ke paket Gratis; data tidak dihapus.']],
  ['6. Ketersediaan', ['Kami berupaya menjaga Layanan selalu tersedia, namun tidak menjamin bebas gangguan. Pemeliharaan terjadwal akan diumumkan di dashboard bila memungkinkan.']],
  ['7. Batasan tanggung jawab', ['Layanan disediakan "sebagaimana adanya". Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung, kehilangan keuntungan, atau kehilangan data akibat penggunaan Layanan.']],
  ['8. Pengakhiran', ['Anda dapat berhenti kapan saja. Kami dapat mengakhiri akun yang melanggar Syarat ini.']],
  ['9. Perubahan', ['Kami dapat memperbarui Syarat ini. Perubahan penting akan diberitahukan melalui dashboard atau email.']],
  ['10. Hukum yang berlaku', ['Syarat ini tunduk pada hukum Republik Indonesia.']],
]

const PRIVACY: [string, string[]][] = [
  ['1. Data yang kami kumpulkan', ['Data akun: nama, email, dan kata sandi (disimpan terenkripsi oleh penyedia autentikasi).', 'Konten yang Anda buat: halaman, koleksi, gambar.', 'Data leads yang dikirim pengunjung melalui formulir di halaman Anda — Anda adalah pengendali data tersebut.', 'Data analitik anonim: jumlah kunjungan, klik tombol, dan sumber trafik (tanpa menyimpan alamat IP pengunjung).']],
  ['2. Penggunaan data', ['Menjalankan dan meningkatkan Layanan, memproses pembayaran, mengirim pemberitahuan penting, dan mencegah penyalahgunaan.', 'Kami tidak menjual data pribadi Anda maupun data leads Anda kepada pihak mana pun.']],
  ['3. Penyimpanan & keamanan', ['Data disimpan di database terkelola dengan isolasi per akun (Row Level Security) dan koneksi terenkripsi (HTTPS).', 'Kami menyimpan data selama akun aktif. Anda dapat meminta penghapusan akun beserta datanya.']],
  ['4. Pihak ketiga', ['Penyedia infrastruktur (hosting & database) yang memproses data atas nama kami.', 'Integrasi yang Anda aktifkan sendiri (Meta Pixel, Google Analytics, webhook) tunduk pada kebijakan masing-masing penyedia.']],
  ['5. Hak Anda', ['Mengakses, memperbaiki, mengekspor, dan menghapus data Anda sesuai Undang-Undang Pelindungan Data Pribadi (UU No. 27 Tahun 2022).']],
  ['6. Cookie & penyimpanan lokal', ['Kami memakai penyimpanan browser untuk sesi masuk dan preferensi. Halaman pelanggan dapat memakai cookie dari integrasi yang mereka pasang.']],
  ['7. Kontak', [`Pertanyaan tentang privasi: hubungi ${STUDIO_NAME} melalui WhatsApp ${ADMIN_WA}.`]],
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
