import Link from 'next/link'
import { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'
import RolePicker from './RolePicker'
import WeekMap from './WeekMap'

function Head({ title, lead, tone = 'dark' }: { title: string; lead: string; tone?: 'dark' | 'light' }) {
  return (
    <div className="max-w-[60ch]">
      <h2 className="font-display font-bold tracking-[-.8px] text-[30px] leading-[1.2] lg:text-[44px]">{title}</h2>
      <p className={`text-[13px] leading-[1.9] mt-3 lg:text-[14.5px] ${tone === 'dark' ? 'text-muted' : 'text-paper/70'}`}>{lead}</p>
    </div>
  )
}

export function Stats() {
  return (
    <section className="bg-ink text-paper">
      <div className="mx-auto max-w-[1180px] px-5 py-12 lg:py-16 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
        {t.stats.map((stat) => (
          <div key={stat.label}>
            <div className="font-display font-bold text-[46px] leading-none text-lime lg:text-[64px]">{stat.value}</div>
            <div className="text-[12px] text-paper/70 mt-3">{stat.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function How() {
  return (
    <section id="how" className="mx-auto max-w-[1180px] px-5 py-16 lg:py-24">
      <Head title={t.how.title} lead={t.how.lead} />
      <div className="grid gap-4 mt-10 md:grid-cols-3">
        {t.how.steps.map((step) => (
          <div key={step.n} className="border-t-2 border-ink pt-5">
            <span className="inline-block bg-lime text-lime-ink font-display font-bold text-[15px] rounded-[8px] px-[10px] py-[3px]">{step.n}</span>
            <h3 className="text-[17px] font-bold mt-4">{step.title}</h3>
            <p className="text-[12.5px] text-muted leading-[1.9] mt-2">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export function MapSection() {
  return (
    <section id="path" className="bg-ink text-paper">
      <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-24">
        <Head title={t.map.title} lead={t.map.lead} tone="light" />
        <WeekMap />
      </div>
    </section>
  )
}

export function Who() {
  return (
    <section className="mx-auto max-w-[1180px] px-5 py-16 lg:py-24">
      <Head title={t.who.title} lead={t.who.lead} />
      <ul className="grid gap-6 mt-10 md:grid-cols-3">
        {t.who.points.map((point, index) => (
          <li key={point} className="flex gap-3">
            <span className="font-display font-bold text-[15px] text-teal-deep pt-[2px]">{String(index + 1).padStart(2, '0')}</span>
            <span className="text-[13px] leading-[1.9] text-ink/85">{point}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function RolesSection() {
  return (
    <section className="bg-surface border-y border-line">
      <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-24">
        <Head title={t.rolesSection.title} lead={t.rolesSection.lead} />
        <div className="grid gap-4 mt-10 md:grid-cols-3">
          {(['student', 'trainer', 'admin'] as const).map((role) => (
            <Link key={role} href={`/${role}`} className="group border border-line rounded-card bg-paper p-5 hover:border-teal">
              <span className="inline-block w-[26px] h-[3px] bg-lime rounded-full" />
              <h3 className="text-[15px] font-bold mt-4">{t.roles[role].title}</h3>
              <p className="text-[12.5px] text-muted leading-[1.9] mt-2">{t.roles[role].body}</p>
              <span className="inline-block text-[11.5px] font-semibold text-teal-deep mt-4">{t.rolesSection.see} ←</span>
            </Link>
          ))}
        </div>
        <figure className="mt-10 rounded-[16px] border-[7px] border-ink overflow-hidden shadow-card">
          <img src="/landing/admin.jpg" alt="" width={1240} height={775} className="block w-full" loading="lazy" />
        </figure>
      </div>
    </section>
  )
}

export function Faq() {
  return (
    <section className="mx-auto max-w-[1180px] px-5 py-16 lg:py-24 grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
      <Head title={t.faq.title} lead={t.faq.lead} />
      <div className="flex flex-col gap-2">
        {t.faq.items.map((item) => (
          <details key={item.q} className="group border-b border-line pb-3">
            <summary className="cursor-pointer list-none flex items-center gap-3 text-[13.5px] font-semibold py-2">
              {item.q}
              <span className="ms-auto text-teal-deep text-[17px] leading-none group-open:hidden">+</span>
              <span className="ms-auto text-teal-deep text-[17px] leading-none hidden group-open:inline">−</span>
            </summary>
            <p className="text-[12.5px] text-muted leading-[1.9]">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-[1180px] px-5 py-14 lg:py-20">
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <div className="flex items-center gap-3">
              <Mark size={34} />
              <span className="font-display font-bold text-[34px] leading-none [direction:ltr] lg:text-[44px]">Zero To</span>
            </div>
            <p className="text-[12px] text-paper/70 mt-4">{t.footer.line}</p>
            <p className="text-[11.5px] text-paper/50 mt-1">{t.footer.note}</p>
          </div>
          <div className="ms-auto"><RolePicker variant="footer" /></div>
        </div>
        <div className="border-t border-paper/15 mt-10 pt-6 flex flex-wrap gap-3 text-[11px] text-paper/50">
          <span>{t.footer.line}</span>
          <span className="ms-auto">{t.footer.note}</span>
        </div>
      </div>
    </footer>
  )
}
