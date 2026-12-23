import { LangSwitch } from '../i18n/AppTranslator'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Logo } from './Home'

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { profile, refresh } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState(api.demo && mode === 'login' ? 'demo@landingkit.id' : '')
  const [password, setPassword] = useState(api.demo && mode === 'login' ? 'demo123' : '')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (profile) return <Navigate to="/dashboard" replace />

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'register') {
        await api.signUp(email, password, name)
        if (!(await api.currentUserId())) { setInfo('Akun dibuat. Cek email Anda untuk konfirmasi, lalu masuk.'); return }
      } else {
        await api.signIn(email, password)
      }
      await refresh(); nav('/dashboard')
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 p-5">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex justify-center"><Logo className="text-xl" /></Link>
        <form onSubmit={submit} className="card space-y-4 p-6">
          <h1 className="text-xl font-bold">{mode === 'login' ? 'Masuk ke akun' : 'Buat akun gratis'}</h1>
          {mode === 'register' && (
            <div><label className="label">Nama</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          )}
          <div><label className="label">Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div><label className="label">Kata sandi</label><input className="input" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
          {info && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{info}</p>}
          <button disabled={busy} className="btn-primary w-full py-2.5">{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}</button>
          <p className="text-center text-sm text-neutral-600">
            {mode === 'login' ? <>Belum punya akun? <Link className="font-semibold text-neutral-900" to="/daftar">Daftar</Link></>
              : <>Sudah punya akun? <Link className="font-semibold text-neutral-900" to="/masuk">Masuk</Link></>}
          </p>
          <div className="text-center"><LangSwitch /></div>
        </form>
      </div>
    </div>
  )
}
