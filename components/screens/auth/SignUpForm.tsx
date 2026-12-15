'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useFormState } from 'react-dom'
import { resendConfirmationAction, signUpAction } from '@/app/auth-actions'
import { auth as t } from '@/lib/i18n'
import type { AuthState } from '@/lib/types'
import EmailSent from './EmailSent'
import { Alert, Field, PasswordField, SubmitButton } from './parts'
import { loginHref } from './SignInForm'

const START: AuthState = { error: null }

/** Screens 02 and 04; with email confirmation on, a new account lands on 06. */
export default function SignUpForm({ next }: { next: string }) {
  // "Change email" on 06 links to this same URL, so it starts a fresh round here instead.
  const [round, setRound] = useState(0)
  const [email, setEmail] = useState('')
  return <SignUpRound key={round} next={next} email={email} setEmail={setEmail} restart={() => setRound((r) => r + 1)} />
}

function SignUpRound({ next, email, setEmail, restart }: {
  next: string
  email: string
  setEmail: (value: string) => void
  restart: () => void
}) {
  const [state, action] = useFormState(signUpAction, START)
  const [name, setName] = useState('')

  if (state.notice === 'check_email') {
    return (
      <EmailSent
        sent={{ ...state, email }}
        resend={resendConfirmationAction}
        eyebrow={t.signUpEyebrow}
        title={t.checkTitle}
        lead={t.checkLead}
        steps={t.checkSteps}
        resendLabel={t.resendAgain}
        change={{ href: loginHref(next, true), onClick: restart }}
        switchText={t.haveAccount}
      />
    )
  }

  const taken = state.error === 'taken'
  const weak = state.error === 'weak'
  const formError = state.error && !taken && !weak ? state.error : null
  return (
    <>
      <p className="eyebrow">{t.signUpEyebrow}</p>
      <h1 className="auth__title">{t.signupTitle}</h1>
      <p className="auth__lead">{t.signupLead}</p>
      {taken ? (
        <Alert message={t.errors.taken} id="signup-taken">
          <Link className="alert__act" href={loginHref(next)}>{t.signInWithEmail}</Link>
        </Alert>
      ) : formError ? (
        <Alert message={t.errors[formError]} />
      ) : null}
      <form className="form" action={action}>
        <input type="hidden" name="next" value={next} />
        <Field label={t.name}>
          <input className="input" type="text" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label={t.email}>
          <input
            className="input input--ltr"
            type="email"
            name="email"
            autoComplete="email"
            dir="ltr"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={taken || undefined}
            aria-describedby={taken ? 'signup-taken' : undefined}
          />
        </Field>
        <PasswordField
          label={t.password}
          name="password"
          autoComplete="new-password"
          hint={t.passwordHint}
          error={weak ? t.errors.weak : null}
        />
        <SubmitButton label={t.signUp} />
      </form>
      <p className="switch">
        {t.haveAccount}
        <Link href={loginHref(next)}>{t.toSignIn}</Link>
      </p>
    </>
  )
}
