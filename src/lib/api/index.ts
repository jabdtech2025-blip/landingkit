import { createClient } from '@supabase/supabase-js'
import type { Api } from './types'
import { supabaseApi } from './supabase'

export type { Api, PagePatch, AiTask } from './types'
export { slugify, validateSlug, effectivePlan, trafficSource } from './util'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Mode demo (dengan seluruh template contoh) hanya dimuat bila Supabase belum dipasang,
// sehingga pengunjung halaman produksi tidak ikut mengunduhnya.
export const api: Api = url && key ? supabaseApi(createClient(url, key)) : (await import('./demo')).demoApi()
