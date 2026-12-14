import Link from 'next/link'
import { dayMonth, fill, num, score } from '@/lib/format'
import { initials } from '@/lib/format'
import { dashboard as d } from '@/lib/i18n'
import type { HomeView } from '@/lib/types'

export default function ReviewCard({ review }: { review: NonNullable<HomeView['review']> }) {
  return (
    <div className="card">
      <div className="card-h"><h2>{d.review.title}</h2><span className="more">{dayMonth(review.at)}</span></div>
      <div className="p-4.5">
        <div className="flex gap-2.5 items-center mb-3">
          <div className="w-9 h-9 rounded-full bg-teal-wash text-teal-deep flex items-center justify-center font-bold text-12">{initials(review.coachName)}</div>
          <div>
            <b className="block text-12.5 font-semibold">{review.coachName}</b>
            <span className="block text-11 text-muted">{review.coachRole}</span>
          </div>
          <div className="ms-auto text-center">
            <b className="block text-19 font-bold tracking-neg-0.4 leading-none"><bdi>{score(review.score)}</bdi></b>
            <span className="text-9.5 text-muted">{d.review.scoreOf}</span>
          </div>
        </div>
        <div className="quote">{review.quote.before} <em>{review.quote.mark}</em>{review.quote.after}</div>
        <div className="flex items-center gap-2 mt-3 text-11.5 text-muted">
          {fill(d.review.points, { n: num(review.points) })}
          <Link href="/student/submissions" className="text-teal-deep font-semibold ms-auto">{d.review.link}</Link>
        </div>
      </div>
    </div>
  )
}
