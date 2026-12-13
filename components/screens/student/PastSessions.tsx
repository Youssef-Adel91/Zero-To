import { dayMonth, fill, num, score } from '@/lib/format'
import { sessions as t } from '@/lib/i18n'
import type { SessionsView } from '@/lib/types'

export default function PastSessions({ sessions }: { sessions: SessionsView['past'] }) {
  return (
    <div className="card">
      <div className="card-h"><h2>{t.pastTitle}</h2></div>
      {sessions.map((session) => {
        const link = session.hasNotes ? t.link.notes : session.hasRecording ? t.link.recording : t.link.none
        return (
          <div key={session.id} className="flex items-center gap-3 px-4.5 py-3.25 border-b border-linesoft last:border-b-0">
            <div className="w-20.5 shrink-0 text-11.5 text-muted text-end"><bdi>{dayMonth(session.startsAt)}</bdi></div>
            <div className="flex-1">
              <b className="text-12.5 font-semibold block">{session.title}</b>
              <span className="text-11 text-muted">{fill(t.pastMeta, { coach: session.coach, minutes: num(session.minutes) })}</span>
            </div>
            <span className="w-17.5 shrink-0 text-11.5 font-semibold text-teal-deep text-end">{link}</span>
            <span className="w-6.5 shrink-0 text-12 font-bold text-end"><bdi>{session.score === null ? '' : score(session.score)}</bdi></span>
          </div>
        )
      })}
    </div>
  )
}
