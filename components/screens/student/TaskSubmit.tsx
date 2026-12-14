'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { submitVersionAction } from '@/app/actions'
import { tasks as t } from '@/lib/i18n'
import { UPLOAD_ACCEPT } from '@/lib/uploads'
import type { SubmitTaskState } from '@/lib/types'

const START: SubmitTaskState = { error: null }

function Send() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className={'btn h-9 px-4 text-12.5' + (pending ? ' opacity-45' : '')}>
      {t.submit.send}
    </button>
  )
}

/** The student's new version: a short summary, optional details and an optional file, sent for review in one step. */
export default function TaskSubmit({ taskId }: { taskId: string }) {
  const [state, action] = useFormState(submitVersionAction.bind(null, taskId), START)

  if (state.sent) return <p role="status" className="text-12.5 bg-teal-wash text-teal-deep rounded-10 p-3">{t.submit.sent}</p>

  return (
    <form action={action} className="flex flex-col gap-2.5">
      <label className="text-12 font-semibold">
        {t.submit.title}
        <textarea name="summary" rows={3} placeholder={t.submit.summary} required
          className="block w-full mt-1.5 border border-line rounded-10 p-3 text-12.5 font-normal bg-surface text-ink resize-none" />
      </label>
      <textarea name="body" rows={6} maxLength={8000} placeholder={t.submit.body} aria-label={t.submit.body}
        className="block w-full border border-line rounded-10 p-3 text-12.5 bg-surface text-ink resize-y" />
      <label className="text-12 font-semibold">
        {t.submit.file}
        <input type="file" name="file" accept={UPLOAD_ACCEPT}
          className="block w-full mt-1.5 text-12 font-normal text-muted file:btn file:btn-ghost file:btn-sm file:me-3" />
      </label>
      {state.error ? <p role="alert" className="text-12.5 text-amber">{t.submit.errors[state.error]}</p> : null}
      <div className="flex items-center gap-2">
        <Send />
        <span className="hint text-11 text-faint ms-auto">{t.detail.hint}</span>
      </div>
    </form>
  )
}
