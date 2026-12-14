// Server-side entry points of the grading pipeline, for server actions.
// The model call, the key and the raw output never leave the server.
import { getFeedbackContext, getGradingContext, saveFeedbackRun, saveGradingRun } from '@/lib/api'
import { runGrading, type RunStatus } from './core'
import { callClaude, graderConfigured } from './model'

export type DraftOutcome = RunStatus | 'not_configured'

export { graderConfigured }

/**
 * One AI draft for a submission the trainer is grading: reads the rubric,
 * material and reference answer, grades once, scores in code, logs the run.
 * It writes no grade; the trainer still reviews and sends.
 */
export async function makeTrainerDraft(submissionId: string): Promise<DraftOutcome> {
  if (!graderConfigured()) return 'not_configured'
  const context = await getGradingContext(submissionId)
  const run = await runGrading(context, callClaude)
  await saveGradingRun(submissionId, run)
  return run.status
}

/**
 * Feedback for the signed-in student on their own latest version, from the
 * same pipeline and prompt as the trainer's draft. The context comes without
 * the reference answer, and the database turns the run into a message with
 * no grade in it. Daily limit and missing-draft errors come back as ApiError.
 */
export async function makeStudentFeedback(conversationId: string): Promise<DraftOutcome> {
  if (!graderConfigured()) return 'not_configured'
  const context = await getFeedbackContext()
  const run = await runGrading(context, callClaude)
  await saveFeedbackRun(conversationId, { ...run, submissionId: context.submission.id })
  return run.status
}
