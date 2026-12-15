import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import ResetForm, { LinkExpired } from '@/components/screens/auth/ResetForm'
import { RECOVERY_COOKIE } from '@/lib/auth-recovery'
import { authEnabled } from '@/lib/supabase/env'
import { supabaseServer } from '@/lib/supabase/server'
import { meta } from '@/lib/i18n'

export const metadata: Metadata = { title: meta.titles.loginReset }
export const dynamic = 'force-dynamic'

/**
 * The reset email's link passes through /auth/callback, which opens a session and marks it
 * as a recovery; that shows screen 09. Anything else (an expired or used link, a stale
 * marker, typing the URL) shows screen 10.
 */
export default async function ResetPasswordPage({ searchParams }: { searchParams: { error?: string } }) {
  if (searchParams.error || !authEnabled || !cookies().get(RECOVERY_COOKIE)) return <LinkExpired />
  const { data } = await supabaseServer().auth.getUser()
  return data.user ? <ResetForm /> : <LinkExpired />
}
