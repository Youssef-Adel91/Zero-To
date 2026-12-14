import StatusChip from '@/components/ui/StatusChip'
import Link from 'next/link'
import { dayMonthClock, fill, initials, num } from '@/lib/format'
import { daysPhrase, hoursPhrase } from '@/lib/due'
import { queue as t } from '@/lib/i18n'
import type { TrainerQueueView } from '@/lib/types'

/** How long a submission has waited for review, not how late the student was. */
export function waiting(hours: number): string {
  if (hours >= 48) return fill(t.waiting.days, { days: daysPhrase(Math.floor(hours / 24)) })
  if (hours >= 1) return fill(t.waiting.hours, { hours: hoursPhrase(hours) })
  return t.waiting.today
}

export default function QueueList({ items }: { items: TrainerQueueView['items'] }) {
  if (!items.length) return <div className="card p-6 text-12.5 text-muted">{t.empty}</div>
  return (
    <div className="card overflow-hidden">
      {items.map((item, index) => (
        <div key={item.id} className="flex items-center gap-3.5 px-5 py-3.75 border-b border-linesoft last:border-b-0">
          <div className="w-8.5 h-8.5 flex-none rounded-full bg-teal-wash text-teal-deep flex items-center justify-center text-11.5 font-bold">
            {initials(item.studentName)}
          </div>
          <div className="flex-1">
            <b className="text-13 font-bold block">{item.studentName}</b>
            <span className="text-11.5 text-muted block mt-0.75">
              {fill(t.item, { task: item.taskTitle, version: num(item.version), summary: item.summary })}
            </span>
          </div>
          <StatusChip kind="due" label={waiting(item.waitingHours)} />
          <span className="w-27.5 flex-none text-11.5 text-muted text-end"><bdi>{dayMonthClock(item.submittedAt)}</bdi></span>
          <Link href={`/trainer/grade/${item.submissionId}`} className={index === 0 ? 'btn h-8.5 px-4 text-12.5' : 'btn btn-ghost h-8.5 px-4 text-12.5'}>
            {t.grade}
          </Link>
        </div>
      ))}
    </div>
  )
}
