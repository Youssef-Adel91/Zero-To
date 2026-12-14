/**
 * Development mock behind the same interface as the live API.
 * Only reached when NEXT_PUBLIC_API_MODE is not 'live' and NODE_ENV is not production.
 */
import type { AccountView, AdminSessionRow, CreateCohortInput, PeersView } from '@/lib/types'
import type { AdminMaterialView, AdminRubricsView, GradingRunsView, MaterialInput, RubricCriterionInput } from '@/lib/types'
import type { CoachContext, FeedbackRun, GradingContext, GradingRun } from '@/lib/grading/core'
import type {
  AdminOverviewView,
  AiAdminView,
  AiCoachView,
  AiAskInput,
  AiAssistantView,
  AiStudentView,
  AssessAnalysisView,
  AssessAnswerInput,
  AssessAnswerResult,
  AssessBookingView,
  AssessQuestionView,
  AssessResultView,
  AssessStartInput,
  AdminCohortRow,
  AssessmentAnswersInput,
  AssessmentView,
  CohortView,
  DashboardView,
  PaymentsView,
  Role,
  ShellViewer,
  GradeInput,
  GradeView,
  SessionsView,
  SubmissionsView,
  Submission,
  SubmitVersionInput,
  TasksView,
  TrainerQueueView,
  UploadedFile,
} from '@/lib/types'
import { adminCohortsView, adminOverview, assessmentView, cohortView, gradeView, paymentsView, sessionsView, studentHome, submissionsView, tasksView, trainerQueue } from './selectors'
import { shellViewer } from './shell'
import { submissions } from './student'
import * as funnel from './assess'
import * as uploads from './uploads'
import { aiAdmin, aiCoach, aiStudent } from './ai'
import * as assistant from './assistant'
import * as extras from './extras'
import * as grading from './grading'

type DemoState = 'ready' | 'loading' | 'empty' | 'error'

function demoState(): DemoState {
  const state = process.env.NEXT_PUBLIC_DEMO_STATE
  return state === 'loading' || state === 'empty' || state === 'error' ? state : 'ready'
}

async function load<T>(read: () => T): Promise<T> {
  const state = demoState()
  if (state === 'loading') return new Promise<T>(() => {})
  if (state === 'error') throw new Error('api_error')
  if (state === 'empty') return null as T
  return read()
}

// The shell answers in every demo state so loading/empty/error show inside it.
export const getShell = async (role: Role): Promise<ShellViewer> => shellViewer(role)
export const getDashboard = (): Promise<DashboardView> => load(studentHome)
export const getTasks = (): Promise<TasksView> => load(tasksView)
export const getSessions = (): Promise<SessionsView> => load(sessionsView)
export const getSubmissions = (): Promise<SubmissionsView> => load(submissionsView)
export const getAssessment = (): Promise<AssessmentView> => load(() => assessmentView())
export const getQueue = (): Promise<TrainerQueueView> => load(trainerQueue)
export const getOverview = (): Promise<AdminOverviewView> => load(adminOverview)
export const getPayments = (): Promise<PaymentsView> => load(paymentsView)
export const getCohorts = (): Promise<AdminCohortRow[]> => load(adminCohortsView)
export const getCohort = (cohortId: string): Promise<CohortView> => load(() => cohortView(cohortId))
export const getPeers = (): Promise<PeersView> => load(() => extras.peers)
export const getAccount = (): Promise<AccountView> => load(() => extras.account)
export const updateName = async (name: string) => ({ fullName: name })
export const createCohort = async (input: CreateCohortInput) => extras.createCohort(input)
export const assignTrainer = async (_cohortId: string, _email: string) => extras.assignTrainer()
export const getAdminSessions = (): Promise<AdminSessionRow[]> => load(() => extras.adminSessions)
export const setSessionLink = async (sessionId: string, url: string) => extras.setSessionLink(sessionId, url)
export const stepProgress = async (stepId: string, delta: 1 | -1) => extras.stepProgress(stepId, delta)

export const getGrade = (submissionId: string): Promise<GradeView> => load(() => grading.withDraft(gradeView(submissionId)))

// ---- Grading pipeline ----
export const getGradingContext = async (submissionId: string): Promise<GradingContext> =>
  grading.gradingContext(gradeView(submissionId))
export const saveGradingRun = async (submissionId: string, run: GradingRun) =>
  grading.saveRun(submissionId, run, gradeView(submissionId))
export const getFeedbackContext = async (): Promise<CoachContext> => {
  const { submission, task, track, criteria } = grading.gradingContext(gradeView('demo'))
  return { submission, task, track, criteria }
}
/** Mock submissions carry no real file bytes. */
export const getSubmissionFile = async (_submissionId: string) => null
export const saveFeedbackRun = async (conversationId: string, run: FeedbackRun) => {
  grading.saveRun(run.submissionId, run, gradeView('demo'))
  return assistant.addFeedback(conversationId, run)
}
export const getAdminRubrics = (): Promise<AdminRubricsView> => load(() => grading.getRubrics(gradeView('demo')))
export const saveRubricCriterion = async (input: RubricCriterionInput) => grading.saveCriterion(input, gradeView('demo'))
export const getAdminMaterial = (_trackId: string): Promise<AdminMaterialView> => load(grading.getMaterial)
export const saveMaterial = async (input: MaterialInput) => grading.saveMaterial(input)
export const saveReference = async (_trackId: string, _week: number, _position: number, _body: string) => ({ removed: false })
export const getGradingRuns = (): Promise<GradingRunsView> => load(grading.getRuns)

export async function getSubmission(submissionId: string): Promise<Submission> {
  const found = submissions.find((item) => item.id === submissionId)
  if (!found) throw new Error('not_found')
  return found
}

export async function submitVersion(taskId: string, body: SubmitVersionInput): Promise<Submission> {
  const next = submissions.filter((item) => item.taskId === taskId)
  const version = next.reduce((max, item) => Math.max(max, item.version), 0) + 1
  return {
    id: `sub_mock_${version}`,
    taskId,
    version,
    state: 'reviewing',
    summary: body.summary,
    fileId: body.fileId,
    submittedAt: new Date().toISOString(),
  }
}

export async function gradeSubmission(submissionId: string, body: GradeInput): Promise<Submission> {
  const found = await getSubmission(submissionId)
  grading.markSent(submissionId, { score: body.score, rubric: body.rubric })
  return { ...found, state: body.returnToStudent ? 'returned' : 'graded', score: body.score, note: body.note }
}

export async function submitAssessment(body: AssessmentAnswersInput): Promise<AssessmentView> {
  const view = assessmentView()
  return {
    ...view,
    question: {
      ...view.question,
      options: view.question.options.map((option) => ({
        ...option,
        selected: body.answers.some((answer) => answer.optionId === option.id),
      })),
    },
  }
}

// ---- Uploads ----

/** Not wrapped in load(): a mutation answers even when the demo state is empty. */
export async function uploadFile(file: File): Promise<UploadedFile> {
  return uploads.uploadFile(file)
}

// ---- Public assessment funnel ----

export const startAssessment = (input: AssessStartInput): Promise<{ id: string }> => load(() => funnel.startAssessment(input))
export const getAssessmentAnalysis = (): Promise<AssessAnalysisView> => load(funnel.getAnalysis)
export const getAssessmentQuestion = (): Promise<AssessQuestionView> => load(funnel.getQuestion)
export const getAssessmentResult = (): Promise<AssessResultView> => load(funnel.getResult)
export const getAssessmentBooking = (dayId?: string): Promise<AssessBookingView> => load(() => funnel.getBooking(dayId))

export function answerAssessment(input: AssessAnswerInput): Promise<AssessAnswerResult> {
  return load(() => funnel.answerAssessment(input))
}

export function backAssessment(): Promise<AssessQuestionView> {
  return load(funnel.backAssessment)
}

export function bookAssessment(slotId: string): Promise<AssessBookingView> {
  return load(() => funnel.bookAssessment(slotId))
}

// ---- AI surfaces ----

export const getAiStudent = (): Promise<AiStudentView> => load(() => ({ ...aiStudent, assistant: assistant.getAssistant() }))
export const askAssistant = async (input: AiAskInput): Promise<AiAssistantView> => assistant.askAssistant(input)
export const getAiCoach = (): Promise<AiCoachView> => load(() => aiCoach)
export const getAiAdmin = (): Promise<AiAdminView> => load(() => aiAdmin)
