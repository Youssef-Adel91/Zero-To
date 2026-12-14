'use client'

import { startTransition, useState, type FormEvent } from 'react'
import { useFormState, useFormStatus } from 'react-dom'
import { submitVersionAction } from '@/app/actions'
import { tasks as t } from '@/lib/i18n'
import { hasSupabase, useMock } from '@/lib/supabase/env'
import { UPLOAD_ACCEPT } from '@/lib/uploads'
import { uploadFileFromBrowser } from '@/lib/uploads-client'
import type { SubmitTaskErrorCode, SubmitTaskState } from '@/lib/types'

const START: SubmitTaskState = { error: null }

function Send({ busy }: { busy: boolean }) {
  const { pending } = useFormStatus()
  const disabled = pending || busy
  return (
    <button type="submit" disabled={disabled} className={'btn h-9 px-4 text-12.5' + (disabled ? ' opacity-45' : '')}>
      {t.submit.send}
    </button>
  )
}

/** The student's new version: a short summary, optional details and an optional file, sent for review in one step. */
export default function TaskSubmit({ taskId }: { taskId: string }) {
  const [state, action] = useFormState(submitVersionAction.bind(null, taskId), START)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<SubmitTaskErrorCode | null>(null)

  if (state.sent) return <p role="status" className="text-12.5 bg-teal-wash text-teal-deep rounded-10 p-3">{t.submit.sent}</p>

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    setUploadError(null)
    if (useMock || !hasSupabase) return
    const form = event.currentTarget
    const raw = new FormData(form)
    const file = raw.get('file')
    if (!(file instanceof File) || file.size <= 0) return

    event.preventDefault()
    setUploading(true)
    try {
      const uploaded = await uploadFileFromBrowser(file, 'task')
      if (!uploaded.ok) {
        const code: SubmitTaskErrorCode =
          uploaded.code === 'file_too_large' || uploaded.code === 'unsupported_type' || uploaded.code === 'too_many_uploads'
            ? uploaded.code
            : 'failed'
        setUploadError(code)
        return
      }
      const next = new FormData()
      next.set('summary', String(raw.get('summary') ?? ''))
      next.set('body', String(raw.get('body') ?? ''))
      next.set('fileId', uploaded.file.id)
      startTransition(() => action(next))
    } catch {
      setUploadError('failed')
    } finally {
      setUploading(false)
    }
  }

  const error = uploadError ?? state.error

  return (
    <form action={action} onSubmit={handleSubmit} className="flex flex-col gap-2.5">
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
      {error ? <p role="alert" className="text-12.5 text-amber">{t.submit.errors[error]}</p> : null}
      <div className="flex items-center gap-2">
        <Send busy={uploading} />
        <span className="hint text-11 text-faint ms-auto">{t.detail.hint}</span>
      </div>
    </form>
  )
}
