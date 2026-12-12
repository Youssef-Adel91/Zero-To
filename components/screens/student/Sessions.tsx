import UpcomingSession from './UpcomingSession'
import PastSessions from './PastSessions'
import { fill, num } from '@/lib/format'
import { sessions as t } from '@/lib/i18n'
import type { SessionsView } from '@/lib/types'

export default function Sessions({ view }: { view: SessionsView }) {
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(view.upcoming ? t.sub : t.subNone, { past: num(view.past.length) })}</p>
        </div>
      </div>
      <div className="max-w-[1040px] flex flex-col gap-4">
        {view.upcoming ? <UpcomingSession session={view.upcoming} /> : <div className="card p-6 text-[12.5px] text-muted">{t.none}</div>}
        <PastSessions sessions={view.past} />
      </div>
    </>
  )
}
