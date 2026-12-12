import type { Assessment, Axis, Cohort, Review, Session, Student, Submission, Task, Track } from '@/lib/types'

/**
 * Mock student data. Shapes are fixed by lib/types.ts; the real API returns the
 * same shapes, so swapping lib/data/api.ts is the only change needed.
 */
export const student: Student = {
  id: 'stu_001',
  name: 'يوسف عادل',
  trackId: 'trk_product',
  cohortId: 'coh_2026_12',
}

export const tracks: Track[] = [{ id: 'trk_product', name: 'مسار المنتج' }]

export const cohorts: Cohort[] = [
  {
    id: 'coh_2026_12',
    name: 'دفعة ديسمبر 2026',
    badgeShort: 'د٢٥',
    trackId: 'trk_product',
    startsOn: '2026-12-01',
    endsOn: '2027-02-21',
    weeks: 12,
    currentWeek: 3,
    axisCount: 6,
    spanWeeks: 2,
    totalTasks: 12,
  },
]

export const axes: Axis[] = [
  { id: 'ax_market', cohortId: 'coh_2026_12', name: 'فهم السوق', score: 6.2 },
  { id: 'ax_problem', cohortId: 'coh_2026_12', name: 'وضوح المشكلة', score: 7.4 },
  { id: 'ax_exec', cohortId: 'coh_2026_12', name: 'التنفيذ', score: 4.8 },
  { id: 'ax_measure', cohortId: 'coh_2026_12', name: 'القياس', score: 5.5 },
]

export const tasks: Task[] = [
  {
    id: 'tsk_001',
    cohortId: 'coh_2026_12',
    week: 3,
    title: 'اختبار المشكلة مع 5 عملاء محتملين',
    axisName: 'محور التحقق من السوق',
    state: 'open',
    dueAt: '2026-12-16T23:59:00+02:00',
    gradedByTrainer: true,
    isCurrent: true,
    brief:
      'اعمل 5 مقابلات قصيرة مع ناس من السوق اللي بتستهدفه، وسجّل كل واحدة في نموذج واحد: المشكلة بكلامهم، الحل اللي بيستخدموه دلوقتي، وقد إيه بيوجعهم.',
    steps: [
      { id: 'stp_001', text: 'اكتب فرضية المشكلة في سطر واحد', state: 'done', completedAt: '2026-12-06T20:10:00+02:00' },
      { id: 'stp_002', text: 'جهّز أسئلة المقابلة (5 أسئلة مفتوحة)', state: 'done', completedAt: '2026-12-07T18:40:00+02:00' },
      { id: 'stp_003', text: 'اعمل 5 مقابلات وسجّل الملاحظات', state: 'open', progress: { done: 3, total: 5 } },
      { id: 'stp_004', text: 'ارفع ملخص في صفحة واحدة + التسجيل', state: 'open' },
    ],
  },
  { id: 'tsk_002', cohortId: 'coh_2026_12', week: 2, title: 'تحديد الشريحة الأولى', state: 'open', dueAt: '2026-12-11T23:59:00+02:00', gradedByTrainer: true },
  { id: 'tsk_003', cohortId: 'coh_2026_12', week: 3, title: 'قراءة 3 مقابلات لزملاء', state: 'open', dueAt: '2026-12-19T23:59:00+02:00' },
  { id: 'tsk_004', cohortId: 'coh_2026_12', week: 2, title: 'خريطة السوق والمنافسين', state: 'back', returnedAt: '2026-12-10T12:00:00+02:00', score: 5.2, note: 'محتاج تعديل' },
  { id: 'tsk_005', cohortId: 'coh_2026_12', week: 1, title: 'تعريف المشكلة في سطر', state: 'back', returnedAt: '2026-12-04T12:00:00+02:00', score: 4.8, note: 'محتاج تعديل' },
  { id: 'tsk_006', cohortId: 'coh_2026_12', week: 2, title: 'ملخص فرضية المشكلة', state: 'reviewing', submittedAt: '2026-12-07T21:30:00+02:00' },
  { id: 'tsk_007', cohortId: 'coh_2026_12', week: 1, title: 'جلسة البداية · أهدافك', state: 'graded', score: 7.2, gradedAt: '2026-12-02T10:00:00+02:00' },
  { id: 'tsk_008', cohortId: 'coh_2026_12', week: 1, title: 'تعريف السوق في فقرة', state: 'graded', score: 6.5, gradedAt: '2026-12-03T10:00:00+02:00' },
  { id: 'tsk_009', cohortId: 'coh_2026_12', week: 1, title: '3 مصادر عن مشكلة السوق', state: 'graded', score: 5.8, gradedAt: '2026-12-04T10:00:00+02:00' },
  { id: 'tsk_010', cohortId: 'coh_2026_12', week: 2, title: '5 أسئلة مقابلة', state: 'graded', score: 6.0, gradedAt: '2026-12-07T10:00:00+02:00' },
  { id: 'tsk_011', cohortId: 'coh_2026_12', week: 2, title: 'ملاحظات مقابلة واحدة', state: 'graded', score: 6.4, gradedAt: '2026-12-08T10:00:00+02:00' },
  { id: 'tsk_012', cohortId: 'coh_2026_12', week: 2, title: 'شريحة واحدة بمعايير', state: 'graded', score: 5.2, gradedAt: '2026-12-09T10:00:00+02:00' },
]

export const submissions: Submission[] = [
  { id: 'sub_014', taskId: 'tsk_001', version: 3, state: 'draft', savedAt: '2026-12-12T23:40:00+02:00', missing: 'ناقص مقابلة', summary: 'نسخة معدّلة بعد ملاحظات م. سلمى' },
  { id: 'sub_013', taskId: 'tsk_001', version: 2, state: 'reviewing', submittedAt: '2026-12-07T21:00:00+02:00', summary: 'تعريف بالمشكلة والأرقام' },
  { id: 'sub_012', taskId: 'tsk_001', version: 1, state: 'returned', submittedAt: '2026-12-07T19:00:00+02:00', score: 5.2, note: 'الأسئلة بتجيب مجاملة مش دليل', summary: 'المسودة الأولى' },
  { id: 'sub_011', taskId: 'tsk_010', version: 2, state: 'returned', submittedAt: '2026-12-08T20:00:00+02:00', score: 6.5, note: 'محتاج تعديل', summary: 'ملاحظات المقابلات + الأسئلة المعدّلة' },
  { id: 'sub_010', taskId: 'tsk_010', version: 1, state: 'graded', submittedAt: '2026-12-05T20:00:00+02:00', score: 7.0, summary: 'أسئلة المقابلة قبل التنفيذ' },
]

export const sessions: Session[] = [
  {
    id: 'ses_005',
    cohortId: 'coh_2026_12',
    title: 'مراجعة ملاحظات المقابلات',
    trainerId: 'trn_001',
    startsAt: '2026-12-14T19:00:00+02:00',
    minutes: 45,
    mode: 'online',
    taskId: 'tsk_001',
    agenda: [
      'هنراجع الـ5 مقابلات ونشوف أي سؤال كان بيجيب دليل وأي سؤال كان بيجيب مجاملة.',
      'هتطلع بأسئلة معدّلة تستخدمها في المقابلات الجاية.',
    ],
  },
  { id: 'ses_004', cohortId: 'coh_2026_12', title: 'مراجعة فرضية المشكلة', trainerId: 'trn_001', startsAt: '2026-12-10T19:00:00+02:00', minutes: 45, mode: 'online', hasNotes: true, score: 6.0 },
  { id: 'ses_003', cohortId: 'coh_2026_12', title: 'جلسة الدفعة · عرض الشريحة', trainerId: 'trn_002', startsAt: '2026-12-07T20:00:00+02:00', minutes: 60, mode: 'online', hasRecording: true },
  { id: 'ses_002', cohortId: 'coh_2026_12', title: 'مراجعة تعريف الشريحة', trainerId: 'trn_001', startsAt: '2026-12-03T19:00:00+02:00', minutes: 45, mode: 'online', hasNotes: true, score: 5.2 },
  { id: 'ses_001', cohortId: 'coh_2026_12', title: 'جلسة البداية', trainerId: 'trn_001', startsAt: '2026-11-30T19:00:00+02:00', minutes: 30, mode: 'online', hasNotes: true },
]

export const reviews: Review[] = [
  {
    id: 'rev_009',
    studentId: 'stu_001',
    taskId: 'tsk_001',
    trainerId: 'trn_001',
    at: '2026-12-10T22:00:00+02:00',
    score: 6.0,
    quote: {
      before: 'الفرضية واضحة والسوق محدد مضبوط، بس لسه بتسأل أسئلة بتأكد اللي إنت عايز تسمعه.',
      mark: 'غيّر سؤال «إيه رأيك في الفكرة»',
      after: ' لسؤال عن آخر مرة حصلت فيها المشكلة فعلاً.',
    },
    points: [
      { id: 'pt_1', text: 'الأسئلة بقت محددة' },
      { id: 'pt_2', text: 'محتاج تسجّل كلام العميل' },
      { id: 'pt_3', text: 'الخلاصة طويلة' },
    ],
  },
  { id: 'rev_007', studentId: 'stu_001', taskId: 'tsk_010', trainerId: 'trn_001', at: '2026-12-03T22:00:00+02:00', score: 5.2, quote: { before: '', mark: '', after: '' }, points: [] },
]

export const assessment: Assessment = {
  id: 'as_001',
  studentId: 'stu_001',
  takenAt: '2026-11-28T18:00:00+02:00',
  score: 66,
  outOf: 100,
  questionCount: 18,
  question: {
    id: 'q_007',
    index: 7,
    axis: 'التحقق من الفكرة',
    text: 'عميل محتمل قال «الفكرة حلوة، أنا شخصيًا هستخدمها». إيه أحسن خطوة بعد كلامه؟',
    options: [
      { id: 'o_1', text: 'أسأله عن آخر مرة دفع فلوس أو وقت عشان يحل المشكلة دي', selected: true },
      { id: 'o_2', text: 'أطلب منه يجرب النسخة الأولى ويقول رأيه' },
      { id: 'o_3', text: 'أسجّل إنه مهتم وأكمل على اللي بعده' },
      { id: 'o_4', text: 'أسأله هو متوقع الفكرة تنجح ولا لأ' },
    ],
    secondsLeft: 760,
  },
  axes: [
    { id: 'dax_market', name: 'فهم السوق', score: 80, note: 'أقوى نقطة عندك', band: 'high' },
    { id: 'dax_validate', name: 'التحقق من الفكرة', score: 45, note: 'من هنا نبدأ', band: 'low' },
    { id: 'dax_exec', name: 'التنفيذ والقياس', score: 50, note: 'هيتبني مع الأسابيع', band: 'low' },
    { id: 'dax_pitch', name: 'العرض والبيع', score: 62, note: 'متوسط', band: 'mid' },
  ],
}
