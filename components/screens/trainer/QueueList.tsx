import StatusChip from '@/components/ui/StatusChip'
import { dayMonthClock, fill, initials, num } from '@/lib/format'
import { daysPhrase, hoursPhrase } from '@/lib/due'
import { queue as t } from '@/lib/i18n'
import type { TrainerQueueView } from '@/lib/types'

type Item = TrainerQueueView['items'][number]

function waiting(item: Item): string {
  if (item.lateDays > 0) return fill(t.waiting.days, { days: daysPhrase(item.lateDays) })
  if (item.waitingHours >= 1) return fill(t.waiting.hours, { hours: hoursPhrase(item.waitingHours) })
  return t.waiting.today
}

export default function QueueList({ items }: { items: TrainerQueueView['items'] }) {
  if (!items.length) return <div className="card p-6 text-[12.5px] text-muted">{t.empty}</div>
  return (
    <div className="card overflow-hidden">
      {items.map((item, index) => (
        <div key={item.id} className="flex items-center gap-[14px] px-5 py-[15px] border-b border-linesoft last:border-b-0">
          <div className="w-[34px] h-[34px] flex-none rounded-full bg-teal-wash text-teal-deep flex items-center justify-center text-[11.5px] font-bold">
            {initials(item.studentName)}
          </div>
          <div className="flex-1">
            <b className="text-[13px] font-bold block">{item.studentName}</b>
            <span className="text-[11.5px] text-muted block mt-[3px]">
              {fill(t.item, { task: item.taskTitle, version: num(item.version), summary: item.summary })}
            </span>
          </div>
          <StatusChip kind="due" label={waiting(item)} />
          <span className="w-[110px] flex-none text-[11.5px] text-muted text-left"><bdi>{dayMonthClock(item.submittedAt)}</bdi></span>
          <button className={index === 0 ? 'btn h-[34px] px-4 text-[12.5px]' : 'btn btn-ghost h-[34px] px-4 text-[12.5px]'}>
            {t.grade}
          </button>
        </div>
      ))}
    </div>
  )
}
