import { clock, dayMonth, fill, num } from '@/lib/format'
import { sessions as t } from '@/lib/i18n'
import type { SessionView } from '@/lib/types'

export default function UpcomingSession({ session }: { session: SessionView }) {
  const [day, month] = dayMonth(session.startsAt).split(' ')
  return (
    <div className="card">
      <div className="flex gap-[22px] px-6 py-[22px] items-start">
        <div className="w-[92px] shrink-0 text-center bg-teal-wash rounded-[12px] py-3">
          <b className="block text-[26px] font-bold text-teal-deep leading-none">{day}</b>
          <span className="block text-[10.5px] text-teal-deep mt-[5px]">{month}</span>
        </div>
        <div className="flex-1 max-w-[640px]">
          <h2 className="text-[17px] font-bold tracking-[-.2px]">{session.title}</h2>
          <div className="text-[12px] text-muted mt-[5px]">
            {fill(t.upcoming.who, { coach: session.coach, clock: clock(session.startsAt), minutes: num(session.minutes) })}
          </div>
          <div className="mt-[14px] flex flex-col gap-[7px]">
            {session.agenda.map((line, index) => (
              <div key={index} className="text-[12.5px] text-ink ps-[14px] relative">
                <span className="absolute start-0 top-[9px] w-1 h-1 rounded-full bg-teal" />
                {line}
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-[18px] items-center">
            <button className="btn h-[38px] px-[18px] text-[12.5px]">{t.upcoming.join}</button>
            <button className="btn btn-ghost h-[38px] px-[14px] text-[12.5px]">{t.upcoming.cal}</button>
            {session.prepTask ? <span className="text-[11.5px] text-muted ms-[14px]">{fill(t.upcoming.prep, { task: session.prepTask })}</span> : null}
          </div>
        </div>
      </div>
    </div>
  )
}
