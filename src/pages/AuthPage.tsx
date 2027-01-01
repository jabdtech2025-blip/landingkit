import { LangSwitch } from '../i18n/AppTranslator'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Eye, EyeOff, Globe, LayoutTemplate, Loader2, Lock, Mail, MessageCircle, User } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { HASH } from '../lib/urls'
import { useFormGuard } from '../lib/antispam'
import { Logo } from './Home'

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset'

/** Alamat absolut sebuah rute aplikasi (memperhitungkan mode hash) */
const appUrl = (path: string) => `${location.origin}${HASH ? `/#${path}` : path}`

/** Pesan galat Supabase → bahasa Indonesia yang jelas */
export function authError(msg: string): string {
  const m = msg.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Email atau kata sandi salah. Periksa lagi, atau pakai "Lupa kata sandi?".'
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Buka tautan konfirmasi yang kami kirim ke email Anda.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Email ini sudah terdaftar. Silakan masuk, atau atur ulang kata sandi.'
  if (m.includes('password should be') || m.includes('at least')) return 'Kata sandi terlalu pendek atau terlalu mudah ditebak.'
  if (m.includes('same as the old') || m.includes('different from the old')) return 'Kata sandi baru harus berbeda dari kata sandi lama.'
  if (m.includes('security purposes') || m.includes('rate limit') || m.includes('too many')) return 'Terlalu banyak percobaan. Tunggu sekitar satu menit, lalu coba lagi.'
  if (m.includes('captcha')) return 'Verifikasi anti-robot gagal atau kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba lagi.'
  if (m.includes('provider is not enabled')) return 'Masuk dengan Google belum diaktifkan di server.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
  if (m.includes('session') && m.includes('missing')) return 'Tautan atur ulang sudah kedaluwarsa. Minta tautan baru.'
  return msg
}

/** Skor kekuatan kata sandi 0–4 */
export function passwordScore(p: string): number {
  if (!p) return 0
  if (p.length < 8) return 1
  let s = 1
  if (p.length >= 12) s++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++
  if (/\d/.test(p) || /[^A-Za-z0-9]/.test(p)) s++
  return Math.min(4, s)
}
const STRENGTH = [
  { label: '', cls: 'bg-neutral-200' },
  { label: 'Lemah', cls: 'bg-red-500' },
  { label: 'Cukup', cls: 'bg-amber-500' },
  { label: 'Kuat', cls: 'bg-emerald-500' },
  { label: 'Sangat kuat', cls: 'bg-emerald-600' },
]

const HEAD: Record<AuthMode, { title: string; sub: string }> = {
  login: { title: 'Selamat datang kembali', sub: 'Masuk untuk mengelola halaman, pesanan, dan leads Anda.' },
  register: { title: 'Buat akun gratis', sub: 'Pilih template, isi nama usaha, dan halaman Anda siap dibagikan dalam hitungan menit.' },
  forgot: { title: 'Lupa kata sandi?', sub: 'Masukkan email akun Anda. Kami kirimkan tautan untuk membuat kata sandi baru.' },
  reset: { title: 'Buat kata sandi baru', sub: 'Gunakan minimal 8 karakter. Gabungan huruf besar, angka, dan simbol lebih aman.' },
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

/** Kolom isian dengan ikon di kiri */
function Field({ icon: Icon, label, children, hint }: { icon: typeof Mail; label: string; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between"><span className="text-sm font-semibold text-neutral-800">{label}</span>{hint}</div>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        {children}
      </div>
    </div>
  )
}
const inputCls = 'w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-10 pr-3 text-[15px] outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/10'

/** Panel kanan (desktop): pesan merek + kolase contoh halaman */
function BrandPanel() {
  const card = (img: string, title: string, accent: string, cls: string) => (
    <div className={`absolute w-56 overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/40 ring-1 ring-white/10 ${cls}`}>
      <div className="flex gap-1 bg-neutral-100 px-3 py-2"><i className="h-2 w-2 rounded-full bg-red-300" /><i className="h-2 w-2 rounded-full bg-amber-300" /><i className="h-2 w-2 rounded-full bg-emerald-300" /></div>
      <img src={`https://images.unsplash.com/photo-${img}?w=600&q=70&auto=format&fit=crop`} alt="" className="h-28 w-full object-cover" loading="lazy" />
      <div className="space-y-1.5 p-3">
        <div className="text-[13px] font-bold text-neutral-900">{title}</div>
        <div className="h-1.5 w-4/5 rounded bg-neutral-200" /><div className="h-1.5 w-3/5 rounded bg-neutral-200" />
        <div className="mt-2 inline-block rounded-full px-3 py-1 text-[10px] font-semibold text-white" style={{ background: accent }}>Pesan via WhatsApp</div>
      </div>
    </div>
  )
  const points = [
    { icon: LayoutTemplate, text: 'Puluhan template siap pakai untuk usaha, lembaga, dan undangan' },
    { icon: MessageCircle, text: 'Pesanan dan formulir langsung masuk ke WhatsApp Anda' },
    { icon: Globe, text: 'Domain sendiri, analitik kunjungan, dan tampil rapi di HP' },
  ]
  return (
    <aside className="relative hidden overflow-hidden bg-neutral-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-indigo-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-[26rem] w-[26rem] rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
      <div className="relative">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/50">Landing page untuk UMKM</p>
        <h2 className="mt-4 max-w-md text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">Halaman yang rapi, pelanggan yang langsung chat.</h2>
        <ul className="mt-8 space-y-4">
          {points.map(({ icon: I, text }) => (
            <li key={text} className="flex items-start gap-3 text-[15px] text-white/80">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10"><I className="h-4 w-4" /></span>{text}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative mt-10 h-72">
        {card('1554118811-1e0d58224f24', 'Kopi Senja', '#b45309', 'left-0 top-8 -rotate-6')}
        {card('1519741497674-611481863552', 'Rina & Andi', '#9a6b4f', 'left-44 top-0 z-10 rotate-2')}
        {card('1629909613654-28e377c37b09', 'Klinik Gigi Sehat', '#0891b2', 'left-[22rem] top-12 rotate-6 xl:left-[24rem]')}
      </div>
      <p className="relative text-xs text-white/40">Gratis untuk mulai · tanpa kartu kredit</p>
    </aside>
  )
}

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const { profile, refresh } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState(api.demo && mode === 'login' ? 'demo@lamankit.web.id' : '')
  const [password, setPassword] = useState(api.demo && mode === 'login' ? 'demo123' : '')
  const [password2, setPassword2] = useState('')
  const [name, setName] = useState('')
  const [show, setShow] = useState(false)
  const [agree, setAgree] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  // Turnstile untuk CAPTCHA Supabase Auth; tampil hanya bila VITE_TURNSTILE_SITE_KEY diisi
  const guard = useFormGuard(mode === 'login' || mode === 'register' || mode === 'forgot')
  const [google, setGoogle] = useState(false)
  // reset: sesi pemulihan dari tautan email (null = sedang diperiksa)
  const [recovery, setRecovery] = useState<boolean | null>(mode === 'reset' ? null : true)

  useEffect(() => { if (mode === 'login' || mode === 'register') api.authProviders().then((p) => setGoogle(p.google)).catch(() => {}) }, [mode])
  useEffect(() => {
    if (mode !== 'reset') return
    let alive = true
    const check = () => api.currentUserId().then((id) => { if (alive && id) setRecovery(true) })
    const off = api.onAuthChange(check)
    check()
    const t = setTimeout(() => { if (alive) setRecovery((r) => r ?? false) }, 2500)
    return () => { alive = false; off(); clearTimeout(t) }
  }, [mode])
  useEffect(() => { setErr(''); setInfo('') }, [mode])

  if (profile && (mode === 'login' || mode === 'register')) return <Navigate to="/dashboard" replace />

  const score = passwordScore(password)
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setInfo('')
    if (mode === 'register' && !agree) { setErr('Centang persetujuan Syarat & Ketentuan dan Kebijakan Privasi terlebih dahulu.'); return }
    if ((mode === 'register' || mode === 'reset') && password.length < 8) { setErr('Kata sandi minimal 8 karakter.'); return }
    if (mode === 'reset' && password !== password2) { setErr('Kedua kata sandi tidak sama.'); return }
    const guarded = mode === 'login' || mode === 'register' || mode === 'forgot'
    if (guarded && guard.pending && !guard.failed) { setErr('Tunggu sebentar, verifikasi anti-robot belum selesai.'); return }
    setBusy(true)
    try {
      if (mode === 'register') {
        await api.signUp(email.trim(), password, name.trim(), guard.token)
        if (!(await api.currentUserId())) { setInfo(`Akun dibuat. Kami mengirim tautan konfirmasi ke ${email.trim()} — buka tautannya, lalu masuk.`); return }
      } else if (mode === 'login') {
        await api.signIn(email.trim(), password, guard.token)
      } else if (mode === 'forgot') {
        await api.requestPasswordReset(email.trim(), appUrl('/atur-sandi'), guard.token)
        setInfo(`Jika ${email.trim()} terdaftar, tautan untuk membuat kata sandi baru sudah kami kirim. Cek juga folder Spam/Promosi.`)
        return
      } else {
        await api.updatePassword(password)
      }
      await refresh(); nav('/dashboard', { replace: true })
    } catch (x) { setErr(authError((x as Error).message)) } finally {
      setBusy(false)
      // token Turnstile hanya berlaku sekali
      if (guarded && guard.enabled) guard.reset()
    }
  }
  async function withGoogle() {
    setErr(''); setBusy(true)
    try { await api.signInWithGoogle(appUrl('/dashboard')) } catch (x) { setErr(authError((x as Error).message)); setBusy(false) }
  }

  const head = HEAD[mode]
  const pwToggle = (
    <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
      aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} title={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  )

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main className="flex min-h-screen flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <Link to="/" aria-label="Beranda Lamankit"><Logo /></Link>
          <LangSwitch />
        </header>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          {(mode === 'forgot' || mode === 'reset') && (
            <Link to="/masuk" className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-neutral-500 hover:text-neutral-900"><ArrowLeft className="h-4 w-4" />Kembali ke halaman masuk</Link>
          )}
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-neutral-950 sm:text-3xl">{head.title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-500">{head.sub}</p>

          {mode === 'reset' && recovery === null ? (
            <p className="mt-8 flex items-center gap-2 text-sm text-neutral-500"><Loader2 className="h-4 w-4 animate-spin" />Memeriksa tautan…</p>
          ) : mode === 'reset' && recovery === false ? (
            <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Tautan ini sudah kedaluwarsa atau sudah dipakai. <Link to="/lupa-sandi" className="font-semibold underline">Minta tautan baru</Link>.
            </div>
          ) : (
            <form onSubmit={submit} className="mt-8 space-y-4" noValidate={false}>
              {google && (mode === 'login' || mode === 'register') && (
                <>
                  <button type="button" onClick={withGoogle} disabled={busy}
                    className="flex w-full items-center justify-center gap-3 rounded-xl border border-neutral-300 bg-white py-2.5 text-[15px] font-semibold text-neutral-800 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-60">
                    <GoogleIcon />{mode === 'login' ? 'Masuk dengan Google' : 'Daftar dengan Google'}
                  </button>
                  <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-neutral-400"><span className="h-px flex-1 bg-neutral-200" />atau dengan email<span className="h-px flex-1 bg-neutral-200" /></div>
                </>
              )}

              {mode === 'register' && (
                <Field icon={User} label="Nama lengkap">
                  <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" placeholder="Nama Anda" />
                </Field>
              )}
              {mode !== 'reset' && (
                <Field icon={Mail} label="Email">
                  <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="nama@email.com" autoFocus={mode !== 'register'} />
                </Field>
              )}
              {mode !== 'forgot' && (
                <Field icon={Lock} label={mode === 'reset' ? 'Kata sandi baru' : 'Kata sandi'}
                  hint={mode === 'login' ? <Link to="/lupa-sandi" className="text-sm font-semibold text-neutral-600 hover:text-neutral-950">Lupa kata sandi?</Link> : undefined}>
                  <input className={`${inputCls} pr-11`} type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'login' ? 'Kata sandi Anda' : 'Minimal 8 karakter'} minLength={mode === 'login' ? undefined : 8} />
                  {pwToggle}
                </Field>
              )}
              {(mode === 'register' || mode === 'reset') && password && (
                <div aria-live="polite">
                  <div className="flex gap-1">{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition ${score >= i ? STRENGTH[score].cls : 'bg-neutral-200'}`} />)}</div>
                  <p className="mt-1 text-xs text-neutral-500">Kekuatan: <b className="text-neutral-700">{STRENGTH[score].label}</b>{score < 3 && ' — tambahkan huruf besar, angka, atau simbol.'}</p>
                </div>
              )}
              {mode === 'reset' && (
                <Field icon={Lock} label="Ulangi kata sandi baru">
                  <input className={inputCls} type={show ? 'text' : 'password'} value={password2} onChange={(e) => setPassword2(e.target.value)} required autoComplete="new-password" placeholder="Ketik ulang kata sandi" />
                </Field>
              )}
              {mode === 'register' && (
                <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-snug text-neutral-600">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-neutral-300 accent-neutral-900" />
                  <span>Saya menyetujui <Link to="/syarat" target="_blank" className="font-semibold text-neutral-900 underline-offset-2 hover:underline">Syarat & Ketentuan</Link> dan <Link to="/privasi" target="_blank" className="font-semibold text-neutral-900 underline-offset-2 hover:underline">Kebijakan Privasi</Link>.</span>
                </label>
              )}

              {guard.enabled && !(mode === 'forgot' && info) && (
                <div>
                  <iframe key={guard.frameSrc} src={guard.frameSrc} title="Verifikasi anti-robot" className="block h-[68px] w-full border-0 bg-transparent" />
                  {guard.failed && <p className="mt-1 text-xs text-neutral-500">Verifikasi anti-robot gagal dimuat. Anda tetap bisa mencoba melanjutkan.</p>}
                </div>
              )}

              {err && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">{err}</p>}
              {info && <p role="status" className="flex gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"><Check className="mt-0.5 h-4 w-4 shrink-0" />{info}</p>}

              {!(mode === 'forgot' && info) && (
                <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 py-3 text-[15px] font-semibold text-white shadow-sm transition hover:bg-neutral-800 disabled:opacity-60">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {busy ? 'Memproses…' : { login: 'Masuk', register: 'Buat akun', forgot: 'Kirim tautan', reset: 'Simpan kata sandi baru' }[mode]}
                </button>
              )}
            </form>
          )}

          {mode === 'login' && <p className="mt-8 text-center text-sm text-neutral-600">Belum punya akun? <Link className="font-semibold text-neutral-950 underline-offset-2 hover:underline" to="/daftar">Daftar gratis</Link></p>}
          {mode === 'register' && <p className="mt-8 text-center text-sm text-neutral-600">Sudah punya akun? <Link className="font-semibold text-neutral-950 underline-offset-2 hover:underline" to="/masuk">Masuk</Link></p>}
          {mode === 'forgot' && info && <p className="mt-6 text-center text-sm text-neutral-600">Tidak menerima email? <button type="button" onClick={() => setInfo('')} className="font-semibold text-neutral-950 underline-offset-2 hover:underline">Kirim ulang</button></p>}
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-neutral-400">
          <span>© {new Date().getFullYear()} Lamankit</span>
          <Link to="/syarat" className="hover:text-neutral-700">Syarat</Link>
          <Link to="/privasi" className="hover:text-neutral-700">Privasi</Link>
          <Link to="/bantuan" className="hover:text-neutral-700">Bantuan</Link>
        </footer>
      </main>
      <BrandPanel />
    </div>
  )
}
