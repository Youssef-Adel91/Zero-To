import Link from 'next/link'
import Icon from '@/components/icons'
import { landing as t } from '@/lib/i18n'
import { ROLE_ICON, roleHref, type RoleKey } from './roles'

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function Arrow() {
  return (
    <Icon name="arrow" size={16}
      className="shrink-0 transition-transform duration-150 ltr:rotate-180 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
  )
}

/**
 * One role, in the same treatment on the landing page (tall, in a row of three) and
 * on the role screen (a row in the dialog). The tall card says who it is for and what
 * the role does; the row says what pressing it does.
 */
export default function RoleCard({ role, layout = 'tall', onPick }: { role: RoleKey; layout?: 'tall' | 'row'; onPick?: () => void }) {
  const copy = t.roles[role]

  if (layout === 'row') {
    return (
      <Link href={roleHref(role)} onClick={onPick}
        className={`group flex items-start gap-4 rounded-12 border border-line bg-paper p-4 transition-colors hover:border-accent hover:bg-teal-wash ${FOCUS}`}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-10 bg-teal-wash text-teal-deep transition-colors group-hover:bg-accent group-hover:text-accent-on">
          <Icon name={ROLE_ICON[role]} size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <b className="text-body font-bold">{copy.title}</b>
            <span className="text-cap text-muted">{copy.fit}</span>
          </span>
          <span className="mt-1 block text-cap text-muted">{copy.result}</span>
          <span className="mt-2.5 flex items-center gap-1.5 text-cap font-bold text-teal-deep">
            {copy.action}
            <Arrow />
          </span>
        </span>
      </Link>
    )
  }

  return (
    <Link href={roleHref(role)}
      className={`group flex h-full flex-col rounded-card border border-line bg-surface p-6 shadow-card transition duration-150 hover:-translate-y-0.5 hover:border-accent ${FOCUS}`}>
      <span className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-10 bg-teal-wash text-teal-deep transition-colors group-hover:bg-accent group-hover:text-accent-on">
          <Icon name={ROLE_ICON[role]} size={22} />
        </span>
        <span className="text-cap font-semibold text-muted">{copy.fit}</span>
      </span>
      <h3 className="mt-5 font-display text-h3 font-bold">{copy.title}</h3>
      <p className="mt-2 text-body text-muted">{copy.body}</p>
      <span className="mt-auto flex items-center gap-1.5 pt-6 text-cap font-bold text-teal-deep">
        {copy.action}
        <Arrow />
      </span>
    </Link>
  )
}
