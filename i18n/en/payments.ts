import type { PaymentsDict } from '@/i18n/ar/payments'

const en: PaymentsDict = {
  title: 'Payments',
  sub: '{cohort} · {students} · {amount} {currency} each.',
  studentCount: { one: 'one student', two: 'two students', few: '{n} students', many: '{n} students' },
  invoiceCount: { one: '1 invoice', two: '2 invoices', few: '{n} invoices', many: '{n} invoices' },
  collected: { label: 'Collected', foot: '{n} students paid' },
  due: { label: 'Outstanding', foot: '{invoices} {days} late' },
  schedule: { label: 'Behind schedule', foot: 'Nobody is behind schedule', some: '{invoices} behind schedule' },
  invoices: 'Invoices',
  state: { paid: 'Paid', due: 'Due', overdue: '{days} late' },
  dueAt: 'due {date}',
  paidAt: 'paid {date}',
  open: 'Open',
  meta: '{period} · {no}',
}
export default en
