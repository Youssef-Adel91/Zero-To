'use client'

import { useState } from 'react'
import { gradeSubmissionAction } from '@/app/actions'
import { fill, num } from '@/lib/format'
import { grade as t } from '@/lib/i18n'
import type { GradeView } from '@/lib/types'

const MAX_SCORE = 10

export default function GradePanel({ view, error }: { view: GradeView; error?: string }) {
  const [scores, setScores] = useState<number[]>(view.rubric.map((row) => row.score ?? 0))
  const total = scores.reduce((sum, value) => sum + value, 0)

  return (
    <form action={gradeSubmissionAction.bind(null, view.submissionId)} className="card">
      <div className="card-h">
        <h2>{t.panel}</h2>
        <span className="ms-auto text-11 text-muted">{fill(t.panelMeta, { count: num(view.rubric.length), max: num(view.maxPerAxis) })}</span>
      </div>
      <div className="px-5 py-3">
        {view.rubric.map((row, index) => (
          <div key={row.id} className="flex items-center gap-3 py-2.75 border-b border-linesoft last:border-b-0">
            <div className="flex-1">
              <b className="block text-12.5 font-semibold">{row.name}</b>
              <span className="block text-11 text-muted mt-0.75">{row.hint}</span>
            </div>
            <input
              name={`rubric:${row.id}`}
              type="number"
              min={0}
              max={MAX_SCORE}
              value={scores[index]}
              onChange={(event) => {
                const next = [...scores]
                next[index] = Math.max(0, Math.min(MAX_SCORE, Number(event.target.value) || 0))
                setScores(next)
              }}
              className="w-12 h-9 rounded-10 text-center text-13 font-bold border border-line bg-surface text-ink"
            />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between px-5 py-3 border-t border-linesoft text-12">
        <span className="text-muted">{t.total}</span>
        <b><bdi>{num(total)} / {num(view.maxTotal)}</bdi></b>
      </div>
      <div className="px-5 pb-4">
        {error ? <p role="alert" className="text-12 text-amber mb-2">{t.errors[error as keyof typeof t.errors] ?? t.errors.failed}</p> : null}
        <textarea name="note" placeholder={t.notePlaceholder} rows={3}
          className="w-full border border-line rounded-10 p-3 text-12.5 bg-surface text-ink resize-none" />
        <div className="flex gap-2 mt-3">
          <button type="submit" className="btn h-9 px-4 text-12.5">{t.approve}</button>
          <button type="submit" name="intent" value="return" className="btn btn-ghost h-9 px-4 text-12.5">{t.sendBack}</button>
        </div>
      </div>
    </form>
  )
}
