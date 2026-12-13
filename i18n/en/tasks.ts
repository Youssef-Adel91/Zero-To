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
  submit: {
    title: 'Submit a version',
    summary: 'Say in two lines what this version has',
    file: 'File (optional)',
    send: 'Send for review',
    sent: 'Sent. The review will show up here.',
    inReview: 'Your version is under review. You can send a new one after the mentor replies.',
    graded: 'This task is already graded.',
    errors: {
      summary_missing: 'Write a line describing this version.',
      version_in_review: 'A version is still under review. Wait for the reply.',
      file_too_large: 'The file is over 10 MB.',
      unsupported_type: 'That file type is not accepted.',
      failed: 'It did not go through. Try again.',
    },
  },
}
export default en
