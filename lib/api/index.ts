/**
 * Typed API layer. Every screen imports from here. Three backends sit behind
 * the same functions:
 *   - mock/adapter.ts: development data, no network.
 *   - supabase/: the live backend when NEXT_PUBLIC_SUPABASE_URL and the anon key are set.
 *   - client.ts: a plain HTTP API at NEXT_PUBLIC_API_URL, as docs/api-contract.md describes.
 * NEXT_PUBLIC_API_MODE=live forces a live backend even in development.
 */
import { authEnabled, useMock } from '@/lib/supabase/env'
import { ApiError, http } from './client'
import type { UploadScope } from './supabase/uploads'
import type { SubmissionFile } from './supabase/attachment'
import type { CoachContext, FeedbackRun, GradingContext, GradingRun } from '@/lib/grading/core'
import type {
  AccountView,
  AdminMaterialView,
  AdminRubricCriterion,
  AdminRubricsView,
  GradingRunsView,
  MaterialInput,
  RubricCriterionInput,
  AdminCohortRow,
  AdminSessionRow,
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
  CreateCohortInput,
  DashboardView,
  GradeInput,
  GradeView,
  PaymentsView,
  PeersView,
  Role,
  SessionsView,
  ShellViewer,
  SubmissionsView,
  Submission,
  StepProgressResult,
  SubmitVersionInput,
  TasksView,
  TrainerQueueView,
  UploadedFile,
} from '@/lib/types'

export { ApiError } from './client'

// The rule for mock or live lives in lib/supabase/env.ts.

const useSupabase = authEnabled

/** Loaded only in development; production builds drop this branch. */
async function mock() {
  return import('./mock/adapter')
}

/** Server-only: reads the session cookies. */
async function supabase() {
  return import('./supabase')
}

/** API scope per role: /me for the student, /trainer, /admin. */
const SCOPE: Record<Role, string> = { student: '/me', trainer: '/trainer', admin: '/admin' }

/** Sidebar identity, meter and nav counts for the signed-in role. */
export async function getShell(role: Role): Promise<ShellViewer> {
  if (useMock) return (await mock()).getShell(role)
  if (useSupabase) return (await supabase()).getShell(role)
  return http.get<ShellViewer>(`${SCOPE[role]}/shell`)
}

export async function getDashboard(): Promise<DashboardView> {
  if (useMock) return (await mock()).getDashboard()
  if (useSupabase) return (await supabase()).getDashboard()
  return http.get<DashboardView>('/me/dashboard')
}

export async function getTasks(taskId?: string): Promise<TasksView> {
  if (useMock) return (await mock()).getTasks()
  if (useSupabase) return (await supabase()).getTasks(taskId)
  return http.get<TasksView>('/me/tasks')
}

export async function submitVersion(taskId: string, body: SubmitVersionInput): Promise<Submission> {
  if (useMock) return (await mock()).submitVersion(taskId, body)
  if (useSupabase) return (await supabase()).submitVersion(taskId, body)
  return http.post<Submission>(`/me/tasks/${taskId}/submissions`, body)
}

/** Ticks a task step (delta 1) or undoes it (-1); a counted step moves by one. */
export async function stepProgress(stepId: string, delta: 1 | -1): Promise<StepProgressResult> {
  if (useMock) return (await mock()).stepProgress(stepId, delta)
  if (useSupabase) return (await supabase()).stepProgress(stepId, delta)
  return http.post<StepProgressResult>(`/me/steps/${stepId}`, { delta })
}

export async function getSessions(): Promise<SessionsView> {
  if (useMock) return (await mock()).getSessions()
  if (useSupabase) return (await supabase()).getSessions()
  return http.get<SessionsView>('/me/sessions')
}

export async function getSubmissions(): Promise<SubmissionsView> {
  if (useMock) return (await mock()).getSubmissions()
  if (useSupabase) return (await supabase()).getSubmissions()
  return http.get<SubmissionsView>('/me/submissions')
}

export async function getAssessment(): Promise<AssessmentView> {
  if (useMock) return (await mock()).getAssessment()
  if (useSupabase) return (await supabase()).getAssessment()
  return http.get<AssessmentView>('/me/assessment')
}

export async function getPeers(): Promise<PeersView> {
  if (useMock) return (await mock()).getPeers()
  if (useSupabase) return (await supabase()).getPeers()
  return http.get<PeersView>('/me/peers')
}

export async function getAccount(): Promise<AccountView> {
  if (useMock) return (await mock()).getAccount()
  if (useSupabase) return (await supabase()).getAccount()
  return http.get<AccountView>('/me/account')
}

export async function updateName(name: string): Promise<{ fullName: string }> {
  if (useMock) return (await mock()).updateName(name)
  if (useSupabase) return (await supabase()).updateName(name)
  return http.patch<{ fullName: string }>('/me/profile', { fullName: name })
}

export async function submitAssessment(body: AssessmentAnswersInput): Promise<AssessmentView> {
  if (useMock) return (await mock()).submitAssessment(body)
  if (useSupabase) return (await supabase()).submitAssessment(body)
  return http.post<AssessmentView>('/me/assessment/answers', body)
}

export async function getQueue(): Promise<TrainerQueueView> {
  if (useMock) return (await mock()).getQueue()
  if (useSupabase) return (await supabase()).getQueue()
  return http.get<TrainerQueueView>('/trainer/queue')
}

export async function getGrade(submissionId: string): Promise<GradeView> {
  if (useMock) return (await mock()).getGrade(submissionId)
  if (useSupabase) return (await supabase()).getGrade(submissionId)
  return http.get<GradeView>(`/trainer/submissions/${submissionId}/grade`)
}

export async function getSubmission(submissionId: string): Promise<Submission> {
  if (useMock) return (await mock()).getSubmission(submissionId)
  if (useSupabase) return (await supabase()).getSubmission(submissionId)
  return http.get<Submission>(`/trainer/submissions/${submissionId}`)
}

export async function gradeSubmission(submissionId: string, body: GradeInput): Promise<Submission> {
  if (useMock) return (await mock()).gradeSubmission(submissionId, body)
  if (useSupabase) return (await supabase()).gradeSubmission(submissionId, body)
  return http.patch<Submission>(`/trainer/submissions/${submissionId}/grade`, body)
}

// ---- Grading pipeline (server only: the model is called in lib/grading) ----

/** What one grading run reads for a submission: rubric, material, reference answer. */
export async function getGradingContext(submissionId: string): Promise<GradingContext> {
  if (useMock) return (await mock()).getGradingContext(submissionId)
  if (useSupabase) return (await supabase()).getGradingContext(submissionId)
  return http.get<GradingContext>(`/trainer/submissions/${submissionId}/grading-context`)
}

/** Logs one grading run; the latest one shows as a draft on the grading screen. */
export async function saveGradingRun(submissionId: string, run: GradingRun): Promise<{ runId: string }> {
  if (useMock) return (await mock()).saveGradingRun(submissionId, run)
  if (useSupabase) return (await supabase()).saveGradingRun(submissionId, run)
  return http.post<{ runId: string }>(`/trainer/submissions/${submissionId}/grading-runs`, run)
}

/**
 * The file attached to a submission, as bytes, for the grader (server only).
 * The caller's own access decides: the student, their trainer, or an admin.
 * Null when nothing is attached; bytes null when it couldn't be fetched.
 */
export async function getSubmissionFile(submissionId: string): Promise<SubmissionFile | null> {
  if (useMock) return (await mock()).getSubmissionFile(submissionId)
  if (useSupabase) return (await supabase()).getSubmissionFile(submissionId)
  return null
}

/** What a feedback run reads for the signed-in student's latest version of their current task. */
export async function getFeedbackContext(): Promise<CoachContext> {
  if (useMock) return (await mock()).getFeedbackContext()
  if (useSupabase) return (await supabase()).getFeedbackContext()
  return http.get<CoachContext>('/me/assistant/feedback-context')
}

/** Logs a feedback run and posts its feedback into the student's conversation. */
export async function saveFeedbackRun(conversationId: string, run: FeedbackRun): Promise<AiAssistantView> {
  if (useMock) return (await mock()).saveFeedbackRun(conversationId, run)
  if (useSupabase) return (await supabase()).saveFeedbackRun(conversationId, run)
  return http.post<AiAssistantView>(`/me/assistant/feedback`, { conversationId, run })
}

export async function getAdminRubrics(): Promise<AdminRubricsView> {
  if (useMock) return (await mock()).getAdminRubrics()
  if (useSupabase) return (await supabase()).getAdminRubrics()
  return http.get<AdminRubricsView>('/admin/rubrics')
}

export async function saveRubricCriterion(input: RubricCriterionInput): Promise<AdminRubricCriterion> {
  if (useMock) return (await mock()).saveRubricCriterion(input)
  if (useSupabase) return (await supabase()).saveRubricCriterion(input)
  return input.id ? http.patch<AdminRubricCriterion>(`/admin/rubrics/${input.id}`, input) : http.post<AdminRubricCriterion>('/admin/rubrics', input)
}

export async function getAdminMaterial(trackId: string): Promise<AdminMaterialView> {
  if (useMock) return (await mock()).getAdminMaterial(trackId)
  if (useSupabase) return (await supabase()).getAdminMaterial(trackId)
  return http.get<AdminMaterialView>(`/admin/tracks/${trackId}/material`)
}

export async function saveMaterial(input: MaterialInput): Promise<{ id: string }> {
  if (useMock) return (await mock()).saveMaterial(input)
  if (useSupabase) return (await supabase()).saveMaterial(input)
  return http.post<{ id: string }>(`/admin/tracks/${input.trackId}/material`, input)
}

export async function saveReference(trackId: string, week: number, position: number, body: string): Promise<{ removed: boolean }> {
  if (useMock) return (await mock()).saveReference(trackId, week, position, body)
  if (useSupabase) return (await supabase()).saveReference(trackId, week, position, body)
  return http.patch<{ removed: boolean }>(`/admin/tracks/${trackId}/references/${week}/${position}`, { body })
}

export async function getGradingRuns(): Promise<GradingRunsView> {
  if (useMock) return (await mock()).getGradingRuns()
  if (useSupabase) return (await supabase()).getGradingRuns()
  return http.get<GradingRunsView>('/admin/grading-runs')
}

export async function getCohort(cohortId: string): Promise<CohortView> {
  if (useMock) return (await mock()).getCohort(cohortId)
  if (useSupabase) return (await supabase()).getCohort(cohortId)
  return http.get<CohortView>(`/trainer/cohorts/${cohortId}`)
}

export async function getOverview(): Promise<AdminOverviewView> {
  if (useMock) return (await mock()).getOverview()
  if (useSupabase) return (await supabase()).getOverview()
  return http.get<AdminOverviewView>('/admin/overview')
}

export async function getPayments(): Promise<PaymentsView> {
  if (useMock) return (await mock()).getPayments()
  if (useSupabase) return (await supabase()).getPayments()
  return http.get<PaymentsView>('/admin/payments')
}

export async function getCohorts(): Promise<AdminCohortRow[]> {
  if (useMock) return (await mock()).getCohorts()
  if (useSupabase) return (await supabase()).getCohorts()
  return http.get<AdminCohortRow[]>('/admin/cohorts')
}

/** A new cohort copied from an existing one: programme and sessions, no people. */
export async function createCohort(input: CreateCohortInput): Promise<{ id: string; name: string }> {
  if (useMock) return (await mock()).createCohort(input)
  if (useSupabase) return (await supabase()).createCohort(input)
  return http.post<{ id: string; name: string }>('/admin/cohorts', input)
}

/** Makes an existing account the cohort's trainer and gives it the cohort's unstaffed sessions. */
export async function assignTrainer(cohortId: string, email: string): Promise<{ trainerId: string; sessionsAssigned: number }> {
  if (useMock) return (await mock()).assignTrainer(cohortId, email)
  if (useSupabase) return (await supabase()).assignTrainer(cohortId, email)
  return http.post<{ trainerId: string; sessionsAssigned: number }>(`/admin/cohorts/${cohortId}/trainers`, { email })
}

/** Sessions from today on, with their join links. */
export async function getAdminSessions(): Promise<AdminSessionRow[]> {
  if (useMock) return (await mock()).getAdminSessions()
  if (useSupabase) return (await supabase()).getAdminSessions()
  return http.get<AdminSessionRow[]>('/admin/sessions')
}

/** Sets a session's join link (https only); an empty url clears it. */
export async function setSessionLink(sessionId: string, url: string): Promise<{ id: string; joinUrl: string | null }> {
  if (useMock) return (await mock()).setSessionLink(sessionId, url)
  if (useSupabase) return (await supabase()).setSessionLink(sessionId, url)
  return http.patch<{ id: string; joinUrl: string | null }>(`/sessions/${sessionId}/link`, { url })
}

// ---- Uploads ----

/**
 * POST /uploads: one binary file as multipart/form-data under the field `file`.
 * Returns the stored file; later requests refer to it by id. Rejects with
 * ApiError 413 (too large), 415 (type not allowed) or 422 (no file).
 */
export async function uploadFile(file: File, scope: UploadScope = 'assess'): Promise<UploadedFile> {
  if (useMock) return (await mock()).uploadFile(file)
  if (useSupabase) return (await supabase()).uploadFile(file, scope)
  const body = new FormData()
  body.append('file', file, file.name)
  return http.postForm<UploadedFile>('/uploads', body)
}

export async function reserveUpload(
  input: { name: string; sizeBytes: number; mimeType: string },
  scope: UploadScope = 'assess',
) {
  if (!useSupabase) throw new ApiError(400, 'Direct signed upload requires Supabase', 'upload_failed')
  return (await supabase()).reserveUpload(input, scope)
}

export async function confirmUpload(id: string, scope: UploadScope = 'assess'): Promise<UploadedFile> {
  if (!useSupabase) throw new ApiError(400, 'Direct signed upload requires Supabase', 'upload_failed')
  return (await supabase()).confirmUpload(id, scope)
}

// ---- Public assessment funnel: no auth, no role ----

/** Step 1: the founder's story plus the files they chose to attach. */
export async function startAssessment(input: AssessStartInput): Promise<{ id: string }> {
  if (useMock) return (await mock()).startAssessment(input)
  if (useSupabase) return (await supabase()).startAssessment(input)
  return http.post<{ id: string }>('/assess/sessions', input)
}

/** Step 2: what the reader is pulling out of each file. */
export async function getAssessmentAnalysis(): Promise<AssessAnalysisView> {
  if (useMock) return (await mock()).getAssessmentAnalysis()
  if (useSupabase) return (await supabase()).getAssessmentAnalysis()
  return http.get<AssessAnalysisView>('/assess/analysis')
}

/** Step 3: the current adaptive question. */
export async function getAssessmentQuestion(): Promise<AssessQuestionView> {
  if (useMock) return (await mock()).getAssessmentQuestion()
  if (useSupabase) return (await supabase()).getAssessmentQuestion()
  return http.get<AssessQuestionView>('/assess/questions')
}

export async function answerAssessment(input: AssessAnswerInput): Promise<AssessAnswerResult> {
  if (useMock) return (await mock()).answerAssessment(input)
  if (useSupabase) return (await supabase()).answerAssessment(input)
  return http.post<AssessAnswerResult>('/assess/answers', input)
}

/** Back one question: the last answer is dropped and the question comes back. */
export async function backAssessment(): Promise<AssessQuestionView> {
  if (useMock) return (await mock()).backAssessment()
  if (useSupabase) return (await supabase()).backAssessment()
  return http.delete<AssessQuestionView>('/assess/answers/last')
}

/** Step 4: score and the three gaps. `band` decides the branch on the screen. */
export async function getAssessmentResult(): Promise<AssessResultView> {
  if (useMock) return (await mock()).getAssessmentResult()
  if (useSupabase) return (await supabase()).getAssessmentResult()
  return http.get<AssessResultView>('/assess/result')
}

/** Step 5: the slots and the booking summary. */
export async function getAssessmentBooking(dayId?: string): Promise<AssessBookingView> {
  if (useMock) return (await mock()).getAssessmentBooking(dayId)
  if (useSupabase) return (await supabase()).getAssessmentBooking(dayId)
  return http.get<AssessBookingView>(dayId ? `/assess/booking?dayId=${encodeURIComponent(dayId)}` : '/assess/booking')
}

export async function bookAssessment(slotId: string): Promise<AssessBookingView> {
  if (useMock) return (await mock()).bookAssessment(slotId)
  if (useSupabase) return (await supabase()).bookAssessment(slotId)
  return http.post<AssessBookingView>('/assess/booking', { slotId })
}

// ---- AI surfaces ----

export async function getAiStudent(): Promise<AiStudentView> {
  if (useMock) return (await mock()).getAiStudent()
  if (useSupabase) return (await supabase()).getAiStudent()
  return http.get<AiStudentView>('/me/assistant')
}

/** The student asks the task assistant; the answer comes back with the updated trace. */
export async function askAssistant(input: AiAskInput): Promise<AiAssistantView> {
  if (useMock) return (await mock()).askAssistant(input)
  if (useSupabase) return (await supabase()).askAssistant(input)
  return http.post<AiAssistantView>('/me/assistant/messages', input)
}

export async function getAiCoach(): Promise<AiCoachView> {
  if (useMock) return (await mock()).getAiCoach()
  if (useSupabase) return (await supabase()).getAiCoach()
  return http.get<AiCoachView>('/trainer/assistant')
}

export async function getAiAdmin(): Promise<AiAdminView> {
  if (useMock) return (await mock()).getAiAdmin()
  if (useSupabase) return (await supabase()).getAiAdmin()
  return http.get<AiAdminView>('/admin/insights')
}
