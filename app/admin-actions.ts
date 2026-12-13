'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, assignTrainer, createCohort, updateName } from '@/lib/api'
import type { FormErrorCode, FormState } from '@/lib/types'

/** Account and admin forms. Each answers with a code the form turns into a sentence. */

const CODES: FormErrorCode[] = [
  'invalid_name', 'invalid_start', 'name_taken', 'cohort_not_found', 'user_not_found', 'is_admin', 'has_submissions',
]

function codeOf(error: unknown): FormErrorCode {
  return error instanceof ApiError ? CODES.find((item) => item === error.code) ?? 'failed' : 'failed'
}

export async function updateNameAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get('name') ?? '').trim()
  if (name.length < 2 || name.length > 80) return { error: 'invalid_name' }
  try {
    await updateName(name)
  } catch (error) {
    return { error: codeOf(error) }
  }
  revalidatePath('/', 'layout')
  return { error: null, done: true }
}

export async function createCohortAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get('name') ?? '').trim()
  const startsOn = String(formData.get('startsOn') ?? '')
  const sourceId = String(formData.get('sourceId') ?? '')
  if (name.length < 2 || name.length > 80) return { error: 'invalid_name' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return { error: 'invalid_start' }
  try {
    await createCohort({ sourceId, name, startsOn })
  } catch (error) {
    return { error: codeOf(error) }
  }
  revalidatePath('/admin/cohorts')
  revalidatePath('/admin')
  return { error: null, done: true }
}

export async function assignTrainerAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const cohortId = String(formData.get('cohortId') ?? '')
  const email = String(formData.get('email') ?? '').trim()
  if (!email.includes('@')) return { error: 'user_not_found' }
  try {
    await assignTrainer(cohortId, email)
  } catch (error) {
    return { error: codeOf(error) }
  }
  revalidatePath('/admin/cohorts')
  revalidatePath('/admin')
  return { error: null, done: true }
}
