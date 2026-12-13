import Link from 'next/link'
import { assessFlow as t } from '@/lib/i18n'
import type { AssessBookingView } from '@/lib/types'
import AssessFrame from './Frame'

/** Step 5 once the slot is confirmed. */
export default function AssessBooked({ booked }: { booked: NonNullable<AssessBookingView['booked']> }) {
  return (
    <AssessFrame
      step={5}
      name={t.step.book}
      footer={
        <>
          <span className="ms-auto" />
          <Link href="/assess/result" className="btn btn-ghost h-10.5 px-4.5 text-12.5">{t.book.bookedBack}</Link>
        </>
      }
    >
      <section className="card p-7 max-w-620">
        <span className="inline-flex items-center gap-2 bg-teal-wash text-teal-deep text-11.5 font-bold rounded-full px-3 py-1.25">
          {t.book.bookedTitle}
        </span>
        <h1 className="text-22 font-bold tracking-neg-0.3 mt-4">{booked.day} · <bdi>{booked.time}</bdi></h1>
        <p className="text-12.5 text-muted leading-1.95 mt-2">{booked.place}</p>
        <p className="text-12.5 text-muted leading-1.95 mt-3">{t.book.bookedBody}</p>
      </section>
    </AssessFrame>
  )
}
