import { NextResponse, type NextRequest } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'

/** The confirmation email lands here with a one-time code; it becomes a session cookie. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  if (code) await supabaseServer().auth.exchangeCodeForSession(code)
  return NextResponse.redirect(new URL('/student', request.url))
}
