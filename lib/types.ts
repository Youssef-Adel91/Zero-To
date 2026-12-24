/** Every entity the LMS shows. Ids are stable strings; nothing here is UI text. */

export type Id = string

export type Role = 'student' | 'trainer' | 'admin'

/** Every sidebar destination. Labels live in i18n shell.nav. */
export type NavKey =
  | 'home' | 'tasks' | 'sessions' | 'submissions' | 'reports' | 'peers' | 'settings'
  | 'queue' | 'cohort' | 'overview' | 'cohorts' | 'payments'
  | 'assistant' | 'ai' | 'insights' | 'rubrics'
  | 'journey' | 'gate'

/** Identity, meter and nav badges shown in the sidebar for one role. GET /{scope}/shell. */
export interface ShellViewer {
  badgeAv: string
  badgeTitle: string
  badgeTrack: string
  badgeWeek: number
  meter: { done: number; total: number; weeksLeft: number; endsOn: string; lateStudents: number; oldestWait: string }
  user: { av: string; name: string }
  /** Small count next to a nav item (open tasks, queue length). Missing key = no badge. */
  counts: Partial<Record<NavKey, number>>
}

export type TaskState = 'open' | 'reviewing' | 'back' | 'graded'
export type SubmissionState = 'draft' | 'reviewing' | 'returned' | 'graded'
export type InvoiceState = 'paid' | 'due' | 'overdue'

export interface Student {
  id: Id
  name: string
  trackId: Id
  cohortId: Id
}

export interface Track {
  id: Id
  name: string
}

export interface Cohort {
  id: Id
  name: string
  /** Two-character badge shown in the sidebar, e.g. د٢٥. */
  badgeShort: string
  trackId: Id
  startsOn: string
  endsOn: string
  /** Total weeks in the programme. */
  weeks: number
  /** Week the cohort is in today. */
  currentWeek: number
  /** Number of learning axes in the programme. */
  axisCount: number
  /** Weeks each axis runs for. */
  spanWeeks: number
  /** Tasks planned for the whole programme. */
  totalTasks: number
}

/** A scored dimension of the student's progress. score is 0-10. */
export interface Axis {
  id: Id
  cohortId: Id
  name: string
  score: number
}

export interface Trainer {
  id: Id
  name: string
  /** Two-character badge shown in the sidebar. */
  badgeShort: string
  shortName: string
  title: string
}

export interface TaskStep {
  id: Id
  text: string
  state: 'done' | 'open'
  completedAt?: string
  /** Set when the step tracks a repeated action, e.g. 3 of 5 interviews. */
  progress?: { done: number; total: number }
}

export interface Task {
  id: Id
  cohortId: Id
  week: number
  title: string
  axisName?: string
  state: TaskState
  dueAt?: string
  gradedByTrainer?: boolean
  /** Marks the task the dashboard should surface as the current one. */
  isCurrent?: boolean
  brief?: string
  steps?: TaskStep[]
  returnedAt?: string
  submittedAt?: string
  gradedAt?: string
  score?: number
  note?: string
}

export interface Submission {
  id: Id
  taskId: Id
  version: number
  state: SubmissionState
  /** One line describing what this version contains. */
  summary?: string
  savedAt?: string
  submittedAt?: string
  score?: number
  note?: string
  missing?: string
  /** Id of the uploaded file attached to this version, from POST /uploads. */
  fileId?: Id
}

/** Body of POST /me/tasks/{taskId}/submissions. fileId is optional and comes from POST /uploads. */
export interface SubmitVersionInput {
  summary: string
  /** Optional details the trainer reads on the grading sheet. */
  body?: string
  fileId?: Id
}

/** Body of PATCH /trainer/submissions/{submissionId}/grade. score is 0-10. */
export interface GradeInput {
  score: number
  note: string
  /** Send it back for another version instead of grading it. */
  returnToStudent?: boolean
  /** One score per rubric criterion, kept with the version. */
  rubric?: { criterionId: Id; score: number }[]
}

/** Result of POST /me/steps/{id}: delta 1 ticks a step (or adds one to a counted step), -1 undoes. */
export interface StepProgressResult {
  stepId: Id
  done: boolean
  count: number
}

/** Body of POST /me/assessment/answers. */
export interface AssessmentAnswersInput {
  answers: { questionId: Id; optionId: Id }[]
}

export interface Session {
  id: Id
  cohortId: Id
  title: string
  trainerId: Id
  startsAt: string
  minutes: number
  mode: 'online' | 'in-person'
  taskId?: Id
  agenda?: string[]
  hasNotes?: boolean
  hasRecording?: boolean
  score?: number
}

export interface Review {
  id: Id
  studentId: Id
  taskId: Id
  trainerId: Id
  at: string
  score: number
  quote: { before: string; mark: string; after: string }
  points: { id: Id; text: string }[]
}

export interface AssessmentOption {
  id: Id
  text: string
  selected?: boolean
}

export interface AssessmentQuestion {
  id: Id
  index: number
  axis: string
  text: string
  options: AssessmentOption[]
  secondsLeft: number
}

export interface AssessmentAxis {
  id: Id
  name: string
  score: number
  note: string
  band: 'low' | 'mid' | 'high'
}

export interface Assessment {
  id: Id
  studentId: Id
  takenAt: string
  score: number
  outOf: number
  questionCount: number
  question: AssessmentQuestion
  axes: AssessmentAxis[]
}

export interface Invoice {
  id: Id
  cohortId: Id
  studentId: Id
  amount: number
  currency: string
  state: InvoiceState
  issuedAt: string
  /** Human invoice number, e.g. ZT-2026-0412. */
  invoiceNo?: string
  /** Billing period label, e.g. فاتورة نوفمبر. */
  period?: string
  dueAt?: string
  paidAt?: string
}

export interface QueueItem {
  id: Id
  submissionId: Id
  taskId: Id
  studentId: Id
  studentName: string
  taskTitle: string
  version: number
  summary: string
  submittedAt: string
  state: SubmissionState
  /** Days past the task due date when it was submitted. 0 means on time. */
  lateDays: number
}

// ---- API view models: what lib/api returns to the screens ----

export interface HomeSession {
  id: string
  startsAt: string
  minutes: number
  coach: string
  title: string
}

export interface HomeTaskStep {
  id: string
  text: string
  done: boolean
  completedAt?: string
  progress?: { done: number; total: number }
}

export interface HomeView {
  studentName: string
  trackName: string
  week: number
  weeks: number
  axisName: string
  lastSubmissionAt: string | null
  delta: number
  score: number
  tasksDone: number
  tasksTotal: number
  nextSession: HomeSession | null
  currentTask: {
    id: string
    week: number
    title: string
    brief: string
    dueDays: number
    submissionsCount: number
    gradedByTrainer: boolean
    progressPct: number
    steps: HomeTaskStep[]
  } | null
  timeline: { weeks: number; currentWeek: number; axisName: string; axisCount: number }
  review: {
    id: string
    at: string
    score: number
    quote: { before: string; mark: string; after: string }
    points: number
    /** What the coach wrote; null when nothing. */
    note?: string | null
    coachName: string
    coachRole: string
  } | null
  axes: { id: string; name: string; score: number }[]
}

export interface TaskListItemView {
  id: string
  title: string
  state: TaskState
  dueDays: number | null
  hasDraft: boolean
  started: boolean
  returnedAt: string | null
  submittedAt: string | null
  score: number | null
  note: string | null
  isActive: boolean
}

export interface TaskVersionView {
  id: string
  version: number
  state: 'draft' | 'reviewing' | 'returned' | 'graded'
  savedAt: string | null
  submittedAt: string | null
  score: number | null
  note: string | null
  missing: string | null
}

export interface TasksView {
  counts: { open: number; late: number; back: number; reviewing: number; graded: number }
  groups: { key: 'open' | 'back' | 'reviewing'; items: TaskListItemView[] }[]
  detail: {
    id: string
    week: number
    axisName: string
    title: string
    dueDays: number
    brief: string
    versions: TaskVersionView[]
  } | null
}

export interface TrainerQueueView {
  trainerId: string
  items: {
    id: string
    submissionId: string
    studentName: string
    taskTitle: string
    version: number
    summary: string
    lateDays: number
    submittedAt: string
    waitingHours: number
  }[]
}

export interface AdminAction {
  id: string
  title: string
  meta: string
  cta: string
}

export interface AdminOverviewView {
  cohorts: { id: string; name: string; students: number; week: number; weeks: number }[]
  invoices: { id: string; amount: number; currency: string; state: string; issuedAt: string }[]
  collected: number
  outstanding: number
  students: { active: number; total: number; inactiveFiveDays: number }
  lateSubmissions: { count: number; tasks: number; oldestDays: number }
  duePayments: { count: number; amount: number; currency: string }
  actions: AdminAction[]
}

export interface SessionView {
  id: string
  startsAt: string
  minutes: number
  coach: string
  title: string
  agenda: string[]
  prepTask: string | null
  /** Meeting link, https only; null until the admin sets one. */
  joinUrl: string | null
}

export interface SessionsView {
  upcoming: SessionView | null
  past: {
    id: string
    startsAt: string
    title: string
    coach: string
    minutes: number
    hasNotes: boolean
    hasRecording: boolean
    score: number | null
  }[]
}

export interface SubmissionRowView {
  id: string
  version: number
  state: 'draft' | 'reviewing' | 'returned' | 'graded'
  summary: string
  at: string | null
  score: number | null
  hasNotes: boolean
  /** The coach's note on this version. */
  note?: string | null
}

export interface SubmissionsView {
  counts: { all: number; reviewing: number; returned: number; graded: number }
  groups: { taskId: string; taskTitle: string; dueAt: string | null; rows: SubmissionRowView[] }[]
}

export interface AssessmentView {
  score: number
  outOf: number
  /** What the result screen offers next. */
  firstWeek: { tasks: number; dueAt: string }
  question: {
    id: string
    index: number
    count: number
    axis: string
    text: string
    options: { id: string; text: string; selected: boolean }[]
    secondsLeft: number
    progressPct: number
  }
  axes: { id: string; name: string; score: number; note: string; band: 'low' | 'mid' | 'high' }[]
}

/** The student dashboard payload. */
export type DashboardView = HomeView

export interface GradeRubricRow {
  id: string
  name: string
  hint: string
  /** null until the trainer scores this row. */
  score: number | null
  /** Highest score on this row (10 unless the track's rubric says less). */
  maxScore?: number
  /** The track criterion this row follows; null when it follows none. */
  trackCriterionId?: string | null
  /** The track criterion's weight; null when the row has none. */
  weight?: number | null
}

export type CriterionEvidenceStatus = 'scored' | 'insufficient_evidence'
export type GradingRunStatus = 'ok' | 'invalid_output' | 'refused' | 'error'

/** One criterion of an AI grading draft. */
export interface AiGradingDraftRow {
  /** The task's own rubric row this criterion fills; null when the task has none. */
  taskCriterionId: string | null
  key: string
  label: string
  status: CriterionEvidenceStatus
  /** null when the submission shows no evidence for the criterion. */
  score: number | null
  maxScore: number
  weight: number
  passed: boolean | null
  /** Copied word for word from the submission. */
  evidence: string | null
  /**
   * Where the quote is from: 'text' the typed submission, 'file_text' the text
   * of an attached Office or text file (both checked word for word), 'file' a
   * PDF or image the model read (not checkable in code: the trainer checks it).
   * Missing on runs made before files were read.
   */
  evidenceSource?: 'text' | 'file_text' | 'file' | null
  reason: string
}

/** How the run read the student's attached file. No file bytes or text. */
export interface AiDraftAttachment {
  name: string
  mimeType?: string
  sizeBytes?: number
  kind: 'document' | 'image' | 'text' | 'unreadable'
  pages?: number | null
  textChars?: number | null
  truncated?: boolean
  /** Why it was not read. */
  note?: string | null
}

/** The latest AI draft for a submission. A draft never grades anything by itself. */
export interface AiGradingDraft {
  runId: string
  status: GradingRunStatus
  error: string | null
  createdAt: string
  model: string | null
  promptVersion: string
  /** Weighted 0-10 score over the criteria that had evidence; computed in code. */
  score10: number | null
  weightedTotal: number | null
  maxTotal: number | null
  /** Share of the rubric's weight that had evidence, 0 to 1. */
  coverage: number | null
  /** The attached file as the run read it; null when nothing was attached. */
  attachment?: AiDraftAttachment | null
  criteria: AiGradingDraftRow[]
}

/** Everything the grading screen needs for one submission. */
export interface GradeView {
  submissionId: string
  studentName: string
  taskTitle: string
  version: number
  submittedAt: string
  versionNote: string
  body: string[]
  file: { name: string; sizeKb: number } | null
  rubric: GradeRubricRow[]
  maxPerAxis: number
  totalSoFar: number
  maxTotal: number
  /** The latest AI draft, if one was made. */
  aiDraft?: AiGradingDraft | null
}

export interface AdminRubricCriterion {
  id: string
  key: string
  position: number
  label: string
  weight: number
  maxScore: number
  requiredEvidence: string
  passAt: number
  rules: string[]
  active: boolean
  updatedAt: string
}

export interface AdminRubricsView {
  tracks: { id: string; name: string; weightTotal: number; criteria: AdminRubricCriterion[] }[]
}

export interface RubricCriterionInput {
  trackId: string
  /** null adds a new criterion. */
  id: string | null
  key: string
  label: string
  weight: number
  maxScore: number
  requiredEvidence: string
  passAt: number
  rules: string[]
  active: boolean
}

export interface AdminMaterialView {
  material: { id: string; week: number | null; title: string; body: string; active: boolean }[]
  references: { week: number; taskPosition: number; taskTitle: string; body: string | null }[]
}

export interface MaterialInput {
  trackId: string
  id: string | null
  week: number | null
  title: string
  body: string
  active: boolean
}

export interface GradingRunRow {
  id: string
  createdAt: string
  surface: 'trainer_draft' | 'student_feedback' | 'eval'
  status: GradingRunStatus
  error: string | null
  model: string | null
  promptVersion: string
  latencyMs: number | null
  inputTokens: number | null
  outputTokens: number | null
  costUsd: number | null
  score10: number | null
  coverage: number | null
  taskTitle: string
  studentName: string
  /** Set when the trainer sent this draft's submission (graded or returned). */
  sentAt?: string | null
  sentScore?: number | null
  editedCriteria?: number | null
  /** True when every criterion score and the final score were sent as the draft had them. */
  sentUnchanged?: boolean | null
}

export interface GradingRunsView {
  runs: GradingRunRow[]
  totals: { runs: number; costUsd: number; failed: number; draftsSent: number; sentUnchanged: number }
}

export interface CohortStudentRow {
  id: string
  name: string
  trackName: string
  doneTasks: number
  totalTasks: number
  score: number
  /** Days late on the oldest open submission. 0 means on track. */
  lateDays: number
  lastActiveAt: string
}

export interface CohortView {
  cohortName: string
  students: CohortStudentRow[]
  tracks: { name: string; count: number }[]
  needsAttention: number
}

export interface PaymentRow {
  id: string
  invoiceNo: string
  studentName: string
  cohortName: string
  period: string
  amount: number
  currency: string
  state: 'paid' | 'due' | 'overdue'
  issuedAt: string
  dueAt: string
  paidAt: string | null
  daysOverdue: number
}

export interface PaymentsView {
  rows: PaymentRow[]
  collected: number
  outstanding: number
  currency: string
}

export interface AdminCohortRow {
  id: string
  name: string
  startsOn: string
  endsOn: string
  status: 'running' | 'enrolling' | 'finished'
  week: number
  weeks: number
  seats: number
  seatsTotal: number
  collected: number
  outstanding: number
  currency: string
  needsAttention: number
}

// ---- Uploads (binary) ----

/** A file the API stored. Returned by POST /uploads; other requests refer to it by id. */
export interface UploadedFile {
  id: Id
  name: string
  sizeKb: number
  mimeType: string
}

/** Machine codes for a rejected upload: 413, 415, 422, or a failed request. */
export type UploadErrorCode = 'file_too_large' | 'unsupported_type' | 'file_missing' | 'too_many_uploads' | 'upload_failed'

/** What the upload server action hands back to the screen. */
export type UploadResult = { ok: true; file: UploadedFile } | { ok: false; code: UploadErrorCode }

/** What the reserve step hands back so the browser can upload directly to Supabase Storage. */
export type ReserveUploadResult =
  | { ok: true; id: Id; path: string; token: string; mimeType: string }
  | { ok: false; code: UploadErrorCode }

// ---- Public assessment funnel (no auth, no role) ----

export type AssessFileState = 'reading' | 'done'

export interface AssessFileView {
  id: string
  name: string
  /** Human meta line: kind, pages and size, e.g. PDF · ٦ صفحات · ٢.٤ ميجا. */
  meta: string
  /** What the reader is pulling out of this file. */
  reading: string
  /** 0-100 reading progress. */
  pct: number
  state: AssessFileState
}

export interface AssessFindingView {
  id: string
  title: string
  body: string
}

/** Step 2: what the reader is doing with the story and the files. */
export interface AssessAnalysisView {
  files: AssessFileView[]
  findings: AssessFindingView[]
  /** How many adaptive questions the reading produced. */
  questionsCount: number
  /** True while at least one file is still being read. */
  reading: boolean
}

/** Step 3: one adaptive question per screen. */
export interface AssessQuestionView {
  id: string
  index: number
  count: number
  axis: string
  text: string
  /** Why this question exists, naming the story or the file it came from. */
  why: string
  /** Questions left after this one. */
  remaining: number
}

export interface AssessGapView {
  id: string
  title: string
  body: string
  /** Verbatim line from the founder's story or file. */
  quote: string
  /** Where the quote comes from: من كلامك, من ملفك: deck.pdf · صفحة 3. */
  source: string
}

/** Step 4: the score and the three gaps. The screen picks the branch by band. */
export interface AssessResultView {
  score: number
  outOf: number
  /** above → book a call; below → the explicit message plus the alternative path. */
  band: 'above' | 'below'
  gaps: AssessGapView[]
}

export interface AssessDayView {
  id: string
  /** Weekday name, e.g. الاثنين. */
  label: string
  /** Day of the month as a string, e.g. 22. */
  day: string
  selected: boolean
}

export interface AssessSlotView {
  id: string
  time: string
  state: 'free' | 'taken' | 'selected'
}

/** Step 5: picking a slot, and the confirmation once it is booked. */
export interface AssessBookingView {
  monthLabel: string
  timezone: string
  days: AssessDayView[]
  slots: AssessSlotView[]
  summary: { day: string; time: string; place: string; price: string; note: string }
  booked: { day: string; time: string; place: string } | null
}

/**
 * A file attached to the assessment: an uploaded file by its id (POST /uploads),
 * or the older name-and-size metadata. The API accepts both.
 */
export type AssessFileRef = { id: Id } | { name: string; sizeKb: number }

/** What the intro screen sends when the founder starts. */
export interface AssessStartInput {
  story: string
  files: AssessFileRef[]
}

/** Why the intro step refused to start; the screen maps each code to its i18n line. */
export type AssessStartErrorCode = 'story_too_short' | 'too_many_files' | 'start_failed'

/** State the intro form keeps between submits (server action with useFormState). */
export interface AssessStartState {
  error: AssessStartErrorCode | null
}

/** Why booking failed; the screen maps each code to its i18n line. */
export type AssessBookErrorCode = 'no_slot' | 'slot_taken' | 'book_failed'

export interface AssessBookState {
  error: AssessBookErrorCode | null
}

/** The next question, and whether the last one was just answered. */
export interface AssessAnswerResult {
  question: AssessQuestionView
  finished: boolean
}

export interface AssessAnswerInput {
  questionId: string
  text: string
  /** The founder picked «مش متأكد من الإجابة». */
  unsure: boolean
}

// ---- AI surfaces ----

export interface AiMessageView {
  id: string
  from: 'assistant' | 'me'
  text: string
  /** The assistant had no data for the answer, said «مش متأكد» and passed the question to a person. */
  handoff?: boolean
}

/** One step the assistant took while answering: a model call or a tool it used. */
export interface AiTraceStep {
  id: string
  kind: 'model' | 'tool'
  name: string
  ms: number
  costUsd: number
}

/** Full record of one conversation: every step, the time it took and what it cost against its cap. */
export interface AiTrace {
  conversationId: string
  steps: AiTraceStep[]
  totalMs: number
  costUsd: number
  capUsd: number
}

/** open: the assistant still answers. capped: the conversation hit its cost cap and stopped. */
export type AiConversationState = 'open' | 'capped'

export interface AiAskInput {
  conversationId: string
  text: string
}

export type AiAskErrorCode = 'empty' | 'capped' | 'ask_failed' | 'feedback_off' | 'no_draft' | 'feedback_limit' | 'stale_draft' | 'feedback_failed'

export interface AiAskState {
  error: AiAskErrorCode | null
}

export interface AiStudentView {
  task: {
    title: string
    meta: string
    tag: string
    due: string
    brief: string
    steps: { id: string; text: string; state: 'done' | 'open'; note: string }[]
    progressPct: number
    foot: string
  }
  assistant: AiAssistantView
}

export interface AiAssistantView {
  conversationId: string
  state: AiConversationState
  messages: AiMessageView[]
  chips: string[]
  trace: AiTrace
}

export interface AiCoachView {
  studentName: string
  /** The submission the draft was built on; null when the queue is empty. */
  submissionId: string | null
  taskTitle: string
  meta: string
  quote: { text: string; source: string }
  criteria: { id: string; text: string; state: 'clear' | 'missing'; note: string }[]
  /** suggestedScore is 0 to 10, only when every criterion already has a score. */
  draft: { score: string; text: string; suggestedScore: number | null }
  note: AiMessageView
  trace: AiTrace
}

export interface AiAdminView {
  meta: string
  kpis: { id: 'onTime' | 'late' | 'atRisk'; value: string; unit: string; foot: string; trend: string | null }[]
  summary: { body: string; foot: string }
  actions: { id: string; initials: string; title: string; body: string }[]
  trace: AiTrace
}

// ---- Cohort mates, account, admin tools ----

export interface PeersView {
  cohortName: string
  peers: { id: string; name: string; initials: string; submitted: number; isMe: boolean }[]
  trainers: { id: string; name: string; initials: string; title: string }[]
}

export interface AccountView {
  name: string
  /** null in the demo, where nobody signs in. */
  email: string | null
}

export interface CreateCohortInput {
  sourceId: string
  name: string
  startsOn: string
}

export type FormErrorCode =
  | 'invalid_name' | 'invalid_start' | 'name_taken' | 'cohort_not_found'
  | 'user_not_found' | 'is_admin' | 'has_submissions' | 'invalid_url' | 'session_not_found' | 'failed'

export interface FormState {
  error: FormErrorCode | null
  done?: boolean
}

/** A session from today on, as the admin sets its join link. */
export interface AdminSessionRow {
  id: Id
  title: string
  startsAt: string
  cohortName: string
  trainerName: string | null
  joinUrl: string | null
}

// ---- Task submission form ----

export type SubmitTaskErrorCode = 'summary_missing' | 'body_too_long' | 'version_in_review' | 'file_too_large' | 'unsupported_type' | 'too_many_uploads' | 'failed'

export interface SubmitTaskState {
  error: SubmitTaskErrorCode | null
  sent?: boolean
}

// ---- Sign-in ----

export type AuthErrorCode =
  | 'invalid'
  | 'missing'
  | 'weak'
  | 'taken'
  | 'unconfirmed'
  | 'mismatch'
  | 'same_password'
  | 'failed'
  | 'disabled'

export interface AuthState {
  error: AuthErrorCode | null
  /** check_email: a confirmation email went out (screen 06). reset_sent: a reset link went out (screen 08). */
  notice?: 'check_email' | 'reset_sent'
  /** The address an email was sent to, shown back on 06 and 08. */
  email?: string
  /** Seconds before another email may be requested; set when a resend came too soon. */
  retryIn?: number
  /** Bumped on every successful send so the client restarts its countdown. */
  sentAt?: number
}
