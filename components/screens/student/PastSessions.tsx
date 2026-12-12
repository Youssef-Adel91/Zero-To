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
          <div key={session.id} className="flex items-center gap-3 px-[18px] py-[13px] border-b border-linesoft last:border-b-0">
            <div className="w-[82px] shrink-0 text-[11.5px] text-muted text-left"><bdi>{dayMonth(session.startsAt)}</bdi></div>
            <div className="flex-1">
              <b className="text-[12.5px] font-semibold block">{session.title}</b>
              <span className="text-[11px] text-muted">{fill(t.pastMeta, { coach: session.coach, minutes: num(session.minutes) })}</span>
            </div>
            <span className="w-[70px] shrink-0 text-[11.5px] font-semibold text-teal-deep text-left">{link}</span>
            <span className="w-[26px] shrink-0 text-[12px] font-bold text-left"><bdi>{session.score === null ? '' : score(session.score)}</bdi></span>
          </div>
        )
      })}
    </div>
  )
}
