'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useFormState } from 'react-dom'
import { requestPasswordResetAction } from '@/app/auth-actions'
import { auth as t } from '@/lib/i18n'
import type { AuthState } from '@/lib/types'
import EmailSent from './EmailSent'
import { Alert, Field, SubmitButton } from './parts'

const START: AuthState = { error: null }

/** Screens 07 and 08. */
export default function ForgotForm() {
  // "Change email" on 08 links to this same URL, so it starts a fresh round here instead.
  const [round, setRound] = useState(0)
  const [email, setEmail] = useState('')
  return <ForgotRound key={round} email={email} setEmail={setEmail} restart={() => setRound((r) => r + 1)} />
}

function ForgotRound({ email, setEmail, restart }: { email: string; setEmail: (value: string) => void; restart: () => void }) {
  const [state, action] = useFormState(requestPasswordResetAction, START)

  if (state.notice === 'reset_sent') {
    return (
      <EmailSent
        sent={state}
        resend={requestPasswordResetAction}
        eyebrow={t.recoverEyebrow}
        title={t.sentTitle}
        lead={t.sentLead}
        steps={t.sentSteps}
        resendLabel={t.sendNewLink}
        change={{ href: '/login/forgot', onClick: restart }}
        switchText={t.remembered}
      />
    )
  }

  return (
    <>
      <p className="eyebrow">{t.recoverEyebrow}</p>
      <h1 className="auth__title">{t.forgotTitle}</h1>
      <p className="auth__lead">{t.forgotLead}</p>
      {state.error ? <Alert message={t.errors[state.error]} /> : null}
      <form className="form" action={action}>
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
        <SubmitButton label={t.sendLink} />
      </form>
      <p className="switch">
        {t.remembered}
        <Link href="/login">{t.toSignIn}</Link>
      </p>
    </>
  )
}
