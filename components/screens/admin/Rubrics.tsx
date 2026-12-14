import Link from 'next/link'
import { CriterionForm, MaterialForm, ReferenceForm } from '@/components/screens/admin/RubricForms'
import { dayMonthClock, fill, num } from '@/lib/format'
import { rubrics as r } from '@/lib/i18n'
import type { AdminMaterialView, AdminRubricsView, GradingRunsView } from '@/lib/types'

interface Props {
  view: AdminRubricsView
  trackId: string
  material: AdminMaterialView
  runs: GradingRunsView
}

/** The admin's view of what the grader reads: criteria, material, reference answers, and the log of every run. */
export default function Rubrics({ view, trackId, material, runs }: Props) {
  const track = view.tracks.find((item) => item.id === trackId) ?? view.tracks[0]
  return (
    <>
      <div className="phead">
        <h1>{r.title}</h1>
        <p>{r.sub}</p>
      </div>
      <div className="max-w-1040 flex flex-col gap-4">

      {view.tracks.length > 1 ? (
        <nav aria-label={r.track} className="flex flex-wrap gap-2">
          {view.tracks.map((item) => (
            <Link key={item.id} href={`/admin/rubrics?track=${item.id}`} aria-current={item.id === track.id ? 'page' : undefined}
              className={`btn h-9 px-3.5 text-12 ${item.id === track.id ? '' : 'btn-ghost'}`}>{item.name}</Link>
          ))}
        </nav>
      ) : null}

      <section className="card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-14 font-bold">{r.criteria} · {track.name}</h2>
          <span className="text-11.5 text-muted">{fill(r.weightTotal, { total: num(track.weightTotal, 1) })}</span>
        </div>
        <div className="mt-1">
          {track.criteria.map((criterion) => <CriterionForm key={criterion.id} trackId={track.id} criterion={criterion} />)}
        </div>
        <h3 className="text-13 font-bold mt-4">{r.add}</h3>
        <CriterionForm key={`new-${track.criteria.length}`} trackId={track.id} />
      </section>

      <section className="card p-5">
        <h2 className="text-14 font-bold">{r.material}</h2>
        <p className="text-11.5 text-muted leading-1.8 mt-1">{r.materialHint}</p>
        {material.material.map((passage) => <MaterialForm key={passage.id} trackId={track.id} passage={passage} />)}
        <h3 className="text-13 font-bold mt-4">{r.addPassage}</h3>
        <MaterialForm key={`new-${material.material.length}`} trackId={track.id} />
      </section>

      <section className="card p-5">
        <h2 className="text-14 font-bold">{r.references}</h2>
        <p className="text-11.5 text-muted leading-1.8 mt-1">{r.referencesHint}</p>
        {material.references.map((row) => (
          <ReferenceForm key={`${row.week}-${row.taskPosition}`} trackId={track.id} row={row} />
        ))}
      </section>

      <section className="card p-5">
        <h2 className="text-14 font-bold">{r.log}</h2>
        <p className="text-11.5 text-muted leading-1.8 mt-1">{r.logHint}</p>
        <p className="text-12 mt-2">
          {fill(r.logTotals, { runs: runs.totals.runs, failed: runs.totals.failed, cost: num(runs.totals.costUsd, 2) })}
        </p>
        {runs.totals.draftsSent ? (
          <p className="text-12 mt-1">
            {fill(r.logSent, {
              sent: runs.totals.draftsSent,
              unchanged: runs.totals.sentUnchanged,
              rate: `${num((runs.totals.sentUnchanged / runs.totals.draftsSent) * 100, 0)}%`,
            })}
          </p>
        ) : null}
        {runs.runs.length ? (
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-12">
              <thead>
                <tr className="text-muted text-start">
                  {[r.cols.when, r.cols.task, r.cols.status, r.cols.model, r.cols.latency, r.cols.tokens, r.cols.cost, r.cols.score].map((col) => (
                    <th key={col} className="py-2 pe-3 font-medium text-start whitespace-nowrap">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {runs.runs.map((run) => (
                  <tr key={run.id} className="border-t border-linesoft">
                    <td className="py-2 pe-3 whitespace-nowrap"><bdi>{dayMonthClock(run.createdAt)}</bdi></td>
                    <td className="py-2 pe-3">{run.taskTitle}<span className="block text-11 text-muted">{run.studentName}</span></td>
                    <td className={`py-2 pe-3 ${run.status === 'ok' ? '' : 'text-amber'}`} title={run.error ?? undefined}>{r.statuses[run.status]}</td>
                    <td className="py-2 pe-3" dir="ltr">{run.model ?? '—'}<span className="block text-11 text-muted">{run.promptVersion}</span></td>
                    <td className="py-2 pe-3" dir="ltr">{run.latencyMs == null ? '—' : `${num(run.latencyMs / 1000, 1)}s`}</td>
                    <td className="py-2 pe-3" dir="ltr">{run.inputTokens == null ? '—' : `${num(run.inputTokens)} / ${num(run.outputTokens ?? 0)}`}</td>
                    <td className="py-2 pe-3" dir="ltr">{run.costUsd == null ? '—' : `$${num(run.costUsd, 4)}`}</td>
                    <td className="py-2 pe-3">{run.score10 == null ? '—' : num(run.score10, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-12 text-muted mt-3">{r.logEmpty}</p>}
      </section>
      </div>
    </>
  )
}
