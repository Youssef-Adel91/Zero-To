import type { GradeDict } from '@/i18n/ar/grade'

const en: GradeDict = {
  title: 'Grade a submission',
  sub: '{student} · {task} · submission {version}',
  submitted: 'submitted {at}',
  panel: 'Grading',
  panelMeta: '{count} criteria · {max} each',
  total: 'Total so far',
  notePlaceholder: 'Note to the student: what is missing, and what to do in the next version',
  approve: 'Approve the score',
  sendBack: 'Send back with notes',
  file: '{name} · {size} KB',
  emptyScore: '—',
  errors: {
    invalid_score: 'Each score must be 0 to 10.',
    invalid_criterion: 'The rubric changed. Reload the page and grade again.',
    submission_not_found: 'This submission is not in your cohorts.',
    failed: 'The grade was not saved. Try again.',
  },
}
export default en
