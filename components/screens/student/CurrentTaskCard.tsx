import Icon from '@/components/icons'
import Link from 'next/link'
import { fill, num, pct, dayMonth } from '@/lib/format'
import { dueText } from '@/lib/due'
import { dashboard as d } from '@/lib/i18n'
import type { HomeView } from '@/lib/types'

type Task = NonNullable<HomeView['currentTask']>

function subsTag(count: number): string {
  if (count === 1) return d.task.subs.one
  if (count === 2) return d.task.subs.two
  return fill(d.task.subs.many, { n: num(count) })
}

function stepNote(step: Task['steps'][number]): string {
  if (step.done && step.completedAt) return fill(d.task.steps.done, { date: dayMonth(step.completedAt) })
  if (step.progress) return fill(d.task.steps.progress, { done: num(step.progress.done), total: num(step.progress.total) })
  return d.task.steps.required
}

export default function CurrentTaskCard({ task }: { task: Task | null }) {
  return (
    <div className="card">
      <div className="card-h"><h2>{d.task.title}</h2><Link href="/student/tasks" className="more">{d.task.more}</Link></div>
      {!task ? (
        <div className="p-4.5 text-12.5 text-muted">{d.task.none}</div>
      ) : (
        <div className="p-4.5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="tag tag-live">{fill(d.task.weekTag, { week: num(task.week) })}</span>
            <span className="tag">{subsTag(task.submissionsCount)}</span>
            {task.gradedByTrainer ? <span className="tag">{d.task.gradedTag}</span> : null}
            {task.dueDays >= 0 ? <span className="due">{dueText(task.dueDays)}</span> : null}
          </div>
          <h3 className="text-18 font-bold tracking-neg-0.3 leading-1.4">{task.title}</h3>
          <p className="text-13 text-muted mt-1.5 leading-1.7 max-w-560">{task.brief}</p>

          <div className="mt-3.5">
            {task.steps.map((step) => (
              <div key={step.id} className={`step${step.done ? ' step-done' : ''}`}>
                <span className={`ck${step.done ? ' ck-done' : ''}`}>{step.done ? <Icon name="check" size={11} /> : null}</span>
                <span>{step.text}</span>
                <span className="n"><bdi>{stepNote(step)}</bdi></span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 mt-4">
            <div className="bar"><i style={{ width: pct(task.progressPct) }} /></div>
            <div className="text-12 font-semibold text-teal-deep"><bdi>{pct(task.progressPct)}</bdi> {d.task.pctLabel}</div>
            <Link href="/student/tasks" className="btn btn-ghost btn-sm">{d.task.upload}</Link>
          </div>
        </div>
      )}
    </div>
  )
}
