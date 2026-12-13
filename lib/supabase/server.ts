import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from './database.types'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

/**
 * Supabase client for server components, server actions and route handlers.
 * The session lives in cookies; a server component can read them but not
 * write, so a refreshed token is written back by middleware.ts instead.
 */
export function supabaseServer() {
  const store = cookies()
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Called from a server component: middleware refreshes the session.
        }
      },
    },
  })
}
