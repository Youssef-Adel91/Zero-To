import { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'
import RolePicker from './RolePicker'

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <svg aria-hidden viewBox="0 0 600 600" className="arcs pointer-events-none absolute -top-[220px] -start-[180px] w-[620px] h-[620px] text-teal opacity-[.14]">
        <circle cx="300" cy="300" r="150" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="300" cy="300" r="220" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="300" cy="300" r="290" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <div className="mx-auto max-w-[1180px] px-5 pt-12 pb-14 lg:pt-20 lg:pb-24 grid gap-12 lg:grid-cols-[1.02fr_.98fr] lg:items-center">
        <div className="relative">
          <span className="inline-flex items-center gap-2 bg-lime text-lime-ink text-[11.5px] font-bold rounded-full px-3 py-[4px]">
            <Mark size={13} />
            {t.hero.kicker}
          </span>
          <h1 className="font-display font-bold tracking-[-1.6px] mt-6 text-[42px] leading-[1.08] sm:text-[56px] lg:text-[68px] lg:leading-[1.04] [text-wrap:balance]">
            {t.hero.title1}
            <span className="block text-teal-deep">{t.hero.title2}</span>
          </h1>
          <p className="text-[14px] leading-[1.9] text-muted mt-6 max-w-[42ch] lg:text-[16px]">{t.hero.lead}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
            <RolePicker variant="hero" />
            <span className="block w-full text-center text-[11.5px] text-faint leading-[1.7] sm:w-auto sm:whitespace-nowrap sm:text-start">{t.hero.note}</span>
          </div>
        </div>

        <div className="relative">
          <div aria-hidden className="absolute inset-x-4 top-6 bottom-2 rounded-[26px] bg-teal-wash -rotate-[2deg]" />
          <figure className="relative rotate-[-1.2deg] rounded-[16px] border-[7px] border-ink bg-ink overflow-hidden shadow-[0_36px_70px_-34px_rgba(10,38,36,.6)]">
            <img src="/landing/student.jpg" alt={t.hero.art} width={1240} height={775} className="block w-full" fetchPriority="high" />
          </figure>
          <figure className="hidden lg:block absolute -bottom-12 -start-2 w-[42%] rotate-[2.5deg] rounded-[12px] border-[5px] border-ink overflow-hidden shadow-card">
            <img src="/landing/tasks.jpg" alt="" width={1240} height={775} className="block w-full" loading="lazy" />
          </figure>
        </div>
      </div>
    </section>
  )
}
