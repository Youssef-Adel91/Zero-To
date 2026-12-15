'use client'

import Link from 'next/link'
import { useFormState } from 'react-dom'
import { updatePasswordAction } from '@/app/auth-actions'
import { auth as t } from '@/lib/i18n'
import type { AuthState } from '@/lib/types'
import { Alert, PasswordField, SubmitButton } from './parts'

const START: AuthState = { error: null }

/** Screen 09: the recovery link opened a session; choose the new password. */
export default function ResetForm() {
  const [state, action] = useFormState(updatePasswordAction, START)
  const newError = state.error === 'weak' || state.error === 'same_password' ? t.errors[state.error] : null
  const confirmError = state.error === 'mismatch' ? t.errors.mismatch : null
  const formError = state.error && !newError && !confirmError ? t.errors[state.error] : null

  return (
    <>
      <p className="eyebrow">{t.resetEyebrow}</p>
      <h1 className="auth__title">{t.resetTitle}</h1>
      <p className="auth__lead">{t.resetLead}</p>
      {formError ? <Alert message={formError} /> : null}
      <form className="form" action={action}>
        <PasswordField label={t.newPassword} name="password" autoComplete="new-password" hint={t.passwordHint} error={newError} />
        <PasswordField label={t.confirmPassword} name="confirm" autoComplete="new-password" error={confirmError} toggle={false} />
        <SubmitButton label={t.saveAndSignIn} />
      </form>
      <p className="switch">
        {t.backWithoutChange}
        <Link href="/login">{t.toSignIn}</Link>
      </p>
    </>
  )
}

/** Screen 10: the link expired or was used. One way out: ask for a new one. */
export function LinkExpired() {
  return (
    <>
      <p className="eyebrow">{t.resetEyebrow}</p>
      <h1 className="auth__title">{t.expiredTitle}</h1>
      <p className="auth__lead">{t.expiredLead}</p>
      <Alert message={t.expiredNote} />
      <div className="actions actions--full">
        <Link className="btn btn--primary btn--lg" href="/login/forgot">{t.requestNewLink}</Link>
      </div>
      <p className="switch">
        {t.notYourEmail}
        <Link href="/login">{t.otherAccount}</Link>
      </p>
    </>
  )
}
