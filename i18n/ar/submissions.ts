const ar = {
  title: 'تسليماتي',
  sub: '{all} تسليمات في {tasks} مهمة. كل تسليم بيرجع بملاحظات مكتوبة ودرجة.',
  filters: { all: 'الكل', reviewing: 'بيراجع', returned: 'رجع بملاحظات', graded: 'مقبول' },
  groupMeta: '{n} تسليمات · آخر موعد {date}',
  row: 'تسليم {n}',
  state: { draft: 'مسودة', reviewing: 'بيراجع', returned: 'رجع بملاحظات', graded: 'مقبول' },
  notes: 'الملاحظات',
}
export default ar
export type SubmissionsDict = typeof ar
