/** Every entity the LMS shows. Ids are stable strings; nothing here is UI text. */

export type Id = string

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
