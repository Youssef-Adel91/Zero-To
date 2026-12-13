import Link from 'next/link'
import { gradeSubmissionAction } from '@/app/actions'
import { ai } from '@/lib/i18n'
import type { AiCoachView } from '@/lib/types'

const MAX_SCORE = 10

/** The draft as an editable form: the trainer fixes the wording and the score, then approves or sends it back. */
export default function CoachSend({ view }: { view: AiCoachView }) {
  const { submissionId, draft } = view
  if (!submissionId) return null

  return (
    <form action={gradeSubmissionAction.bind(null, submissionId)} className="flex flex-col gap-2">
      <label className="text-10.5 font-bold text-faint" htmlFor="coach-note">{ai.coach.textLabel}</label>
      <textarea id="coach-note" name="note" rows={6} defaultValue={draft.text}
        className="w-full border border-line rounded-10 p-3 text-12 leading-1.9 bg-surface text-ink resize-none" />
      <label className="flex items-center gap-2 text-12 text-muted">
        <span className="flex-1">{ai.coach.scoreLabel}</span>
        <input name="score" type="number" required min={0} max={MAX_SCORE} step={0.5}
          defaultValue={draft.suggestedScore ?? undefined}
          className="w-16 h-9 rounded-10 text-center text-13 font-bold border border-line bg-surface text-ink" />
      </label>
      <button type="submit" className="btn h-9.5 text-12.5">{ai.coach.send}</button>
      <button type="submit" name="intent" value="return" className="btn btn-ghost h-9.5 text-12.5">{ai.coach.sendBack}</button>
      <Link href={`/trainer/grade/${submissionId}`} className="btn btn-ghost h-9.5 text-12.5">{ai.coach.edit}</Link>
    </form>
  )
}
