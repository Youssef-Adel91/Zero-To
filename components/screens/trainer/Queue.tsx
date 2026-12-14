import QueueList from './QueueList'
import { fill, num } from '@/lib/format'
import { daysPhrase } from '@/lib/due'
import { queue as t } from '@/lib/i18n'
import type { TrainerQueueView } from '@/lib/types'

export default function Queue({ view, notice }: { view: TrainerQueueView; notice?: string }) {
  const oldest = view.items.reduce((max, item) => Math.max(max, item.lateDays), 0)
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { count: num(view.items.length), oldest: fill(t.waiting.days, { days: daysPhrase(oldest) }) })}</p>
        </div>
      </div>
      <div className="max-w-1040">
        {notice === 'already_graded' ? <p role="status" className="card px-4 py-3 mb-3 text-12.5 text-muted">{t.notice.already_graded}</p> : null}
        <QueueList items={view.items} />
      </div>
    </>
  )
}
