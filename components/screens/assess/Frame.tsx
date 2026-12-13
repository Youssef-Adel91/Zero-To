import Link from 'next/link'
import { Mark } from '@/components/icons'
import { fill, num } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'

const STEPS = [1, 2, 3, 4, 5] as const

/**
 * Public shell for the assessment funnel: brand bar, the five-step progress
 * strip, the screen body and its footer. No sidebar, no account.
 */
export default function AssessFrame({
  step,
  name,
  children,
  footer,
}: {
  step: 1 | 2 | 3 | 4 | 5
  name: string
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <header className="h-topbar flex-none flex items-center gap-3 px-9 border-b border-line bg-surface">
        <Link href="/" className="flex items-center gap-2.25">
          <Mark size={23} />
          <span className="font-bold text-14.5 tracking-neg-0.3 [direction:ltr]">Zero To</span>
        </Link>
        <span className="text-11.5 text-muted ms-2">{t.brandTag}</span>
        <div className="ms-auto flex items-center gap-3">
          <span className="bg-teal-wash text-teal-deep text-11 font-bold rounded-full px-3 py-1.25">{t.free}</span>
          <span className="text-11.5 text-muted">{t.minutes}</span>
        </div>
      </header>

      <div className="flex-1 flex justify-center px-9 py-10">
        <div className="w-full max-w-900 flex flex-col gap-5">
          <div>
            <div className="flex gap-1.25" aria-hidden>
              {STEPS.map((index) => (
                <i key={index} className={'h-1 flex-1 rounded-full ' + (index < step ? 'bg-teal' : index === step ? 'bg-lime' : 'bg-line')} />
              ))}
            </div>
            <div className="text-11.5 text-muted mt-2.5">
              {fill(t.stepLabel, { n: num(step), total: num(STEPS.length), name })}
            </div>
          </div>

          {children}

          <div className="flex items-center gap-3 mt-1 flex-wrap">{footer}</div>
        </div>
      </div>
    </div>
  )
}
