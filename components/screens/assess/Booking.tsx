'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useFormState } from 'react-dom'
import { bookAssessmentAction } from '@/app/actions'
import { fill } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'
import type { AssessBookingView, AssessBookState } from '@/lib/types'
import AssessBooked from './Booked'
import AssessFrame from './Frame'
import Submit from './Submit'

const INITIAL: AssessBookState = { error: null }

export default function AssessBooking({ view }: { view: AssessBookingView }) {
  const initial = view.slots.find((slot) => slot.state === 'selected')?.id ?? ''
  const [picked, setPicked] = useState(initial)
  const [missing, setMissing] = useState(false)
  const [state, action] = useFormState(bookAssessmentAction, INITIAL)
  const slot = view.slots.find((item) => item.id === picked)
  const error = missing ? t.book.pick : state.error ? t.book.bookError[state.error] : ''

  if (view.booked) return <AssessBooked booked={view.booked} />

  return (
    <AssessFrame
      step={5}
      name={t.step.book}
      footer={
        <>
          {error ? <div role="alert" className="text-11.5 text-amber">{error}</div> : null}
          <span className="ms-auto" />
          <Submit label={t.book.confirm} form="assess-book" />
        </>
      }
    >
      <div>
        <h1 className="text-26 font-bold tracking-neg-0.4 leading-1.35">{t.book.title}</h1>
        <p className="text-13 text-muted leading-1.95 mt-2 max-w-620">{t.book.body}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-130-70">
        <form id="assess-book" action={action} className="card p-5"
          onSubmit={(event) => {
            if (!picked) {
              event.preventDefault()
              setMissing(true)
            }
          }}>
          <input type="hidden" name="slotId" value={picked} />
          <div className="flex items-baseline gap-2">
            <span className="text-11.5 font-bold text-faint">{t.book.dayLabel}</span>
            <span className="text-11 text-faint">{fill(t.book.dayMeta, { month: view.monthLabel, zone: view.timezone })}</span>
          </div>
          <div className="grid grid-cols-5 gap-2 mt-3">
            {view.days.map((day) => (
              <Link key={day.id} href={`/assess/book?day=${day.id}`} scroll={false} aria-current={day.selected ? 'date' : undefined}
                className={'border rounded-11 py-2.5 text-center ' +
                  (day.selected ? 'border-teal bg-teal-wash' : 'border-line bg-surface')}>
                <span className="block text-10.5 text-muted">{day.label}</span>
                <b className="block text-15 font-bold mt-0.5"><bdi>{day.day}</bdi></b>
              </Link>
            ))}
          </div>

          <div className="text-11.5 font-bold text-faint mt-5">{t.book.timeLabel}</div>
          <div className="grid grid-cols-4 gap-2 mt-2.5">
            {view.slots.map((item) => {
              const taken = item.state === 'taken'
              const on = item.id === picked
              return (
                <button key={item.id} type="button" disabled={taken}
                  onClick={() => {
                    setPicked(item.id)
                    setMissing(false)
                  }}
                  className={'border rounded-9 py-2.25 text-12 ' +
                    (taken ? 'border-line bg-chip text-faint line-through cursor-not-allowed'
                      : on ? 'border-teal bg-teal text-white font-semibold'
                        : 'border-line bg-surface')}>
                  <bdi>{item.time}</bdi>
                </button>
              )
            })}
          </div>

          <div className="mt-4 text-11.5 text-muted flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-teal" />
            {t.book.hint}
          </div>
        </form>

        <section className="card p-5">
          <span className="text-11.5 font-bold text-faint">{t.book.summaryLabel}</span>
          <div className="mt-3 flex flex-col">
            <SumRow label={t.book.rows.day} value={view.summary.day} />
            <SumRow label={t.book.rows.time} value={slot ? `${slot.time} · ${view.summary.time}` : view.summary.time} />
            <SumRow label={t.book.rows.place} value={view.summary.place} />
            <SumRow label={t.book.rows.price} value={view.summary.price} />
          </div>
          <div className="mt-4 text-11.5 text-muted flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-teal" />
            {view.summary.note}
          </div>
        </section>
      </div>
    </AssessFrame>
  )
}

function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2.25 border-b border-linesoft last:border-b-0 text-12">
      <span className="text-muted">{label}</span>
      <b className="font-semibold">{value}</b>
    </div>
  )
}
