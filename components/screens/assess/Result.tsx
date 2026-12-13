import Link from 'next/link'
import PrintButton from '@/components/ui/PrintButton'
import { fill, num } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'
import type { AssessResultView } from '@/lib/types'
import AssessFrame from './Frame'

const RADIUS = 70
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function AssessResult({ view }: { view: AssessResultView }) {
  const above = view.band === 'above'
  const ratio = Math.max(0, Math.min(1, view.score / view.outOf))
  const stroke = above ? 'rgb(var(--c-teal))' : 'rgb(var(--c-amber))'

  return (
    <AssessFrame
      step={4}
      name={t.step.result}
      footer={
        <>
          <span className="ms-auto" />
          {above ? (
            <>
              <Link href="/assess/book" className="btn h-10.5 px-5.5 text-13">{t.result.bookCta}</Link>
              <PrintButton label={t.result.reportCta} className="btn btn-ghost h-10.5 px-4.5 text-12.5" />
            </>
          ) : (
            <>
              <Link href="/assess" className="btn h-10.5 px-5.5 text-13">{t.result.altPrimary}</Link>
              <Link href="/assess/book" className="btn btn-ghost h-10.5 px-4.5 text-12.5">{t.result.altSecondary}</Link>
            </>
          )}
        </>
      }
    >
      <section className="card p-6 flex items-center gap-6">
        <div className="relative w-42 h-42 shrink-0 flex items-center justify-center">
          <svg width="168" height="168" viewBox="0 0 168 168" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="84" cy="84" r={RADIUS} fill="none" stroke="rgb(var(--c-chip))" strokeWidth="12" />
            <circle cx="84" cy="84" r={RADIUS} fill="none" stroke={stroke} strokeWidth="12" strokeLinecap="round"
              strokeDasharray={`${CIRCUMFERENCE * ratio} ${CIRCUMFERENCE}`} />
          </svg>
          <div className="text-center">
            <b className="block text-38 font-bold tracking-neg-2 leading-none"><bdi>{num(view.score)}</bdi></b>
            <span className="block text-11 text-muted mt-1.5">{fill(t.result.outOf, { total: num(view.outOf) })}</span>
          </div>
        </div>
        <div>
          <h1 className="text-22 font-bold tracking-neg-0.3 leading-1.45">{above ? t.result.aboveTitle : t.result.belowTitle}</h1>
          <p className="text-12.5 text-muted leading-1.95 mt-2 max-w-560">{above ? t.result.aboveBody : t.result.belowBody}</p>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-130-70 items-start">
        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-11.5 font-bold text-faint">{t.result.gapsLabel}</span>
            <span className="text-11 text-faint">{t.result.gapsMeta}</span>
          </div>
          <div className="mt-3 flex flex-col gap-4">
            {view.gaps.map((gap, index) => (
              <div key={gap.id} className="flex gap-3">
                <span className="w-5.25 h-5.25 rounded-7 bg-amber-wash text-amber text-11 font-bold flex items-center justify-center shrink-0 mt-0.25">
                  {num(index + 1)}
                </span>
                <div className="min-w-0">
                  <b className="block text-13 font-bold leading-1.5">{gap.title}</b>
                  <p className="text-11.5 text-muted leading-1.85 mt-1">{gap.body}</p>
                  <div className="mt-2 bg-chip border-s-2 border-teal rounded-8 px-3 py-2">
                    <p className="text-11.5 leading-1.9">{gap.quote}</p>
                    <span className="block text-10.5 text-faint mt-1">{gap.source}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <span className="text-11.5 font-bold text-faint">{above ? t.result.nextLabel : t.result.altLabel}</span>
          <div className="mt-3 flex flex-col gap-3">
            {above ? (
              <>
                <Row initial={t.result.next.call.mark} title={t.result.next.call.title} body={t.result.next.call.body} />
                <Row initial={t.result.next.plan.mark} title={t.result.next.plan.title} body={t.result.next.plan.body} />
                <Row initial={t.result.next.free.mark} title={t.result.next.free.title} body={t.result.next.free.body} />
              </>
            ) : (
              <>
                <Row initial="←" title={t.result.alt.basics.title} body={t.result.alt.basics.body} />
                <Row initial="↻" title={t.result.alt.again.title} body={t.result.alt.again.body} />
              </>
            )}
          </div>
        </section>
      </div>
    </AssessFrame>
  )
}

function Row({ initial, title, body }: { initial: string; title: string; body: string }) {
  return (
    <div className="flex gap-2.5">
      <span className="w-4.75 h-4.75 rounded-6 bg-teal-wash text-teal-deep text-10 font-bold flex items-center justify-center shrink-0 mt-0.5">
        {initial}
      </span>
      <div>
        <b className="block text-12.5 font-semibold leading-1.5">{title}</b>
        <p className="text-11.5 text-muted leading-1.85 mt-0.75">{body}</p>
      </div>
    </div>
  )
}
