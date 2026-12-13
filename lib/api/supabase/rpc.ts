/**
 * Calls one Postgres function through PostgREST and turns its errors into the
 * same ApiError the HTTP client throws. The SQL side raises SQLSTATE PT<status>
 * with the error code in DETAIL (see private.fail in the migrations).
 */
import { ApiError } from '../client'
import { supabaseServer } from '@/lib/supabase/server'
import type { RpcArgs, RpcName } from '@/lib/supabase/database.types'

interface PostgrestFailure {
  code?: string
  message?: string
  details?: string | null
}

export function toApiError(error: PostgrestFailure): ApiError {
  const match = /^PT(\d{3})$/.exec(error.code ?? '')
  if (match) return new ApiError(Number(match[1]), error.message ?? 'api_error', error.details ?? undefined)
  // JWT expired or missing: PostgREST answers with its own codes.
  if (error.code === 'PGRST301' || error.code === 'PGRST302') return new ApiError(401, 'سجّل دخولك تاني.', 'unauthenticated')
  if (error.code === '42501') return new ApiError(403, 'مش مسموح لك تعمل ده.', 'forbidden')
  return new ApiError(500, error.message ?? 'api_error', error.code)
}

export async function rpc<T>(name: RpcName, args?: RpcArgs<RpcName>): Promise<T> {
  const client = supabaseServer()
  const { data, error } = await client.rpc(name, args as never)
  if (error) throw toApiError(error)
  return data as T
}
