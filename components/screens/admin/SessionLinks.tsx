'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { setSessionLinkAction } from '@/app/admin-actions'
import { dayMonthClock } from '@/lib/format'
import { portal } from '@/lib/i18n'
import type { AdminSessionRow, FormState } from '@/lib/types'

const INITIAL: FormState = { error: null }

function Save() {
  const { pending } = useFormStatus()
  return <button type="submit" disabled={pending} className="btn btn-ghost h-9 px-3.5 text-12">{portal.sessionLinks.save}</button>
}

function LinkRow({ row }: { row: AdminSessionRow }) {
  const [state, action] = useFormState(setSessionLinkAction.bind(null, row.id), INITIAL)
  const s = portal.sessionLinks
  return (
    <form action={action} className="flex flex-wrap items-center gap-2.5 py-3 border-b border-linesoft last:border-b-0">
      <div className="flex-1 min-w-0 basis-52">
        <b className="block text-12.5 font-semibold">{row.title}</b>
        <span className="block text-11 text-muted mt-0.5">
          {row.cohortName} · <bdi>{dayMonthClock(row.startsAt)}</bdi> · {row.trainerName ?? s.noTrainer}
        </span>
      </div>
      <input name="url" type="url" dir="ltr" defaultValue={row.joinUrl ?? ''} placeholder="https://" aria-label={s.urlLabel}
        className="h-9 w-full sm:w-72 rounded-10 border border-line bg-surface text-ink px-3 text-12" />
      <Save />
      {state.error ? <span role="alert" className="w-full text-11.5 text-amber">{portal.errors[state.error]}</span>
        : state.done ? <span className="w-full text-11.5 text-teal-deep">{s.saved}</span> : null}
    </form>
  )
}

/** The join link of each session from today on; students see a Join button once it is set. */
export default function SessionLinks({ rows }: { rows: AdminSessionRow[] }) {
  const s = portal.sessionLinks
  return (
    <section id="session-links" className="card p-5 mt-4">
      <h2 className="text-14 font-bold">{s.title}</h2>
      <p className="text-11.5 text-muted leading-1.8 mt-1">{s.lead}</p>
      {rows.length ? <div className="mt-2">{rows.map((row) => <LinkRow key={row.id} row={row} />)}</div>
        : <p className="text-12 text-muted mt-3">{s.none}</p>}
    </section>
  )
}
