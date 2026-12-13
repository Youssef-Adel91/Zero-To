import { fill, num } from '@/lib/format'
import { dashboard as d } from '@/lib/i18n'
import type { HomeView } from '@/lib/types'

export default function TimelineCard({ timeline }: { timeline: HomeView['timeline'] }) {
  const weeks = Array.from({ length: timeline.weeks }, (_, index) => index + 1)
  return (
    <div className="card">
      <div className="card-h"><h2>{fill(d.timeline.title, { weeks: num(timeline.weeks) })}</h2><span className="more">{d.timeline.more}</span></div>
      <div className="px-[18px] pt-[18px] pb-[14px]">
        <div className="flex justify-between text-[11.5px] text-muted mb-3">
          <span>{timeline.axisName}</span>
          <span>{fill(d.timeline.head, { count: num(timeline.axisCount) })}</span>
        </div>
        <div className="flex items-center gap-[6px]">
          {weeks.map((week) => {
            const state = week < timeline.currentWeek ? 'node node-done' : week === timeline.currentWeek ? 'node node-now' : 'node'
            return <div key={week} className={state}><div className="b2" /><span>{num(week)}</span></div>
          })}
        </div>
      </div>
    </div>
  )
}
