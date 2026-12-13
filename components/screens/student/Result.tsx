import Flow from '@/components/Flow'
import Link from 'next/link'
import { fill, num, weekdayDate } from '@/lib/format'
import { result as t } from '@/lib/i18n'
import type { AssessmentView } from '@/lib/types'

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function Result({ view, firstDueAt, firstWeekTasks }: { view: AssessmentView; firstDueAt: string; firstWeekTasks: number }) {
  const ratio = view.score / view.outOf
  return (
    <Flow mid={t.mid} quit={t.quit}>
      <div className="w-190">
        <div className="flex items-center gap-6.5">
          <div className="w-30 h-30 flex-none relative flex items-center justify-center">
            <svg width="120" height="120" viewBox="0 0 120 120" fill="none" className="absolute inset-0 -rotate-90">
              <circle cx="60" cy="60" r={RADIUS} className="stroke-line" strokeWidth="8" />
              <circle cx="60" cy="60" r={RADIUS} className="stroke-teal" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${CIRCUMFERENCE * ratio} ${CIRCUMFERENCE}`} />
            </svg>
            <div className="text-32 font-bold tracking-neg-1.2 leading-none">
              <bdi>{num(view.score)}</bdi>
              <small className="block text-10.5 font-medium text-muted tracking-normal text-center mt-1.25">
                {fill(t.outOf, { total: num(view.outOf) })}
              </small>
            </div>
          </div>
          <div>
            <h1 className="text-23 font-bold tracking-neg-0.4 leading-1.5">{t.title}</h1>
            <p className="text-13 text-muted mt-2 leading-1.85 max-w-520">{t.sub}</p>
          </div>
        </div>

        <div className="mt-8.5 border-t border-line pt-1.5">
          {view.axes.map((axis) => (
            <div key={axis.id} className="flex items-center gap-3 py-3.25 border-b border-linesoft">
              <span className="w-37.5 text-12.5 font-semibold">{axis.name}</span>
              <div className="flex-1 h-1.25 bg-line rounded-full overflow-hidden">
                <i className={`block h-full rounded-full bg-teal ${axis.band === 'low' ? 'opacity-42' : ''}`} style={{ width: `${axis.score}%` }} />
              </div>
              <span className="w-7 text-end text-12 font-bold"><bdi>{num(axis.score)}</bdi></span>
              <span className="w-37.5 text-11 text-muted">{axis.note}</span>
            </div>
          ))}
        </div>

        <div className="mt-7.5 flex items-center gap-3">
          <Link href="/student" className="btn h-11 px-5.5 text-13.5">{t.start}</Link>
          <Link href="/student/assess" className="btn btn-ghost h-11 px-4 text-12.5">{t.review}</Link>
          <div className="ms-auto text-12 text-muted leading-1.8 text-end">
            {fill(t.nextTitle, { n: num(firstWeekTasks) })}
            <br />
            {fill(t.nextDue, { date: weekdayDate(firstDueAt) })}
          </div>
        </div>
      </div>
    </Flow>
  )
}
