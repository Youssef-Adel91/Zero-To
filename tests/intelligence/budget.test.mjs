// The 45-second gateway budget: one request, at most one retry, and the retry
// may only spend what the first attempt left. Nothing here waits on a real
// clock long enough to slow the suite down.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createIntelligence, ProviderError } from '../../lib/intelligence/index.ts'
import { request, claim } from './helpers.mjs'

const interviewInput = { path: 'idea', axis: 'problem', followUpUsed: false }
const okReply = {
  text: JSON.stringify({ extracted: [claim('شاف محل بيسجل في دفتر')], missing: [], followUp: null }),
  model: 'test-model',
  stopReason: 'stop',
  usage: { inputTokens: 10, outputTokens: 20 },
}

const config = (over = {}) => ({
  baseUrl: 'http://localhost:11434/v1',
  model: 'm',
  apiKey: '',
  jsonMode: 'object',
  timeoutMs: 45_000,
  maxInputChars: 12_000,
  maxOutputTokens: 2_000,
  maxSources: 12,
  hosted: false,
  ...over,
})

test('the default budget is the gateway 45 seconds', async () => {
  const seen = []
  const intelligence = createIntelligence({
    provider: async (call) => {
      seen.push(call.timeoutMs)
      return okReply
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.ok, true)
  assert.equal(seen[0], 45_000)
})

test('a retry gets only what is left of the budget', async () => {
  let clock = 0
  const seen = []
  const intelligence = createIntelligence({
    now: () => clock,
    provider: async (call) => {
      seen.push(call.timeoutMs)
      if (seen.length === 1) {
        clock += 30_000
        throw new ProviderError('rate_limited', 'slow down', true)
      }
      return okReply
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.ok, true)
  assert.equal(seen.length, 2)
  assert.equal(seen[0], 45_000)
  assert.equal(seen[1], 15_000)
})

test('no retry when less than half a second of the budget is left', async () => {
  let clock = 0
  let calls = 0
  const intelligence = createIntelligence({
    now: () => clock,
    provider: async () => {
      calls += 1
      clock += 44_700
      throw new ProviderError('timeout', 'slow', true)
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(calls, 1)
  assert.equal(result.code, 'timeout')
})

test('two slow attempts cannot add up past the budget', async () => {
  let clock = 0
  const seen = []
  const intelligence = createIntelligence({
    now: () => clock,
    config: config({ timeoutMs: 2_000 }),
    provider: async (call) => {
      seen.push(call.timeoutMs)
      // The attempt spends its own time: the first one eats 1200ms of the 2000.
      clock += Math.min(1_200, call.timeoutMs)
      throw new ProviderError('unavailable', 'down', true)
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'unavailable')
  assert.equal(seen.length, 2)
  assert.equal(seen[0], 2_000)
  assert.equal(seen[1], 800)
  // 1200ms of the first attempt plus only the 800ms left: the budget, never double.
  assert.equal(clock, 2_000)
})

test('the deadline still allows one retry that fits, and reports the last code', async () => {
  let clock = 0
  const intelligence = createIntelligence({
    now: () => clock,
    provider: async () => {
      clock += 20_000
      throw new ProviderError('rate_limited', 'busy', true)
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'rate_limited')
  assert.equal(result.retryable, true)
})
