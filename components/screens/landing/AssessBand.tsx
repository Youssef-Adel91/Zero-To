import Link from 'next/link'
import { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'

/** The free-assessment band on the landing page. Its button is the funnel entry. */
export default function AssessBand() {
  const band = t.band
  return (
    <section className="bg-surface border-y border-line">
      <div className="mx-auto max-w-[1180px] px-5 py-14 lg:py-20 grid gap-10 lg:grid-cols-[1fr_380px] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 bg-teal-wash text-teal-deep text-[11.5px] font-bold rounded-full px-3 py-[5px]">
            <Mark size={12} />
            {band.eyebrow}
          </span>
          <h2 className="font-display font-bold tracking-[-.8px] text-[30px] leading-[1.25] mt-5 lg:text-[40px]">{band.title}</h2>
          <p className="text-[13px] text-muted leading-[1.95] mt-4 max-w-[560px] lg:text-[14.5px]">{band.lead}</p>

          <div className="mt-5 flex flex-col gap-[10px]">
            {band.points.map((point, index) => (
              <div key={point} className="flex gap-[10px] items-start">
                <span className="w-[18px] h-[18px] rounded-full bg-teal-wash text-teal-deep text-[10px] font-bold flex items-center justify-center shrink-0 mt-[2px]">
                  {index + 1}
                </span>
                <span className="text-[13px] leading-[1.85]">{point}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/assess" className="btn h-11 px-[22px] text-[13.5px]">{band.cta}</Link>
            <Link href="#how" className="btn btn-ghost h-11 px-5 text-[13px]">{band.secondary}</Link>
            <span className="text-[11.5px] text-faint">{band.meta}</span>
          </div>
        </div>

        <figure className="rounded-[16px] border border-line bg-paper p-5 shadow-card">
          <figcaption className="flex items-center gap-2 text-[11.5px] text-muted mb-4">
            <span className="bg-lime text-lime-ink text-[9.5px] font-bold rounded-[5px] px-[6px] py-[2px]">{band.preview.badge}</span>
            {band.preview.title}
          </figcaption>
          <div className="flex items-baseline gap-2">
            <b className="text-[40px] font-bold tracking-[-2px] leading-none [direction:ltr]">{band.preview.score}</b>
            <span className="text-[12px] text-muted">{band.preview.scoreNote}</span>
          </div>
          <div className="h-[7px] rounded-full bg-chip mt-3 overflow-hidden">
            <i className="block h-full w-[78%] bg-teal rounded-full" />
          </div>
          <div className="mt-3 flex flex-col gap-[10px]">
            {band.preview.gaps.map((gap, index) => (
              <div key={gap} className="flex gap-[9px] items-start">
                <span className="w-[18px] h-[18px] rounded-[6px] bg-amber-wash text-amber text-[10px] font-bold flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <span className="text-[12px] text-muted leading-[1.8]">{gap}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-linesoft text-[11px] text-faint flex items-center gap-2">
            <span className="w-[6px] h-[6px] rounded-full bg-teal" />
            {band.preview.foot}
          </div>
        </figure>
      </div>
    </section>
  )
}
