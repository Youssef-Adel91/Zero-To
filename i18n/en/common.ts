import type { CommonDict } from '@/i18n/ar/common'

const en: CommonDict = {
  loading: 'Loading…',
  emptyTitle: 'Nothing here yet',
  emptyBody: 'This screen fills in once there is data.',
  notEnrolledTitle: 'Your account is not in a cohort yet',
  notEnrolledBody: 'Once the team adds you to a cohort, your tasks and sessions show up here.',
  noCohortTitle: 'You are not on a cohort yet',
  noCohortBody: 'Once the team puts you on a cohort as its coach, its students show up here.',
  errorTitle: "Data didn't load",
  errorBody: 'The request failed. Try again, and if it keeps failing the connection is the problem.',
  retry: 'Try again',
  studentCount: { one: '1 student', two: '2 students', few: '{n} students', many: '{n} students' },
  trackCount: { one: '1 track', two: '2 tracks', few: '{n} tracks', many: '{n} tracks' },
  size: { kb: '{n} KB', mb: '{n} MB' },
  due: { future: '{days} left', today: 'due today', late: '{days} late' },
}
export default en
