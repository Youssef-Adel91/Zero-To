/**
 * Typed API layer. Every screen imports from here; the fetch implementation
 * lives in client.ts and the development mock in mock/adapter.ts.
 * NEXT_PUBLIC_API_MODE=live forces the real API even in development.
 */
import { http } from './client'
import type {
  AdminCohortRow,
  AdminOverviewView,
  AssessmentView,
  CohortView,
  DashboardView,
  GradeView,
  PaymentsView,
  SessionsView,
  SubmissionsView,
  Submission,
  TasksView,
  TrainerQueueView,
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

export async function getDashboard(): Promise<DashboardView> {
  if (useMock) return (await mock()).getDashboard()
  return http.get<DashboardView>('/me/dashboard')
}

export async function getTasks(): Promise<TasksView> {
  if (useMock) return (await mock()).getTasks()
  return http.get<TasksView>('/me/tasks')
}

export async function submitVersion(taskId: string, body: { summary: string }): Promise<Submission> {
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

export async function submitAssessment(body: { answers: { questionId: string; optionId: string }[] }): Promise<AssessmentView> {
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

export async function gradeSubmission(submissionId: string, body: { score: number; note: string }): Promise<Submission> {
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
