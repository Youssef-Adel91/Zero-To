import Icon from '@/components/icons'
import Flow from '@/components/Flow'
import { countdown, fill, num } from '@/lib/format'
import { assess as t } from '@/lib/i18n'
import type { AssessmentView } from '@/lib/types'

export default function Assess({ view }: { view: AssessmentView }) {
  const { question } = view
  return (
    <Flow mid={t.mid} quit={t.quit}>
      <div className="w-[720px]">
        <div className="flex items-baseline gap-2 text-[12px] text-muted">
          <b className="text-ink font-bold">{fill(t.counter, { index: num(question.index), count: num(question.count) })}</b>
          <span>·</span>
          <span>{question.axis}</span>
        </div>
        <div className="h-1 rounded-full bg-line mt-[10px] overflow-hidden">
          <i className="block h-full bg-teal rounded-full" style={{ width: `${question.progressPct}%` }} />
        </div>

        <div className="mt-[34px]">
          <h1 className="text-[23px] font-bold leading-[1.55] tracking-[-.3px]">{question.text}</h1>
          <div className="mt-[26px] flex flex-col gap-[9px]">
            {question.options.map((option) => (
              <div key={option.id}
                className={'flex items-center gap-3 border rounded-[11px] px-4 py-[14px] text-[13.5px] bg-surface ' +
                  (option.selected ? 'border-teal bg-teal-wash shadow-[0_0_0_3px_rgba(0,168,143,.09)]' : 'border-line')}>
                <span className={'w-[17px] h-[17px] rounded-full flex items-center justify-center shrink-0 border-[1.5px] ' +
                  (option.selected ? 'border-teal bg-teal text-white' : 'border-line')}>
                  {option.selected ? <Icon name="check" size={9} /> : null}
                </span>
                {option.text}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-[10px] mt-[26px]">
            <button className="btn btn-ghost h-[38px] px-4 text-[12.5px]">{t.prev}</button>
            <button className="btn h-[38px] px-5 text-[12.5px]">
              {t.next}
              <Icon name="arrow" size={14} className="rotate-180" />
            </button>
            <span className="text-[11.5px] text-muted ms-auto">{t.timer} <b className="text-ink"><bdi>{countdown(question.secondsLeft)}</bdi></b></span>
            <span className="text-[11.5px] text-muted">{t.skip}</span>
          </div>
        </div>
      </div>
    </Flow>
  )
}
