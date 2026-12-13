import Icon from '@/components/icons'
import Flow from '@/components/Flow'
import { countdown, fill, num } from '@/lib/format'
import { assess as t } from '@/lib/i18n'
import type { AssessmentView } from '@/lib/types'

export default function Assess({ view }: { view: AssessmentView }) {
  const { question } = view
  return (
    <Flow mid={t.mid} quit={t.quit}>
      <div className="w-180">
        <div className="flex items-baseline gap-2 text-12 text-muted">
          <b className="text-ink font-bold">{fill(t.counter, { index: num(question.index), count: num(question.count) })}</b>
          <span>·</span>
          <span>{question.axis}</span>
        </div>
        <div className="h-1 rounded-full bg-line mt-2.5 overflow-hidden">
          <i className="block h-full bg-teal rounded-full" style={{ width: `${question.progressPct}%` }} />
        </div>

        <div className="mt-8.5">
          <h1 className="text-23 font-bold leading-1.55 tracking-neg-0.3">{question.text}</h1>
          <div className="mt-6.5 flex flex-col gap-2.25">
            {question.options.map((option) => (
              <div key={option.id}
                className={'flex items-center gap-3 border rounded-11 px-4 py-3.5 text-13.5 bg-surface ' +
                  (option.selected ? 'border-teal bg-teal-wash shadow-focus' : 'border-line')}>
                <span className={'w-4.25 h-4.25 rounded-full flex items-center justify-center shrink-0 border-1.5 ' +
                  (option.selected ? 'border-teal bg-teal text-white' : 'border-line')}>
                  {option.selected ? <Icon name="check" size={9} /> : null}
                </span>
                {option.text}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2.5 mt-6.5">
            <button className="btn btn-ghost h-9.5 px-4 text-12.5">{t.prev}</button>
            <button className="btn h-9.5 px-5 text-12.5">
              {t.next}
              <Icon name="arrow" size={14} className="rotate-180" />
            </button>
            <span className="text-11.5 text-muted ms-auto">{t.timer} <b className="text-ink"><bdi>{countdown(question.secondsLeft)}</bdi></b></span>
            <span className="text-11.5 text-muted">{t.skip}</span>
          </div>
        </div>
      </div>
    </Flow>
  )
}
