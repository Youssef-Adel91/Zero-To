'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  ApiError,
  answerAssessment,
  askAssistant,
  backAssessment,
  bookAssessment,
  confirmUpload,
  getGrade,
  gradeSubmission,
  reserveUpload,
  stepProgress,
  startAssessment,
  submitAssessment,
  submitVersion,
  uploadFile,
} from '@/lib/api'
import type {
  AiAskState,
  AssessBookState,
  AssessFileRef,
  AssessStartErrorCode,
  AssessStartState,
  ReserveUploadResult,
  SubmitTaskErrorCode,
  SubmitTaskState,
  UploadErrorCode,
  UploadResult,
} from '@/lib/types'
import type { UploadScope } from '@/lib/api/supabase/uploads'
import { checkUpload } from '@/lib/uploads'
import { finalScore } from '@/lib/grading/core'
import { makeStudentFeedback, makeTrainerDraft } from '@/lib/grading/server'

/** Mutations live here and call the same typed layer the screens read from. */

const GRADE_CODES = ['invalid_score', 'invalid_criterion', 'submission_not_found'] as const
export type GradeErrorCode = (typeof GRADE_CODES)[number] | 'failed'

/**
 * Grades a version or sends it back. The grading sheet sends one `rubric:<criterionId>`
 * field per criterion (stored with the version) and the coach draft sends a single
 * `score`. A version someone already graded lands on the queue with a notice;
 * any other refusal goes back to the sheet with its code.
 */
export async function gradeSubmissionAction(submissionId: string, formData: FormData) {
  const note = String(formData.get('note') ?? '')
  const rubric: { criterionId: string; score: number }[] = []
  formData.forEach((value, key) => {
    if (!key.startsWith('rubric:')) return
    const score = Number(value)
    if (Number.isFinite(score)) rubric.push({ criterionId: key.slice('rubric:'.length), score })
  })
  let score: number
  if (rubric.length) {
    // Weighted by the track rubric, the same way the AI draft is scored.
    const rows = (await getGrade(submissionId).catch(() => null))?.rubric ?? []
    score = finalScore(rubric.map((typed) => {
      const row = rows.find((item) => item.id === typed.criterionId)
      return { score: typed.score, maxScore: row?.maxScore, weight: row?.weight }
    }))
  } else {
    const scores = formData.getAll('score').map(Number).filter(Number.isFinite)
    score = scores.length ? Math.round((scores.reduce((sum, value) => sum + value, 0) / scores.length) * 10) / 10 : 0
  }
  const returnToStudent = formData.get('intent') === 'return'

  let failure: string | null = null
  try {
    await gradeSubmission(submissionId, { score, note, returnToStudent, rubric })
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    failure = error.code === 'already_graded' ? 'already_graded' : GRADE_CODES.find((code) => code === error.code) ?? 'failed'
  }
  revalidatePath('/trainer')
  revalidatePath('/trainer/ai')
  revalidatePath(`/trainer/grade/${submissionId}`)
  if (failure === 'already_graded') redirect('/trainer?notice=already_graded')
  if (failure) redirect(`/trainer/grade/${submissionId}?error=${failure}`)
  redirect('/trainer')
}

/**
 * Asks the grader for a draft of this submission. The draft shows on the
 * grading screen for the trainer to accept, change or ignore; nothing is graded.
 */
export async function draftGradeAction(submissionId: string) {
  let outcome: string
  try {
    outcome = await makeTrainerDraft(submissionId)
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    outcome = 'failed'
  }
  revalidatePath(`/trainer/grade/${submissionId}`)
  redirect(`/trainer/grade/${submissionId}${outcome === 'ok' ? '' : `?ai=${outcome}`}`)
}

/** A tick on a task step from the dashboard: delta 1 marks it (or adds one), -1 undoes. */
export async function stepProgressAction(stepId: string, delta: 1 | -1) {
  try {
    await stepProgress(stepId, delta)
  } catch (error) {
    // A step that is no longer open (a new week, a moved task) just stays as it was.
    if (!(error instanceof ApiError)) throw error
  }
  revalidatePath('/student')
  revalidatePath('/student/tasks')
}

const SUBMIT_CODES: SubmitTaskErrorCode[] = ['summary_missing', 'body_too_long', 'version_in_review', 'file_too_large', 'unsupported_type', 'too_many_uploads']

/** A new version of a task: a summary and, optionally, one file uploaded on the way. */
export async function submitVersionAction(taskId: string, _previous: SubmitTaskState, formData: FormData): Promise<SubmitTaskState> {
  const summary = String(formData.get('summary') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  if (!summary) return { error: 'summary_missing' }
  if (body.length > 8000) return { error: 'body_too_long' }
  const fileIdField = String(formData.get('fileId') ?? '').trim()
  const file = formData.get('file')
  try {
    let fileId: string | undefined = fileIdField || undefined
    if (!fileId && file instanceof File && file.size > 0) {
      const rejected = checkUpload(file)
      if (rejected === 'file_too_large' || rejected === 'unsupported_type') return { error: rejected }
      fileId = (await uploadFile(file, 'task')).id
    }
    await submitVersion(taskId, { summary, body: body || undefined, fileId })
  } catch (error) {
    const code = error instanceof ApiError ? SUBMIT_CODES.find((item) => item === error.code) : undefined
    return { error: code ?? 'failed' }
  }
  revalidatePath('/student/tasks')
  revalidatePath('/student/submissions')
  revalidatePath('/student')
  return { error: null, sent: true }
}

export async function submitAssessmentAction(questionId: string, formData: FormData) {
  const optionId = String(formData.get('optionId') ?? '')
  if (!optionId) redirect('/student/assess')
  let finished = false
  try {
    const view = await submitAssessment({ answers: [{ questionId, optionId }] })
    // The view moves to the next unanswered question; once none is left it stays on the last one, answered.
    finished = view.question.options.some((option) => option.selected)
  } catch (error) {
    // 409: already submitted (a second tab). The result is the right place.
    if (!(error instanceof ApiError && error.status === 409)) throw error
    finished = true
  }
  revalidatePath('/student/assess')
  revalidatePath('/student/result')
  redirect(finished ? '/student/result' : '/student/assess')
}

// ---- Uploads ----

const UPLOAD_CODES: UploadErrorCode[] = ['file_too_large', 'unsupported_type', 'file_missing', 'too_many_uploads']

/**
 * Step 1 of direct browser upload: checks metadata, sets the visitor cookie if
 * needed, reserves a pending slot, and returns a signed upload token.
 */
export async function reserveUploadAction(input: {
  name: string
  sizeBytes: number
  mimeType: string
  scope?: UploadScope
}): Promise<ReserveUploadResult> {
  const rejected = checkUpload({ name: input.name, size: input.sizeBytes, type: input.mimeType })
  if (rejected) return { ok: false, code: rejected }
  try {
    const reserved = await reserveUpload(input, input.scope ?? 'assess')
    return { ok: true, ...reserved }
  } catch (error) {
    const code = error instanceof ApiError ? UPLOAD_CODES.find((item) => item === error.code) : undefined
    return { ok: false, code: code ?? 'upload_failed' }
  }
}

/**
 * Step 3 of direct browser upload: verifies magic bytes on the stored object
 * and marks the upload stored.
 */
export async function confirmUploadAction(input: { id: string; scope?: UploadScope }): Promise<UploadResult> {
  if (!input.id) return { ok: false, code: 'file_missing' }
  try {
    return { ok: true, file: await confirmUpload(input.id, input.scope ?? 'assess') }
  } catch (error) {
    const code = error instanceof ApiError ? UPLOAD_CODES.find((item) => item === error.code) : undefined
    return { ok: false, code: code ?? 'upload_failed' }
  }
}

/**
 * Fallback for mock / separate-HTTP-API mode: receives one file as FormData
 * (field `file`). Live Supabase uploads use reserveUploadAction -> uploadToSignedUrl
 * -> confirmUploadAction so file bytes never pass through Next.
 */
export async function uploadFileAction(formData: FormData): Promise<UploadResult> {
  const file = formData.get('file')
  if (!(file instanceof File)) return { ok: false, code: 'file_missing' }
  const rejected = checkUpload(file)
  if (rejected) return { ok: false, code: rejected }
  try {
    return { ok: true, file: await uploadFile(file) }
  } catch (error) {
    const code = error instanceof ApiError ? UPLOAD_CODES.find((item) => item === error.code) : undefined
    return { ok: false, code: code ?? 'upload_failed' }
  }
}

// ---- Public assessment funnel ----

const START_CODES: AssessStartErrorCode[] = ['story_too_short', 'too_many_files']

/**
 * Step 1. Files arrive as `fileId` (uploaded through uploadFileAction). A 422
 * comes back to the form as a code instead of an error page.
 */
export async function startAssessmentAction(_previous: AssessStartState, formData: FormData): Promise<AssessStartState> {
  const story = String(formData.get('story') ?? '')
  const files: AssessFileRef[] = formData
    .getAll('fileId')
    .map((value) => String(value))
    .filter(Boolean)
    .map((id) => ({ id }))
  try {
    await startAssessment({ story, files })
  } catch (error) {
    if (error instanceof ApiError && error.status === 422) {
      const code = START_CODES.find((item) => item === error.code)
      return { error: code ?? 'story_too_short' }
    }
    return { error: 'start_failed' }
  }
  redirect('/assess/analysis')
}

export async function answerAssessmentAction(formData: FormData) {
  const questionId = String(formData.get('questionId') ?? '')
  const text = String(formData.get('text') ?? '')
  const unsure = formData.get('unsure') === 'on'
  let finished = false
  try {
    finished = (await answerAssessment({ questionId, text, unsure })).finished
  } catch (error) {
    // 422: the question moved on (e.g. a second tab). Reload the current one.
    if (!(error instanceof ApiError && error.status === 422)) throw error
  }
  revalidatePath('/assess/questions')
  redirect(finished ? '/assess/result' : '/assess/questions')
}

export async function backAssessmentAction() {
  await backAssessment()
  revalidatePath('/assess/questions')
  redirect('/assess/questions')
}

/** Step 5. A 409 (slot taken meanwhile) comes back to the form as a code. */
export async function bookAssessmentAction(_previous: AssessBookState, formData: FormData): Promise<AssessBookState> {
  const slotId = String(formData.get('slotId') ?? '')
  if (!slotId) return { error: 'no_slot' }
  try {
    await bookAssessment(slotId)
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) return { error: 'slot_taken' }
    return { error: 'book_failed' }
  }
  revalidatePath('/assess/book')
  redirect('/assess/book')
}

/** The student's question to the task assistant. Empty text and a capped conversation come back as codes. */
export async function askAssistantAction(_previous: AiAskState, formData: FormData): Promise<AiAskState> {
  const conversationId = String(formData.get('conversationId') ?? '')
  // A quick-question chip sends its own text; otherwise the composer's.
  const text = String(formData.get('chip') || formData.get('text') || '').trim()
  if (!text) return { error: 'empty' }
  try {
    await askAssistant({ conversationId, text })
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      revalidatePath('/student/assistant')
      return { error: 'capped' }
    }
    return { error: 'ask_failed' }
  }
  revalidatePath('/student/assistant')
  return { error: null }
}

/** Runs the grading pipeline on the student's own latest draft and posts the feedback in the conversation. */
export async function askFeedbackAction(_previous: AiAskState, formData: FormData): Promise<AiAskState> {
  const conversationId = String(formData.get('conversationId') ?? '')
  try {
    const outcome = await makeStudentFeedback(conversationId)
    if (outcome === 'not_configured') return { error: 'feedback_off' }
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.code === 'no_draft' || error.code === 'feedback_limit' || error.code === 'stale_draft') return { error: error.code }
      if (error.status === 409) {
        revalidatePath('/student/assistant')
        return { error: 'capped' }
      }
    }
    return { error: 'feedback_failed' }
  }
  revalidatePath('/student/assistant')
  return { error: null }
}
