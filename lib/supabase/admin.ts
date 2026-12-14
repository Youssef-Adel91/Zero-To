/**
 * Supabase client with the service_role key. It skips row-level security, so
 * it is for the few things the caller's own session must not be able to do:
 * reading and deleting a pending upload while the server verifies it. Check
 * ownership first (through an RPC as the caller) and pass it only paths the
 * database returned. scripts/check-server-only.mjs keeps it off the browser.
 */
import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { SUPABASE_URL } from './env'

export function supabaseAdmin() {
  if (typeof window !== 'undefined') throw new Error('The service_role client runs on the server only.')
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!key) {
    console.error('SUPABASE_SERVICE_ROLE_KEY is not set: uploads cannot be verified.')
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  }
  return createClient<Database>(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
