const ar = {
  nav: {
    home: 'لوحتي', tasks: 'المهام', sessions: 'الجلسات', submissions: 'التسليمات',
    reports: 'التقارير', peers: 'زملاء الدفعة', settings: 'الإعدادات',
    queue: 'طابور المراجعة', cohort: 'الدفعة',
    overview: 'نظرة عامة', cohorts: 'الدفعات', payments: 'المدفوعات',
    assistant: 'المساعد', ai: 'مسودة التصحيح', insights: 'رؤى الأسبوع',
    rubrics: 'معايير التقييم', journey: 'رحلة الأفكار', gate: 'طلبات البوابة',
  },
  groupProgram: 'البرنامج',
  groupAccount: 'الحساب',
  groupSystem: 'النظام',
  search: 'دوّر على مهمة أو جلسة',
  crumb: '{track} / {page}',
  badgeMeta: '{track} · الأسبوع {week}',
  meter: { label: 'تقدّمك في الدفعة', value: '{done} / {total}', foot: 'باقي {weeks} أسابيع · تخرج {date}' },
  trainerMeter: { label: 'مراجعات النهاردة', value: '{done} / {total}', foot: 'أقدم تسليم مستني من {days}' },
  adminMeter: { label: '{cohort}', value: '{done} / {total}', foot: 'الأسبوع {week} من {weeks} · {late} طلاب متأخرين' },
  role: { student: 'طالب', trainer: 'مرشد', admin: 'عمليات' },
}
export default ar
export type ShellDict = typeof ar
