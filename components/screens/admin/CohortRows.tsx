import StatusChip, { type ChipKind } from '@/components/ui/StatusChip'
import { dayMonth, fill, num } from '@/lib/format'
import { cohorts as t } from '@/lib/i18n'
import type { AdminCohortRow } from '@/lib/types'

const CHIP: Record<AdminCohortRow['status'], ChipKind> = { running: 'open', enrolling: 'draft', finished: 'graded' }

function meta(row: AdminCohortRow): string {
  if (row.status === 'running') return fill(t.meta.running, { date: dayMonth(row.startsOn), week: num(row.week) })
  if (row.status === 'enrolling') return fill(t.meta.enrolling, { date: dayMonth(row.startsOn) })
  return fill(t.meta.finished, { date: dayMonth(row.endsOn) })
}

export default function CohortRows({ rows }: { rows: AdminCohortRow[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-baseline gap-3 px-5 py-3.5 border-b border-linesoft">
        <b className="text-12.5 font-bold">{t.head.title}</b>
        <span className="text-11 text-muted">{t.head.meta}</span>
      </div>
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-4 px-5 py-3.75 border-b border-linesoft last:border-b-0">
          <div className="flex-1">
            <b className="block text-12.5 font-bold">{row.name}</b>
            <span className="block text-11 text-muted mt-0.75">{meta(row)}</span>
          </div>
          <StatusChip kind={CHIP[row.status]} label={t.status[row.status]} />
          <div className="w-21.5 flex-none text-end">
            <b className="block text-12"><bdi>{num(row.seats)} / {num(row.seatsTotal)}</bdi></b>
            <span className="block text-10.5 text-muted">{t.seats}</span>
          </div>
          <div className="w-24 flex-none text-end">
            <b className="block text-12"><bdi>{num(row.collected)}</bdi></b>
            <span className="block text-10.5 text-muted">{t.collected}</span>
          </div>
          <div className="w-27.5 flex-none text-end">
            <b className="block text-12"><bdi>{num(row.needsAttention || row.seatsTotal - row.seats)}</bdi></b>
            <span className="block text-10.5 text-muted">
              {row.needsAttention ? t.attention : fill(t.free, { n: num(row.seatsTotal - row.seats) })}
            </span>
          </div>
          <span className="w-13 flex-none text-11.5 font-semibold text-teal-deep text-end">{t.open}</span>
        </div>
      ))}
    </div>
  )
}
