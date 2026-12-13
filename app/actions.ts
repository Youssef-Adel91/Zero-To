'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  answerAssessment,
  backAssessment,
  bookAssessment,
  gradeSubmission,
  startAssessment,
  submitAssessment,
  submitVersion,
} from '@/lib/api'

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
  await submitVersion(taskId, { summary })
  revalidatePath('/student/tasks')
  revalidatePath('/student')
}

export async function submitAssessmentAction(questionId: string, formData: FormData) {
  const optionId = String(formData.get('optionId') ?? '')
  await submitAssessment({ answers: [{ questionId, optionId }] })
  revalidatePath('/student/assess')
}

// ---- Public assessment funnel ----

export async function startAssessmentAction(formData: FormData) {
  const story = String(formData.get('story') ?? '')
  const names = formData.getAll('fileName').map((value) => String(value))
  const sizes = formData.getAll('fileSize').map((value) => Number(value))
  const files = names.map((name, index) => ({ name, sizeKb: Number.isFinite(sizes[index]) ? sizes[index] : 0 }))
  await startAssessment({ story, files })
  redirect('/assess/analysis')
}

export async function answerAssessmentAction(formData: FormData) {
  const questionId = String(formData.get('questionId') ?? '')
  const text = String(formData.get('text') ?? '')
  const unsure = formData.get('unsure') === 'on'
  const result = await answerAssessment({ questionId, text, unsure })
  redirect(result.finished ? '/assess/result' : '/assess/questions')
}

export async function backAssessmentAction() {
  await backAssessment()
  redirect('/assess/questions')
}

export async function bookAssessmentAction(formData: FormData) {
  const slotId = String(formData.get('slotId') ?? '')
  if (slotId) await bookAssessment(slotId)
  revalidatePath('/assess/book')
  redirect('/assess/book')
}
