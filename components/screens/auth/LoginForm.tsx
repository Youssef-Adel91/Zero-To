'use client'

import Link from 'next/link'
import { useFormState, useFormStatus } from 'react-dom'
import { Mark } from '@/components/icons'
import { signInAction, signUpAction } from '@/app/auth-actions'
import { auth as t } from '@/lib/i18n'
import type { AuthState } from '@/lib/types'

const INPUT = 'w-full h-10.5 border border-line rounded-10 px-3 text-13 bg-surface text-ink'
const START: AuthState = { error: null }

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className="ui-btn ui-btn-primary ui-btn-md w-full">
      {label}
    </button>
  )
}

export default function LoginForm({ next, signup }: { next: string; signup: boolean }) {
  const [state, action] = useFormState(signup ? signUpAction : signInAction, START)
  const switchHref = `/login?${new URLSearchParams({ ...(next ? { next } : {}), ...(signup ? {} : { mode: 'signup' }) })}`

  return (
    <div className="card w-full max-w-sm p-6">
      <div className="flex items-center gap-2.5 mb-5">
        <Mark />
        <span className="font-bold text-17 tracking-neg-0.3 [direction:ltr]">Zero To</span>
      </div>
      <h1 className="text-20 font-bold">{signup ? t.signupTitle : t.title}</h1>
      <p className="text-12.5 text-muted mt-1.5 mb-5">{signup ? t.signupLead : t.lead}</p>

      {state.notice === 'check_email' ? (
        <p role="status" className="text-13 bg-teal-wash text-teal-deep rounded-10 p-3">{t.checkEmail}</p>
      ) : (
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          {signup ? (
            <label className="text-12 font-semibold">
              {t.name}
              <input name="name" autoComplete="name" className={INPUT + ' mt-1.5'} />
            </label>
          ) : null}
          <label className="text-12 font-semibold">
            {t.email}
            <input name="email" type="email" required autoComplete="email" dir="ltr" className={INPUT + ' mt-1.5'} />
          </label>
          <label className="text-12 font-semibold">
            {t.password}
            <input name="password" type="password" required minLength={signup ? 8 : undefined}
              autoComplete={signup ? 'new-password' : 'current-password'} dir="ltr" className={INPUT + ' mt-1.5'} />
            {signup ? <span className="block text-11 text-faint font-normal mt-1">{t.passwordHint}</span> : null}
          </label>
          {state.error ? <p role="alert" className="text-12.5 text-amber">{t.errors[state.error]}</p> : null}
          <SubmitButton label={signup ? t.signUp : t.signIn} />
        </form>
      )}

      <Link href={switchHref} className="block text-center text-12.5 font-semibold text-teal-deep mt-4">
        {signup ? t.toSignIn : t.toSignUp}
      </Link>
    </div>
  )
}
