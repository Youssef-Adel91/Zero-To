import { clock, dayMonth, fill, num } from '@/lib/format'
import { sessions as t } from '@/lib/i18n'
import type { SessionView } from '@/lib/types'

/** One-event calendar file, built in the page so no server route is needed. */
function icsHref(session: SessionView): string {
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const start = new Date(session.startsAt)
  const end = new Date(start.getTime() + session.minutes * 60_000)
  const text = (value: string) => value.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, ' ')
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zero To//Sessions//AR', 'BEGIN:VEVENT',
    `UID:${session.id}@zero-to`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${text(session.title)}`,
    ...(session.joinUrl ? [`URL:${session.joinUrl}`] : []),
    'END:VEVENT', 'END:VCALENDAR',
  ]
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`
}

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
            {session.joinUrl ? (
              <a href={session.joinUrl} target="_blank" rel="noopener noreferrer" className="btn h-9.5 px-4.5 text-12.5">{t.upcoming.join}</a>
            ) : (
              <button type="button" disabled title={t.upcoming.noLink} className="btn h-9.5 px-4.5 text-12.5 opacity-42">{t.upcoming.join}</button>
            )}
            <a href={icsHref(session)} download="zero-to-session.ics" className="btn btn-ghost h-9.5 px-3.5 text-12.5">{t.upcoming.cal}</a>
            {session.prepTask ? <span className="text-11.5 text-muted ms-3.5">{fill(t.upcoming.prep, { task: session.prepTask })}</span> : null}
          </div>
        </div>
      </div>
    </div>
  )
}
