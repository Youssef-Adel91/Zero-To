const ar = {
  title: 'المدفوعات',
  sub: '{cohort} · {students} · {amount} {currency} للطالب.',
  studentCount: { one: 'طالب واحد', two: 'طالبان', few: '{n} طلاب', many: '{n} طالبًا' },
  invoiceCount: { one: 'فاتورة واحدة', two: 'فاتورتين', few: '{n} فواتير', many: '{n} فاتورة' },
  collected: { label: 'محصّل', foot: '{n} طالب دفعوا' },
  due: { label: 'مستحق', foot: '{invoices} متأخرة {days}' },
  schedule: { label: 'متأخر عن الدفعة', foot: 'مفيش حد متأخر عن الجدول', some: '{invoices} متأخرة عن الجدول' },
  invoices: 'فواتير',
  state: { paid: 'مدفوعة', due: 'مستحقة', overdue: 'متأخرة {days}' },
  dueAt: 'استحقت {date}',
  paidAt: 'دفع {date}',
  open: 'افتح',
  meta: '{period} · {no}',
}
export default ar
export type PaymentsDict = typeof ar
