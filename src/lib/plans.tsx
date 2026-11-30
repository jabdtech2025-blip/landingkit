import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, effectivePlan } from './api'
import { DEFAULT_PLANS } from '../config'
import type { Plan, Profile } from '../types'

interface PlansCtx { plans: Plan[]; reload: () => Promise<void> }
const Ctx = createContext<PlansCtx>({ plans: DEFAULT_PLANS, reload: async () => {} })

export function PlansProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<Plan[]>(DEFAULT_PLANS)
  const reload = useCallback(async () => {
    try { const list = await api.listPlans(); if (list.length) setPlans(list) } catch { /* tetap pakai bawaan */ }
  }, [])
  useEffect(() => { reload() }, [reload])
  return <Ctx.Provider value={{ plans, reload }}>{children}</Ctx.Provider>
}

/** Akses daftar paket dinamis */
export function usePlans() {
  const { plans, reload } = useContext(Ctx)
  return useMemo(() => {
    const sorted = [...plans].sort((a, b) => a.sort - b.sort || a.price - b.price)
    const byId = Object.fromEntries(sorted.map((p) => [p.id, p]))
    const fallback = byId.free ?? sorted[0] ?? DEFAULT_PLANS[0]
    const get = (id: string | null | undefined) => (id && byId[id]) || fallback
    return {
      all: sorted,
      /** Paket yang dijual / tampil di halaman harga */
      visible: sorted.filter((p) => p.active),
      get,
      planFor: (profile: Pick<Profile, 'plan' | 'plan_until'> | null) => get(effectivePlan(profile)),
      reload,
    }
  }, [plans, reload])
}

const fmt = (n: number) => n.toLocaleString('id-ID')

/** Poin fitur otomatis dari batas & fitur paket */
export function autoFeatures(p: Plan): string[] {
  const out = [`${fmt(p.pages)} landing page`]
  if (p.collections > 0) out.push(`${fmt(p.collections)} koleksi konten (${fmt(p.entries)} entri)`)
  out.push(p.badge ? 'Badge "Dibuat dengan LandingKit"' : 'Tanpa badge')
  out.push(p.custom_domain ? 'Domain sendiri' : 'Subdomain gratis')
  out.push('Form leads + CRM')
  out.push(p.sources ? 'Analitik sumber trafik & konversi' : 'Analitik dasar')
  if (p.integrations) out.push('Meta Pixel, GA4, webhook')
  if (p.schedule) out.push('Jadwal terbit')
  if (p.custom_css) out.push('CSS kustom')
  if (p.csv) out.push('Ekspor CSV')
  out.push(`Riwayat ${fmt(p.versions)} versi`)
  return out
}

/** Poin yang ditampilkan di halaman harga */
export const planBullets = (p: Plan) => (p.features.length ? p.features : autoFeatures(p))
