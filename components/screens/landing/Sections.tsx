import Link from 'next/link'
import { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'
import RoleCard from './RoleCard'
import RolePicker from './RolePicker'
import { ROLE_KEYS } from './roles'

/** Every section opens the same way: an h2 on the scale and one lead line under it. */
function Head({ title, lead, tone = 'dark' }: { title: string; lead: string; tone?: 'dark' | 'light' }) {
  return (
    <div className="max-w-60ch">
      <h2 className="font-display text-h2 font-bold lg:text-h2-lg">{title}</h2>
      <p className={`mt-3 text-lead ${tone === 'dark' ? 'text-muted' : 'text-paper/75'}`}>{lead}</p>
    </div>
  )
}

export function Stats() {
  return (
    <section className="bg-ink text-paper">
      <dl className="mx-auto grid max-w-1180 grid-cols-2 gap-x-6 gap-y-block-sm px-5 py-block lg:grid-cols-4 lg:py-section-sm">
        {t.stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse">
            <dt className="mt-2 text-cap text-paper/75">{stat.label}</dt>
            <dd className="font-display text-h1 font-bold leading-none text-lime lg:text-h1-lg lg:leading-none">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function How() {
  return (
    <section id="how" className="mx-auto max-w-1180 scroll-mt-20 px-5 py-section-sm lg:py-section">
      <Head title={t.how.title} lead={t.how.lead} />
      <ol className="mt-block grid gap-block-sm md:grid-cols-3 md:gap-6">
        {t.how.steps.map((step) => (
          <li key={step.n} className="border-t-2 border-ink pt-6">
            <span className="inline-block rounded-8 bg-lime px-2.5 py-0.5 font-display text-cap font-bold text-lime-ink">{step.n}</span>
            <h3 className="mt-4 font-display text-h3 font-bold">{step.title}</h3>
            <p className="mt-2 text-body text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function Who() {
  return (
    <section id="who" className="scroll-mt-20 border-y border-line bg-surface">
      <div className="mx-auto max-w-1180 px-5 py-section-sm lg:py-section">
        <Head title={t.who.title} lead={t.who.lead} />
        <ul className="mt-block grid gap-block-sm md:grid-cols-3 md:gap-6">
          {t.who.points.map((point, index) => (
            <li key={point} className="flex gap-3">
              <span className="pt-0.5 font-display text-body font-bold text-teal-deep">{String(index + 1).padStart(2, '0')}</span>
              <span className="text-body">{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function RolesSection() {
  return (
    <section id="roles" className="mx-auto max-w-1180 scroll-mt-20 px-5 py-section-sm lg:py-section">
      <Head title={t.rolesSection.title} lead={t.rolesSection.lead} />
      <ul className="mt-block grid gap-4 md:grid-cols-3 md:gap-6">
        {ROLE_KEYS.map((role) => (
          <li key={role}><RoleCard role={role} /></li>
        ))}
      </ul>
    </section>
  )
}

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-1180 gap-block-sm px-5 py-section-sm lg:grid-cols-80-120 lg:gap-section lg:py-section">
        <Head title={t.faq.title} lead={t.faq.lead} />
        <div className="flex flex-col">
          {t.faq.items.map((item) => (
            <details key={item.q} className="group border-b border-line">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-6 py-3 text-body font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                {item.q}
                <span aria-hidden className="ms-auto text-h3 leading-none text-teal-deep group-open:hidden">+</span>
                <span aria-hidden className="ms-auto hidden text-h3 leading-none text-teal-deep group-open:inline">−</span>
              </summary>
              <p className="pb-4 text-body text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-1180 px-5 py-section-sm lg:py-block">
        <div className="grid gap-block-sm lg:grid-cols-2 lg:items-end">
          <div>
            <Link href="/" aria-label={t.nav.home} className="ui-link gap-3 text-paper hover:text-paper">
              <Mark size={34} />
              <bdi dir="ltr" className="font-display text-h2 font-bold">Zero To</bdi>
            </Link>
            <p className="mt-3 max-w-42ch text-body text-paper/75">{t.footer.line}</p>
          </div>
          <div className="flex flex-col gap-6 lg:items-end">
            <nav aria-label={t.nav.menu} className="flex flex-wrap gap-x-6 gap-y-3">
              {t.nav.links.map((link) => (
                <a key={link.href} href={link.href} className="ui-link text-cap text-paper/75 hover:text-paper">{link.label}</a>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/assess" className="ui-btn ui-btn-primary ui-btn-md">{t.nav.cta}</Link>
              <RolePicker label={t.nav.signUp} className="ui-btn ui-btn-secondary ui-btn-md" />
              <Link href="/login" className="ui-link px-1 text-cap text-paper/75 hover:text-paper">{t.nav.signIn}</Link>
            </div>
          </div>
        </div>
        <div className="mt-block-sm flex flex-wrap gap-3 border-t border-paper/15 pt-6 text-cap text-paper/60">
          <span><bdi dir="ltr">Zero To</bdi> · {t.footer.city}</span>
          <span className="ms-auto">{t.footer.note}</span>
        </div>
      </div>
    </footer>
  )
}
