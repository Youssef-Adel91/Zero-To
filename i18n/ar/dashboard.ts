const ar = {
  hello: 'أهلاً {name}',
  week: 'الأسبوع {week} من {weeks}',
  subUp: 'محور {axis} · آخر تسليم كان {date}، والتقييم اتحسن {delta} عن الأسبوع اللي قبله.',
  subDown: 'محور {axis} · آخر تسليم كان {date}، والتقييم نزل {delta} عن الأسبوع اللي قبله.',
  cta: 'افتح المهمة الحالية',
  score: { label: 'تقييمك الحالي', of: '/ 10', foot: 'عن الأسبوع اللي فات · خلصت {done} من {total} مهمة' },
  next: { label: 'الجلسة القادمة', foot: '{minutes} دقيقة · {coach} · {title}', none: 'مفيش جلسة محددة' },
  task: {
    title: 'المهمة الحالية', more: 'كل المهام',
    weekTag: 'الأسبوع {week}', gradedTag: 'تقييم من المدرب',
    subs: { one: 'تسليم واحد', two: 'تسليمين', many: '{n} تسليمات' },
    steps: { done: 'تم · {date}', progress: '{done} من {total}', required: 'مطلوب', mark: 'علّم الخطوة إنها خلصت', unmark: 'رجّع الخطوة مفتوحة', add: 'زوّد واحد', remove: 'شيل واحد' },
    pctLabel: 'خلصت', upload: 'ارفع التسليم', none: 'مفيش مهمة مفتوحة دلوقتي',
  },
  timeline: { title: 'خط الزمن · {weeks} أسبوع', more: 'التفاصيل', head: '{count} محاور × أسبوعين' },
  review: { title: 'آخر مراجعة', scoreOf: 'من 10', points: '{n} نقاط تحتاج تعديل', link: 'اقرأ المراجعة كاملة' },
  axes: { title: 'محاور تقييمك' },
}
export default ar
export type DashboardDict = typeof ar
