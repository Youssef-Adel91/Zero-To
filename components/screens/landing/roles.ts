import { authEnabled } from '@/lib/supabase/env'

export const ROLE_KEYS = ['student', 'trainer', 'admin'] as const
export type RoleKey = (typeof ROLE_KEYS)[number]

export const ROLE_ICON: Record<RoleKey, string> = { student: 'book', trainer: 'review', admin: 'ops' }

/**
 * Where each role's choice goes. Live: a student signs up (the only role with a
 * sign-up), coach and operations sign in with an account the admin activated.
 * Mock builds have no sign-in, so the choice opens that role's screens directly.
 */
export function roleHref(role: RoleKey): string {
  if (!authEnabled) return `/${role}`
  return role === 'student' ? '/login?mode=signup' : `/login?next=/${role}`
}

export const isDemo = !authEnabled
