import type { DashboardDict } from '@/i18n/ar/dashboard'

const en: DashboardDict = {
  hello: 'Hello {name}',
  week: 'Week {week} of {weeks}',
  subUp: '{axis} · last submission was {date}, and your score is up {delta} on the week before.',
  subDown: '{axis} · last submission was {date}, and your score is down {delta} on the week before.',
  cta: 'Open the current task',
  score: { label: 'Current score', of: '/ 10', foot: 'last week · {done} of {total} tasks done' },
  next: { label: 'Next session', foot: '{minutes} min · {coach} · {title}', none: 'No session booked' },
  task: {
    title: 'Current task', more: 'All tasks',
    weekTag: 'Week {week}', gradedTag: 'Coach graded',
    subs: { one: 'one submission', two: 'two submissions', many: '{n} submissions' },
    steps: { done: 'done · {date}', progress: '{done} of {total}', required: 'required', mark: 'Mark the step done', unmark: 'Reopen the step', add: 'Add one', remove: 'Remove one' },
    pctLabel: 'done', upload: 'Upload', none: 'No open task right now',
  },
  timeline: { title: 'Timeline · {weeks} weeks', more: 'Details', head: '{count} axes × two weeks' },
  review: { title: 'Last review', scoreOf: 'of 10', points: '{n} points to fix', link: 'Read the full review' },
  axes: { title: 'Your axes' },
}
export default en
