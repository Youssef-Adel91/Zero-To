'use client'

import { useFormState, useFormStatus } from 'react-dom'
import {
  saveMaterialAction, saveReferenceAction, saveRubricCriterionAction, type RubricFormState,
} from '@/app/admin-actions'
import { fill } from '@/lib/format'
import { rubrics as r } from '@/lib/i18n'
import type { AdminMaterialView, AdminRubricCriterion } from '@/lib/types'

const INITIAL: RubricFormState = { error: null }
const FIELD = 'h-9 w-full rounded-10 border border-line bg-surface text-ink px-3 text-12'
const AREA = 'w-full rounded-10 border border-line bg-surface text-ink px-3 py-2 text-12 leading-1.8'

function Save() {
  const { pending } = useFormStatus()
  return <button type="submit" disabled={pending} className="btn btn-ghost h-9 px-3.5 text-12">{r.save}</button>
}

function Result({ state }: { state: RubricFormState }) {
  if (state.error) return <span role="alert" className="text-11.5 text-amber">{r.errors[state.error]}</span>
  if (state.done) return <span className="text-11.5 text-teal-deep">{r.saved}</span>
  return null
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-11 text-muted mb-1">{text}</span>
      {children}
    </label>
  )
}

/** One criterion, or the blank form that adds one when `criterion` is missing. */
export function CriterionForm({ trackId, criterion }: { trackId: string; criterion?: AdminRubricCriterion }) {
  const [state, action] = useFormState(saveRubricCriterionAction.bind(null, trackId, criterion?.id ?? null), INITIAL)
  const isNew = !criterion
  return (
    <form action={action} className="py-4 border-b border-linesoft last:border-b-0 grid gap-3">
      {isNew ? <p className="text-11.5 text-muted">{r.addHint}</p> : null}
      <div className="grid gap-3 sm:grid-cols-[1.2fr_2fr_repeat(3,0.8fr)]">
        <Label text={r.key}>
          <input name="key" dir="ltr" required defaultValue={criterion?.key ?? ''} readOnly={!isNew}
            className={`${FIELD} ${isNew ? '' : 'opacity-70'}`} placeholder="next_step" />
        </Label>
        <Label text={r.label}><input name="label" required defaultValue={criterion?.label ?? ''} className={FIELD} /></Label>
        <Label text={r.weight}>
          <input name="weight" type="number" step="0.5" min="0.5" max="100" required defaultValue={criterion?.weight ?? 25} className={FIELD} />
        </Label>
        <Label text={r.maxScore}>
          <input name="maxScore" type="number" step="1" min="1" max="10" required defaultValue={criterion?.maxScore ?? 10} className={FIELD} />
        </Label>
        <Label text={r.passAt}>
          <input name="passAt" type="number" step="0.5" min="0" max="10" required defaultValue={criterion?.passAt ?? 6} className={FIELD} />
        </Label>
      </div>
      {isNew ? <p className="text-11 text-muted -mt-1">{r.keyHint}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Label text={r.evidence}>
          <textarea name="requiredEvidence" rows={3} maxLength={1000} defaultValue={criterion?.requiredEvidence ?? ''} className={AREA} />
        </Label>
        <Label text={r.rules}>
          <textarea name="rules" rows={3} defaultValue={(criterion?.rules ?? []).join('\n')} className={AREA} />
        </Label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-12">
          <input name="active" type="checkbox" defaultChecked={criterion?.active ?? true} />{r.active}
        </label>
        <Save />
        <Result state={state} />
      </div>
    </form>
  )
}

export function MaterialForm({ trackId, passage }: { trackId: string; passage?: AdminMaterialView['material'][number] }) {
  const [state, action] = useFormState(saveMaterialAction.bind(null, trackId, passage?.id ?? null), INITIAL)
  return (
    <form action={action} className="py-4 border-b border-linesoft last:border-b-0 grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[3fr_1fr]">
        <Label text={r.passageTitle}><input name="title" required defaultValue={passage?.title ?? ''} className={FIELD} /></Label>
        <Label text={r.week}><input name="week" type="number" min="1" step="1" defaultValue={passage?.week ?? ''} className={FIELD} /></Label>
      </div>
      <Label text={r.passageBody}>
        <textarea name="body" rows={4} required maxLength={4000} defaultValue={passage?.body ?? ''} className={AREA} />
      </Label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-12">
          <input name="active" type="checkbox" defaultChecked={passage?.active ?? true} />{r.active}
        </label>
        <Save />
        <Result state={state} />
      </div>
    </form>
  )
}

export function ReferenceForm({ trackId, row }: { trackId: string; row: AdminMaterialView['references'][number] }) {
  const [state, action] = useFormState(saveReferenceAction.bind(null, trackId, row.week, row.taskPosition), INITIAL)
  return (
    <form action={action} className="py-4 border-b border-linesoft last:border-b-0 grid gap-2">
      <b className="text-12.5 font-semibold">{fill(r.weekTask, { week: row.week, title: row.taskTitle })}</b>
      <textarea name="body" rows={3} maxLength={6000} defaultValue={row.body ?? ''} className={AREA} />
      <div className="flex flex-wrap items-center gap-3"><Save /><Result state={state} /></div>
    </form>
  )
}
