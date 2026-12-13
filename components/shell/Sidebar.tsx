'use client'

import Link from 'next/link'
import Icon, { Mark } from '@/components/icons'
import { NAV, isGroup, type NavKey, type Role } from '@/lib/nav'
import type { ShellViewer } from '@/lib/types'
import { fill, dayMonth, num } from '@/lib/format'
import { shell } from '@/lib/i18n'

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
    <aside className="w-shell shrink-0 bg-surface border-e border-line flex flex-col px-4 pt-[22px] pb-4">
      <Link href={`/${role === 'student' ? 'student' : role}`} className="flex items-center gap-[10px] px-[6px] pb-[18px]">
        <Mark />
        <span className="font-bold text-[17px] tracking-[-.3px] [direction:ltr]">Zero To</span>
      </Link>

      <div className="mx-[2px] mb-[18px] bg-chip border border-linesoft rounded-[12px] px-3 py-[10px] flex gap-[10px] items-center">
        <div className="w-[30px] h-[30px] rounded-[9px] bg-teal-wash text-teal-deep flex items-center justify-center font-bold text-[12px]">{viewer.badgeAv}</div>
        <div>
          <b className="block text-[12.5px] font-semibold leading-[1.35]">{viewer.badgeTitle}</b>
          <span className="block text-[11px] text-muted mt-[2px]">{fill(shell.badgeMeta, { track: viewer.badgeTrack, week: num(viewer.badgeWeek) })}</span>
        </div>
      </div>

      <nav className="flex flex-col gap-[2px]">
        {NAV[role].map((entry, index) => {
          if (isGroup(entry)) {
            return <div key={`group-${index}`} className="text-[10.5px] font-semibold text-faint tracking-[.3px] mx-[10px] mt-[18px] mb-2">{shell[entry.group]}</div>
          }
          const on = entry.key === active
          return (
            <Link key={entry.key} href={entry.href}
              className={'flex items-center gap-[10px] px-[10px] py-[9px] rounded-[10px] text-[13.5px] ' +
                (on ? 'bg-teal-wash text-teal-deep font-semibold' : 'text-muted font-medium')}>
              <Icon name={entry.icon} className={on ? 'opacity-100' : 'opacity-85'} />
              {shell.nav[entry.key]}
              {viewer.counts[entry.key] ? <span className="ms-auto bg-ink text-paper text-[10.5px] font-semibold rounded-full px-[6px] py-[1px]">{num(viewer.counts[entry.key] ?? 0)}</span> : null}
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto bg-chip border border-linesoft rounded-[12px] px-3 pt-3 pb-[11px] mb-[14px]">
        <div className="flex justify-between text-[11.5px] text-muted mb-2">
          <span>{meter.label}</span>
          <b className="text-ink font-bold"><bdi>{meter.value}</bdi></b>
        </div>
        <div className="h-[6px] rounded-full bg-surface overflow-hidden">
          <i className="block h-full bg-teal rounded-full" style={{ width: `${viewer.meter.total ? Math.round((viewer.meter.done / viewer.meter.total) * 100) : 0}%` }} />
        </div>
        <div className="text-[10.5px] text-faint mt-[7px]">{meter.foot}</div>
      </div>

      <div className="border-t border-linesoft pt-[14px] flex items-center gap-[10px]">
        <div className="w-[34px] h-[34px] rounded-full bg-ink text-paper flex items-center justify-center text-[12px] font-semibold">{viewer.user.av}</div>
        <div>
          <b className="block text-[12.5px] font-semibold">{viewer.user.name}</b>
          <span className="block text-[11px] text-muted">{shell.role[role]}</span>
        </div>
      </div>
    </aside>
  )
}
