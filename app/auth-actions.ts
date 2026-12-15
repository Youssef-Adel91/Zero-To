'use server'

import { createHash } from 'node:crypto'
import { redirect } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { supabaseServer } from '@/lib/supabase/server'
import { authEnabled } from '@/lib/supabase/env'
import type { AuthErrorCode, AuthState } from '@/lib/types'
import { RECOVERY_COOKIE, RECOVERY_PATH } from '@/lib/auth-recovery'

const HOME = { student: '/student', trainer: '/trainer', admin: '/admin' } as const

/** Only same-site paths: an absolute URL in ?next= would be an open redirect. */
function safeNext(value: FormDataEntryValue | null): string | null {
  const next = typeof value === 'string' ? value : ''
  return next.startsWith('/') && !next.startsWith('//') ? next : null
}

function codeFor(message: string): AuthErrorCode {
  const text = message.toLowerCase()
  if (text.includes('invalid login')) return 'invalid'
  if (text.includes('not confirmed')) return 'unconfirmed'
  if (text.includes('already registered') || text.includes('already been registered')) return 'taken'
  if (text.includes('password')) return 'weak'
  return 'failed'
}

export async function signInAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  if (!authEnabled) return { error: 'disabled' }
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  if (!email || !password) return { error: 'missing' }

  const supabase = supabaseServer()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) return { error: codeFor(error?.message ?? '') }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
  redirect(safeNext(formData.get('next')) ?? HOME[profile?.role ?? 'student'])
}

export async function signUpAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  if (!authEnabled) return { error: 'disabled' }
  const fullName = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  if (!email || !password) return { error: 'missing' }
  if (password.length < 8) return { error: 'weak' }

  const origin = headers().get('origin') ?? ''
  const { data, error } = await supabaseServer().auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${origin}/auth/callback` },
  })
  if (error) return { error: codeFor(error.message) }
  // With email confirmation on (the Supabase default) there is no session yet.
  if (!data.session) return { error: null, notice: 'check_email' }
  redirect(safeNext(formData.get('next')) ?? '/student')
}

// ---- Password recovery and resending emails ----

/** The design's resend cooldown. Supabase also holds its own per-address limit (60s by default). */
const RESEND_COOLDOWN = 45

type EmailKind = 'confirm' | 'recover'

function cooldownCookie(kind: EmailKind) {
  return `zt_cd_${kind}`
}

function emailKey(email: string) {
  return createHash('sha256').update(email.toLowerCase()).digest('hex').slice(0, 16)
}

/** Seconds left before this address may get another email of this kind from this browser, or 0. */
function cooldownLeft(kind: EmailKind, email: string): number {
  const [key, at] = (cookies().get(cooldownCookie(kind))?.value ?? '').split('.')
  if (key !== emailKey(email)) return 0
  const left = RESEND_COOLDOWN - Math.floor((Date.now() - Number(at)) / 1000)
  return left > 0 ? left : 0
}

function startCooldown(kind: EmailKind, email: string) {
  cookies().set(cooldownCookie(kind), `${emailKey(email)}.${Date.now()}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: RESEND_COOLDOWN,
  })
}

/** Supabase answers a too-soon resend with "you can only request this after N seconds". */
function retryAfter(message: string): number | null {
  const match = /after (\d+) seconds?/i.exec(message)
  return match ? Number(match[1]) : null
}

function origin() {
  return headers().get('origin') ?? ''
}

/** Screens 07 and 08: email a link that opens /login/reset. */
export async function requestPasswordResetAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  if (!authEnabled) return { error: 'disabled' }
  const email = String(formData.get('email') ?? '').trim()
  if (!email) return { error: 'missing' }

  const wait = cooldownLeft('recover', email)
  if (wait) return { error: null, notice: 'reset_sent', email, retryIn: wait }

  const { error } = await supabaseServer().auth.resetPasswordForEmail(email, {
    redirectTo: `${origin()}/auth/callback?next=${RECOVERY_PATH}`,
  })
  if (error) {
    const seconds = retryAfter(error.message)
    if (seconds) return { error: null, notice: 'reset_sent', email, retryIn: seconds }
    return { error: 'failed', email }
  }
  startCooldown('recover', email)
  return { error: null, notice: 'reset_sent', email, sentAt: Date.now() }
}

/** Screens 05 and 06: send the sign-up confirmation email again. */
export async function resendConfirmationAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  if (!authEnabled) return { error: 'disabled' }
  const email = String(formData.get('email') ?? '').trim()
  if (!email) return { error: 'missing' }

  const wait = cooldownLeft('confirm', email)
  if (wait) return { error: null, notice: 'check_email', email, retryIn: wait }

  const { error } = await supabaseServer().auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: `${origin()}/auth/callback` },
  })
  if (error) {
    const seconds = retryAfter(error.message)
    if (seconds) return { error: null, notice: 'check_email', email, retryIn: seconds }
    return { error: 'failed', email }
  }
  startCooldown('confirm', email)
  return { error: null, notice: 'check_email', email, sentAt: Date.now() }
}

/** Screen 09: set the new password on the session the recovery link opened. */
export async function updatePasswordAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  if (!authEnabled) return { error: 'disabled' }
  if (!cookies().get(RECOVERY_COOKIE)) redirect(`${RECOVERY_PATH}?error=expired`)
  const password = String(formData.get('password') ?? '')
  const confirm = String(formData.get('confirm') ?? '')
  if (password.length < 8) return { error: 'weak' }
  if (password !== confirm) return { error: 'mismatch' }

  const supabase = supabaseServer()
  const { data, error } = await supabase.auth.updateUser({ password })
  if (error || !data.user) {
    const code = (error as { code?: string } | null)?.code ?? ''
    const text = (error?.message ?? '').toLowerCase()
    if (code === 'same_password' || text.includes('different from the old')) return { error: 'same_password' }
    if (code === 'weak_password') return { error: 'weak' }
    if (code === 'session_not_found' || text.includes('session')) redirect(`${RECOVERY_PATH}?error=expired`)
    return { error: 'failed' }
  }

  cookies().delete(RECOVERY_COOKIE)
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
  redirect(HOME[profile?.role ?? 'student'])
}

export async function signOutAction() {
  if (authEnabled) await supabaseServer().auth.signOut()
  redirect('/')
}
