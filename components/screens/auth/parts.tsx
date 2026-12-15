'use client'

import { useEffect, useId, useState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { auth as t, locale } from '@/lib/i18n'

/** The design's resend cooldown, in seconds. The server keeps the same number. */
export const COOLDOWN = 45

const digits = new Intl.NumberFormat(locale === 'en' ? 'en' : 'ar-EG')

/** The one lime button on a screen. Shows the spinner while its form is submitting. */
export function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button className={'btn btn--primary btn--lg submit' + (pending ? ' is-loading' : '')} type="submit" aria-busy={pending || undefined}>
      {label}
    </button>
  )
}

export function Field({ label, children, error, hint, errorId, hintId }: {
  label: string
  children: ReactNode
  error?: string | null
  hint?: string
  errorId?: string
  hintId?: string
}) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      <span className="field__wrap">{children}</span>
      {error ? (
        <span className="field__error" id={errorId}>{error}</span>
      ) : hint ? (
        <span className="field__hint" id={hintId}>{hint}</span>
      ) : null}
    </label>
  )
}

/**
 * Password field with the show/hide toggle. The label sits outside the wrap so the toggle
 * is not part of it; `aside` is the "forgot password?" link on the sign-in screen.
 */
export function PasswordField({ label, name, autoComplete, aside, hint, error, toggle = true }: {
  label: string
  name: string
  autoComplete: 'current-password' | 'new-password'
  aside?: ReactNode
  hint?: string
  error?: string | null
  toggle?: boolean
}) {
  const id = useId()
  const [shown, setShown] = useState(false)
  const note = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const labelEl = <label className="field__label" htmlFor={id}>{label}</label>
  return (
    <div className="field">
      {aside ? <div className="field__row">{labelEl}{aside}</div> : labelEl}
      <span className="field__wrap">
        <input
          className={'input input--ltr' + (toggle ? ' input--has-toggle' : '')}
          id={id}
          name={name}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          dir="ltr"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={note}
        />
        {toggle ? (
          <button className="toggle" type="button" aria-pressed={shown} aria-controls={id} onClick={() => setShown((s) => !s)}>
            {shown ? t.hide : t.show}
          </button>
        ) : null}
      </span>
      {error ? (
        <span className="field__error" id={note}>{error}</span>
      ) : hint ? (
        <span className="field__hint" id={note}>{hint}</span>
      ) : null}
    </div>
  )
}

/** Form-level message: ink on a light wash, with at most one action. */
export function Alert({ message, id, children }: { message: string; id?: string; children?: ReactNode }) {
  return (
    <div className="alert" role="alert">
      <p className="alert__msg" id={id}>{message}</p>
      {children}
    </div>
  )
}

/** The link-styled action inside an alert, when it has to submit something. */
export function AlertButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button className="alert__act" type="submit" disabled={pending}>
      {label}
    </button>
  )
}

/** Counts down from `seconds` to 0; restarts whenever `round` changes. */
export function useCountdown(seconds: number, round: unknown) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    setLeft(seconds)
    if (seconds <= 0) return
    const started = Date.now()
    const timer = setInterval(() => {
      const next = seconds - Math.floor((Date.now() - started) / 1000)
      setLeft(next > 0 ? next : 0)
      if (next <= 0) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [seconds, round])
  return left
}

/** «ينفع تبعت تاني بعد ٤٥ ثانية» */
export function CooldownLine({ left }: { left: number }) {
  return (
    <span className="cooldown" role="status">
      {t.cooldownBefore} <b>{digits.format(left)} {t.seconds}</b>
    </span>
  )
}

/** The secondary "send again" button: disabled while the cooldown runs or the form is sending. */
export function ResendButton({ label, waiting }: { label: string; waiting: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button className="btn btn--secondary" type="submit" disabled={waiting || pending}>
      {label}
    </button>
  )
}

export function Steps({ items }: { items: string[] }) {
  return (
    <ol className="steps">
      {items.map((text, i) => (
        <li className="step" key={i}>
          <span className="step__num">{i + 1}</span>
          <span className="step__text">{text}</span>
        </li>
      ))}
    </ol>
  )
}
