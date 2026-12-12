import type { SubmissionsDict } from '@/i18n/ar/submissions'

const en: SubmissionsDict = {
  title: 'Submissions',
  sub: '{all} submissions across {tasks} tasks. Every one comes back with written notes and a score.',
  filters: { all: 'All', reviewing: 'In review', returned: 'Sent back', graded: 'Accepted' },
  groupMeta: '{n} submissions · due {date}',
  row: 'Submission {n}',
  state: { draft: 'Draft', reviewing: 'In review', returned: 'Sent back', graded: 'Accepted' },
  notes: 'Notes',
}
export default en
