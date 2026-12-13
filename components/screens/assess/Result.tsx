import Link from 'next/link'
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
              <Link href="/assess/book" className="btn h-[42px] px-[22px] text-[13px]">{t.result.bookCta}</Link>
              <button className="btn btn-ghost h-[42px] px-[18px] text-[12.5px]" type="button">{t.result.reportCta}</button>
            </>
          ) : (
            <>
              <Link href="/assess" className="btn h-[42px] px-[22px] text-[13px]">{t.result.altPrimary}</Link>
              <Link href="/assess/book" className="btn btn-ghost h-[42px] px-[18px] text-[12.5px]">{t.result.altSecondary}</Link>
            </>
          )}
        </>
      }
    >
      <section className="card p-6 flex items-center gap-6">
        <div className="relative w-[168px] h-[168px] shrink-0 flex items-center justify-center">
          <svg width="168" height="168" viewBox="0 0 168 168" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="84" cy="84" r={RADIUS} fill="none" stroke="rgb(var(--c-chip))" strokeWidth="12" />
            <circle cx="84" cy="84" r={RADIUS} fill="none" stroke={stroke} strokeWidth="12" strokeLinecap="round"
              strokeDasharray={`${CIRCUMFERENCE * ratio} ${CIRCUMFERENCE}`} />
          </svg>
          <div className="text-center">
            <b className="block text-[38px] font-bold tracking-[-2px] leading-none"><bdi>{num(view.score)}</bdi></b>
            <span className="block text-[11px] text-muted mt-[6px]">{fill(t.result.outOf, { total: num(view.outOf) })}</span>
          </div>
        </div>
        <div>
          <h1 className="text-[22px] font-bold tracking-[-.3px] leading-[1.45]">{above ? t.result.aboveTitle : t.result.belowTitle}</h1>
          <p className="text-[12.5px] text-muted leading-[1.95] mt-2 max-w-[560px]">{above ? t.result.aboveBody : t.result.belowBody}</p>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_.7fr] items-start">
        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-[11.5px] font-bold text-faint">{t.result.gapsLabel}</span>
            <span className="text-[11px] text-faint">{t.result.gapsMeta}</span>
          </div>
          <div className="mt-3 flex flex-col gap-4">
            {view.gaps.map((gap, index) => (
              <div key={gap.id} className="flex gap-3">
                <span className="w-[21px] h-[21px] rounded-[7px] bg-amber-wash text-amber text-[11px] font-bold flex items-center justify-center shrink-0 mt-[1px]">
                  {num(index + 1)}
                </span>
                <div className="min-w-0">
                  <b className="block text-[13px] font-bold leading-[1.5]">{gap.title}</b>
                  <p className="text-[11.5px] text-muted leading-[1.85] mt-1">{gap.body}</p>
                  <div className="mt-2 bg-chip border-s-2 border-teal rounded-[8px] px-3 py-2">
                    <p className="text-[11.5px] leading-[1.9]">{gap.quote}</p>
                    <span className="block text-[10.5px] text-faint mt-1">{gap.source}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <span className="text-[11.5px] font-bold text-faint">{above ? t.result.nextLabel : t.result.altLabel}</span>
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
    <div className="flex gap-[10px]">
      <span className="w-[19px] h-[19px] rounded-[6px] bg-teal-wash text-teal-deep text-[10px] font-bold flex items-center justify-center shrink-0 mt-[2px]">
        {initial}
      </span>
      <div>
        <b className="block text-[12.5px] font-semibold leading-[1.5]">{title}</b>
        <p className="text-[11.5px] text-muted leading-[1.85] mt-[3px]">{body}</p>
      </div>
    </div>
  )
}
