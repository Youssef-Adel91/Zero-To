'use server'

import { revalidatePath } from 'next/cache'
import { gradeSubmission, submitAssessment, submitVersion } from '@/lib/api'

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
