import type { CohortsDict } from '@/i18n/ar/cohorts'

const en: CohortsDict = {
  title: 'Cohorts',
  sub: '{cohorts} · {students} · {tracks}.',
  cohortCount: { one: 'one cohort', two: 'two cohorts', few: '{n} cohorts', many: '{n} cohorts' },
  studentCount: { one: 'one student', two: 'two students', few: '{n} students', many: '{n} students' },
  create: 'New cohort',
  head: { title: 'Cohorts', meta: 'Status, seats and collections' },
  status: { running: 'Running', enrolling: 'Enrolling', finished: 'Finished' },
  meta: { running: 'started {date} · week {week}', enrolling: 'starts {date} · enrolment open', finished: 'finished {date}' },
  seats: 'seats',
  collected: 'collected',
  attention: 'need attention',
  free: '{n} seats free',
  open: 'Open',
}
export default en
