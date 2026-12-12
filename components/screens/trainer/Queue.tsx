import QueueList from './QueueList'
import { fill, num } from '@/lib/format'
import { daysPhrase } from '@/lib/due'
import { queue as t } from '@/lib/i18n'
import type { TrainerQueueView } from '@/lib/types'

export default function Queue({ view }: { view: TrainerQueueView }) {
  const oldest = view.items.reduce((max, item) => Math.max(max, item.lateDays), 0)
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { count: num(view.items.length), oldest: fill(t.waiting.days, { days: daysPhrase(oldest) }) })}</p>
        </div>
      </div>
      <div className="max-w-[1040px]">
        <QueueList items={view.items} />
      </div>
    </>
  )
}
