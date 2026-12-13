export type Role = 'student' | 'trainer' | 'admin'
export type NavGroup = 'groupProgram' | 'groupAccount' | 'groupSystem'
export type NavKey =
  | 'home' | 'tasks' | 'sessions' | 'submissions' | 'reports' | 'peers' | 'settings'
  | 'queue' | 'cohort' | 'overview' | 'cohorts' | 'payments'
  | 'assistant' | 'ai' | 'insights'

export interface NavItem {
  key: NavKey
  href: string
  icon: string
  count?: number
}

export type NavEntry = NavItem | { group: NavGroup }

/** Sidebar per role. Each item points at a real route. */
export const NAV: Record<Role, NavEntry[]> = {
  student: [
    { key: 'home', href: '/student', icon: 'home' },
    { key: 'tasks', href: '/student/tasks', icon: 'task', count: 2 },
    { key: 'sessions', href: '/student/sessions', icon: 'cal' },
    { key: 'submissions', href: '/student/submissions', icon: 'up' },
    { key: 'assistant', href: '/student/assistant', icon: 'spark' },
    { key: 'reports', href: '/student/reports', icon: 'chart' },
    { group: 'groupProgram' },
    { key: 'peers', href: '/student/peers', icon: 'people' },
    { key: 'settings', href: '/student/settings', icon: 'gear' },
  ],
  trainer: [
    { key: 'queue', href: '/trainer', icon: 'home', count: 3 },
    { key: 'ai', href: '/trainer/ai', icon: 'spark' },
    { key: 'cohort', href: '/trainer/cohort', icon: 'people' },
    { key: 'sessions', href: '/trainer/sessions', icon: 'cal' },
    { key: 'reports', href: '/trainer/reports', icon: 'chart' },
    { group: 'groupAccount' },
    { key: 'settings', href: '/trainer/settings', icon: 'gear' },
  ],
  admin: [
    { key: 'overview', href: '/admin', icon: 'home' },
    { key: 'cohorts', href: '/admin/cohorts', icon: 'people' },
    { key: 'insights', href: '/admin/insights', icon: 'spark' },
    { key: 'payments', href: '/admin/payments', icon: 'money' },
    { key: 'reports', href: '/admin/reports', icon: 'chart' },
    { group: 'groupSystem' },
    { key: 'settings', href: '/admin/settings', icon: 'gear' },
  ],
}

export function isGroup(entry: NavEntry): entry is { group: NavGroup } {
  return 'group' in entry
}

export function isItem(entry: NavEntry): entry is NavItem {
  return 'href' in entry
}
