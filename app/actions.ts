'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  ApiError,
  answerAssessment,
  askAssistant,
  backAssessment,
  bookAssessment,
  gradeSubmission,
  startAssessment,
  submitAssessment,
  submitVersion,
  uploadFile,
} from '@/lib/api'
import type { AiAskState, AssessBookState, AssessFileRef, AssessStartErrorCode, AssessStartState, UploadErrorCode, UploadResult } from '@/lib/types'
import { checkUpload } from '@/lib/uploads'

/** Mutations live here and call the same typed layer the screens read from. */

export async function gradeSubmissionAction(submissionId: string, formData: FormData) {
  const note = String(formData.get('note') ?? '')
  const scores = formData.getAll('score').map((value) => Number(value)).filter((value) => Number.isFinite(value))
  const score = scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : 0
  await gradeSubmission(submissionId, { score, note })
  revalidatePath('/trainer')
  revalidatePath(`/trainer/grade/${submissionId}`)
}

export async function submitVersionAction(taskId: string, formData: FormData) {
  const summary = String(formData.get('summary') ?? '')
  const fileId = String(formData.get('fileId') ?? '') || undefined
  await submitVersion(taskId, { summary, fileId })
  revalidatePath('/student/tasks')
  revalidatePath('/student')
}

export async function submitAssessmentAction(questionId: string, formData: FormData) {
  const optionId = String(formData.get('optionId') ?? '')
  await submitAssessment({ answers: [{ questionId, optionId }] })
  revalidatePath('/student/assess')
}

// ---- Uploads ----

const UPLOAD_CODES: UploadErrorCode[] = ['file_too_large', 'unsupported_type', 'file_missing']

/**
 * Receives one file as FormData (field `file`) and sends the bytes to
 * POST /uploads. The screen gets the stored file back, or a code it can word.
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
