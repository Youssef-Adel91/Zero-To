import Link from 'next/link'
import { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'
import RolePicker from './RolePicker'

/**
 * The promise as one composition: an idea on paper at the bottom, the company at the
 * top in the brand's ring and dot, and the weekly loop as the line between them. Drawn
 * with tokens only, mirrored for left-to-right builds. No product screenshot.
 */
function PromisePath() {
  const path = t.hero.path
  return (
    <figure aria-label={path.label} className="relative flex flex-col gap-4 rounded-26 border border-line bg-surface p-6 shadow-card sm:p-8">
      {/* The company: top, end side. */}
      <div className="flex items-center gap-4 self-end">
        <div className="text-end">
          <p className="font-display text-h2 font-bold text-teal-deep lg:text-h2-lg">{path.end}</p>
          <p className="mt-1 text-cap text-muted">{path.endNote}</p>
        </div>
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-8 border-teal" aria-hidden>
          <span className="h-6 w-6 rounded-full bg-lime" />
        </span>
      </div>

      {/* The weekly loop: a line from the paper (bottom, start) to the ring (top, end). */}
      <div className="relative h-32 px-9 sm:h-40">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full ltr:-scale-x-100">
          <path d="M100 100 C 70 100, 62 60, 50 50 S 30 0, 0 0" fill="none" className="stroke-teal" strokeWidth="3"
            strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d="M100 100 C 70 100, 62 60, 50 50 S 30 0, 0 0" fill="none" className="stroke-lime" strokeWidth="9"
            strokeLinecap="round" strokeDasharray="0 40" vectorEffect="non-scaling-stroke" />
        </svg>
        <p className="absolute inset-x-0 top-1/2 mx-auto w-fit max-w-full -translate-y-1/2 rounded-full border border-line bg-paper px-4 py-1.5 text-center text-cap font-semibold text-ink">
          {path.mid}
        </p>
      </div>

      {/* The idea: bottom, start side. */}
      <div className="flex items-center gap-4 self-start">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-16 border-2 border-dashed border-faint text-faint" aria-hidden>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3.5h8.5L18 7v13.5H6z" />
            <path d="M14 3.5V7.5h4M9 11.5h6M9 15h4" />
          </svg>
        </span>
        <div>
          <p className="font-display text-h3 font-bold">{path.start}</p>
          <p className="mt-1 text-cap text-muted">{path.startNote}</p>
        </div>
      </div>
    </figure>
  )
}

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="mx-auto grid max-w-1180 gap-block px-5 py-section-sm lg:grid-cols-2 lg:items-center lg:gap-section lg:py-section">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1 text-cap font-bold text-lime-ink">
            <Mark size={14} />
            {t.hero.kicker}
          </span>
          <h1 className="mt-6 font-display text-h1 font-bold text-balance lg:text-h1-lg">
            {t.hero.title1}
            <span className="block text-teal-deep">{t.hero.title2}</span>
          </h1>
          <p className="mt-6 max-w-42ch text-lead text-muted">{t.hero.lead}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/assess" className="ui-btn ui-btn-primary ui-btn-lg">{t.hero.cta}</Link>
            <RolePicker label={t.hero.secondary} className="ui-btn ui-btn-secondary ui-btn-lg" openOnHash />
          </div>
          <p className="mt-4 text-cap text-muted">{t.hero.note}</p>
        </div>

        <PromisePath />
      </div>
    </section>
  )
}
