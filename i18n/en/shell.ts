import type { ShellDict } from '@/i18n/ar/shell'

const en: ShellDict = {
  nav: {
    home: 'My dashboard', tasks: 'Tasks', sessions: 'Sessions', submissions: 'Submissions',
    reports: 'Reports', peers: 'Cohort', settings: 'Settings',
    queue: 'Review queue', cohort: 'Cohort',
    overview: 'Overview', cohorts: 'Cohorts', payments: 'Payments',
    assistant: 'Assistant', ai: 'Grading draft', insights: 'Weekly insights', rubrics: 'Rubrics', journey: 'Idea journey', gate: 'Gate applications',
  },
  groupProgram: 'Programme',
  groupAccount: 'Account',
  groupSystem: 'System',
  search: 'Find a task or session',
  crumb: '{track} / {page}',
  badgeMeta: '{track} · Week {week}',
  meter: { label: 'Your cohort progress', value: '{done} / {total}', foot: '{weeks} weeks left · graduates {date}' },
  trainerMeter: { label: 'Reviews today', value: '{done} / {total}', foot: 'Oldest submission waiting {days}' },
  adminMeter: { label: '{cohort}', value: '{done} / {total}', foot: 'Week {week} of {weeks} · {late} late students' },
  role: { student: 'Student', trainer: 'Coach', admin: 'Operations' },
}
export default en
