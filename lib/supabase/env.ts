/**
 * Supabase settings. Both values are public by design (the anon/publishable
 * key only reaches what RLS and the RPC grants allow); they still come from
 * the environment so nothing project-specific is committed.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

/** True when the app should talk to Supabase instead of NEXT_PUBLIC_API_URL. */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

/** Same rule as lib/api: the mock in development unless NEXT_PUBLIC_API_MODE=live. */
const mode = process.env.NEXT_PUBLIC_API_MODE
const useMock = mode === 'mock' || (mode !== 'live' && process.env.NODE_ENV !== 'production')

/** Sign-in and route protection apply only when the app runs on Supabase. */
export const authEnabled = !useMock && hasSupabase
