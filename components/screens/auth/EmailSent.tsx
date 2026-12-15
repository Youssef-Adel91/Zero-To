'use client'

import Link from 'next/link'
import { useFormState } from 'react-dom'
import { auth as t } from '@/lib/i18n'
import type { AuthState } from '@/lib/types'
import { Alert, COOLDOWN, CooldownLine, ResendButton, Steps, useCountdown } from './parts'

type Action = (previous: AuthState, formData: FormData) => Promise<AuthState>

/**
 * Screens 06 and 08: the email went out, the next step is in the inbox. No lime button;
 * "send again" waits out the cooldown, which starts as the screen opens because an
 * email was just sent.
 */
export default function EmailSent({ sent, resend, eyebrow, title, lead, steps, resendLabel, change, switchText }: {
  sent: AuthState
  resend: Action
  eyebrow: string
  title: string
  lead: string
  steps: string[]
  resendLabel: string
  /** "Change email": a link, or a button when it only resets the form on this same page. */
  change: { href: string; onClick?: () => void }
  switchText: string
}) {
  const [state, action] = useFormState(resend, sent)
  const email = state.email ?? sent.email ?? ''
  const seconds = state.retryIn ?? COOLDOWN
  const left = useCountdown(seconds, state.sentAt ?? state.retryIn ?? sent.sentAt)

  return (
    <>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="auth__title">{title}</h1>
      <p className="auth__lead">
        {lead} <b dir="ltr">{email}</b>
      </p>
      <Steps items={steps} />
      {state.error ? <Alert message={t.errors[state.error]} /> : null}
      <form className="actions" action={action}>
        <input type="hidden" name="email" value={email} />
        <ResendButton label={resendLabel} waiting={left > 0} />
        {change.onClick ? (
          <a
            className="btn btn--ghost"
            href={change.href}
            onClick={(event) => {
              event.preventDefault()
              change.onClick?.()
            }}
          >
            {t.changeEmail}
          </a>
        ) : (
          <Link className="btn btn--ghost" href={change.href}>
            {t.changeEmail}
          </Link>
        )}
        {left > 0 ? <CooldownLine left={left} /> : null}
      </form>
      <p className="switch">
        {switchText}
        <Link href="/login">{t.toSignIn}</Link>
      </p>
    </>
  )
}
