const ar = {
  title: 'المهام',
  sub: '{open} مفتوحة، {late} منهم متأخرة · {back} رجعوا لك للتعديل · {reviewing} مستنية مراجعة',
  list: { head: 'المفتوحة والتعديلات', foot: '{graded} مهام اتقيمت — شوفهم في التسليمات' },
  groups: { open: 'مفتوحة', back: 'رجعوا للتعديل', reviewing: 'مستنية مراجعة' },
  item: { draft: '{due} · مسودة', notStarted: '{due} · لم تبدأ', returned: 'رجع {date} · {note}', submitted: 'اترفع {date}' },
  detail: {
    kicker: 'الأسبوع {week} · {axis}', versionsLabel: 'تسليماتك على المهمة دي',
    version: 'النسخة {n}',
    state: { draft: 'مسودة', reviewing: 'تحت المراجعة', returned: 'اترجعت', graded: 'متقيّم' },
    meta: { draft: 'آخر حفظ {at} · {missing}', reviewing: 'اترفعت {at}', returned: '{at} · «{note}»', graded: '{at}' },
    cta: 'ارفعها', edit: 'عدّل المسودة', hint: 'النسخة الجديدة بتبدأ من آخر مسودة',
  },
}
export default ar
export type TasksDict = typeof ar
