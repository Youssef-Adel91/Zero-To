'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { NAV, isItem, type NavKey, type Role } from '@/lib/nav'
import type { ShellViewer } from '@/lib/api/mock/shell'
import { fill } from '@/lib/format'
import { shell } from '@/lib/i18n'

function activeKey(role: Role, pathname: string): NavKey | null {
  // Longest href wins, so /student/tasks is not shadowed by /student.
  const items = NAV[role].filter(isItem).filter((entry) => pathname === entry.href || pathname.startsWith(`${entry.href}/`))
  const match = items.sort((a, b) => b.href.length - a.href.length)[0]
  return match ? match.key : null
}

export default function AppShell({ role, viewer, children }: { role: Role; viewer: ShellViewer; children: ReactNode }) {
  const pathname = usePathname()
  const active = activeKey(role, pathname)
  const crumb = fill(shell.crumb, {
    track: viewer.badgeTrack,
    page: active ? shell.nav[active] : '',
  })

  return (
    <div className="min-h-screen flex bg-paper text-ink">
      <Sidebar role={role} viewer={viewer} active={active} />
      <main className="flex-1 flex flex-col min-w-0">
        <Topbar crumb={crumb} />
        <div className="px-content pt-[26px] pb-8 flex flex-col gap-5">{children}</div>
      </main>
    </div>
  )
}
