/**
 * Supabase settings. Both values are public by design (the anon/publishable
 * key only reaches what RLS and the RPC grants allow); they still come from
 * the environment so nothing project-specific is committed.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

/** True when the app should talk to Supabase instead of NEXT_PUBLIC_API_URL. */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

/**
 * Which backend the app uses, one rule for lib/api and sign-in:
 *   - NEXT_PUBLIC_API_MODE=mock: the mock, always (design review builds).
 *   - NEXT_PUBLIC_API_MODE=live: the live backend, also in development.
 *   - unset: live when the Supabase values are set; otherwise the mock in
 *     development and NEXT_PUBLIC_API_URL in production.
 * NEXT_PUBLIC_* values are read at build time, so set them before `next build`.
 */
const mode = process.env.NEXT_PUBLIC_API_MODE
export const useMock = mode === 'mock' || (mode !== 'live' && !hasSupabase && process.env.NODE_ENV !== 'production')

/** Sign-in and route protection apply only when the app runs on Supabase. */
export const authEnabled = !useMock && hasSupabase
