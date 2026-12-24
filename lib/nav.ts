import type { NavKey, Role } from '@/lib/types'

export type { NavKey, Role }
export type NavGroup = 'groupProgram' | 'groupAccount' | 'groupSystem'

export interface NavItem {
  key: NavKey
  href: string
  icon: string
}

export type NavEntry = NavItem | { group: NavGroup }

/** Sidebar per role. Each item points at a real route; counts come from the API (ShellViewer.counts). */
export const NAV: Record<Role, NavEntry[]> = {
  student: [
    { key: 'home', href: '/student', icon: 'home' },
    { key: 'tasks', href: '/student/tasks', icon: 'task' },
    { key: 'sessions', href: '/student/sessions', icon: 'cal' },
    { key: 'submissions', href: '/student/submissions', icon: 'up' },
    { key: 'assistant', href: '/student/assistant', icon: 'spark' },
    { key: 'reports', href: '/student/reports', icon: 'chart' },
    { group: 'groupProgram' },
    { key: 'peers', href: '/student/peers', icon: 'people' },
    { key: 'settings', href: '/student/settings', icon: 'gear' },
  ],
  trainer: [
    { key: 'queue', href: '/trainer', icon: 'home' },
    { key: 'journey', href: '/coach', icon: 'task' },
    { key: 'ai', href: '/trainer/ai', icon: 'spark' },
    { key: 'cohort', href: '/trainer/cohort', icon: 'people' },
  ],
  admin: [
    { key: 'overview', href: '/admin', icon: 'home' },
    { key: 'gate', href: '/founders', icon: 'up' },
    { key: 'cohorts', href: '/admin/cohorts', icon: 'people' },
    { key: 'insights', href: '/admin/insights', icon: 'spark' },
    { key: 'rubrics', href: '/admin/rubrics', icon: 'task' },
    { key: 'payments', href: '/admin/payments', icon: 'money' },
  ],
}

export function isGroup(entry: NavEntry): entry is { group: NavGroup } {
  return 'group' in entry
}

export function isItem(entry: NavEntry): entry is NavItem {
  return 'href' in entry
}
