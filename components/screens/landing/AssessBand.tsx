import Link from 'next/link'
import { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'

/** The free-assessment band on the landing page. Its button is the funnel entry. */
export default function AssessBand() {
  const band = t.band
  return (
    <section id="assess" className="scroll-mt-20 border-b border-line bg-surface">
      <div className="mx-auto grid max-w-1180 gap-block px-5 py-section-sm lg:grid-cols-fill-380 lg:items-center lg:gap-section lg:py-section">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-teal-wash px-3 py-1 text-cap font-bold text-teal-deep">
            <Mark size={14} />
            {band.eyebrow}
          </span>
          <h2 className="mt-5 font-display text-h2 font-bold lg:text-h2-lg">{band.title}</h2>
          <p className="mt-4 max-w-60ch text-lead text-muted">{band.lead}</p>

          <ol className="mt-6 flex flex-col gap-3">
            {band.points.map((point, index) => (
              <li key={point} className="flex items-start gap-3">
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-wash text-cap font-bold text-teal-deep">
                  {index + 1}
                </span>
                <span className="text-body">{point}</span>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link href="/assess" className="ui-btn ui-btn-primary ui-btn-lg">{band.cta}</Link>
            <Link href="#how" className="ui-btn ui-btn-secondary ui-btn-lg">{band.secondary}</Link>
          </div>
          <p className="mt-4 text-cap text-muted">{band.meta}</p>
        </div>

        <figure className="rounded-18 border border-line bg-paper p-6 shadow-card">
          <figcaption className="mb-4 flex items-center gap-2 text-cap text-muted">
            <span className="rounded-6 bg-lime px-2 py-0.5 text-cap font-bold text-lime-ink">{band.preview.badge}</span>
            {band.preview.title}
          </figcaption>
          <div className="flex items-baseline gap-2">
            <bdi dir="ltr" className="font-display text-h1 font-bold leading-none">{band.preview.score}</bdi>
            <span className="text-cap text-muted">{band.preview.scoreNote}</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-chip">
            <i className="block h-full w-78pct rounded-full bg-teal" />
          </div>
          <ol className="mt-4 flex flex-col gap-3">
            {band.preview.gaps.map((gap, index) => (
              <li key={gap} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-6 bg-amber-wash text-cap font-bold text-amber">
                  {index + 1}
                </span>
                <span className="text-cap text-ink">{gap}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex items-center gap-2 border-t border-linesoft pt-3 text-cap text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-teal" />
            {band.preview.foot}
          </div>
        </figure>
      </div>
    </section>
  )
}
