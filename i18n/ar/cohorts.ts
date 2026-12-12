const ar = {
  title: 'الدفعات',
  sub: '{cohorts} · {students} · {tracks}.',
  cohortCount: { one: 'دفعة واحدة', two: 'دفعتين', few: '{n} دفعات', many: '{n} دفعة' },
  studentCount: { one: 'طالب واحد', two: 'طالبان', few: '{n} طلاب', many: '{n} طالبًا' },
  create: 'دفعة جديدة',
  head: { title: 'الدفعات', meta: 'الحالة والمقاعد والتحصيل' },
  status: { running: 'شغّالة', enrolling: 'تسجيل', finished: 'خلصت' },
  meta: { running: 'بدأت {date} · الأسبوع {week}', enrolling: 'تبدأ {date} · التسجيل مفتوح', finished: 'خلصت {date}' },
  seats: 'مقاعد',
  collected: 'محصّل',
  attention: 'محتاجين متابعة',
  free: '{n} مقاعد فاضية',
  open: 'افتح',
}
export default ar
export type CohortsDict = typeof ar
