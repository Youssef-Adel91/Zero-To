/**
 * Development mock for the three AI surfaces: the student's task assistant, the
 * coach's draft feedback, and the admin weekly insights. The copy that talks
 * about a specific student or cohort lives here; labels live in i18n.
 */
import type { AiAdminView, AiCoachView, AiStudentView, AiTrace, AiTraceStep } from '@/lib/types'

/** Builds a trace from its steps so the totals always match them. */
export function trace(conversationId: string, steps: AiTraceStep[], capUsd: number): AiTrace {
  return {
    conversationId,
    steps,
    totalMs: steps.reduce((sum, step) => sum + step.ms, 0),
    costUsd: Number(steps.reduce((sum, step) => sum + step.costUsd, 0).toFixed(4)),
    capUsd,
  }
}

/** The seed conversation; lib/api/mock/assistant.ts copies it per client. */
export const aiStudent: AiStudentView = {
  task: {
    title: 'تحديد شريحة العميل',
    meta: 'الأسبوع 3 · مسار المنتج · مستحق النهاردة',
    tag: 'شغّالة',
    due: 'باقي 5 ساعات',
    brief: 'المطلوب جملتين بس: مين اللي بيعاني، وإيه الوجع بالظبط. من غير كلام عام زي «الشركات الصغيرة».',
    steps: [
      { id: 'st_1', text: 'اقرأ الجلسة: إزاي بنختار الشريحة', state: 'done', note: 'تم' },
      { id: 'st_2', text: 'اختار شركة من الدفعة واكتب 3 ملاحظات', state: 'done', note: 'تم' },
      { id: 'st_3', text: 'اكتب الشريحة + جملة المشكلة', state: 'open', note: 'دلوقتي' },
      { id: 'st_4', text: 'سلّم قبل 11:59 م', state: 'open', note: '—' },
    ],
    progressPct: 50,
    foot: 'المساعد فاتح جنبك: بيسأل ويشرح، ومش بيكتب الحل مكانك.',
  },
  assistant: {
    messages: [
      {
        id: 'm_1',
        from: 'assistant',
        text: 'قبل ما تبدأ، الفرق بين «الشريحة» و«العميل» بيوقّع ناس كتير. تحب أشرحه بمثال من شركة تانية؟',
      },
      { id: 'm_2', from: 'me', text: 'أيوه، بس مش عايز الإجابة جاهزة.' },
      {
        id: 'm_3',
        from: 'assistant',
        text: 'تمام، مش هديك إجابة. السؤال اللي بيوصلك ليها: مين اللي بيتعذّب من المشكلة، ومين اللي بيدفع؟ اكتب جملة لكل واحد. لو مش عارف، سيبها فاضية وأنا هسألك سؤال تاني.',
      },
      {
        id: 'm_4',
        from: 'assistant',
        text: 'ملاحظة على اللي كتبته: «العيادات الصغيرة» دي فئة مش شريحة. جرّب تحدد: عيادة كام كرسي، ومين اللي بياخد قرار الشراء فيها.',
      },
    ],
    chips: ['اشرحلي الخطوة 3', 'مثال على شريحة', 'إيه الفرق عن persona؟'],
    conversationId: 'conv_seed',
    state: 'open',
    trace: trace('conv_seed', [], 0.05),
  },
}

export const aiCoach: AiCoachView = {
  studentName: 'أحمد سيد',
  submissionId: 'sub_021',
  taskTitle: 'تحديد شريحة العميل',
  meta: 'أحمد سيد · الأسبوع 3 · اتسلّم النهاردة 9:12 ص',
  quote: {
    text: '«الشريحة: عيادة أسنان بكرسيّن لثلاث كراسي، صاحبها بيشتغل في الاستقبال بنفسه. المشكلة: بيضيّع 30% من المواعيد لأن التأكيد بيتم بالتليفون، وبيخسر 6 آلاف جنيه في الشهر.»',
    source: 'من تسليمه · شريحة-عميل-أحمد.pdf',
  },
  criteria: [
    { id: 'cr_1', text: 'الشريحة محددة برقم مش وصف عام', state: 'clear', note: 'واضح' },
    { id: 'cr_2', text: 'المشكلة مكتوبة بالفلوس مش بالوصف', state: 'clear', note: 'واضح' },
    { id: 'cr_3', text: 'ذكر مين اللي بياخد قرار الشراء', state: 'missing', note: 'ناقص' },
  ],
  draft: {
    score: '68/100 مقترح',
    suggestedScore: 6.8,
    text: 'أحمد، الشريحة عندك محددة كويس (عدد الكراسي + الوجع بالفلوس)، وده أقوى جزء في التسليم. اللي ناقص: مين اللي بياخد قرار الشراء، صاحب العيادة ولا مدير الحسابات؟ من غير النقطة دي الخطة التسويقية هتضرب في الفراغ. جرّب تكتبها في سطر واحد وتسلّم تاني.',
  },
  note: {
    id: 'm_c1',
    from: 'assistant',
    text: 'ده اقتباس من كلامه دعم التقييم: «بيخسر 6 آلاف جنيه في الشهر». عايز أضيف سؤال متابعة عن القرار؟',
  },
  trace: trace(
    'conv_coach_sub_ahmed_w3',
    [
      { id: 't_1', kind: 'tool', name: 'read_submission', ms: 120, costUsd: 0 },
      { id: 't_2', kind: 'tool', name: 'read_rubric', ms: 40, costUsd: 0 },
      { id: 't_3', kind: 'model', name: 'draft_feedback', ms: 2300, costUsd: 0.011 },
    ],
    0.05,
  ),
}

export const aiAdmin: AiAdminView = {
  meta: 'دفعة ديسمبر 2026 · 20 طالب · 12 في المسار · الأسبوع 3 من 12',
  kpis: [
    { id: 'onTime', value: '68%', unit: '', foot: 'عن الأسبوع اللي فات', trend: '↑ 6 نقاط' },
    { id: 'late', value: '3', unit: 'من 20', foot: 'أحمد سيد · مريم فؤاد · خالد منصور', trend: null },
    { id: 'atRisk', value: '2', unit: '', foot: 'سكورهم تحت 50 لجلستين ورا بعض', trend: null },
  ],
  summary: {
    body: 'الأسبوع 3 أحسن من 2 في الالتزام: 68% سلّموا في الوقت بعد ما كان 62%. التحسن كله جاي من مسار النمو (9 من 12 سلّموا)، بينما مسار المنتج واقف عند 4 من 8. التلاتة المتأخرين كلهم ما حضروش جلسة الأسبوع 2، وده أقوى إشارة عندنا للانسحاب. مريم فؤاد وخالد منصور سكورهم نزل تحت 50 مرتين ورا بعض، والتدخل دلوقتي أرخص من استرجاعهم بعد أسبوعين.',
    foot: 'الأرقام دي محسوبة من 20 تسليم و12 حضور جلسة في نفس الأسبوع. مفيش رقم هنا مش موجود في الدفعة.',
  },
  actions: [
    {
      id: 'a_1',
      initials: 'أح',
      title: 'أحمد سيد — مكالمة 15 دقيقة',
      body: 'متأخر في تسليمين، وحضر جلسة الأسبوع 2. محتاج يعرف إن التأخير مش هيسقطه.',
    },
    {
      id: 'a_2',
      initials: 'مر',
      title: 'مريم فؤاد — مراجعة مع المرشدة',
      body: 'سكور 46 في تسليمين ورا بعض، والملاحظات بتتكرر في نفس النقطة.',
    },
    {
      id: 'a_3',
      initials: 'خا',
      title: 'خالد منصور — تذكير حضور',
      body: 'غايب عن جلستين، والتسليم اللي سلّمه متأخر 3 أيام.',
    },
  ],
  trace: trace(
    'conv_admin_cohort_dec26_w3',
    [
      { id: 't_1', kind: 'tool', name: 'cohort_submissions', ms: 210, costUsd: 0 },
      { id: 't_2', kind: 'tool', name: 'cohort_attendance', ms: 160, costUsd: 0 },
      { id: 't_3', kind: 'model', name: 'weekly_summary', ms: 3100, costUsd: 0.018 },
    ],
    0.05,
  ),
}
