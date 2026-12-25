// The shared contract and the fit score. Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { scoreFit, runIntelligence, createIntelligence } from '../../lib/intelligence/index.ts'

const contract = readFileSync(new URL('../../lib/intelligence/contract.ts', import.meta.url), 'utf8')

test('the entry point exports the two functions the contract names', () => {
  assert.equal(typeof runIntelligence, 'function')
  assert.equal(typeof scoreFit, 'function')
  assert.equal(typeof createIntelligence, 'function')
})

test('contract.ts keeps every type of the shared contract, spelled the same', () => {
  for (const line of [
    "export type Path = 'idea' | 'discovery'",
    "kind: 'answer'|'claim'|'evidence'|'feedback'|'work'",
    "export type Axis = 'experience'|'access'|'resources'|'budget'|'ease'|'time'|'interest'",
    "version: '1.0'; requestId: string; revision: string; locale: 'ar'|'en'",
    "export type Failure = 'needs_input'|'invalid_input'|'unavailable'|'timeout'|'rate_limited'|'invalid_output'|'policy'",
    'export type RunIntelligence = <K extends Operation>(req: Request<K>) => Promise<Result<K>>',
    "export type ScoreFit = (ratings: Option['ratings']) => number | null",
    'proposedDecision: \'studio\'|\'independent\'|\'stop\'|null',
  ]) {
    assert.ok(contract.includes(line), `contract.ts is missing: ${line}`)
  }
})

const ratings = (value) => ({
  experience: { value, sourceIds: ['s1'] },
  access: { value, sourceIds: ['s1'] },
  resources: { value, sourceIds: ['s1'] },
  budget: { value, sourceIds: ['s1'] },
  ease: { value, sourceIds: ['s1'] },
  time: { value, sourceIds: ['s1'] },
  interest: { value, sourceIds: ['s1'] },
})

test('every axis at 5 gives 100 and every axis at 1 gives 20', () => {
  assert.equal(scoreFit(ratings(5)), 100)
  assert.equal(scoreFit(ratings(1)), 20)
})

test('the weights are the contract order and the score divides by five', () => {
  assert.equal(
    scoreFit({
      experience: { value: 4, sourceIds: ['s'] },
      access: { value: 5, sourceIds: ['s'] },
      resources: { value: 3, sourceIds: ['s'] },
      budget: { value: 2, sourceIds: ['s'] },
      ease: { value: 4, sourceIds: ['s'] },
      time: { value: 3, sourceIds: ['s'] },
      interest: { value: 5, sourceIds: ['s'] },
    }),
    74,
  )
})

test('a missing or out-of-range axis gives no score at all', () => {
  const missing = ratings(4)
  missing.budget = null
  assert.equal(scoreFit(missing), null)
  const absent = ratings(4)
  delete absent.ease
  assert.equal(scoreFit(absent), null)
  assert.equal(scoreFit({ ...ratings(4), time: { value: 6, sourceIds: ['s'] } }), null)
  assert.equal(scoreFit({ ...ratings(4), time: { value: 0, sourceIds: ['s'] } }), null)
  assert.equal(scoreFit({ ...ratings(4), time: { value: 2.5, sourceIds: ['s'] } }), null)
  assert.equal(scoreFit(null), null)
})

test('the score is deterministic and does not depend on key order', () => {
  const a = { experience: { value: 2, sourceIds: ['s'] }, access: { value: 3, sourceIds: ['s'] }, resources: { value: 4, sourceIds: ['s'] }, budget: { value: 5, sourceIds: ['s'] }, ease: { value: 1, sourceIds: ['s'] }, time: { value: 2, sourceIds: ['s'] }, interest: { value: 3, sourceIds: ['s'] } }
  const b = { interest: a.interest, time: a.time, ease: a.ease, budget: a.budget, resources: a.resources, access: a.access, experience: a.experience }
  assert.equal(scoreFit(a), scoreFit(b))
})
