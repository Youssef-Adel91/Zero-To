import { dayMonth, dayMonthClock, fill, num, score } from '@/lib/format'
import { dueText } from '@/lib/due'
import StatusChip, { type ChipKind } from '@/components/ui/StatusChip'
import { tasks as t } from '@/lib/i18n'
import TaskSubmit from './TaskSubmit'
import type { TaskVersionView, TasksView } from '@/lib/types'

type Detail = NonNullable<TasksView['detail']>

const CHIP: Record<TaskVersionView['state'], ChipKind> = {
  draft: 'draft',
  reviewing: 'reviewing',
  returned: 'back',
  graded: 'graded',
}

function versionMeta(version: TaskVersionView): string {
  if (version.state === 'draft') return fill(t.detail.meta.draft, { at: version.savedAt ? dayMonthClock(version.savedAt) : '', missing: version.missing ?? '' })
  if (version.state === 'reviewing') return fill(t.detail.meta.reviewing, { at: version.submittedAt ? dayMonth(version.submittedAt) : '' })
  if (version.state === 'returned') return fill(t.detail.meta.returned, { at: version.submittedAt ? dayMonth(version.submittedAt) : '', note: version.note ?? '' })
  const at = fill(t.detail.meta.graded, { at: version.savedAt ? dayMonth(version.savedAt) : '' })
  return version.note ? `${at} · «${version.note}»` : at
}

export default function TaskDetail({ detail }: { detail: Detail }) {
  const latest = detail.versions.reduce<TaskVersionView | undefined>((top, version) => (!top || version.version > top.version ? version : top), undefined)
  return (
    <div className="card overflow-hidden">
      <div className="dhead">
        <div className="k">{fill(t.detail.kicker, { week: num(detail.week), axis: detail.axisName })}</div>
        <h2>
          {detail.title}
          <span className="due inline-block ms-2.5 align-raise">{dueText(detail.dueDays)}</span>
        </h2>
      </div>
      <div className="dbrief">{detail.brief}</div>

      <div className="dvers">
        <div className="vt">{t.detail.versionsLabel}</div>
        {detail.versions.map((version) => (
          <div key={version.id} className="vrow">
            <div className="flex-1 min-w-0">
              <div className="r1">
                {fill(t.detail.version, { n: num(version.version) })}
                <StatusChip kind={CHIP[version.state]} label={t.detail.state[version.state]} />
              </div>
              <div className="r2">{versionMeta(version)}</div>
            </div>
            {version.score !== undefined && version.score !== null ? <span className="text-13 font-bold"><bdi>{score(version.score)}</bdi></span> : null}
          </div>
        ))}
      </div>

      <div className="dact block">
        {latest?.state === 'reviewing' ? <p className="text-12.5 text-muted">{t.submit.inReview}</p>
          : latest?.state === 'graded' ? <p className="text-12.5 text-muted">{t.submit.graded}</p>
          : <TaskSubmit taskId={detail.id} />}
      </div>
    </div>
  )
}
