import { createClient } from '@supabase/supabase-js'
import type { Api } from './types'
import { supabaseApi } from './supabase'
import { demoApi } from './demo'

export type { Api, PagePatch } from './types'
export { slugify, validateSlug, effectivePlan, trafficSource } from './util'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const api: Api = url && key ? supabaseApi(createClient(url, key)) : demoApi()
