import Link from 'next/link'
import { fill, num } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'
import type { AssessAnalysisView } from '@/lib/types'
import AssessFrame from './Frame'
import RefreshWhile from './RefreshWhile'

export default function AssessAnalysis({ view }: { view: AssessAnalysisView }) {
  const pages = view.files.length
  return (
    <AssessFrame
      step={2}
      name={t.step.analysis}
      footer={
        <>
          <div className="text-11.5 text-faint">{fill(t.analysis.foot, { questions: num(view.questionsCount) })}</div>
          <span className="ms-auto" />
          {view.reading ? (
            <span className="text-11.5 text-muted">{t.analysis.wait}</span>
          ) : (
            <Link href="/assess/questions" className="btn h-10.5 px-5.5 text-13">{t.analysis.cta}</Link>
          )}
        </>
      }
    >
      <RefreshWhile active={view.reading} />
      <div>
        <h1 className="text-26 font-bold tracking-neg-0.4 leading-1.35">{t.analysis.title}</h1>
        <p className="text-13 text-muted leading-1.95 mt-2 max-w-660">{t.analysis.body}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-125-75">
        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-11.5 font-bold text-faint">{t.analysis.filesLabel}</span>
            <span className="text-11 text-faint">
              {fill(t.analysis.filesMeta, { files: num(pages), questions: num(view.questionsCount) })}
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            {view.files.length === 0 ? (
              <p className="text-12 text-muted leading-1.9 border border-dashed border-line rounded-11 px-3.25 py-2.75">{t.analysis.noFiles}</p>
            ) : null}
            {view.files.map((file) => (
              <div key={file.id} className="flex items-start gap-3 border border-line rounded-11 px-3.25 py-2.75">
                <span className="text-10 font-bold text-muted bg-chip border border-linesoft rounded-6 px-1.5 py-0.75 shrink-0">
                  {file.meta.split(' · ')[0]}
                </span>
                <div className="flex-1 min-w-0">
                  <b className="block text-12.5 font-semibold truncate">{file.name}</b>
                  <div className="text-11 text-muted mt-0.75">{file.meta} · {file.reading}</div>
                  <div className="h-1.25 rounded-full bg-chip mt-2 overflow-hidden">
                    <i className="block h-full bg-teal rounded-full" style={{ width: `${file.pct}%` }} />
                  </div>
                </div>
                <span className={'text-10.5 font-bold rounded-full px-2 py-0.5 shrink-0 ' +
                  (file.state === 'done' ? 'bg-teal-wash text-teal-deep' : 'bg-amber-wash text-amber')}>
                  {file.state === 'done' ? t.analysis.done : t.analysis.reading}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 text-11.5 text-muted flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-teal" />
            {t.analysis.hint}
          </div>
        </section>

        <section className="card p-5">
          <span className="text-11.5 font-bold text-faint">{t.analysis.findingsLabel}</span>
          <div className="mt-3 flex flex-col gap-3">
            {view.findings.map((finding, index) => (
              <div key={finding.id} className="flex gap-2.5">
                <span className="w-4.75 h-4.75 rounded-6 bg-teal-wash text-teal-deep text-10 font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {num(index + 1)}
                </span>
                <div>
                  <b className="block text-12.5 font-semibold leading-1.5">{finding.title}</b>
                  <p className="text-11.5 text-muted leading-1.85 mt-0.75">{finding.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AssessFrame>
  )
}
