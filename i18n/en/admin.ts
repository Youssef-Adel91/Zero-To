import type { AdminDict } from '@/i18n/ar/admin'

const en: AdminDict = {
  overview: {
    title: 'Overview',
    sub: '{cohort} · {students} across {tracks} · {actions} things need you.',
    report: 'Cohort report',
    students: { label: 'Active students', of: '/ {total}', foot: '{inactive} have not opened the platform in {days}' },
    late: { label: 'Late submissions', foot: 'across {tasks} tasks · oldest {days} late' },
    due: { label: 'Payments due', foot: '{amount} {currency} · November invoice' },
    actionsTitle: 'Needs you',
  },
}
export default en
