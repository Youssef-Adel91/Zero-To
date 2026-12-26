import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/lib/supabase/database.types'
import { SUPABASE_ANON_KEY, SUPABASE_URL, authEnabled } from '@/lib/supabase/env'

const AREAS = [
  { prefix: '/student', role: 'student' },
  { prefix: '/trainer', role: 'trainer' },
  { prefix: '/admin', role: 'admin' },
  // The free assessment needs a student account (owner's call, Dec 14).
  { prefix: '/assess', role: 'student' },
  { prefix: '/journey', role: 'student' },
  { prefix: '/founders', role: 'admin' },
  { prefix: '/coach', role: 'trainer', also: 'admin' },
] as const
const HOME = { student: '/journey', trainer: '/trainer', admin: '/admin' } as const

/**
 * Keeps the Supabase session fresh and guards the three portals: no session
 * goes to /login, a session with another role goes to its own home. The
 * database checks the role again on every call, so this is for the screens,
 * not the security boundary. In mock mode it does nothing.
 */
export async function middleware(request: NextRequest) {
  if (!authEnabled) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname
  const area = AREAS.find((item) => path === item.prefix || path.startsWith(`${item.prefix}/`))
  if (!area) return response

  if (!data.user) {
    // The gate has its own account screen.
    if (area.prefix === '/journey') return NextResponse.redirect(new URL('/start', request.url))
    const url = new URL('/login', request.url)
    url.searchParams.set('next', path)
    // A visitor heading for the assessment has no account yet: open sign-up, not sign-in.
    if (area.prefix === '/assess') url.searchParams.set('mode', 'signup')
    return NextResponse.redirect(url)
  }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
  const role = profile?.role ?? 'student'
  if (role !== area.role && !('also' in area && role === area.also)) return NextResponse.redirect(new URL(HOME[role], request.url))
  return response
}

export const config = {
  // Everything except static files and images.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
