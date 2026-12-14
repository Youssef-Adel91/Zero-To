/**
 * Live adapter on Supabase. Same functions and shapes as the HTTP client and
 * the mock; every read and write is one Postgres function that checks the
 * caller's role and returns the view the screen renders.
 */
import { decideAsk } from '@/lib/ai/policy'
import type {
  AdminMaterialView,
  AdminRubricCriterion,
  AdminRubricsView,
  GradingRunsView,
  MaterialInput,
  RubricCriterionInput,
  AccountView,
  AdminCohortRow,
  AdminSessionRow,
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
  StepProgressResult,
  SubmitVersionInput,
  TasksView,
  TrainerQueueView,
} from '@/lib/types'
import { supabaseServer } from '@/lib/supabase/server'
import type { Json } from '@/lib/supabase/database.types'
import type { CoachContext, FeedbackRun, GradingContext, GradingRun } from '@/lib/grading/core'
import { rpc, toApiError } from './rpc'
import { ensureVisitor, readVisitor } from './visitor'

export { confirmUpload, reserveUpload, uploadFile } from './uploads'

const SHELL = { student: 'me_shell', trainer: 'trainer_shell', admin: 'admin_shell' } as const
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const getShell = (role: Role) => rpc<ShellViewer>(SHELL[role])
export const getDashboard = () => rpc<DashboardView>('me_dashboard')
export const getTasks = (taskId?: string) => rpc<TasksView>('me_tasks', { p_task: taskId && UUID.test(taskId) ? taskId : undefined })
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
  return rpc<Submission>('me_submit_task', {
    p_task_id: taskId,
    p_summary: body.summary,
    p_body: body.body,
    p_file_id: body.fileId,
  })
}

export function stepProgress(stepId: string, delta: 1 | -1) {
  return rpc<StepProgressResult>('me_step_progress', { p_step: stepId, p_delta: delta })
}

export function submitAssessment(body: AssessmentAnswersInput) {
  return rpc<AssessmentView>('me_assessment_answers', { p_answers: body.answers })
}

// ---- Trainer ----

export const getQueue = () => rpc<TrainerQueueView>('trainer_queue')
export const getGrade = (submissionId: string) => rpc<GradeView>('trainer_grade_view', { p_id: submissionId })
export const getSubmission = (submissionId: string) => rpc<Submission>('trainer_submission', { p_id: submissionId })

/** The rubric scores go first, so a failed grade still keeps what the trainer typed. */
export async function gradeSubmission(submissionId: string, body: GradeInput) {
  if (body.rubric?.length) await rpc('trainer_save_rubric', { p_id: submissionId, p_scores: body.rubric })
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

export const getAdminSessions = () => rpc<AdminSessionRow[]>('admin_sessions')

// ---- Grading pipeline ----

export const getGradingContext = (submissionId: string) =>
  rpc<GradingContext>('trainer_grading_context', { p_id: submissionId })

export const saveGradingRun = (submissionId: string, run: GradingRun) =>
  rpc<{ runId: string }>('trainer_save_grading_run', { p_id: submissionId, p_run: run as unknown as Json })

/** The student's own latest version, for feedback. No reference answer comes back. */
export const getFeedbackContext = () => rpc<CoachContext>('me_feedback_context')

export { getSubmissionFile } from './attachment'

export const saveFeedbackRun = (conversationId: string, run: FeedbackRun) =>
  rpc<AiAssistantView>('me_save_feedback_run', { p_conversation: conversationId, p_run: run as unknown as Json })

export const getAdminRubrics = () => rpc<AdminRubricsView>('admin_rubrics')

export function saveRubricCriterion(input: RubricCriterionInput) {
  return rpc<AdminRubricCriterion>('admin_save_rubric_criterion', {
    p_track: input.id ? null : input.trackId,
    p_id: input.id,
    p_key: input.key,
    p_label: input.label,
    p_weight: input.weight,
    p_max_score: input.maxScore,
    p_required_evidence: input.requiredEvidence,
    p_pass_at: input.passAt,
    p_rules: input.rules,
    p_active: input.active,
  })
}

export const getAdminMaterial = (trackId: string) => rpc<AdminMaterialView>('admin_material', { p_track: trackId })

export function saveMaterial(input: MaterialInput) {
  return rpc<{ id: string }>('admin_save_material', {
    p_track: input.trackId,
    p_id: input.id,
    p_week: input.week,
    p_title: input.title,
    p_body: input.body,
    p_active: input.active,
  })
}

export function saveReference(trackId: string, week: number, position: number, body: string) {
  return rpc<{ removed: boolean }>('admin_save_reference', { p_track: trackId, p_week: week, p_task_position: position, p_body: body })
}

export const getGradingRuns = () => rpc<GradingRunsView>('admin_grading_runs', { p_limit: 50 })

export function setSessionLink(sessionId: string, url: string) {
  return rpc<{ id: string; joinUrl: string | null }>('staff_set_session_link', { p_session: sessionId, p_url: url })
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

