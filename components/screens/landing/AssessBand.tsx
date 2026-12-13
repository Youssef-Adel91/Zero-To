import Link from 'next/link'
import { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'

/** The free-assessment band on the landing page. Its button is the funnel entry. */
export default function AssessBand() {
  const band = t.band
  return (
    <section className="bg-surface border-y border-line">
      <div className="mx-auto max-w-1180 px-5 py-14 lg:py-20 grid gap-10 lg:grid-cols-fill-380 lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 bg-teal-wash text-teal-deep text-11.5 font-bold rounded-full px-3 py-1.25">
            <Mark size={12} />
            {band.eyebrow}
          </span>
          <h2 className="font-display font-bold tracking-neg-0.8 text-30 leading-1.25 mt-5 lg:text-40">{band.title}</h2>
          <p className="text-13 text-muted leading-1.95 mt-4 max-w-560 lg:text-14.5">{band.lead}</p>

          <div className="mt-5 flex flex-col gap-2.5">
            {band.points.map((point, index) => (
              <div key={point} className="flex gap-2.5 items-start">
                <span className="w-4.5 h-4.5 rounded-full bg-teal-wash text-teal-deep text-10 font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {index + 1}
                </span>
                <span className="text-13 leading-1.85">{point}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/assess" className="btn h-11 px-5.5 text-13.5">{band.cta}</Link>
            <Link href="#how" className="btn btn-ghost h-11 px-5 text-13">{band.secondary}</Link>
            <span className="text-11.5 text-faint">{band.meta}</span>
          </div>
        </div>

        <figure className="rounded-16 border border-line bg-paper p-5 shadow-card">
          <figcaption className="flex items-center gap-2 text-11.5 text-muted mb-4">
            <span className="bg-lime text-lime-ink text-9.5 font-bold rounded-5 px-1.5 py-0.5">{band.preview.badge}</span>
            {band.preview.title}
          </figcaption>
          <div className="flex items-baseline gap-2">
            <b className="text-40 font-bold tracking-neg-2 leading-none [direction:ltr]">{band.preview.score}</b>
            <span className="text-12 text-muted">{band.preview.scoreNote}</span>
          </div>
          <div className="h-1.75 rounded-full bg-chip mt-3 overflow-hidden">
            <i className="block h-full w-78pct bg-teal rounded-full" />
          </div>
          <div className="mt-3 flex flex-col gap-2.5">
            {band.preview.gaps.map((gap, index) => (
              <div key={gap} className="flex gap-2.25 items-start">
                <span className="w-4.5 h-4.5 rounded-6 bg-amber-wash text-amber text-10 font-bold flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <span className="text-12 text-muted leading-1.8">{gap}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-linesoft text-11 text-faint flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-teal" />
            {band.preview.foot}
          </div>
        </figure>
      </div>
    </section>
  )
}
