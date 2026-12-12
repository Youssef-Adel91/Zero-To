const ar = {
  title: 'الدفعة',
  sub: '{students} · {tracks} · {attention} منهم محتاجين متابعة.',
  report: 'نزّل تقرير الأسبوع',
  filters: { all: 'الكل', attention: 'محتاج متابعة' },
  head: { order: 'الترتيب بالأحدث نشاطًا', meta: 'التسليمات المكتملة من إجمالي المهام' },
  lastActive: 'آخر نشاط {date}',
  late: 'متأخر {days}',
  active: 'نشط',
  open: 'افتح',
}
export default ar
export type CohortDict = typeof ar
