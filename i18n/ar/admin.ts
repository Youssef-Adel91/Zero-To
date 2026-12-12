const ar = {
  overview: {
    title: 'نظرة عامة',
    sub: '{cohort} · {students} في {tracks} · {actions} حاجات محتاجة تصرّف منك.',
    report: 'تقرير الدفعة',
    students: { label: 'طلاب نشطين', of: '/ {total}', foot: '{inactive} منهم مفتحوش المنصة من {days}' },
    late: { label: 'تسليمات متأخرة', foot: 'في {tasks} مهام · أقدمهم متأخر {days}' },
    due: { label: 'مدفوعات مستحقة', foot: '{amount} {currency} · فاتورة نوفمبر' },
    actionsTitle: 'محتاج تصرّف منك',
  },
}
export default ar
export type AdminDict = typeof ar
