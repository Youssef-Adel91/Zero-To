'use client'

import { useState } from 'react'
import { gradeSubmissionAction } from '@/app/actions'
import { finalScore } from '@/lib/grading/core'
import { fill, num } from '@/lib/format'
import { grade as t } from '@/lib/i18n'
import type { AiGradingDraftRow, GradeView } from '@/lib/types'

type Cell = { value: string; fromDraft: boolean; needsYou: boolean; unverified?: boolean }

/**
 * The trainer's own scores. A row the trainer hasn't scored starts from the
 * AI draft when the draft found evidence, and stays empty when it didn't
 * or when its quote couldn't be found in the student's file, so the trainer
 * decides it. Nothing is sent until the trainer approves.
 */
function startingCells(view: GradeView): Cell[] {
  const draft = view.aiDraft?.status === 'ok' ? view.aiDraft : null
  return view.rubric.map((row) => {
    if (row.score !== null) return { value: String(row.score), fromDraft: false, needsYou: false }
    const suggestion: AiGradingDraftRow | undefined = draft?.criteria.find((item) => item.taskCriterionId === row.id)
    // A score resting on a quote that wasn't found in the file is not prefilled.
    if (suggestion?.status === 'scored' && suggestion.score !== null && suggestion.evidenceSource === 'file') {
      return { value: '', fromDraft: false, needsYou: true, unverified: true }
    }
    if (suggestion?.status === 'scored' && suggestion.score !== null) {
      return { value: String(suggestion.score), fromDraft: true, needsYou: false }
    }
    return { value: '', fromDraft: false, needsYou: suggestion?.status === 'insufficient_evidence' }
  })
}

export default function GradePanel({ view, error }: { view: GradeView; error?: string }) {
  const [cells, setCells] = useState<Cell[]>(() => startingCells(view))
  const filled = cells.every((cell) => cell.value !== '')
  const total = cells.reduce((sum, cell) => sum + (Number(cell.value) || 0), 0)
  const score = filled
    ? finalScore(view.rubric.map((row, i) => ({ score: Number(cells[i].value), maxScore: row.maxScore, weight: row.weight })))
    : null

  return (
    <form action={gradeSubmissionAction.bind(null, view.submissionId)} className="card">
      <div className="card-h">
        <h2>{t.panel}</h2>
        <span className="ms-auto text-11 text-muted">{fill(t.panelMeta, { count: num(view.rubric.length), max: num(view.maxPerAxis) })}</span>
      </div>
      <div className="px-5 py-3">
        {view.rubric.map((row, index) => {
          const max = row.maxScore ?? view.maxPerAxis
          const cell = cells[index]
          return (
            <div key={row.id} className="flex items-center gap-3 py-2.75 border-b border-linesoft last:border-b-0">
              <div className="flex-1">
                <b className="block text-12.5 font-semibold">{row.name}</b>
                <span className="block text-11 text-muted mt-0.75">{row.hint}</span>
                {cell.fromDraft ? <span className="tag inline-block mt-1">{t.fromDraft}</span> : null}
                {cell.needsYou ? (
                  <span className="inline-block mt-1 text-11 font-semibold rounded-6 px-2 py-0.5 bg-amber-wash text-amber">{cell.unverified ? t.needsYouUnverified : t.needsYou}</span>
                ) : null}
              </div>
              <input
                name={`rubric:${row.id}`}
                type="number"
                min={0}
                max={max}
                step={0.5}
                required
                aria-label={row.name}
                value={cell.value}
                onChange={(event) => {
                  const raw = event.target.value
                  const next = [...cells]
                  next[index] = {
                    value: raw === '' ? '' : String(Math.max(0, Math.min(max, Number(raw) || 0))),
                    fromDraft: false,
                    needsYou: false,
                  }
                  setCells(next)
                }}
                className={`w-12 h-9 rounded-10 text-center text-13 font-bold border bg-surface text-ink ${cell.needsYou ? 'border-amber' : 'border-line'}`}
              />
            </div>
          )
        })}
      </div>
      <div className="flex items-center justify-between px-5 py-3 border-t border-linesoft text-12">
        <span className="text-muted">{t.total}</span>
        <b><bdi>{num(total)} / {num(view.maxTotal)}</bdi></b>
      </div>
      <div className="flex items-center justify-between px-5 pb-3 text-12">
        <span className="text-muted">{t.weighted}</span>
        <b><bdi>{score === null ? t.emptyScore : num(score, 1)}</bdi></b>
      </div>
      <div className="px-5 pb-4">
        {error ? <p role="alert" className="text-12 text-amber mb-2">{t.errors[error as keyof typeof t.errors] ?? t.errors.failed}</p> : null}
        {!filled ? <p className="text-11.5 text-muted mb-2">{t.required}</p> : null}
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
