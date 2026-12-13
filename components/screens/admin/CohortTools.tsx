'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { assignTrainerAction, createCohortAction } from '@/app/admin-actions'
import { portal } from '@/lib/i18n'
import type { AdminCohortRow, FormState } from '@/lib/types'

const INITIAL: FormState = { error: null }
const FIELD = 'h-10 rounded-10 border border-line bg-surface text-ink px-3 text-13'

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return <button type="submit" disabled={pending} className="btn h-9.5 px-4.5 text-12.5 self-start">{label}</button>
}

function Result({ state, done }: { state: FormState; done: string }) {
  if (state.error) return <span role="alert" className="text-12 text-amber">{portal.errors[state.error]}</span>
  return state.done ? <span className="text-12 text-teal-deep">{done}</span> : null
}

function CohortSelect({ rows, name, label }: { rows: AdminCohortRow[]; name: string; label: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-11 font-bold text-faint">
      {label}
      <select name={name} required className={FIELD}>
        {rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select>
    </label>
  )
}

/** Create a cohort from an existing one, and put a coach on a cohort. */
export default function CohortTools({ rows }: { rows: AdminCohortRow[] }) {
  const [created, create] = useFormState(createCohortAction, INITIAL)
  const [assigned, assign] = useFormState(assignTrainerAction, INITIAL)
  const f = portal.cohortForm
  const a = portal.trainerForm
  if (!rows.length) return null
  return (
    <div className="grid gap-4 lg:grid-cols-2 items-start mt-4">
      <form id="new-cohort" action={create} className="card p-5 flex flex-col gap-3">
        <h2 className="text-14 font-bold">{f.title}</h2>
        <p className="text-11.5 text-muted leading-1.8">{f.lead}</p>
        <CohortSelect rows={rows} name="sourceId" label={f.source} />
        <label className="flex flex-col gap-1.5 text-11 font-bold text-faint">
          {f.name}
          <input name="name" required minLength={2} maxLength={80} className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-11 font-bold text-faint">
          {f.startsOn}
          <input name="startsOn" type="date" required className={FIELD} />
        </label>
        <Submit label={f.submit} />
        <Result state={created} done={f.done} />
      </form>
      <form id="assign-trainer" action={assign} className="card p-5 flex flex-col gap-3">
        <h2 className="text-14 font-bold">{a.title}</h2>
        <p className="text-11.5 text-muted leading-1.8">{a.lead}</p>
        <CohortSelect rows={rows} name="cohortId" label={a.cohort} />
        <label className="flex flex-col gap-1.5 text-11 font-bold text-faint">
          {a.email}
          <input name="email" type="email" required className={FIELD} dir="ltr" />
        </label>
        <Submit label={a.submit} />
        <Result state={assigned} done={a.done} />
      </form>
    </div>
  )
}
