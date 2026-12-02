// Only VITE_-prefixed, public values are read here. Secrets live server-side.

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const env = {
  supabaseUrl: url?.trim() || '',
  supabaseAnonKey: anon?.trim() || '',
  /** "live" only when the gift-assistant Edge Function has been deployed with an AI key. */
  aiMode: ((import.meta.env.VITE_AI_MODE as string | undefined) === 'live' ? 'live' : 'demo') as 'live' | 'demo',
  publicSiteUrl: (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.replace(/\/$/, '') || '',
  routerMode: (import.meta.env.VITE_ROUTER_MODE as string | undefined) === 'hash' ? 'hash' : 'browser',
}

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey)
export const isLiveAi = isSupabaseConfigured && env.aiMode === 'live'
/** Payments are not integrated yet; checkout is always a labelled demo or pending-payment order. */
export const isPaymentConfigured = false
