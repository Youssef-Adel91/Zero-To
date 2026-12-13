import Flow from '@/components/Flow'
import { fill, num, weekdayDate } from '@/lib/format'
import { result as t } from '@/lib/i18n'
import type { AssessmentView } from '@/lib/types'

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function Result({ view, firstDueAt, firstWeekTasks }: { view: AssessmentView; firstDueAt: string; firstWeekTasks: number }) {
  const ratio = view.score / view.outOf
  return (
    <Flow mid={t.mid} quit={t.quit}>
      <div className="w-[760px]">
        <div className="flex items-center gap-[26px]">
          <div className="w-[120px] h-[120px] flex-none relative flex items-center justify-center">
            <svg width="120" height="120" viewBox="0 0 120 120" fill="none" className="absolute inset-0 -rotate-90">
              <circle cx="60" cy="60" r={RADIUS} className="stroke-line" strokeWidth="8" />
              <circle cx="60" cy="60" r={RADIUS} className="stroke-teal" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${CIRCUMFERENCE * ratio} ${CIRCUMFERENCE}`} />
            </svg>
            <div className="text-[32px] font-bold tracking-[-1.2px] leading-none">
              <bdi>{num(view.score)}</bdi>
              <small className="block text-[10.5px] font-medium text-muted tracking-normal text-center mt-[5px]">
                {fill(t.outOf, { total: num(view.outOf) })}
              </small>
            </div>
          </div>
          <div>
            <h1 className="text-[23px] font-bold tracking-[-.4px] leading-[1.5]">{t.title}</h1>
            <p className="text-[13px] text-muted mt-2 leading-[1.85] max-w-[520px]">{t.sub}</p>
          </div>
        </div>

        <div className="mt-[34px] border-t border-line pt-[6px]">
          {view.axes.map((axis) => (
            <div key={axis.id} className="flex items-center gap-3 py-[13px] border-b border-linesoft">
              <span className="w-[150px] text-[12.5px] font-semibold">{axis.name}</span>
              <div className="flex-1 h-[5px] bg-line rounded-full overflow-hidden">
                <i className={`block h-full rounded-full bg-teal ${axis.band === 'low' ? 'opacity-[.42]' : ''}`} style={{ width: `${axis.score}%` }} />
              </div>
              <span className="w-7 text-end text-[12px] font-bold"><bdi>{num(axis.score)}</bdi></span>
              <span className="w-[150px] text-[11px] text-muted">{axis.note}</span>
            </div>
          ))}
        </div>

        <div className="mt-[30px] flex items-center gap-3">
          <button className="btn h-11 px-[22px] text-[13.5px]">{t.start}</button>
          <button className="btn btn-ghost h-11 px-4 text-[12.5px]">{t.review}</button>
          <div className="ms-auto text-[12px] text-muted leading-[1.8] text-end">
            {fill(t.nextTitle, { n: num(firstWeekTasks) })}
            <br />
            {fill(t.nextDue, { date: weekdayDate(firstDueAt) })}
          </div>
        </div>
      </div>
    </Flow>
  )
}
