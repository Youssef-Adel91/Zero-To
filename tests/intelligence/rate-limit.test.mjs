// What happens when a free tier pushes back. A 429 carries a wait, and the
// library has a 45-second deadline: the wait has to happen inside that budget
// or the call has to fail at once, but it must never retry into the same wall.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { httpProvider, retryAfterMs } from '../../lib/intelligence/provider.ts'
import { createIntelligence } from '../../lib/intelligence/index.ts'

const config = (over = {}) => ({
  baseUrl: 'http://127.0.0.1:11434/v1', model: 'm', apiKey: '', jsonMode: 'object',
  timeoutMs: 5_000, maxInputChars: 12_000, maxOutputTokens: 300, maxSources: 12, hosted: false, ...over,
})

const answer = JSON.stringify({ extracted: [{ text: 'شاف محل', sourceIds: ['s1'] }], missing: [], followUp: null })
const ask = () => ({
  version: '1.0', requestId: 'r', revision: 'r1', locale: 'ar', scope: { kind: 'assessment', id: 'a' },
  sources: [{ id: 's1', kind: 'answer', text: 'صاحبة مشغل قالت إن الطلبات في دفتر' }],
  op: 'interview', input: { path: 'idea', axis: 'problem', followUpUsed: false },
})

test('Retry-After is read in seconds and as an HTTP date', () => {
  assert.equal(retryAfterMs('2'), 2_000)
  assert.equal(retryAfterMs(null), null)
  assert.equal(retryAfterMs('not a number'), null)
  const soon = new Date(Date.now() + 3_000).toUTCString()
  const ms = retryAfterMs(soon)
  assert.ok(ms !== null && ms > 1_000 && ms <= 3_000, `got ${ms}`)
})

test('a short 429 wait is honoured inside the deadline, then the next attempt succeeds', async () => {
  let calls = 0
  const provider = httpProvider(config(), {
    fetchImpl: async () => {
      calls += 1
      if (calls === 1) {
        return new Response('slow down', { status: 429, headers: { 'retry-after': '1' } })
      }
      return new Response(JSON.stringify({ choices: [{ message: { content: answer }, finish_reason: 'stop' }] }), { status: 200 })
    },
  })
  const started = Date.now()
  await assert.rejects(
    () => provider({ system: 's', user: 'u', schema: {}, maxOutputTokens: 100, timeoutMs: 5_000, jsonMode: 'object' }),
    (err) => err.code === 'rate_limited' && err.retryable === true,
  )
  const waited = Date.now() - started
  assert.ok(waited >= 900, `the wait was only ${waited}ms`)
  // the pipeline's single retry lands after the wait and gets the answer
  const reply = await provider({ system: 's', user: 'u', schema: {}, maxOutputTokens: 100, timeoutMs: 5_000, jsonMode: 'object' })
  assert.equal(reply.text, answer)
})

test('a 429 that asks for longer than the deadline fails at once instead of retrying into it', async () => {
  let calls = 0
  const provider = httpProvider(config({ timeoutMs: 1_000 }), {
    fetchImpl: async () => {
      calls += 1
      return new Response('slow down', { status: 429, headers: { 'retry-after': '30' } })
    },
  })
  const started = Date.now()
  await assert.rejects(
    () => provider({ system: 's', user: 'u', schema: {}, maxOutputTokens: 100, timeoutMs: 1_000, jsonMode: 'object' }),
    (err) => err.code === 'rate_limited' && err.retryable === false,
  )
  assert.equal(calls, 1)
  assert.ok(Date.now() - started < 500, 'it waited instead of failing fast')
})

test('the pipeline reports rate_limited and does not spin', async () => {
  let calls = 0
  const intelligence = createIntelligence({
    config: config({ timeoutMs: 1_000 }),
    provider: async () => {
      calls += 1
      const err = new Error('rate limited')
      err.name = 'ProviderError'
      // the pipeline only retries a retryable provider error
      const { ProviderError } = await import('../../lib/intelligence/provider.ts')
      throw new ProviderError('rate_limited', 'the endpoint is rate limited', true)
    },
  })
  const result = await intelligence(ask())
  assert.equal(result.ok, false)
  if (!result.ok) assert.equal(result.code, 'rate_limited')
  assert.equal(calls, 2, 'one call and one retry, no loop')
})
