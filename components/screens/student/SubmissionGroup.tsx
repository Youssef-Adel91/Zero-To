import { dayMonth, fill, num, score } from '@/lib/format'
import StatusChip, { type ChipKind } from '@/components/ui/StatusChip'
import { submissions as t } from '@/lib/i18n'
import type { SubmissionRowView, SubmissionsView } from '@/lib/types'

const CHIP: Record<SubmissionRowView['state'], ChipKind> = {
  draft: 'draft',
  reviewing: 'reviewing',
  returned: 'back',
  graded: 'graded',
}

export default function SubmissionGroup({ group }: { group: SubmissionsView['groups'][number] }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-baseline gap-[10px] px-5 pt-4 pb-3 bg-paper rounded-t-card">
        <b className="text-[13.5px] font-bold">{group.taskTitle}</b>
        <span className="text-[11.5px] text-muted">
          {fill(t.groupMeta, { n: num(group.rows.length), date: group.dueAt ? dayMonth(group.dueAt) : '' })}
        </span>
      </div>
      {group.rows.map((row) => (
        <div key={row.id} className="flex items-center gap-[14px] px-5 py-[14px] border-b border-linesoft last:border-b-0">
          <span className="w-[92px] shrink-0 text-[12px] text-muted">{fill(t.row, { n: num(row.version) })}</span>
          <span className="flex-1 text-[12.5px] text-ink">{row.summary}</span>
          <span className="w-[92px] shrink-0 text-[11.5px] text-muted text-right"><bdi>{row.at ? dayMonth(row.at) : ''}</bdi></span>
          <StatusChip kind={CHIP[row.state]} label={t.state[row.state]} />
          <span className="w-8 shrink-0 text-[12.5px] font-bold text-left"><bdi>{row.score === null ? '' : score(row.score)}</bdi></span>
          <span className={`w-[86px] shrink-0 text-[11.5px] text-left ${row.hasNotes ? 'font-semibold text-teal-deep' : 'text-faint'}`}>
            {row.hasNotes ? t.notes : '—'}
          </span>
        </div>
      ))}
    </div>
  )
}
