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
          <div className="text-[11.5px] text-faint">
            {last ? t.question.last : fill(t.question.remaining, { n: num(view.remaining) })}
          </div>
          <span className="ms-auto" />
          <button type="submit" form="assess-back"
            className={'btn btn-ghost h-[42px] px-[18px] text-[12.5px]' + (view.index === 1 ? ' opacity-45' : '')}
            disabled={view.index === 1}>
            {t.question.prev}
          </button>
          <Submit label={last ? t.question.finish : t.question.next} form="assess-answer" icon />
        </>
      }
    >
      <form id="assess-back" action={backAssessmentAction} className="hidden" />

      <div className="card p-6">
        <div className="flex items-center gap-2 text-[11.5px]">
          <Icon name="cal" size={13} className="text-teal-deep" />
          <b className="font-bold">{fill(t.question.counter, { index: num(view.index), count: num(view.count) })}</b>
          <span className="text-faint">·</span>
          <span className="text-muted">{view.axis}</span>
        </div>

        <h1 className="text-[22px] font-bold leading-[1.6] tracking-[-.3px] mt-[14px] max-w-[720px]">{view.text}</h1>

        <div className="mt-4 bg-chip border border-linesoft rounded-[10px] px-[14px] py-3 flex gap-3">
          <span className="text-[10.5px] font-bold text-teal-deep bg-surface border border-line rounded-[6px] px-[7px] py-[2px] shrink-0 h-fit">
            {t.question.why}
          </span>
          <p className="text-[12px] text-muted leading-[1.9]">{view.why}</p>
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
            <span className="text-[11.5px] font-bold text-faint">{t.question.answerLabel}</span>
            <span className="text-[11px] text-faint">{t.question.answerHint}</span>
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
            className="w-full mt-[10px] border border-line rounded-[11px] bg-surface px-[14px] py-3 text-[13px] leading-[1.95] outline-none focus:border-teal resize-y"
          />
          <div className="flex items-center justify-between text-[11px] text-faint mt-[6px]">
            <span>{fill(t.question.chars, { n: num(text.length) })}</span>
            <span>{t.question.nextHint}</span>
          </div>

          <label className="mt-3 inline-flex items-center gap-2 text-[12px] text-muted cursor-pointer">
            <input type="checkbox" name="unsure" checked={unsure} onChange={(event) => setUnsure(event.target.checked)}
              className="w-[15px] h-[15px] accent-[rgb(var(--c-teal))]" />
            {t.question.unsure}
          </label>

          {error ? <p className="text-[11.5px] text-amber mt-2">{error}</p> : null}
        </form>
      </div>
    </AssessFrame>
  )
}
