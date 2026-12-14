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
      <div className="flex items-baseline gap-2.5 px-5 pt-4 pb-3 bg-paper rounded-t-card">
        <b className="text-13.5 font-bold">{group.taskTitle}</b>
        <span className="text-11.5 text-muted">
          {fill(t.groupMeta, { n: num(group.rows.length), date: group.dueAt ? dayMonth(group.dueAt) : '' })}
        </span>
      </div>
      {group.rows.map((row) => (
        <details key={row.id} open className="border-b border-linesoft last:border-b-0">
        <summary className={"flex items-center gap-3.5 px-5 py-3.5 list-none [&::-webkit-details-marker]:hidden" + (row.note ? " cursor-pointer" : "")}>
          <span className="w-23 shrink-0 text-12 text-muted">{fill(t.row, { n: num(row.version) })}</span>
          <span className="flex-1 text-12.5 text-ink">{row.summary}</span>
          <span className="w-23 shrink-0 text-11.5 text-muted text-start"><bdi>{row.at ? dayMonth(row.at) : ''}</bdi></span>
          <StatusChip kind={CHIP[row.state]} label={t.state[row.state]} />
          <span className="w-8 shrink-0 text-12.5 font-bold text-end"><bdi>{row.score === null ? '' : score(row.score)}</bdi></span>
          <span className={`w-21.5 shrink-0 text-11.5 text-end ${row.note ? 'font-semibold text-teal-deep' : 'text-faint'}`}>
            {row.note ? t.notes : '—'}
          </span>
        </summary>
        {row.note ? <p className="px-5 pb-3.5 text-12.5 text-ink leading-1.95 whitespace-pre-line">{row.note}</p> : null}
        </details>
      ))}
    </div>
  )
}
