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
  submit: {
    title: 'ارفع نسخة',
    summary: 'اكتب في سطرين إيه اللي في النسخة دي',
    body: 'التفاصيل (اختياري): اللي عملته، واللي لقيته، واللي محتاج رأي فيه',
    file: 'ملف (اختياري)',
    send: 'ابعتها للمراجعة',
    sent: 'اتبعتت. هتوصلك المراجعة هنا.',
    inReview: 'نسختك تحت المراجعة دلوقتي. تقدر ترفع نسخة جديدة بعد ما المرشدة ترد.',
    graded: 'المهمة دي اتقيّمت خلاص.',
    errors: {
      summary_missing: 'اكتب سطر يوصف النسخة دي.',
      body_too_long: 'التفاصيل أطول من 8000 حرف. اختصرها أو حطها في ملف.',
      version_in_review: 'فيه نسخة لسه بتتراجع. استنى الرد عليها.',
      file_too_large: 'الملف أكبر من الحد المسموح (٢٠ ميجا للـ PDF و٧ ميجا للصور).',
      unsupported_type: 'نوع الملف ده مش مقبول.',
      too_many_uploads: 'رفعت ملفات كتير النهارده. ابعت النسخة من غير ملف أو ارجع بكرة.',
      failed: 'ما اتبعتتش، جرّب تاني.',
    },
  },
}
export default ar
export type TasksDict = typeof ar
