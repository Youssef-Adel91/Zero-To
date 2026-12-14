const ar = {
  title: 'تصحيح تسليم',
  sub: '{student} · {task} · تسليم {version}',
  submitted: 'اتسلّم {at}',
  panel: 'التصحيح',
  panelMeta: '{count} محاور · {max} لكل واحد',
  total: 'المجموع لحد دلوقتي',
  notePlaceholder: 'ملاحظة للطالب: إيه اللي ناقص، وإيه اللي تعمله في النسخة الجاية',
  approve: 'اعتمد الدرجة',
  sendBack: 'رجّع بملاحظات',
  file: '{name} · {size} كيلوبايت',
  emptyScore: '—',
  errors: {
    invalid_score: 'كل درجة لازم تكون من 0 لـ 10.',
    invalid_criterion: 'المعايير اتغيّرت. افتح الصفحة تاني وصحّح.',
    submission_not_found: 'التسليم ده مش من دفعاتك.',
    failed: 'التصحيح ما اتحفظش، جرّب تاني.',
  },
}
export default ar
export type GradeDict = typeof ar
