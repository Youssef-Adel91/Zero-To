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
  const items = NAV[role].filter(isItem)
  const match = items.find((entry) => pathname === entry.href || pathname.startsWith(`${entry.href}/`))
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
