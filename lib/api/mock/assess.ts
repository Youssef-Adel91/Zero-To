/**
 * Development mock for the public assessment funnel.
 * One in-memory session per server process: the founder starts with a story and
 * files, the reader reports what it found, the questions adapt to the answers,
 * and the result decides the branch (book a call, or the basics first).
 * The copy that describes the founder's own business lives here; every label and
 * button lives in i18n.
 */
import type {
  AssessAnalysisView,
  AssessAnswerInput,
  AssessAnswerResult,
  AssessBookingView,
  AssessQuestionView,
  AssessResultView,
  AssessStartInput,
} from '@/lib/types'
import { UPLOAD_MAX_FILES } from '@/lib/uploads'
import { ApiError } from '../client'
import { resolveFile } from './uploads'

interface Session {
  story: string
  files: { name: string; sizeKb: number }[]
  answers: Record<string, { text: string; unsure: boolean }>
  booked: { dayId: string; slotId: string } | null
  /** When the founder started; drives the reading progress on step 2. */
  startedAt: number
}

/** How long the mock takes to read each file, one after the other. */
const READ_MS_PER_FILE = 1500

const SAMPLE_STORY =
  'إحنا شركة صغيرة، ٣ مؤسسين، بنعمل برنامج لإدارة عيادات الأسنان. عندنا ١٢ عيادة بتدفع اشتراك شهري، ' +
  'أغلبهم جم من كلام حد عننا مش من إعلانات. المشكلة إن اللي بيسأل بينسحب بعد أول مكالمة، ومش عارفين ليه بالظبط.'

const SAMPLE_FILES = [
  { name: 'deck-شركة-نواة.pdf', sizeKb: 2458 },
  { name: 'قائمة-الأسعار.xlsx', sizeKb: 84 },
  { name: 'سكرين-إعلانات.png', sizeKb: 1126 },
]

const FINDINGS = [
  {
    id: 'fnd_price',
    title: 'سعرين مختلفين لنفس الخطة',
    body: 'الـdeck بيقول ٤٠٠٠ في الشهر، وقائمة الأسعار فيها ٣٥٠٠ للعقد السنوي.',
  },
  {
    id: 'fnd_cac',
    title: 'مفيش رقم لتكلفة جلب العميل',
    body: 'مفيش في الملفات أي ذكر لتكلفة الإعلان أو عدد المكالمات اللي بتتحول لعميل.',
  },
  {
    id: 'fnd_segment',
    title: 'العميل الأساسي مش محدد',
    body: 'الـdeck بيستهدف «العيادات» عمومًا، وكلامك بيركز على عيادات الأسنان.',
  },
]

const QUESTIONS: Omit<AssessQuestionView, 'remaining'>[] = [
  {
    id: 'q_1',
    index: 1,
    count: 7,
    axis: 'الشريحة والسوق',
    text: 'مين بالظبط اللي بيدفع الاشتراك: صاحب العيادة، ولا مدير الحسابات، ولا حد تاني؟',
    why: 'بنيت السؤال على إنك كتبت «١٢ عيادة بتدفع اشتراك شهري» من غير ما تحدد مين بياخد القرار.',
  },
  {
    id: 'q_2',
    index: 2,
    count: 7,
    axis: 'الشريحة والسوق',
    text: 'العيادة اللي بتدفع معاك: كام كرسي، وكام موظف في الاستقبال؟',
    why: 'في ملف «deck-شركة-نواة.pdf» مفيش أي شريحة بتوصف حجم العيادة، وكلامك بيقول «عيادات صغيرة» من غير رقم.',
  },
  {
    id: 'q_3',
    index: 3,
    count: 7,
    axis: 'التحويل',
    text: 'قلت إن ١٢ عيادة جم من كلام حد عنكم. مين اللي بيعمل المكالمة الأولى، وإيه اللي بيقوله في أول دقيقتين؟',
    why: 'بنيت السؤال على اللي كتبته عن إن العملاء بيجوا من الترشيحات، وعلى الملف اللي مفيهوش أي شريحة عن طريقة البيع.',
  },
  {
    id: 'q_4',
    index: 4,
    count: 7,
    axis: 'التحويل',
    text: 'اللي بيسأل بيسيب المكالمة من غير خطوة واضحة بعدها. إيه آخر حاجة بتقولها قبل ما تقفل؟',
    why: 'ده أقوى احتمال عندك: العميل بيسأل ومش بيشتري، ومفيش خطوة مكتوبة بعد المكالمة.',
  },
  {
    id: 'q_5',
    index: 5,
    count: 7,
    axis: 'السعر',
    text: 'عندك ٤٠٠٠ في الشهر في الـdeck و٣٥٠٠ للعقد السنوي في قائمة الأسعار. إيه السعر اللي بتقوله فعلًا في المكالمة؟',
    why: 'الرقمين متضاربين في ملفين عندك، وده بيخلي العميل يقارن ويقل ثقته.',
  },
  {
    id: 'q_6',
    index: 6,
    count: 7,
    axis: 'النمو',
    text: 'تكلفة جلب العيادة الواحدة كام؟ لو مش عارف الرقم، إيه اللي بتحسبه دلوقتي؟',
    why: 'الملفات فيها عدد العيادات والإيراد، ومفيش أي رقم عن تكلفة العميل الجديد، وده اللي هيحدد تكبر بالترشيحات ولا بالإعلانات.',
  },
  {
    id: 'q_7',
    index: 7,
    count: 7,
    axis: 'النمو',
    text: 'لو جالك ٢٠ عيادة الشهر الجاي، مين اللي هيعمل الإعداد والتدريب، ومين اللي هيرد على الدعم؟',
    why: 'السؤال ده بيقيس جاهزية الفريق للنمو، وده اللي بيوقف الشركات عند نفس الرقم.',
  },
]

const GAPS = [
  {
    id: 'gap_handoff',
    title: 'مفيش طريقة واضحة لتحويل اللي بيسأل لعميل',
    body: 'اللي بيسأل بيختفي بعد أول مكالمة، ومفيش خطوة محددة بعدها.',
    quote: '«المشكلة إن اللي بيسأل بينسحب بعد أول مكالمة، ومش عارفين ليه بالظبط.»',
    source: 'من كلامك',
  },
  {
    id: 'gap_price',
    title: 'سعرين مختلفين لنفس الخطة',
    body: 'ده بيخلي العميل يسأل ويقارن، وبيقلل ثقته في السعر.',
    quote: '«٤٠٠٠ في الشهر» في الـdeck مقابل «٣٥٠٠ للعقد السنوي» في قائمة الأسعار.',
    source: 'من ملفك: deck-شركة-نواة.pdf · صفحة 3',
  },
  {
    id: 'gap_cac',
    title: 'مفيش رقم لتكلفة جلب العميل',
    body: 'من غير الرقم ده مش هتعرف تكبر بالترشيحات ولا بالإعلانات.',
    quote: 'الملفات فيها عدد العيادات والإيراد، ومفيش أي رقم عن تكلفة العميل الجديد.',
    source: 'من ملفك: قائمة-الأسعار.xlsx',
  },
]

const DAYS = [
  { id: 'd_20', label: 'السبت', day: '20', date: 'السبت 20 ديسمبر' },
  { id: 'd_21', label: 'الأحد', day: '21', date: 'الأحد 21 ديسمبر' },
  { id: 'd_22', label: 'الاثنين', day: '22', date: 'الاثنين 22 ديسمبر' },
  { id: 'd_23', label: 'الثلاثاء', day: '23', date: 'الثلاثاء 23 ديسمبر' },
  { id: 'd_24', label: 'الأربعاء', day: '24', date: 'الأربعاء 24 ديسمبر' },
]

const TIMES = [
  { key: '11', time: '11:00 ص' },
  { key: '1230', time: '12:30 م' },
  { key: '14', time: '2:00 م' },
  { key: '16', time: '4:00 م' },
  { key: '1730', time: '5:30 م' },
  { key: '18', time: '6:00 م' },
  { key: '19', time: '7:00 م' },
  { key: '2030', time: '8:30 م' },
]

/** Slots other founders already hold, per day. */
const TAKEN: Record<string, string[]> = {
  d_20: ['11', '14', '18'],
  d_21: ['1230', '1730'],
  d_22: ['1730', '2030'],
  d_23: ['11', '16', '19'],
  d_24: ['14', '2030'],
}

const DEFAULT_DAY = 'd_22'
const PLACE = 'أونلاين · رابط في الميل'

const slotId = (dayId: string, key: string) => `s_${dayId.slice(2)}_${key}`

const THRESHOLD = 60

let session: Session | null = null

function current(): Session {
  if (!session) {
    session = {
      story: SAMPLE_STORY,
      files: SAMPLE_FILES,
      answers: {},
      booked: null,
      startedAt: 0,
    }
  }
  return session
}

/** Reading detail per file, keyed by extension so a fresh upload still renders. */
function fileView(file: { name: string; sizeKb: number }, index: number, elapsed: number): AssessAnalysisView['files'][number] {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const kind = ext === 'pdf' ? 'PDF' : ext === 'xlsx' || ext === 'csv' ? 'XLS' : ext === 'png' || ext === 'jpg' ? 'IMG' : 'DOC'
  const pages = ext === 'pdf' ? '٦ صفحات' : ext === 'png' || ext === 'jpg' ? 'صورة' : 'صفحة واحدة'
  const size = file.sizeKb >= 1024 ? `${(file.sizeKb / 1024).toFixed(1)} ميجا` : `${file.sizeKb} كيلو`
  const reading =
    ext === 'pdf'
      ? 'بيقرأ: العرض، الشريحة المستهدفة، الأسعار'
      : ext === 'xlsx' || ext === 'csv'
        ? 'بيقرأ: بنود الاشتراك، الخصومات'
        : ext === 'png' || ext === 'jpg'
          ? 'بيقرأ: نص الإعلان، الأزرار، الأرقام'
          : 'بيقرأ: العناوين والأرقام'
  // Files are read in order; each one fills over READ_MS_PER_FILE.
  const pct = Math.max(0, Math.min(100, Math.round(((elapsed - index * READ_MS_PER_FILE) / READ_MS_PER_FILE) * 100)))
  return {
    id: `file_${index + 1}`,
    name: file.name,
    meta: `${kind} · ${pages} · ${size}`,
    reading,
    pct,
    state: pct >= 100 ? 'done' : 'reading',
  }
}

/** Same rule as the API: three non-empty lines at least. */
export const MIN_STORY_LINES = 3

export function startAssessment(input: AssessStartInput): { id: string } {
  const lines = input.story.split('\n').filter((line) => line.trim()).length
  if (lines < MIN_STORY_LINES) throw new ApiError(422, 'اكتب ٣ سطور على الأقل عشان نقدر نبني عليها أسئلة.', 'story_too_short')
  if (input.files.length > UPLOAD_MAX_FILES) throw new ApiError(422, 'أقصى عدد ملفات ٦.', 'too_many_files')
  const files = input.files.map(resolveFile)
  session = {
    story: input.story,
    // No files is a valid path: the reader works from the story alone.
    files,
    answers: {},
    booked: null,
    startedAt: Date.now(),
  }
  return { id: 'assess_01' }
}

export function getAnalysis(): AssessAnalysisView {
  const active = current()
  const elapsed = Date.now() - active.startedAt
  const files = active.files.map((file, index) => fileView(file, index, elapsed))
  return {
    files,
    findings: FINDINGS,
    questionsCount: QUESTIONS.length,
    reading: files.some((file) => file.state === 'reading'),
  }
}

export function getQuestion(): AssessQuestionView {
  const active = current()
  const answered = Object.keys(active.answers).length
  const next = QUESTIONS[Math.min(answered, QUESTIONS.length - 1)]
  return { ...next, index: Math.min(answered + 1, next.count), remaining: Math.max(next.count - answered - 1, 0) }
}

export function answerAssessment(input: AssessAnswerInput): AssessAnswerResult {
  const active = current()
  if (!QUESTIONS.some((question) => question.id === input.questionId)) {
    throw new ApiError(422, 'السؤال ده مش موجود.', 'unknown_question')
  }
  active.answers[input.questionId] = { text: input.text, unsure: input.unsure }
  return { question: getQuestion(), finished: isFinished() }
}

/** Drops the last answer so the founder can go back one question. */
export function backAssessment(): AssessQuestionView {
  const active = current()
  const ids = Object.keys(active.answers)
  const last = ids[ids.length - 1]
  if (last) delete active.answers[last]
  return getQuestion()
}

export function isFinished(): boolean {
  return Object.keys(current().answers).length >= QUESTIONS.length
}

export function getResult(): AssessResultView {
  const active = current()
  const answered = Object.keys(active.answers).length
  const confident = Object.values(active.answers).filter((answer) => !answer.unsure && answer.text.trim().length > 0).length
  // Confident answers on the whole set clear the bar; a lot of «مش متأكد» does not.
  const ratio = answered === 0 ? 0.72 : confident / QUESTIONS.length
  const value = Math.round(30 + ratio * 65)
  return {
    score: value,
    outOf: 100,
    band: value >= THRESHOLD ? 'above' : 'below',
    gaps: GAPS,
  }
}

/** GET /assess/booking?dayId=…: the slots of one day; the booked one shows as selected. */
export function getBooking(dayId?: string): AssessBookingView {
  const active = current()
  const day = DAYS.find((item) => item.id === (dayId ?? active.booked?.dayId)) ?? DAYS.find((item) => item.id === DEFAULT_DAY) ?? DAYS[0]
  const slots: AssessBookingView['slots'] = TIMES.map((item) => {
    const id = slotId(day.id, item.key)
    const state = active.booked?.slotId === id ? 'selected' : TAKEN[day.id]?.includes(item.key) ? 'taken' : 'free'
    return { id, time: item.time, state }
  })
  const booked = active.booked ? findSlot(active.booked.slotId) : null
  return {
    monthLabel: 'ديسمبر 2026',
    timezone: 'بتوقيت القاهرة',
    days: DAYS.map((item) => ({ id: item.id, label: item.label, day: item.day, selected: item.id === day.id })),
    slots,
    summary: {
      day: day.date,
      time: '30 دقيقة',
      place: PLACE,
      price: 'مجانية',
      note: 'بتقدر تأجّل أو تلغي قبلها بـ ٢٤ ساعة.',
    },
    booked: booked ? { day: booked.day.date, time: booked.time, place: PLACE } : null,
  }
}

function findSlot(id: string): { day: (typeof DAYS)[number]; time: string; key: string } | null {
  for (const day of DAYS) {
    const time = TIMES.find((item) => slotId(day.id, item.key) === id)
    if (time) return { day, time: time.time, key: time.key }
  }
  return null
}

/** POST /assess/booking: 422 for an unknown slot, 409 when someone else holds it. */
export function bookAssessment(id: string): AssessBookingView {
  const active = current()
  const slot = findSlot(id)
  if (!slot) throw new ApiError(422, 'الميعاد ده مش موجود.', 'unknown_slot')
  if (TAKEN[slot.day.id]?.includes(slot.key)) {
    throw new ApiError(409, 'الميعاد ده اتحجز من شوية. اختار ميعاد تاني.', 'slot_taken')
  }
  active.booked = { dayId: slot.day.id, slotId: id }
  return getBooking(slot.day.id)
}

export function resetAssessment(): void {
  session = null
}
