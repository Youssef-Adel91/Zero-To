'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { updateNameAction } from '@/app/admin-actions'
import { portal } from '@/lib/i18n'
import type { FormState } from '@/lib/types'

const t = portal.settings
const INITIAL: FormState = { error: null }

function Save() {
  const { pending } = useFormStatus()
  return <button type="submit" disabled={pending} className="btn h-9.5 px-4.5 text-12.5">{t.save}</button>
}

export default function NameForm({ name }: { name: string }) {
  const [state, action] = useFormState(updateNameAction, INITIAL)
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="account-name" className="text-11 font-bold text-faint">{t.nameLabel}</label>
      <input id="account-name" name="name" defaultValue={name} required minLength={2} maxLength={80}
        className="h-10 rounded-10 border border-line bg-surface text-ink px-3 text-13" />
      <div className="flex items-center gap-3 mt-1">
        <Save />
        {state.error ? <span role="alert" className="text-12 text-amber">{portal.errors[state.error]}</span> : null}
        {state.done && !state.error ? <span className="text-12 text-teal-deep">{t.saved}</span> : null}
      </div>
    </form>
  )
}
