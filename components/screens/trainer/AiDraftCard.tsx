import { draftGradeAction } from '@/app/actions'
import { fill, num } from '@/lib/format'
import { grade } from '@/lib/i18n'
import type { AiGradingDraft } from '@/lib/types'

const t = grade.draft

/**
 * The AI draft for this submission: per criterion, a score with the
 * student's own words it rests on, or a plain "not enough evidence". It
 * grades nothing; the trainer's form below is what gets sent.
 */
export default function AiDraftCard({
  submissionId,
  draft,
  enabled,
  notice,
}: {
  submissionId: string
  draft: AiGradingDraft | null | undefined
  enabled: boolean
  notice?: string
}) {
  const ok = draft?.status === 'ok' ? draft : null
  const note = notice ? t.notes[notice as keyof typeof t.notes] ?? t.notes.failed : null

  return (
    <section className="card" aria-labelledby="ai-draft-title">
      <div className="card-h">
        <h2 id="ai-draft-title">{t.title}</h2>
        {ok?.model ? <span className="ms-auto text-11 text-muted"><bdi>{fill(t.meta, { model: ok.model, version: ok.promptVersion })}</bdi></span> : null}
      </div>
      <div className="px-5 py-3 text-12 text-muted">{enabled ? t.intro : t.off}</div>
      {note ? <p role="alert" className="px-5 pb-2 text-12 text-amber">{note}</p> : null}

      {ok ? (
        <div className="px-5 pb-2">
          <p className="text-12.5 font-semibold">
            {ok.score10 === null ? t.noScore : fill(t.score, { score: num(ok.score10, 1) })}
          </p>
          {ok.coverage !== null ? (
            <p className="text-11 text-muted mt-0.75">{fill(t.coverage, { pct: num(Math.round(ok.coverage * 100)) })}</p>
          ) : null}
          <ul className="mt-2">
            {ok.criteria.map((row) => (
              <li key={row.key} className="py-2.5 border-b border-linesoft last:border-b-0">
                <div className="flex items-center gap-2">
                  <b className="text-12.5 font-semibold">{row.label}</b>
                  {row.status === 'scored' && row.score !== null ? (
                    <span className="ms-auto tag"><bdi>{fill(t.criterionScore, { score: num(row.score), max: num(row.maxScore) })}</bdi></span>
                  ) : (
                    <span className="ms-auto text-11 font-semibold rounded-6 px-2 py-0.5 bg-amber-wash text-amber">{t.insufficient}</span>
                  )}
                </div>
                {row.evidence ? (
                  <blockquote className="quote mt-2 text-12" aria-label={t.evidence}>{row.evidence}</blockquote>
                ) : null}
                {row.reason ? <p className="text-11.5 text-muted mt-1.5">{row.reason}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {enabled ? (
        <form action={draftGradeAction.bind(null, submissionId)} className="px-5 pb-4 pt-1">
          <button type="submit" className="btn btn-ghost h-9 px-4 text-12.5">{ok ? t.again : t.make}</button>
        </form>
      ) : null}
    </section>
  )
}
