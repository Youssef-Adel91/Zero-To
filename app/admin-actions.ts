'use server'

import { revalidatePath } from 'next/cache'
import {
  ApiError, assignTrainer, createCohort, saveMaterial, saveReference, saveRubricCriterion, setSessionLink, updateName,
} from '@/lib/api'
import type { FormErrorCode, FormState } from '@/lib/types'

/** Account and admin forms. Each answers with a code the form turns into a sentence. */

const CODES: FormErrorCode[] = [
  'invalid_name', 'invalid_start', 'name_taken', 'cohort_not_found', 'user_not_found', 'is_admin', 'has_submissions',
  'invalid_url', 'session_not_found',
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

/** The join link students open from their session card. Empty clears it. */
export async function setSessionLinkAction(sessionId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const url = String(formData.get('url') ?? '').trim()
  if (url && !/^https:\/\/\S+$/.test(url)) return { error: 'invalid_url' }
  try {
    await setSessionLink(sessionId, url)
  } catch (error) {
    return { error: codeOf(error) }
  }
  revalidatePath('/admin/cohorts')
  revalidatePath('/student/sessions')
  revalidatePath('/student')
  return { error: null, done: true }
}

/* ---------- Rubrics, track material and reference answers ---------- */

export type RubricErrorCode =
  | 'invalid_key' | 'invalid_label' | 'invalid_weight' | 'invalid_max' | 'invalid_evidence' | 'invalid_rules'
  | 'criterion_taken' | 'criterion_not_found' | 'track_not_found' | 'invalid_title' | 'invalid_body'
  | 'invalid_week' | 'material_not_found' | 'task_not_found' | 'failed'

export interface RubricFormState { error: RubricErrorCode | null; done?: boolean }

const RUBRIC_CODES: RubricErrorCode[] = [
  'invalid_key', 'invalid_label', 'invalid_weight', 'invalid_max', 'invalid_evidence', 'invalid_rules',
  'criterion_taken', 'criterion_not_found', 'track_not_found', 'invalid_title', 'invalid_body',
  'invalid_week', 'material_not_found', 'task_not_found',
]

function rubricCodeOf(error: unknown): RubricErrorCode {
  return error instanceof ApiError ? RUBRIC_CODES.find((item) => item === error.code) ?? 'failed' : 'failed'
}

function numberOf(formData: FormData, name: string): number {
  const raw = String(formData.get(name) ?? '').trim()
  return raw === '' ? Number.NaN : Number(raw)
}

function revalidateGrading() {
  revalidatePath('/admin/rubrics')
  revalidatePath('/trainer', 'layout')
}

/** Adds or edits one criterion of a track's rubric. A blank id adds a new one. */
export async function saveRubricCriterionAction(trackId: string, id: string | null, _previous: RubricFormState, formData: FormData): Promise<RubricFormState> {
  const key = String(formData.get('key') ?? '').trim()
  const label = String(formData.get('label') ?? '').trim()
  const weight = numberOf(formData, 'weight')
  const maxScore = numberOf(formData, 'maxScore')
  const passAt = numberOf(formData, 'passAt')
  const requiredEvidence = String(formData.get('requiredEvidence') ?? '').trim()
  const rules = String(formData.get('rules') ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
  const active = formData.get('active') === 'on'
  if (!/^[a-z][a-z0-9_]{1,39}$/.test(key)) return { error: 'invalid_key' }
  if (label.length < 2 || label.length > 80) return { error: 'invalid_label' }
  if (!(weight > 0 && weight <= 100)) return { error: 'invalid_weight' }
  if (!Number.isInteger(maxScore) || maxScore < 1 || maxScore > 10) return { error: 'invalid_max' }
  if (requiredEvidence.length > 1000) return { error: 'invalid_evidence' }
  if (!(passAt >= 0 && passAt <= maxScore) || rules.length > 8) return { error: 'invalid_rules' }
  try {
    await saveRubricCriterion({ trackId, id, key, label, weight, maxScore, requiredEvidence, passAt, rules, active })
  } catch (error) {
    return { error: rubricCodeOf(error) }
  }
  revalidateGrading()
  return { error: null, done: true }
}

/** Adds or edits one passage of a track's material. Week left empty means every week. */
export async function saveMaterialAction(trackId: string, id: string | null, _previous: RubricFormState, formData: FormData): Promise<RubricFormState> {
  const weekRaw = String(formData.get('week') ?? '').trim()
  const week = weekRaw === '' ? null : Number(weekRaw)
  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  const active = formData.get('active') === 'on'
  if (week !== null && !(Number.isInteger(week) && week >= 1)) return { error: 'invalid_week' }
  if (title.length < 2 || title.length > 120) return { error: 'invalid_title' }
  if (body.length < 10 || body.length > 4000) return { error: 'invalid_body' }
  try {
    await saveMaterial({ trackId, id, week, title, body, active })
  } catch (error) {
    return { error: rubricCodeOf(error) }
  }
  revalidateGrading()
  return { error: null, done: true }
}

/** Sets a task's reference answer. Empty text removes it. */
export async function saveReferenceAction(trackId: string, week: number, position: number, _previous: RubricFormState, formData: FormData): Promise<RubricFormState> {
  const body = String(formData.get('body') ?? '').trim()
  if (body && (body.length < 10 || body.length > 6000)) return { error: 'invalid_body' }
  try {
    await saveReference(trackId, week, position, body)
  } catch (error) {
    return { error: rubricCodeOf(error) }
  }
  revalidateGrading()
  return { error: null, done: true }
}
