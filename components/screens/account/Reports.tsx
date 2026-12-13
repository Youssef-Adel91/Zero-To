import PrintButton from '@/components/ui/PrintButton'
import { dayMonth, fill, num, score } from '@/lib/format'
import { meta, portal } from '@/lib/i18n'
import type { DashboardView, SubmissionsView } from '@/lib/types'

const t = portal.reports

/** The student's own progress on one printable page: overall level, axes and graded work. */
export default function Reports({ home, submissions }: { home: DashboardView; submissions: SubmissionsView }) {
  const graded = submissions.groups.flatMap((group) =>
    group.rows.filter((row) => row.state === 'graded').map((row) => ({ ...row, taskTitle: group.taskTitle })),
  )
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{meta.titles.studentReports}</h1>
          <p>{t.sub}</p>
        </div>
        <PrintButton label={t.print} className="btn btn-ghost ms-auto h-9 px-4 text-12.5" />
      </div>
      <div className="max-w-1040 grid gap-4 lg:grid-cols-2 items-start">
        <section className="card p-5">
          <div className="text-11 font-bold text-faint">{t.scoreTitle}</div>
          <div className="text-32 font-bold mt-2"><bdi>{score(home.score)}</bdi> <span className="text-12 text-muted font-medium">{t.scoreOf}</span></div>
          <div className="text-12 text-muted mt-1">{fill(t.tasks, { done: num(home.tasksDone), total: num(home.tasksTotal) })}</div>
          <div className="text-11 font-bold text-faint mt-5">{t.axesTitle}</div>
          {home.axes.map((axis) => (
            <div key={axis.id} className="flex items-center gap-3 py-2.5 border-b border-linesoft last:border-b-0">
              <span className="w-37.5 text-12.5 font-semibold">{axis.name}</span>
              <div className="flex-1 h-1.25 bg-line rounded-full overflow-hidden">
                <i className="block h-full rounded-full bg-teal" style={{ width: `${axis.score * 10}%` }} />
              </div>
              <span className="w-8 text-end text-12 font-bold"><bdi>{score(axis.score)}</bdi></span>
            </div>
          ))}
        </section>
        <section className="card">
          <div className="card-h"><h2>{t.gradedTitle}</h2></div>
          {graded.length === 0 ? <div className="p-5 text-12.5 text-muted">{t.noGraded}</div> : null}
          {graded.map((row) => (
            <div key={row.id} className="flex items-center gap-3 px-5 py-3 border-b border-linesoft last:border-b-0">
              <div className="flex-1">
                <b className="block text-12.5 font-semibold">{row.taskTitle}</b>
                <span className="block text-11 text-muted mt-0.75">
                  {fill(t.version, { n: num(row.version) })}{row.at ? ` · ${dayMonth(row.at)}` : ''}
                </span>
              </div>
              <b className="text-13"><bdi>{row.score === null ? '—' : score(row.score)}</bdi></b>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}
