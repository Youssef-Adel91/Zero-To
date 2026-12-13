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
  booked: string | null
}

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
  { id: 'd_20', label: 'السبت', day: '20' },
  { id: 'd_21', label: 'الأحد', day: '21' },
  { id: 'd_22', label: 'الاثنين', day: '22' },
  { id: 'd_23', label: 'الثلاثاء', day: '23' },
  { id: 'd_24', label: 'الأربعاء', day: '24' },
]

const SLOTS: AssessBookingView['slots'] = [
  { id: 's_11', time: '11:00 ص', state: 'free' },
  { id: 's_1230', time: '12:30 م', state: 'free' },
  { id: 's_14', time: '2:00 م', state: 'selected' },
  { id: 's_16', time: '4:00 م', state: 'free' },
  { id: 's_1730', time: '5:30 م', state: 'taken' },
  { id: 's_18', time: '6:00 م', state: 'free' },
  { id: 's_19', time: '7:00 م', state: 'free' },
  { id: 's_2030', time: '8:30 م', state: 'taken' },
]

const THRESHOLD = 60

let session: Session | null = null

function current(): Session {
  if (!session) {
    session = {
      story: SAMPLE_STORY,
      files: SAMPLE_FILES,
      answers: {},
      booked: null,
    }
  }
  return session
}

/** Reading detail per file, keyed by extension so a fresh upload still renders. */
function fileView(file: { name: string; sizeKb: number }, index: number): AssessAnalysisView['files'][number] {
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
  const stillReading = index === 2
  return {
    id: `file_${index + 1}`,
    name: file.name,
    meta: `${kind} · ${pages} · ${size}`,
    reading,
    pct: stillReading ? 62 : 100,
    state: stillReading ? 'reading' : 'done',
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
  }
  return { id: 'assess_01' }
}

export function getAnalysis(): AssessAnalysisView {
  const active = current()
  const files = active.files.map(fileView)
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

export function getBooking(): AssessBookingView {
  const active = current()
  return {
    monthLabel: 'ديسمبر 2026',
    timezone: 'بتوقيت القاهرة',
    days: DAYS.map((day) => ({ ...day, selected: day.id === 'd_22' })),
    slots: SLOTS.map((slot) => ({ ...slot })),
    summary: {
      day: 'الاثنين 22 ديسمبر',
      time: '2:00 م · 30 دقيقة',
      place: 'أونلاين · رابط في الميل',
      price: 'مجانية',
      note: 'بتقدر تأجّل أو تلغي قبلها بـ ٢٤ ساعة.',
    },
    booked: active.booked ? { day: 'الاثنين 22 ديسمبر', time: active.booked, place: 'أونلاين · رابط في الميل' } : null,
  }
}

export function bookAssessment(slotId: string): AssessBookingView {
  const active = current()
  const slot = SLOTS.find((item) => item.id === slotId)
  active.booked = slot ? slot.time : active.booked
  return getBooking()
}

export function resetAssessment(): void {
  session = null
}
