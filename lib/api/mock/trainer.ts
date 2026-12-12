import type { Cohort, CohortStudentRow, GradeView, QueueItem, Trainer } from '@/lib/types'

/** Trainer-side mock data. Same shapes the real API will return. */
export const trainers: Trainer[] = [
  { id: 'trn_001', name: 'م. سلمى عبد الرحمن', badgeShort: 'سع', shortName: 'م. سلمى', title: 'مدربة · منتج' },
  { id: 'trn_002', name: 'م. طارق فؤاد', badgeShort: 'طو', shortName: 'م. طارق', title: 'مدرب · تسويق' },
]

export const currentTrainer: Trainer = trainers[0]

export const queue: QueueItem[] = [
  { id: 'qi_001', submissionId: 'sub_021', taskId: 'tsk_001', studentId: 'stu_002', studentName: 'يوسف عادل', taskTitle: 'تعريف الشريحة', version: 3, summary: 'نسخة معدّلة بعد ملاحظاتك', submittedAt: '2026-12-12T18:40:00+02:00', state: 'reviewing', lateDays: 2 },
  { id: 'qi_002', submissionId: 'sub_019', taskId: 'tsk_010', studentId: 'stu_003', studentName: 'نور مصطفى', taskTitle: '5 مقابلات عميل', version: 2, summary: 'ملاحظات المقابلات', submittedAt: '2026-12-13T14:10:00+02:00', state: 'reviewing', lateDays: 1 },
  { id: 'qi_003', submissionId: 'sub_020', taskId: 'tsk_002', studentId: 'stu_004', studentName: 'كريم رشاد', taskTitle: 'تعريف الشريحة', version: 1, summary: 'المسودة الأولى', submittedAt: '2026-12-13T20:05:00+02:00', state: 'reviewing', lateDays: 0 },
]

export const trainerCohorts: Cohort[] = [
  { id: 'coh_2026_12', name: 'دفعة ديسمبر 2026', badgeShort: 'د٢٥', trackId: 'trk_product', startsOn: '2026-12-01', endsOn: '2027-02-21', weeks: 12, currentWeek: 3, axisCount: 6, spanWeeks: 2, totalTasks: 12 },
]

export const todayReviews = { done: 2, total: 5 }

export const gradeDraft: GradeView = {
  submissionId: 'sub_021',
  studentName: 'يوسف عادل',
  taskTitle: 'تعريف الشريحة',
  version: 3,
  submittedAt: '2026-12-12T18:40:00+02:00',
  versionNote: 'النسخة التالتة · بعد ملاحظاتك على تسليم 2',
  body: [
    'تعريف الشريحة — النسخة المعدّلة',
    'الفئة: مؤسسين تقنيين عندهم منتج شغّال (بروتوتايب أو كود) ومحتاجين يتأكدوا إن في سوق بيطلب اللي بيعملوه، قبل ما يصرفوا على التسويق.',
    'المشكلة اللي بيحلوها: بيبنوا على إحساس، ومش عندهم دليل واحد إن حد مستعد يدفع.',
    'الدليل: 5 مقابلات، 3 منهم قالوا إنهم جرّبوا يبيعوا ومفيش حد دفع. الاقتباس اللي وقفت عنده: «عرضت على 20 حد، 2 بس سألوا عن السعر».',
  ],
  file: { name: 'تعريف-الشريحة-v3.pdf', sizeKb: 240 },
  rubric: [
    { id: 'rub_1', name: 'وضوح الفئة', hint: 'تقدر تشاور على 10 منهم وتسألهم؟', score: 7 },
    { id: 'rub_2', name: 'الدليل', hint: 'أرقام أو اقتباسات، مش إحساس', score: 6 },
    { id: 'rub_3', name: 'الفرق عن البديل', hint: 'البديل اللي بيستخدموه دلوقتي', score: null },
    { id: 'rub_4', name: 'الخطوة الجاية', hint: 'طلب واضح للطالب', score: null },
  ],
  maxPerAxis: 10,
  totalSoFar: 13,
  maxTotal: 40,
}

export const cohortStudents: CohortStudentRow[] = [
  { id: 'stu_001', name: 'يوسف عادل', trackName: 'مسار المنتج', doneTasks: 3, totalTasks: 4, score: 6.0, lateDays: 0, lastActiveAt: '2026-12-12T21:00:00+02:00' },
  { id: 'stu_002', name: 'نور مصطفى', trackName: 'مسار المنتج', doneTasks: 2, totalTasks: 4, score: 5.4, lateDays: 4, lastActiveAt: '2026-12-09T18:00:00+02:00' },
  { id: 'stu_003', name: 'كريم رشاد', trackName: 'مسار التصميم', doneTasks: 4, totalTasks: 4, score: 7.2, lateDays: 0, lastActiveAt: '2026-12-13T19:00:00+02:00' },
  { id: 'stu_004', name: 'سلمى فؤاد', trackName: 'مسار التصميم', doneTasks: 1, totalTasks: 4, score: 4.1, lateDays: 6, lastActiveAt: '2026-12-07T12:00:00+02:00' },
  { id: 'stu_005', name: 'محمود حسن', trackName: 'مسار التطوير', doneTasks: 3, totalTasks: 4, score: 6.4, lateDays: 0, lastActiveAt: '2026-12-13T10:00:00+02:00' },
  { id: 'stu_006', name: 'هدى سمير', trackName: 'مسار المنتج', doneTasks: 2, totalTasks: 4, score: 5.0, lateDays: 2, lastActiveAt: '2026-12-11T16:00:00+02:00' },
]
