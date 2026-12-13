const ar = {
  title: 'الجلسات',
  sub: 'جلسة واحدة قادمة، و{past} جلسات فاتت محفوظة بملاحظاتها.',
  subNone: 'مفيش جلسة قادمة، و{past} جلسات فاتت محفوظة بملاحظاتها.',
  none: 'مفيش جلسة قادمة محددة',
  upcoming: {
    who: '{coach} · {clock} · {minutes} دقيقة · أونلاين',
    join: 'انضم للجلسة', noLink: 'لينك الجلسة هيظهر هنا قبلها', cal: 'أضف للتقويم', prep: 'جهّز {task} قبلها',
  },
  pastTitle: 'جلسات فاتت',
  pastMeta: '{coach} · {minutes} دقيقة',
  link: { notes: 'الملاحظات', recording: 'التسجيل', none: '—' },
}
export default ar
export type SessionsDict = typeof ar
