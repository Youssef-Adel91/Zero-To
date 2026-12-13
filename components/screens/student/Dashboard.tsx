import Icon from '@/components/icons'
import Link from 'next/link'
import Kpi from '@/components/ui/Kpi'
import CurrentTaskCard from './CurrentTaskCard'
import TimelineCard from './TimelineCard'
import ReviewCard from './ReviewCard'
import AxesCard from './AxesCard'
import { fill, num, score, weekdayDate, clock } from '@/lib/format'
import { dashboard as d } from '@/lib/i18n'
import type { HomeView } from '@/lib/types'

export default function Dashboard({ view }: { view: HomeView }) {
  const delta = Math.abs(view.delta)
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>
            {fill(d.hello, { name: view.studentName.split(' ')[0] })}
            <span className="weekchip">{fill(d.week, { week: num(view.week), weeks: num(view.weeks) })}</span>
          </h1>
          <p>
            {fill(view.delta >= 0 ? d.subUp : d.subDown, {
              axis: view.axisName,
              date: view.lastSubmissionAt ? weekdayDate(view.lastSubmissionAt) : '',
              delta: score(delta),
            })}
          </p>
        </div>
        <Link href="/student/tasks" className="btn ms-auto">{d.cta} <Icon name="arrow" size={16} /></Link>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <Kpi
          label={d.score.label}
          value={score(view.score)}
          of={d.score.of}
          foot={<><span className="up">{view.delta >= 0 ? '+' : '−'}{score(delta)}</span> {fill(d.score.foot, { done: num(view.tasksDone), total: num(view.tasksTotal) })}</>}
        />
        <Kpi
          label={d.next.label}
          small
          value={view.nextSession ? fill('{date} · {clock}', { date: weekdayDate(view.nextSession.startsAt), clock: clock(view.nextSession.startsAt) }) : d.next.none}
          foot={view.nextSession ? fill(d.next.foot, { minutes: num(view.nextSession.minutes), coach: view.nextSession.coach, title: view.nextSession.title }) : null}
        />
      </div>

      <div className="grid grid-cols-fill-356 gap-4 items-start">
        <div className="flex flex-col gap-4">
          <CurrentTaskCard task={view.currentTask} />
          <TimelineCard timeline={view.timeline} />
        </div>
        <div className="flex flex-col gap-4">
          {view.review ? <ReviewCard review={view.review} /> : null}
          <AxesCard axes={view.axes} reviewedAt={view.review ? view.review.at : view.lastSubmissionAt} />
        </div>
      </div>
    </>
  )
}
