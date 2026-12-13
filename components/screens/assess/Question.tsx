'use client'

import { useState } from 'react'
import { answerAssessmentAction, backAssessmentAction } from '@/app/actions'
import Icon from '@/components/icons'
import { fill, num } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'
import type { AssessQuestionView } from '@/lib/types'
import AssessFrame from './Frame'
import Submit from './Submit'

export default function AssessQuestion({ view }: { view: AssessQuestionView }) {
  const [text, setText] = useState('')
  const [unsure, setUnsure] = useState(false)
  const [error, setError] = useState('')
  const last = view.remaining === 0

  return (
    <AssessFrame
      step={3}
      name={t.step.questions}
      footer={
        <>
          <div className="text-11.5 text-faint">
            {last ? t.question.last : fill(t.question.remaining, { n: num(view.remaining) })}
          </div>
          <span className="ms-auto" />
          <button type="submit" form="assess-back"
            className={'btn btn-ghost h-10.5 px-4.5 text-12.5' + (view.index === 1 ? ' opacity-45' : '')}
            disabled={view.index === 1}>
            {t.question.prev}
          </button>
          <Submit label={last ? t.question.finish : t.question.next} form="assess-answer" icon />
        </>
      }
    >
      <form id="assess-back" action={backAssessmentAction} className="hidden" />

      <div className="card p-6">
        <div className="flex items-center gap-2 text-11.5">
          <Icon name="cal" size={13} className="text-teal-deep" />
          <b className="font-bold">{fill(t.question.counter, { index: num(view.index), count: num(view.count) })}</b>
          <span className="text-faint">·</span>
          <span className="text-muted">{view.axis}</span>
        </div>

        <h1 className="text-22 font-bold leading-1.6 tracking-neg-0.3 mt-3.5 max-w-720">{view.text}</h1>

        <div className="mt-4 bg-chip border border-linesoft rounded-10 px-3.5 py-3 flex gap-3">
          <span className="text-10.5 font-bold text-teal-deep bg-surface border border-line rounded-6 px-1.75 py-0.5 shrink-0 h-fit">
            {t.question.why}
          </span>
          <p className="text-12 text-muted leading-1.9">{view.why}</p>
        </div>

        <form id="assess-answer" action={answerAssessmentAction} className="mt-5"
          onSubmit={(event) => {
            if (!text.trim() && !unsure) {
              event.preventDefault()
              setError(t.question.empty)
            }
          }}>
          <input type="hidden" name="questionId" value={view.id} />
          <div className="flex items-baseline gap-2">
            <span className="text-11.5 font-bold text-faint">{t.question.answerLabel}</span>
            <span className="text-11 text-faint">{t.question.answerHint}</span>
          </div>
          <textarea
            name="text"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              if (error) setError('')
            }}
            placeholder={t.question.placeholder}
            rows={5}
            className="w-full mt-2.5 border border-line rounded-11 bg-surface px-3.5 py-3 text-13 leading-1.95 outline-none focus:border-teal resize-y"
          />
          <div className="flex items-center justify-between text-11 text-faint mt-1.5">
            <span>{fill(t.question.chars, { n: num(text.length) })}</span>
            <span>{t.question.nextHint}</span>
          </div>

          <label className="mt-3 inline-flex items-center gap-2 text-12 text-muted cursor-pointer">
            <input type="checkbox" name="unsure" checked={unsure} onChange={(event) => setUnsure(event.target.checked)}
              className="w-3.75 h-3.75 accent-teal" />
            {t.question.unsure}
          </label>

          {error ? <p className="text-11.5 text-amber mt-2">{error}</p> : null}
        </form>
      </div>
    </AssessFrame>
  )
}
