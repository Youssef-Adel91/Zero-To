import Link from 'next/link'
import { dayMonth, fill, num, score } from '@/lib/format'
import { dueText } from '@/lib/due'
import { tasks as t } from '@/lib/i18n'
import type { TaskListItemView, TasksView } from '@/lib/types'

const DOT: Record<string, string> = { open: 'dot-open', back: 'dot-back', reviewing: 'dot-rev' }

function meta(item: TaskListItemView): string {
  if (item.state === 'back' && item.returnedAt) return fill(t.item.returned, { date: dayMonth(item.returnedAt), note: item.note ?? '' })
  if (item.state === 'reviewing' && item.submittedAt) return fill(t.item.submitted, { date: dayMonth(item.submittedAt) })
  const due = item.dueDays === null ? '' : dueText(item.dueDays)
  if (item.hasDraft) return fill(t.item.draft, { due })
  if (!item.started) return fill(t.item.notStarted, { due })
  return due
}

export default function TaskList({ groups, counts, selectedId }: Pick<TasksView, 'groups' | 'counts'> & { selectedId?: string }) {
  const total = counts.open + counts.back + counts.reviewing
  return (
    <div className="card">
      <div className="lhead"><h2>{t.list.head}</h2><span className="n">{num(total)}</span></div>
      {groups.map((group) => (
        <div key={group.key} className="grp">
          <div className={`gh${group.key === 'open' && counts.late > 0 ? ' gh-warn' : ''}`}>{t.groups[group.key]}</div>
          {group.items.map((item) => (
            <Link key={item.id} href={`/student/tasks?task=${item.id}`} scroll={false} className={`li${item.id === selectedId ? ' li-on' : ''}`}>
              <span className={`dot ${DOT[item.state]}`} />
              <div className="flex-1">
                <div className="t1">
                  {item.title}
                  {item.score !== null ? <span className="sc"><bdi>{score(item.score)}</bdi></span> : null}
                </div>
                <div className="t2">{meta(item)}</div>
              </div>
            </Link>
          ))}
        </div>
      ))}
      <div className="lfoot">{fill(t.list.foot, { graded: num(counts.graded) })}</div>
    </div>
  )
}
