/**
 * Typed API layer. Every screen imports from here; the fetch implementation
 * lives in client.ts and the development mock in mock/adapter.ts.
 * NEXT_PUBLIC_API_MODE=live forces the real API even in development.
 */
import { http } from './client'
import type {
  AdminCohortRow,
  AiAdminView,
  AiAskInput,
  AiAssistantView,
  AiCoachView,
  AiStudentView,
  AssessAnalysisView,
  AssessAnswerInput,
  AssessAnswerResult,
  AssessBookingView,
  AssessQuestionView,
  AssessResultView,
  AssessStartInput,
  AdminOverviewView,
  AssessmentAnswersInput,
  AssessmentView,
  CohortView,
  DashboardView,
  GradeInput,
  GradeView,
  PaymentsView,
  Role,
  SessionsView,
  ShellViewer,
  SubmissionsView,
  Submission,
  SubmitVersionInput,
  TasksView,
  TrainerQueueView,
  UploadedFile,
} from '@/lib/types'

export { ApiError } from './client'

// Live by default in production. NEXT_PUBLIC_API_MODE=mock keeps the mock for
// design review builds; NEXT_PUBLIC_API_MODE=live forces the real API in dev.
const mode = process.env.NEXT_PUBLIC_API_MODE
const useMock = mode === 'mock' || (mode !== 'live' && process.env.NODE_ENV !== 'production')

/** Loaded only in development; production builds drop this branch. */
async function mock() {
  return import('./mock/adapter')
}

/** API scope per role: /me for the student, /trainer, /admin. */
const SCOPE: Record<Role, string> = { student: '/me', trainer: '/trainer', admin: '/admin' }

/** Sidebar identity, meter and nav counts for the signed-in role. */
export async function getShell(role: Role): Promise<ShellViewer> {
  if (useMock) return (await mock()).getShell(role)
  return http.get<ShellViewer>(`${SCOPE[role]}/shell`)
}

export async function getDashboard(): Promise<DashboardView> {
  if (useMock) return (await mock()).getDashboard()
  return http.get<DashboardView>('/me/dashboard')
}

export async function getTasks(): Promise<TasksView> {
  if (useMock) return (await mock()).getTasks()
  return http.get<TasksView>('/me/tasks')
}

export async function submitVersion(taskId: string, body: SubmitVersionInput): Promise<Submission> {
  if (useMock) return (await mock()).submitVersion(taskId, body)
  return http.post<Submission>(`/me/tasks/${taskId}/submissions`, body)
}

export async function getSessions(): Promise<SessionsView> {
  if (useMock) return (await mock()).getSessions()
  return http.get<SessionsView>('/me/sessions')
}

export async function getSubmissions(): Promise<SubmissionsView> {
  if (useMock) return (await mock()).getSubmissions()
  return http.get<SubmissionsView>('/me/submissions')
}

export async function getAssessment(): Promise<AssessmentView> {
  if (useMock) return (await mock()).getAssessment()
  return http.get<AssessmentView>('/me/assessment')
}

export async function submitAssessment(body: AssessmentAnswersInput): Promise<AssessmentView> {
  if (useMock) return (await mock()).submitAssessment(body)
  return http.post<AssessmentView>('/me/assessment/answers', body)
}

export async function getQueue(): Promise<TrainerQueueView> {
  if (useMock) return (await mock()).getQueue()
  return http.get<TrainerQueueView>('/trainer/queue')
}

export async function getGrade(submissionId: string): Promise<GradeView> {
  if (useMock) return (await mock()).getGrade(submissionId)
  return http.get<GradeView>(`/trainer/submissions/${submissionId}/grade`)
}

export async function getSubmission(submissionId: string): Promise<Submission> {
  if (useMock) return (await mock()).getSubmission(submissionId)
  return http.get<Submission>(`/trainer/submissions/${submissionId}`)
}

export async function gradeSubmission(submissionId: string, body: GradeInput): Promise<Submission> {
  if (useMock) return (await mock()).gradeSubmission(submissionId, body)
  return http.patch<Submission>(`/trainer/submissions/${submissionId}/grade`, body)
}

export async function getCohort(cohortId: string): Promise<CohortView> {
  if (useMock) return (await mock()).getCohort(cohortId)
  return http.get<CohortView>(`/trainer/cohorts/${cohortId}`)
}

export async function getOverview(): Promise<AdminOverviewView> {
  if (useMock) return (await mock()).getOverview()
  return http.get<AdminOverviewView>('/admin/overview')
}

export async function getPayments(): Promise<PaymentsView> {
  if (useMock) return (await mock()).getPayments()
  return http.get<PaymentsView>('/admin/payments')
}

export async function getCohorts(): Promise<AdminCohortRow[]> {
  if (useMock) return (await mock()).getCohorts()
  return http.get<AdminCohortRow[]>('/admin/cohorts')
}

// ---- Uploads ----

/**
 * POST /uploads: one binary file as multipart/form-data under the field `file`.
 * Returns the stored file; later requests refer to it by id. Rejects with
 * ApiError 413 (too large), 415 (type not allowed) or 422 (no file).
 */
export async function uploadFile(file: File): Promise<UploadedFile> {
  if (useMock) return (await mock()).uploadFile(file)
  const body = new FormData()
  body.append('file', file, file.name)
  return http.postForm<UploadedFile>('/uploads', body)
}

// ---- Public assessment funnel: no auth, no role ----

/** Step 1: the founder's story plus the files they chose to attach. */
export async function startAssessment(input: AssessStartInput): Promise<{ id: string }> {
  if (useMock) return (await mock()).startAssessment(input)
  return http.post<{ id: string }>('/assess/sessions', input)
}

/** Step 2: what the reader is pulling out of each file. */
export async function getAssessmentAnalysis(): Promise<AssessAnalysisView> {
  if (useMock) return (await mock()).getAssessmentAnalysis()
  return http.get<AssessAnalysisView>('/assess/analysis')
}

/** Step 3: the current adaptive question. */
export async function getAssessmentQuestion(): Promise<AssessQuestionView> {
  if (useMock) return (await mock()).getAssessmentQuestion()
  return http.get<AssessQuestionView>('/assess/questions')
}

export async function answerAssessment(input: AssessAnswerInput): Promise<AssessAnswerResult> {
  if (useMock) return (await mock()).answerAssessment(input)
  return http.post<AssessAnswerResult>('/assess/answers', input)
}

/** Back one question: the last answer is dropped and the question comes back. */
export async function backAssessment(): Promise<AssessQuestionView> {
  if (useMock) return (await mock()).backAssessment()
  return http.delete<AssessQuestionView>('/assess/answers/last')
}

/** Step 4: score and the three gaps. `band` decides the branch on the screen. */
export async function getAssessmentResult(): Promise<AssessResultView> {
  if (useMock) return (await mock()).getAssessmentResult()
  return http.get<AssessResultView>('/assess/result')
}

/** Step 5: the slots and the booking summary. */
export async function getAssessmentBooking(dayId?: string): Promise<AssessBookingView> {
  if (useMock) return (await mock()).getAssessmentBooking(dayId)
  return http.get<AssessBookingView>(dayId ? `/assess/booking?dayId=${encodeURIComponent(dayId)}` : '/assess/booking')
}

export async function bookAssessment(slotId: string): Promise<AssessBookingView> {
  if (useMock) return (await mock()).bookAssessment(slotId)
  return http.post<AssessBookingView>('/assess/booking', { slotId })
}

// ---- AI surfaces ----

export async function getAiStudent(): Promise<AiStudentView> {
  if (useMock) return (await mock()).getAiStudent()
  return http.get<AiStudentView>('/me/assistant')
}

/** The student asks the task assistant; the answer comes back with the updated trace. */
export async function askAssistant(input: AiAskInput): Promise<AiAssistantView> {
  if (useMock) return (await mock()).askAssistant(input)
  return http.post<AiAssistantView>('/me/assistant/messages', input)
}

export async function getAiCoach(): Promise<AiCoachView> {
  if (useMock) return (await mock()).getAiCoach()
  return http.get<AiCoachView>('/trainer/assistant')
}

export async function getAiAdmin(): Promise<AiAdminView> {
  if (useMock) return (await mock()).getAiAdmin()
  return http.get<AiAdminView>('/admin/insights')
}
