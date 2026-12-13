/**
 * Live adapter on Supabase. Same functions and shapes as the HTTP client and
 * the mock; every read and write is one Postgres function that checks the
 * caller's role and returns the view the screen renders.
 */
import { decideAsk } from '@/lib/ai/policy'
import type {
  AccountView,
  AdminCohortRow,
  AdminOverviewView,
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
  Submission,
  SubmissionsView,
  SubmitVersionInput,
  TasksView,
  TrainerQueueView,
} from '@/lib/types'
import { supabaseServer } from '@/lib/supabase/server'
import { rpc, toApiError } from './rpc'
import { ensureVisitor, readVisitor } from './visitor'

export { uploadFile } from './uploads'

const SHELL = { student: 'me_shell', trainer: 'trainer_shell', admin: 'admin_shell' } as const
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const getShell = (role: Role) => rpc<ShellViewer>(SHELL[role])
export const getDashboard = () => rpc<DashboardView>('me_dashboard')
export const getTasks = () => rpc<TasksView>('me_tasks')
export const getSessions = () => rpc<SessionsView>('me_sessions')
export const getSubmissions = () => rpc<SubmissionsView>('me_submissions')
export const getAssessment = () => rpc<AssessmentView>('me_assessment')
export const getPeers = () => rpc<PeersView>('me_peers')

/** Name from the profile, email from the auth session. */
export async function getAccount(): Promise<AccountView> {
  const client = supabaseServer()
  const { data: auth } = await client.auth.getUser()
  if (!auth.user) throw toApiError({ code: 'PGRST301', message: 'unauthenticated' })
  const { data } = await client.from('profiles').select('full_name').eq('id', auth.user.id).maybeSingle()
  return { name: data?.full_name ?? '', email: auth.user.email ?? null }
}

export function updateName(name: string) {
  return rpc<{ fullName: string }>('me_update_name', { p_full_name: name })
}

export function submitVersion(taskId: string, body: SubmitVersionInput) {
  return rpc<Submission>('me_submit_version', { p_task_id: taskId, p_summary: body.summary, p_file_id: body.fileId })
}

export function submitAssessment(body: AssessmentAnswersInput) {
  return rpc<AssessmentView>('me_assessment_answers', { p_answers: body.answers })
}

// ---- Trainer ----

export const getQueue = () => rpc<TrainerQueueView>('trainer_queue')
export const getGrade = (submissionId: string) => rpc<GradeView>('trainer_grade_view', { p_id: submissionId })
export const getSubmission = (submissionId: string) => rpc<Submission>('trainer_submission', { p_id: submissionId })

export function gradeSubmission(submissionId: string, body: GradeInput) {
  return rpc<Submission>('trainer_grade', {
    p_id: submissionId,
    p_score: body.score,
    p_note: body.note,
    p_return: body.returnToStudent ?? false,
  })
}

/** A non-uuid id (an old link or a placeholder) opens the trainer's current cohort. */
export function getCohort(cohortId: string) {
  return rpc<CohortView>('trainer_cohort', UUID.test(cohortId) ? { p_cohort: cohortId } : {})
}

// ---- Admin ----

export const getOverview = () => rpc<AdminOverviewView>('admin_overview')
export const getPayments = () => rpc<PaymentsView>('admin_payments')
export const getCohorts = () => rpc<AdminCohortRow[]>('admin_cohorts')

export function createCohort(input: CreateCohortInput) {
  return rpc<{ id: string; name: string }>('admin_create_cohort', {
    p_source: input.sourceId,
    p_name: input.name,
    p_starts_on: input.startsOn,
  })
}

export function assignTrainer(cohortId: string, email: string) {
  return rpc<{ trainerId: string; sessionsAssigned: number }>('admin_assign_trainer', { p_cohort: cohortId, p_email: email })
}

// ---- Public assessment funnel ----

export function startAssessment(input: AssessStartInput) {
  return rpc<{ id: string }>('assess_start', { p_visitor: ensureVisitor(), p_story: input.story, p_files: input.files })
}

export const getAssessmentAnalysis = () => rpc<AssessAnalysisView>('assess_analysis', { p_visitor: readVisitor() })
export const getAssessmentQuestion = () => rpc<AssessQuestionView>('assess_question', { p_visitor: readVisitor() })
export const backAssessment = () => rpc<AssessQuestionView>('assess_back', { p_visitor: readVisitor() })
export const getAssessmentResult = () => rpc<AssessResultView>('assess_result', { p_visitor: readVisitor() })

export function answerAssessment(input: AssessAnswerInput) {
  return rpc<AssessAnswerResult>('assess_answer', {
    p_visitor: readVisitor(),
    p_question_id: input.questionId,
    p_text: input.text,
    p_unsure: input.unsure,
  })
}

export function getAssessmentBooking(dayId?: string) {
  return rpc<AssessBookingView>('assess_booking', { p_visitor: readVisitor(), p_day_id: dayId })
}

export function bookAssessment(slotId: string) {
  return rpc<AssessBookingView>('assess_book', { p_visitor: readVisitor(), p_slot_id: slotId })
}

// ---- AI surfaces ----

export const getAiStudent = () => rpc<AiStudentView>('me_assistant')
export const getAiCoach = () => rpc<AiCoachView>('trainer_assistant')
export const getAiAdmin = () => rpc<AiAdminView>('admin_insights')

/** The policy runs here, on the server; the database stores the reply it picked. */
export function askAssistant(input: AiAskInput) {
  return rpc<AiAssistantView>('me_assistant_ask', {
    p_conversation: input.conversationId,
    p_text: input.text,
    p_decision: decideAsk(input.text),
  })
}

