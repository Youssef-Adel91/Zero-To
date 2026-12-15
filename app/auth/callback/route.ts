import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { supabaseServer } from '@/lib/supabase/server'
import { RECOVERY_COOKIE, RECOVERY_MAX_AGE, RECOVERY_PATH } from '@/lib/auth-recovery'

/** Only same-site paths: an absolute URL in ?next= would be an open redirect. */
function safeNext(value: string | null): string | null {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : null
}

/**
 * Confirmation and password-reset emails land here. The link carries either a one-time
 * code (PKCE, the default template) or a token_hash (a template that links here directly);
 * either becomes a session cookie. A reset link goes on to /login/reset with a short-lived
 * marker cookie; a dead reset link goes to the "link expired" screen.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const next = safeNext(params.get('next'))
  const recovering = next === RECOVERY_PATH || params.get('type') === 'recovery'

  const code = params.get('code')
  const tokenHash = params.get('token_hash')
  const type = params.get('type') as EmailOtpType | null
  const supabase = supabaseServer()

  let ok = false
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error

  if (recovering) {
    if (!ok) return NextResponse.redirect(new URL(`${RECOVERY_PATH}?error=expired`, request.url))
    const response = NextResponse.redirect(new URL(RECOVERY_PATH, request.url))
    response.cookies.set(RECOVERY_COOKIE, '1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: RECOVERY_MAX_AGE,
    })
    return response
  }
  return NextResponse.redirect(new URL(next ?? '/student', request.url))
}
