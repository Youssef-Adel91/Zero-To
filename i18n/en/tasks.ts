import type { TasksDict } from '@/i18n/ar/tasks'

const en: TasksDict = {
  title: 'Tasks',
  sub: '{open} open, {late} of them late · {back} sent back to fix · {reviewing} waiting for review',
  list: { head: 'Open and sent back', foot: '{graded} tasks graded — see them in submissions' },
  groups: { open: 'Open', back: 'Sent back to fix', reviewing: 'Waiting for review' },
  item: { draft: '{due} · draft', notStarted: '{due} · not started', returned: 'back {date} · {note}', submitted: 'submitted {date}' },
  detail: {
    kicker: 'Week {week} · {axis}', versionsLabel: 'Your submissions on this task',
    version: 'Version {n}',
    state: { draft: 'Draft', reviewing: 'In review', returned: 'Sent back', graded: 'Graded' },
    meta: { draft: 'saved {at} · {missing}', reviewing: 'submitted {at}', returned: '{at} · “{note}”', graded: '{at}' },
    cta: 'Upload it', edit: 'Edit the draft', hint: 'A new version starts from the last draft',
  },
}
export default en
