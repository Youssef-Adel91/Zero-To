import TaskList from './TaskList'
import TaskDetail from './TaskDetail'
import { fill, num } from '@/lib/format'
import { tasks as t } from '@/lib/i18n'
import type { TasksView } from '@/lib/types'

export default function Tasks({ view }: { view: TasksView }) {
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { open: num(view.counts.open), late: num(view.counts.late), back: num(view.counts.back), reviewing: num(view.counts.reviewing) })}</p>
        </div>
      </div>
      <div className="grid grid-cols-380-fill gap-4 items-start">
        <TaskList groups={view.groups} counts={view.counts} selectedId={view.detail?.id} />
        {view.detail ? <TaskDetail key={view.detail.id} detail={view.detail} /> : null}
      </div>
    </>
  )
}
