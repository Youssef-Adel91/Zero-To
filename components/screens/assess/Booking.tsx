'use client'

import Link from 'next/link'
import { useState } from 'react'
import { bookAssessmentAction } from '@/app/actions'
import { fill } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'
import type { AssessBookingView } from '@/lib/types'
import AssessFrame from './Frame'
import Submit from './Submit'

export default function AssessBooking({ view }: { view: AssessBookingView }) {
  const initial = view.slots.find((slot) => slot.state === 'selected')?.id ?? ''
  const [picked, setPicked] = useState(initial)
  const [error, setError] = useState('')
  const slot = view.slots.find((item) => item.id === picked)

  if (view.booked) {
    return (
      <AssessFrame
        step={4}
        name={t.step.book}
        footer={
          <>
            <span className="ms-auto" />
            <Link href="/assess/result" className="btn btn-ghost h-[42px] px-[18px] text-[12.5px]">{t.book.bookedBack}</Link>
          </>
        }
      >
        <section className="card p-7 max-w-[620px]">
          <span className="inline-flex items-center gap-2 bg-teal-wash text-teal-deep text-[11.5px] font-bold rounded-full px-3 py-[5px]">
            {t.book.bookedTitle}
          </span>
          <h1 className="text-[22px] font-bold tracking-[-.3px] mt-4">{view.booked.day} · {view.booked.time}</h1>
          <p className="text-[12.5px] text-muted leading-[1.95] mt-2">{view.booked.place}</p>
          <p className="text-[12.5px] text-muted leading-[1.95] mt-3">{t.book.bookedBody}</p>
        </section>
      </AssessFrame>
    )
  }

  return (
    <AssessFrame
      step={4}
      name={t.step.book}
      footer={
        <>
          {error ? <div className="text-[11.5px] text-amber">{error}</div> : null}
          <span className="ms-auto" />
          <Submit label={t.book.confirm} form="assess-book" />
        </>
      }
    >
      <div>
        <h1 className="text-[26px] font-bold tracking-[-.4px] leading-[1.35]">{t.book.title}</h1>
        <p className="text-[13px] text-muted leading-[1.95] mt-2 max-w-[620px]">{t.book.body}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_.7fr]">
        <form id="assess-book" action={bookAssessmentAction} className="card p-5"
          onSubmit={(event) => {
            if (!picked) {
              event.preventDefault()
              setError(t.book.pick)
            }
          }}>
          <input type="hidden" name="slotId" value={picked} />
          <div className="flex items-baseline gap-2">
            <span className="text-[11.5px] font-bold text-faint">{t.book.dayLabel}</span>
            <span className="text-[11px] text-faint">{fill(t.book.dayMeta, { month: view.monthLabel, zone: view.timezone })}</span>
          </div>
          <div className="grid grid-cols-5 gap-2 mt-3">
            {view.days.map((day) => (
              <div key={day.id}
                className={'border rounded-[11px] py-[10px] text-center ' +
                  (day.selected ? 'border-teal bg-teal-wash' : 'border-line bg-surface')}>
                <span className="block text-[10.5px] text-muted">{day.label}</span>
                <b className="block text-[15px] font-bold mt-[2px]"><bdi>{day.day}</bdi></b>
              </div>
            ))}
          </div>

          <div className="text-[11.5px] font-bold text-faint mt-5">{t.book.timeLabel}</div>
          <div className="grid grid-cols-4 gap-2 mt-[10px]">
            {view.slots.map((item) => {
              const taken = item.state === 'taken'
              const on = item.id === picked
              return (
                <button key={item.id} type="button" disabled={taken}
                  onClick={() => {
                    setPicked(item.id)
                    if (error) setError('')
                  }}
                  className={'border rounded-[9px] py-[9px] text-[12px] ' +
                    (taken ? 'border-line bg-chip text-faint line-through cursor-not-allowed'
                      : on ? 'border-teal bg-teal text-white font-semibold'
                        : 'border-line bg-surface')}>
                  <bdi>{item.time}</bdi>
                </button>
              )
            })}
          </div>

          <div className="mt-4 text-[11.5px] text-muted flex items-center gap-2">
            <span className="w-[6px] h-[6px] rounded-full bg-teal" />
            {t.book.hint}
          </div>
        </form>

        <section className="card p-5">
          <span className="text-[11.5px] font-bold text-faint">{t.book.summaryLabel}</span>
          <div className="mt-3 flex flex-col">
            <SumRow label={t.book.rows.day} value={view.summary.day} />
            <SumRow label={t.book.rows.time} value={slot ? slot.time : view.summary.time} />
            <SumRow label={t.book.rows.place} value={view.summary.place} />
            <SumRow label={t.book.rows.price} value={view.summary.price} />
          </div>
          <div className="mt-4 text-[11.5px] text-muted flex items-center gap-2">
            <span className="w-[6px] h-[6px] rounded-full bg-teal" />
            {view.summary.note}
          </div>
        </section>
      </div>
    </AssessFrame>
  )
}

function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-[9px] border-b border-linesoft last:border-b-0 text-[12px]">
      <span className="text-muted">{label}</span>
      <b className="font-semibold">{value}</b>
    </div>
  )
}
