import SubmissionGroup from './SubmissionGroup'
import { fill, num } from '@/lib/format'
import { submissions as t } from '@/lib/i18n'
import type { SubmissionsView } from '@/lib/types'

export default function Submissions({ view }: { view: SubmissionsView }) {
  const filters: { key: keyof SubmissionsView['counts']; label: string; on: boolean }[] = [
    { key: 'all', label: t.filters.all, on: true },
    { key: 'reviewing', label: t.filters.reviewing, on: false },
    { key: 'returned', label: t.filters.returned, on: false },
    { key: 'graded', label: t.filters.graded, on: false },
  ]
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { all: num(view.counts.all), tasks: num(view.groups.length) })}</p>
        </div>
      </div>
      <div className="max-w-1040">
        <div className="flex gap-2 mb-3.5">
          {filters.map((filter) => (
            <div key={filter.key}
              className={'h-8 rounded-full px-3.75 text-12 border flex items-center gap-1.75 ' +
                (filter.on ? 'bg-ink text-paper border-ink' : 'bg-surface text-ink border-line')}>
              {filter.label}
              <b className={'text-11.5 font-bold ' + (filter.on ? 'opacity-70' : 'opacity-55')}>{num(view.counts[filter.key])}</b>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3.5">
          {view.groups.map((group) => <SubmissionGroup key={group.taskId} group={group} />)}
        </div>
      </div>
    </>
  )
}
