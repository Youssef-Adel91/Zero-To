import type { Cohort, Invoice } from '@/lib/types'

export const paymentStudents: Record<string, string> = { stu_001: 'يوسف عادل', stu_002: 'نور مصطفى', stu_003: 'كريم رشاد', stu_004: 'سلمى فؤاد' }

/** Admin-side mock data. Same shapes the real API will return. */
export const adminCohorts: Cohort[] = [
  { id: 'coh_2026_12', name: 'دفعة ديسمبر 2026', badgeShort: 'د٢٥', trackId: 'trk_product', startsOn: '2026-12-01', endsOn: '2027-02-21', weeks: 12, currentWeek: 3, axisCount: 6, spanWeeks: 2, totalTasks: 12 },
]

export const invoices: Invoice[] = [
  { id: 'inv_001', invoiceNo: 'ZT-2026-0412', cohortId: 'coh_2026_12', studentId: 'stu_001', amount: 18000, currency: 'EGP', state: 'overdue', issuedAt: '2026-11-01T10:00:00+02:00', dueAt: '2026-12-01T10:00:00+02:00', period: 'فاتورة نوفمبر' },
  { id: 'inv_002', invoiceNo: 'ZT-2026-0413', cohortId: 'coh_2026_12', studentId: 'stu_002', amount: 18000, currency: 'EGP', state: 'overdue', issuedAt: '2026-11-01T10:00:00+02:00', dueAt: '2026-12-01T10:00:00+02:00', period: 'فاتورة نوفمبر' },
  { id: 'inv_003', invoiceNo: 'ZT-2026-0431', cohortId: 'coh_2026_12', studentId: 'stu_003', amount: 18000, currency: 'EGP', state: 'paid', issuedAt: '2026-12-01T10:00:00+02:00', dueAt: '2026-12-09T10:00:00+02:00', period: 'فاتورة ديسمبر', paidAt: '2026-12-09T10:00:00+02:00' },
  { id: 'inv_004', invoiceNo: 'ZT-2026-0432', cohortId: 'coh_2026_12', studentId: 'stu_004', amount: 18000, currency: 'EGP', state: 'paid', issuedAt: '2026-12-01T10:00:00+02:00', dueAt: '2026-12-11T10:00:00+02:00', period: 'فاتورة ديسمبر', paidAt: '2026-12-11T10:00:00+02:00' },
]

export const adminCohortMeta = [
  { id: 'coh_2026_12', name: 'ديسمبر 2026', startsOn: '2026-12-01T00:00:00+02:00', endsOn: '2027-02-21T00:00:00+02:00', status: 'running' as const, seats: 12, seatsTotal: 20, needsAttention: 3 },
  { id: 'coh_2027_01', name: 'يناير 2027', startsOn: '2027-01-05T00:00:00+02:00', endsOn: '2027-03-28T00:00:00+02:00', status: 'enrolling' as const, seats: 14, seatsTotal: 20, needsAttention: 0 },
  { id: 'coh_2026_09', name: 'سبتمبر 2026', startsOn: '2026-09-07T00:00:00+02:00', endsOn: '2026-11-28T00:00:00+02:00', status: 'finished' as const, seats: 18, seatsTotal: 18, needsAttention: 0 },
]

export const currentAdmin = { id: 'adm_001', name: 'منى فتحي', badgeShort: 'من', title: 'عمليات · Zero To' }
export const todayOps = { done: 12, total: 20, lateStudents: 3 }

export const adminStudents = { active: 12, total: 20, inactiveFiveDays: 3 }
export const adminLate = { count: 7, tasks: 4, oldestDays: 4 }
export const adminActions = [
  { id: 'inactive_students', title: '3 طلاب مفتحوش المنصة من 5 أيام', meta: 'يوسف عادل · نور مصطفى · كريم رشاد — آخر دخول 8 ديسمبر', cta: 'افتح الدفعات' },
  { id: 'overdue_invoices', title: 'فاتورتين مستحقتين من نوفمبر', meta: '2 طالب · 36,000 جنيه · متأخرين 12 يوم', cta: 'افتح المدفوعات' },
  { id: 'session_mock_16', title: 'جلسة يوم 16 ديسمبر من غير مرشد', meta: 'الدفعة ب · مسار التصميم · 6 طلاب', cta: 'عيّن مرشد' },
]
