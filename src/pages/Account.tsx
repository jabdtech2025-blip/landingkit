import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Loader2, Palette, Trash2, UserPlus, Users } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePlans } from '../lib/plans'
import { FONTS } from '../lib/theme'
import { ImageInput } from '../components/FieldEditor'
import { ColorInput } from './editor/ThemePanel'
import type { Brand, NotifySettings, TeamMember } from '../types'

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null
  return <p className={`text-sm ${m.ok ? 'text-emerald-600' : 'text-red-600'}`}>{m.text}</p>
}

export default function Account() {
  const { profile, refresh } = useAuth()
  const plan = usePlans().planFor(profile)
  const [name, setName] = useState(profile?.full_name ?? '')
  const [brand, setBrand] = useState<Brand>(profile?.brand ?? {})
  const [notify, setNotify] = useState<NotifySettings>(profile?.notify ?? { onLead: true, onOrder: true })
  const [team, setTeam] = useState<TeamMember[] | null>(null)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'editor' | 'viewer'>('editor')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<Record<string, { ok: boolean; text: string } | null>>({})
  const isOwnSpace = !api.currentWorkspace() || api.currentWorkspace() === profile?.id
  const seats = plan.team_seats ?? 0

  useEffect(() => { if (profile) { setName(profile.full_name); setBrand(profile.brand ?? {}); setNotify(profile.notify ?? { onLead: true, onOrder: true }) } }, [profile])
  const loadTeam = () => api.listTeam().then(setTeam).catch(() => setTeam([]))
  useEffect(() => { loadTeam() }, [])

  async function save(key: string, fn: () => Promise<void>, ok: string) {
    setBusy(key); setMsg((m) => ({ ...m, [key]: null }))
    try { await fn(); await refresh(); setMsg((m) => ({ ...m, [key]: { ok: true, text: ok } })) }
    catch (e) { setMsg((m) => ({ ...m, [key]: { ok: false, text: (e as Error).message } })) }
    finally { setBusy('') }
  }
  const setB = (patch: Partial<Brand>) => setBrand((b) => ({ ...b, ...patch }))

  if (!profile) return null
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Merek, notifikasi & tim</h1>
        <p className="text-sm text-neutral-500">Pengaturan yang berlaku untuk semua halaman Anda.</p>
      </div>

      <section className="card space-y-4 p-5">
        <h2 className="font-bold">Profil</h2>
        <div><label className="label">Nama</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="text-sm text-neutral-500">Email: {profile.email}</div>
        <Msg m={msg.profile ?? null} />
        <button className="btn-primary" disabled={busy === 'profile'} onClick={() => save('profile', () => api.updateProfile({ full_name: name.trim() }), 'Profil disimpan.')}>Simpan profil</button>
      </section>

      <section className="card space-y-4 p-5">
        <div className="flex items-center gap-2"><Palette className="h-5 w-5" /><h2 className="font-bold">Identitas merek</h2></div>
        <p className="text-sm text-neutral-500">Diisi sekali, lalu dipakai otomatis untuk halaman baru. Di editor, buka tab <b>Tema</b> → <b>Terapkan merek</b> untuk halaman yang sudah ada.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Nama usaha</label><input className="input" value={brand.name ?? ''} onChange={(e) => setB({ name: e.target.value })} /></div>
          <div><label className="label">Nomor WhatsApp</label><input className="input" inputMode="tel" placeholder="6281…" value={brand.whatsapp ?? ''} onChange={(e) => setB({ whatsapp: e.target.value.replace(/[^\d+]/g, '') })} /></div>
          <div><label className="label">Logo</label><ImageInput value={brand.logo ?? ''} onChange={(v) => setB({ logo: v })} /></div>
          <div><label className="label">Favicon</label><ImageInput value={brand.favicon ?? ''} onChange={(v) => setB({ favicon: v })} /></div>
          <div><label className="label">Warna utama</label><ColorInput value={brand.primary ?? ''} placeholder="#4f46e5" onChange={(v) => setB({ primary: v })} /></div>
          <div><label className="label">Warna aksen</label><ColorInput value={brand.accent ?? ''} placeholder="(otomatis)" onChange={(v) => setB({ accent: v })} onReset={() => setB({ accent: '' })} /></div>
          <div><label className="label">Font isi</label>
            <select className="input" value={brand.font ?? ''} onChange={(e) => setB({ font: e.target.value })}><option value="">(ikuti template)</option>{FONTS.map((f) => <option key={f.name}>{f.name}</option>)}</select></div>
          <div><label className="label">Font judul</label>
            <select className="input" value={brand.headingFont ?? ''} onChange={(e) => setB({ headingFont: e.target.value })}><option value="">(ikuti template)</option>{FONTS.map((f) => <option key={f.name}>{f.name}</option>)}</select></div>
          <div><label className="label">Email usaha</label><input className="input" type="email" value={brand.email ?? ''} onChange={(e) => setB({ email: e.target.value })} /></div>
          <div><label className="label">Instagram</label><input className="input" placeholder="@usahaanda" value={brand.instagram ?? ''} onChange={(e) => setB({ instagram: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Alamat</label><textarea className="input" rows={2} value={brand.address ?? ''} onChange={(e) => setB({ address: e.target.value })} /></div>
        </div>
        <Msg m={msg.brand ?? null} />
        <button className="btn-primary" disabled={busy === 'brand'} onClick={() => save('brand', () => api.updateProfile({ brand }), 'Identitas merek disimpan.')}>Simpan merek</button>
      </section>

      <section className="card space-y-4 p-5">
        <div className="flex items-center gap-2"><Bell className="h-5 w-5" /><h2 className="font-bold">Notifikasi lead & pesanan</h2></div>
        <p className="text-sm text-neutral-500">Kami kabari segera saat ada calon pembeli — supaya tidak ada yang terlewat.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Kirim ke email</label><input className="input" type="email" placeholder={profile.email} value={notify.email ?? ''} onChange={(e) => setNotify({ ...notify, email: e.target.value })} /></div>
          <div><label className="label">Kirim ke WhatsApp</label><input className="input" inputMode="tel" placeholder="6281…" value={notify.wa ?? ''} onChange={(e) => setNotify({ ...notify, wa: e.target.value.replace(/[^\d+]/g, '') })} /></div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify.onLead !== false} onChange={(e) => setNotify({ ...notify, onLead: e.target.checked })} />Lead baru dari formulir</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify.onOrder !== false} onChange={(e) => setNotify({ ...notify, onOrder: e.target.checked })} />Pesanan baru dari keranjang</label>
        <p className="rounded-lg bg-neutral-50 p-3 text-xs text-neutral-500">Pengiriman email/WhatsApp memakai layanan yang dipasang admin platform. Selama belum aktif, lead tetap tercatat dan ditandai di menu <b>Leads</b>.</p>
        <Msg m={msg.notify ?? null} />
        <button className="btn-primary" disabled={busy === 'notify'} onClick={() => save('notify', () => api.updateProfile({ notify }), 'Pengaturan notifikasi disimpan.')}>Simpan notifikasi</button>
      </section>

      {isOwnSpace && (
        <section className="card space-y-4 p-5">
          <div className="flex items-center gap-2"><Users className="h-5 w-5" /><h2 className="font-bold">Anggota tim</h2></div>
          {seats === 0 ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Undang rekan kerja atau klien untuk ikut mengelola halaman. Tersedia di paket berbayar. <Link to="/dashboard/paket" className="font-semibold underline">Lihat paket</Link></p>
          ) : (
            <>
              <p className="text-sm text-neutral-500">Paket {plan.name}: hingga {seats} anggota. <b>Editor</b> bisa mengubah & menerbitkan halaman serta mengelola leads; <b>Lihat saja</b> hanya bisa melihat. Anggota memilih ruang kerja Anda dari menu kiri setelah masuk dengan email yang diundang.</p>
              <div className="flex flex-wrap gap-2">
                <input className="input min-w-[12rem] flex-1" type="email" placeholder="email@rekan.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                <select className="input w-auto" value={role} onChange={(e) => setRole(e.target.value as 'editor' | 'viewer')}><option value="editor">Editor</option><option value="viewer">Lihat saja</option></select>
                <button className="btn-primary" disabled={!email || busy === 'team' || (team?.length ?? 0) >= seats}
                  onClick={() => save('team', async () => { await api.inviteMember(email, role); setEmail(''); await loadTeam() }, 'Undangan tersimpan. Minta rekan Anda mendaftar/masuk dengan email tersebut.')}>
                  {busy === 'team' ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}Undang
                </button>
              </div>
              <Msg m={msg.team ?? null} />
              <div className="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
                {team === null ? <p className="p-3 text-sm text-neutral-400">Memuat…</p> : team.length === 0 ? <p className="p-3 text-sm text-neutral-500">Belum ada anggota.</p> : team.map((t) => (
                  <div key={t.email} className="flex items-center gap-3 p-3 text-sm">
                    <div className="min-w-0 flex-1"><div className="truncate font-medium">{t.email}</div><div className="text-xs text-neutral-500">{t.role === 'editor' ? 'Editor' : 'Lihat saja'} · {t.status === 'active' ? 'aktif' : 'menunggu masuk'}</div></div>
                    <button className="btn-ghost p-1.5 text-red-500" title="Keluarkan" onClick={() => save('team', async () => { await api.removeMember(t.email); await loadTeam() }, 'Anggota dikeluarkan.')}><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}
