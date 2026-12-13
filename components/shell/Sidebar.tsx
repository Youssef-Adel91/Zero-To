'use client'

import Link from 'next/link'
import Icon, { Mark } from '@/components/icons'
import { NAV, isGroup, type NavKey, type Role } from '@/lib/nav'
import type { ShellViewer } from '@/lib/types'
import { fill, dayMonth, num } from '@/lib/format'
import { auth, shell } from '@/lib/i18n'
import { signOutAction } from '@/app/auth-actions'

function meterText(role: Role, viewer: ShellViewer) {
  const { done, total, weeksLeft, endsOn, lateStudents, oldestWait } = viewer.meter
  if (role === 'trainer') {
    return {
      label: shell.trainerMeter.label,
      value: fill(shell.trainerMeter.value, { done: num(done), total: num(total) }),
      foot: fill(shell.trainerMeter.foot, { days: dayMonth(oldestWait) }),
    }
  }
  if (role === 'admin') {
    return {
      label: fill(shell.adminMeter.label, { cohort: viewer.badgeTitle }),
      value: fill(shell.adminMeter.value, { done: num(done), total: num(total) }),
      foot: fill(shell.adminMeter.foot, { week: num(viewer.badgeWeek), weeks: num(total), late: num(lateStudents) }),
    }
  }
  return {
    label: shell.meter.label,
    value: fill(shell.meter.value, { done: num(done), total: num(total) }),
    foot: fill(shell.meter.foot, { weeks: num(weeksLeft), date: dayMonth(endsOn) }),
  }
}

export default function Sidebar({ role, viewer, active }: { role: Role; viewer: ShellViewer; active: NavKey | null }) {
  const meter = meterText(role, viewer)
  return (
    <aside className="w-shell shrink-0 print:hidden bg-surface border-e border-line flex flex-col px-4 pt-5.5 pb-4">
      <Link href={`/${role === 'student' ? 'student' : role}`} className="flex items-center gap-2.5 px-1.5 pb-4.5">
        <Mark />
        <span className="font-bold text-17 tracking-neg-0.3 [direction:ltr]">Zero To</span>
      </Link>

      <div className="mx-0.5 mb-4.5 bg-chip border border-linesoft rounded-12 px-3 py-2.5 flex gap-2.5 items-center">
        <div className="w-7.5 h-7.5 rounded-9 bg-teal-wash text-teal-deep flex items-center justify-center font-bold text-12">{viewer.badgeAv}</div>
        <div>
          <b className="block text-12.5 font-semibold leading-1.35">{viewer.badgeTitle}</b>
          <span className="block text-11 text-muted mt-0.5">{fill(shell.badgeMeta, { track: viewer.badgeTrack, week: num(viewer.badgeWeek) })}</span>
        </div>
      </div>

      <nav className="flex flex-col gap-0.5">
        {NAV[role].map((entry, index) => {
          if (isGroup(entry)) {
            return <div key={`group-${index}`} className="text-10.5 font-semibold text-faint tracking-0.3 mx-2.5 mt-4.5 mb-2">{shell[entry.group]}</div>
          }
          const on = entry.key === active
          return (
            <Link key={entry.key} href={entry.href}
              className={'flex items-center gap-2.5 px-2.5 py-2.25 rounded-10 text-13.5 ' +
                (on ? 'bg-teal-wash text-teal-deep font-semibold' : 'text-muted font-medium')}>
              <Icon name={entry.icon} className={on ? 'opacity-100' : 'opacity-85'} />
              {shell.nav[entry.key]}
              {viewer.counts[entry.key] ? <span className="ms-auto bg-ink text-paper text-10.5 font-semibold rounded-full px-1.5 py-0.25">{num(viewer.counts[entry.key] ?? 0)}</span> : null}
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto bg-chip border border-linesoft rounded-12 px-3 pt-3 pb-2.75 mb-3.5">
        <div className="flex justify-between text-11.5 text-muted mb-2">
          <span>{meter.label}</span>
          <b className="text-ink font-bold"><bdi>{meter.value}</bdi></b>
        </div>
        <div className="h-1.5 rounded-full bg-surface overflow-hidden">
          <i className="block h-full bg-teal rounded-full" style={{ width: `${viewer.meter.total ? Math.round((viewer.meter.done / viewer.meter.total) * 100) : 0}%` }} />
        </div>
        <div className="text-10.5 text-faint mt-1.75">{meter.foot}</div>
      </div>

      <div className="border-t border-linesoft pt-3.5 flex items-center gap-2.5">
        <div className="w-8.5 h-8.5 rounded-full bg-ink text-paper flex items-center justify-center text-12 font-semibold">{viewer.user.av}</div>
        <div>
          <b className="block text-12.5 font-semibold">{viewer.user.name}</b>
          <span className="block text-11 text-muted">{shell.role[role]}</span>
        </div>
        <form action={signOutAction} className="ms-auto">
          <button type="submit" className="text-11.5 font-semibold text-muted">{auth.signOut}</button>
        </form>
      </div>
    </aside>
  )
}
