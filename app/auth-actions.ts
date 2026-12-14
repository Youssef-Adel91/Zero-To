'use server'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { supabaseServer } from '@/lib/supabase/server'
import { authEnabled } from '@/lib/supabase/env'
import type { AuthErrorCode, AuthState } from '@/lib/types'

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

export async function signOutAction() {
  if (authEnabled) await supabaseServer().auth.signOut()
  redirect('/')
}
