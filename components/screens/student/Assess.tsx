import Icon from '@/components/icons'
import Flow from '@/components/Flow'
import { submitAssessmentAction } from '@/app/actions'
import { countdown, fill, num } from '@/lib/format'
import { assess as t } from '@/lib/i18n'
import type { AssessmentView } from '@/lib/types'

/** One diagnostic question. Each answer is saved on Next; the last one opens the result. */
export default function Assess({ view }: { view: AssessmentView }) {
  const { question } = view
  return (
    <Flow mid={t.mid} quit={t.quit}>
      <form action={submitAssessmentAction.bind(null, question.id)} className="w-180">
        <div className="flex items-baseline gap-2 text-12 text-muted">
          <b className="text-ink font-bold">{fill(t.counter, { index: num(question.index), count: num(question.count) })}</b>
          <span>·</span>
          <span>{question.axis}</span>
        </div>
        <div className="h-1 rounded-full bg-line mt-2.5 overflow-hidden">
          <i className="block h-full bg-teal rounded-full" style={{ width: `${question.progressPct}%` }} />
        </div>

        <fieldset className="mt-8.5">
          <legend className="text-23 font-bold leading-1.55 tracking-neg-0.3">{question.text}</legend>
          <div className="mt-6.5 flex flex-col gap-2.25">
            {question.options.map((option) => (
              <label key={option.id}
                className="group flex items-center gap-3 border border-line rounded-11 px-4 py-3.5 text-13.5 bg-surface cursor-pointer has-[:checked]:border-teal has-[:checked]:bg-teal-wash has-[:checked]:shadow-focus">
                <input type="radio" name="optionId" value={option.id} defaultChecked={option.selected} required className="peer sr-only" />
                <span className="w-4.25 h-4.25 rounded-full flex items-center justify-center shrink-0 border-1.5 border-line text-white peer-checked:border-teal peer-checked:bg-teal">
                  <Icon name="check" size={9} />
                </span>
                {option.text}
              </label>
            ))}
          </div>
          <div className="flex items-center gap-2.5 mt-6.5">
            <button type="submit" className="btn h-9.5 px-5 text-12.5">
              {t.next}
              <Icon name="arrow" size={14} className="rotate-180" />
            </button>
            <span className="text-11.5 text-muted ms-auto">{t.timer} <b className="text-ink"><bdi>{countdown(question.secondsLeft)}</bdi></b></span>
          </div>
        </fieldset>
      </form>
    </Flow>
  )
}
