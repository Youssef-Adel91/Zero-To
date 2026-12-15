'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useFormState } from 'react-dom'
import { resendConfirmationAction, signInAction } from '@/app/auth-actions'
import { auth as t } from '@/lib/i18n'
import type { AuthState } from '@/lib/types'
import { PASSWORD_RECOVERY_ENABLED } from '@/lib/auth-recovery'
import EmailSent from './EmailSent'
import { Alert, AlertButton, Field, PasswordField, SubmitButton } from './parts'

const START: AuthState = { error: null }

/** /login without ?next= stays /login: no bare "/login?". */
export function loginHref(next: string, signup = false) {
  const query = new URLSearchParams({ ...(signup ? { mode: 'signup' } : {}), ...(next ? { next } : {}) }).toString()
  return query ? `/login?${query}` : '/login'
}

/** Screens 01, 03 and 05; a resent confirmation from 05 opens 06. */
export default function SignInForm({ next }: { next: string }) {
  const [state, action] = useFormState(signInAction, START)
  const [resent, resend] = useFormState(resendConfirmationAction, START)
  const [email, setEmail] = useState('')

  if (resent.notice === 'check_email') {
    return (
      <EmailSent
        sent={resent}
        resend={resendConfirmationAction}
        eyebrow={t.signUpEyebrow}
        title={t.checkTitle}
        lead={t.checkLead}
        steps={t.checkSteps}
        resendLabel={t.resendAgain}
        change={{ href: loginHref(next, true) }}
        switchText={t.haveAccount}
      />
    )
  }

  const error = state.error === 'unconfirmed' && resent.error ? resent.error : state.error
  return (
    <>
      <p className="eyebrow">{t.signInEyebrow}</p>
      <h1 className="auth__title">{t.title}</h1>
      <p className="auth__lead">{t.lead}</p>
      {error === 'invalid' ? (
        PASSWORD_RECOVERY_ENABLED ? (
          <Alert message={t.errors.invalid}>
            <Link className="alert__act" href="/login/forgot">{t.recover}</Link>
          </Alert>
        ) : (
          <Alert message={t.errors.invalid} />
        )
      ) : error === 'unconfirmed' ? (
        <Alert message={t.errors.unconfirmed}>
          <form action={resend}>
            <input type="hidden" name="email" value={email} />
            <AlertButton label={t.resendConfirm} />
          </form>
        </Alert>
      ) : error ? (
        <Alert message={t.errors[error]} />
      ) : null}
      <form className="form" action={action}>
        <input type="hidden" name="next" value={next} />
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
          />
        </Field>
        <PasswordField
          label={t.password}
          name="password"
          autoComplete="current-password"
          aside={
            PASSWORD_RECOVERY_ENABLED ? <Link className="link-quiet" href="/login/forgot">{t.forgotLink}</Link> : undefined
          }
        />
        <SubmitButton label={t.signIn} />
      </form>
      <p className="form__note">{t.signInNote}</p>
      <p className="switch">
        {t.noAccount}
        <Link href={loginHref(next, true)}>{t.toSignUp}</Link>
      </p>
    </>
  )
}
