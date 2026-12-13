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
          <div className="text-[11.5px] text-faint">{fill(t.analysis.foot, { questions: num(view.questionsCount) })}</div>
          <span className="ms-auto" />
          {view.reading ? (
            <span className="text-[11.5px] text-muted">{t.analysis.wait}</span>
          ) : (
            <Link href="/assess/questions" className="btn h-[42px] px-[22px] text-[13px]">{t.analysis.cta}</Link>
          )}
        </>
      }
    >
      <RefreshWhile active={view.reading} />
      <div>
        <h1 className="text-[26px] font-bold tracking-[-.4px] leading-[1.35]">{t.analysis.title}</h1>
        <p className="text-[13px] text-muted leading-[1.95] mt-2 max-w-[660px]">{t.analysis.body}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_.75fr]">
        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-[11.5px] font-bold text-faint">{t.analysis.filesLabel}</span>
            <span className="text-[11px] text-faint">
              {fill(t.analysis.filesMeta, { files: num(pages), questions: num(view.questionsCount) })}
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            {view.files.length === 0 ? (
              <p className="text-[12px] text-muted leading-[1.9] border border-dashed border-line rounded-[11px] px-[13px] py-[11px]">{t.analysis.noFiles}</p>
            ) : null}
            {view.files.map((file) => (
              <div key={file.id} className="flex items-start gap-3 border border-line rounded-[11px] px-[13px] py-[11px]">
                <span className="text-[10px] font-bold text-muted bg-chip border border-linesoft rounded-[6px] px-[6px] py-[3px] shrink-0">
                  {file.meta.split(' · ')[0]}
                </span>
                <div className="flex-1 min-w-0">
                  <b className="block text-[12.5px] font-semibold truncate">{file.name}</b>
                  <div className="text-[11px] text-muted mt-[3px]">{file.meta} · {file.reading}</div>
                  <div className="h-[5px] rounded-full bg-chip mt-2 overflow-hidden">
                    <i className="block h-full bg-teal rounded-full" style={{ width: `${file.pct}%` }} />
                  </div>
                </div>
                <span className={'text-[10.5px] font-bold rounded-full px-2 py-[2px] shrink-0 ' +
                  (file.state === 'done' ? 'bg-teal-wash text-teal-deep' : 'bg-amber-wash text-amber')}>
                  {file.state === 'done' ? t.analysis.done : t.analysis.reading}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 text-[11.5px] text-muted flex items-center gap-2">
            <span className="w-[6px] h-[6px] rounded-full bg-teal" />
            {t.analysis.hint}
          </div>
        </section>

        <section className="card p-5">
          <span className="text-[11.5px] font-bold text-faint">{t.analysis.findingsLabel}</span>
          <div className="mt-3 flex flex-col gap-3">
            {view.findings.map((finding, index) => (
              <div key={finding.id} className="flex gap-[10px]">
                <span className="w-[19px] h-[19px] rounded-[6px] bg-teal-wash text-teal-deep text-[10px] font-bold flex items-center justify-center shrink-0 mt-[2px]">
                  {num(index + 1)}
                </span>
                <div>
                  <b className="block text-[12.5px] font-semibold leading-[1.5]">{finding.title}</b>
                  <p className="text-[11.5px] text-muted leading-[1.85] mt-[3px]">{finding.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AssessFrame>
  )
}
