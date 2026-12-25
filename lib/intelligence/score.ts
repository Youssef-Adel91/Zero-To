// Fit is a personal score, computed here and never by the model: the same
// ratings always give the same number, and an unknown axis gives no number at
// all instead of a made-up one. Weights and the /5 scale are the contract's.
import type { Axis, Option } from './contract.ts'

export const AXES: Axis[] = ['experience', 'access', 'resources', 'budget', 'ease', 'time', 'interest']

/** Contract weights, in order. They add up to 100; the score divides by 5. */
export const WEIGHTS: Record<Axis, number> = {
  experience: 25,
  access: 20,
  resources: 15,
  budget: 15,
  ease: 10,
  time: 10,
  interest: 5,
}

export const MAX_FIT = 100

function ratingValue(ratings: Record<string, unknown>, axis: Axis): number | null {
  const entry = ratings[axis]
  if (!entry || typeof entry !== 'object') return null
  const value = (entry as { value?: unknown }).value
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) return null
  return value
}

/**
 * The weighted fit, 20 to 100, or null when any axis is missing or not a whole
 * number from 1 to 5. All 5s give 100, all 1s give 20.
 */
export function scoreFit(ratings: Option['ratings']): number | null {
  if (!ratings || typeof ratings !== 'object') return null
  const source = ratings as unknown as Record<string, unknown>
  let total = 0
  for (const axis of AXES) {
    const value = ratingValue(source, axis)
    if (value === null) return null
    total += WEIGHTS[axis] * value
  }
  return Math.round((total / 5) * 100) / 100
}

// ------------------------------------------------- telling options apart

const DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g

/** Folds the spellings that differ only in writing habit, so two wordings of one direction match. */
export function normalizeForCompare(text: string): string {
  return text
    .normalize('NFKC')
    .replace(DIACRITICS, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase()
}

function words(text: string): Set<string> {
  const out = new Set<string>()
  for (const word of normalizeForCompare(text).split(' ')) if (word.length >= 3) out.add(word)
  return out
}

function overlap(a: string, b: string): number {
  const left = words(a)
  const right = words(b)
  if (!left.size || !right.size) return 0
  let shared = 0
  for (const word of left) if (right.has(word)) shared += 1
  return shared / (left.size + right.size - shared)
}

/** Two directions are the same one when the problem or the customer reads the same. */
export function sameDirection(a: Option, b: Option): boolean {
  const sameProblem = normalizeForCompare(a.problem) === normalizeForCompare(b.problem) || overlap(a.problem, b.problem) >= 0.8
  const sameCustomer = normalizeForCompare(a.customer) === normalizeForCompare(b.customer) || overlap(a.customer, b.customer) >= 0.8
  return sameProblem || sameCustomer
}
