import { clock, dayMonth, fill, num } from '@/lib/format'
import { sessions as t } from '@/lib/i18n'
import type { SessionView } from '@/lib/types'

export default function UpcomingSession({ session }: { session: SessionView }) {
  const [day, month] = dayMonth(session.startsAt).split(' ')
  return (
    <div className="card">
      <div className="flex gap-5.5 px-6 py-5.5 items-start">
        <div className="w-23 shrink-0 text-center bg-teal-wash rounded-12 py-3">
          <b className="block text-26 font-bold text-teal-deep leading-none">{day}</b>
          <span className="block text-10.5 text-teal-deep mt-1.25">{month}</span>
        </div>
        <div className="flex-1 max-w-640">
          <h2 className="text-17 font-bold tracking-neg-0.2">{session.title}</h2>
          <div className="text-12 text-muted mt-1.25">
            {fill(t.upcoming.who, { coach: session.coach, clock: clock(session.startsAt), minutes: num(session.minutes) })}
          </div>
          <div className="mt-3.5 flex flex-col gap-1.75">
            {session.agenda.map((line, index) => (
              <div key={index} className="text-12.5 text-ink ps-3.5 relative">
                <span className="absolute start-0 top-2.25 w-1 h-1 rounded-full bg-teal" />
                {line}
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-4.5 items-center">
            <button className="btn h-9.5 px-4.5 text-12.5">{t.upcoming.join}</button>
            <button className="btn btn-ghost h-9.5 px-3.5 text-12.5">{t.upcoming.cal}</button>
            {session.prepTask ? <span className="text-11.5 text-muted ms-3.5">{fill(t.upcoming.prep, { task: session.prepTask })}</span> : null}
          </div>
        </div>
      </div>
    </div>
  )
}
