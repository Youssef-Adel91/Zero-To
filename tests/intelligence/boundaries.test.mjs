// The edges: the exact limits of the contract, the source budget, a failure
// racing a success, and the reply shapes a real endpoint sends.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run, request, source, claim, task } from './helpers.mjs'
import { createIntelligence, ProviderError, scoreFit } from '../../lib/intelligence/index.ts'
import { httpProvider } from '../../lib/intelligence/provider.ts'

const interviewInput = { path: 'idea', axis: 'problem', followUpUsed: false }
const valid = { extracted: [claim('شاف محل')], missing: [], followUp: null }

test('the source text limit is exactly 8 000 characters', async () => {
  const atLimit = await run(valid).runIntelligence(request('interview', interviewInput, [source('s1', 'ا'.repeat(8_000))]))
  assert.equal(atLimit.ok, true)
  const over = await run(valid).runIntelligence(request('interview', interviewInput, [source('s1', 'ا'.repeat(8_001))]))
  assert.equal(over.code, 'invalid_input')
  assert.ok(over.fields.includes('sources[0].text'))
})

test('a request may carry 200 sources and not 201', async () => {
  const many = (count) => Array.from({ length: count }, (_, index) => source(`s${index}`, `مصدر ${index}`))
  const ok = await run(valid).runIntelligence(request('interview', interviewInput, many(200)))
  assert.equal(ok.ok, true)
  const over = await run(valid).runIntelligence(request('interview', interviewInput, many(201)))
  assert.equal(over.code, 'invalid_input')
  assert.ok(over.fields.includes('sources'))
})

test('the tracking fields have a ceiling, and the axis does too', async () => {
  const long = await run(valid).runIntelligence(request('interview', interviewInput, undefined, { requestId: 'r'.repeat(121) }))
  assert.equal(long.code, 'invalid_input')
  assert.ok(long.fields.includes('requestId'))
  const axis = await run(valid).runIntelligence(request('interview', { ...interviewInput, axis: 'ا'.repeat(61) }))
  assert.equal(axis.code, 'invalid_input')
  assert.ok(axis.fields.includes('input.axis'))
})

test('a task carries 30 requirement lines and not 31', async () => {
  const lines = (count) => Array.from({ length: count }, (_, index) => `شرط ${index}`)
  const ok = await run({ intro: 'مقدمة', example: 'مثال', prompts: ['س1', 'س2'] }).runIntelligence(
    request('personalizeTask', { week: 1, task: task({ requirements: lines(30) }), memberRole: 'مسؤول' }),
  )
  assert.equal(ok.ok, true)
  const over = await run({ intro: 'مقدمة', example: 'مثال', prompts: ['س1', 'س2'] }).runIntelligence(
    request('personalizeTask', { week: 1, task: task({ requirements: lines(31) }), memberRole: 'مسؤول' }),
  )
  assert.equal(over.code, 'invalid_input')
})

test('a claim longer than 1 200 characters is refused', async () => {
  const result = await run({ extracted: [claim('ا'.repeat(1_201))], missing: [], followUp: null }).runIntelligence(request('interview', interviewInput))
  assert.equal(result.code, 'invalid_output')
})

test('the source budget trims the prompt and a citation of a dropped source is refused', async () => {
  const sources = Array.from({ length: 20 }, (_, index) => source(`s${index}`, `${'كلمة '.repeat(200)}${index}`))
  const { runIntelligence, calls } = run((call) =>
    call.user.includes('id="s19"') ? { extracted: [claim('آخر مصدر', ['s19'])], missing: [], followUp: null } : { extracted: [claim('أول مصدر', ['s0'])], missing: [], followUp: null },
  )
  const intelligence = createIntelligence({
    provider: async (call) => {
      calls.push(call)
      const answer = call.user.includes('id="s19"') ? { extracted: [claim('آخر مصدر', ['s19'])], missing: [], followUp: null } : { extracted: [claim('أول مصدر', ['s0'])], missing: [], followUp: null }
      return { text: JSON.stringify(answer), model: 'm', stopReason: 'stop', usage: null }
    },
    config: { baseUrl: 'http://localhost:11434/v1', model: 'm', apiKey: '', jsonMode: 'object', timeoutMs: 1_000, maxInputChars: 1_200, maxOutputTokens: 200, maxSources: 3, hosted: false },
  })
  const result = await runIntelligence(request('interview', interviewInput, sources))
  // Either the cited source was sent (ok) or it was dropped and the citation is
  // refused: never a pass on a source the model never saw.
  if (calls[0].user.includes('id="s0"')) assert.equal(result.ok, true)
  else {
    assert.equal(result.code, 'invalid_output')
    assert.ok(result.fields.some((field) => field.includes('sourceIds')))
  }
  assert.ok(calls[0].user.length < 6_000)
})

test('a tight character budget keeps the relevant source, not the first ones', async () => {
  const filler = Array.from({ length: 8 }, (_, index) => source(`f${index}`, `${'كلمة '.repeat(90)}${index}`))
  const relevant = source('rel', 'المشكلة إن المحلات بتسجل الطلبات في دفتر وبتضيع منها طلبات')
  const seen = []
  const intelligence = createIntelligence({
    provider: async (call) => {
      seen.push(call.user)
      return {
        text: JSON.stringify({ extracted: [claim('المشكلة في تسجيل الطلبات', ['rel'])], missing: [], followUp: null }),
        model: 'm',
        stopReason: 'stop',
        usage: null,
      }
    },
    config: { baseUrl: 'http://localhost:11434/v1', model: 'm', apiKey: '', jsonMode: 'object', timeoutMs: 1_000, maxInputChars: 1_000, maxOutputTokens: 200, maxSources: 12, hosted: false },
  })
  const result = await intelligence(request('interview', { path: 'idea', axis: 'المشكلة', followUpUsed: false }, [...filler, relevant]))
  assert.equal(result.ok, true)
  assert.ok(seen[0].includes('id="rel"'))
})

test('a failing request and a succeeding one at the same time keep their own outcomes', async () => {
  let seen = 0
  const intelligence = createIntelligence({
    provider: async (call) => {
      seen += 1
      const broken = call.user.includes('مشروع س')
      return {
        text: broken ? '{"extracted":' : JSON.stringify({ extracted: [claim('تم', ['s1'])], missing: [], followUp: null }),
        model: 'm',
        stopReason: 'stop',
        usage: null,
      }
    },
  })
  const bad = request('interview', interviewInput, [source('s1', 'مشروع س')], { requestId: 'bad' })
  const good = request('interview', interviewInput, [source('s1', 'مشروع ص')], { requestId: 'good' })
  const [a, b] = await Promise.all([intelligence(bad), intelligence(good)])
  assert.equal(a.requestId, 'bad')
  assert.equal(a.code, 'invalid_output')
  assert.equal(b.requestId, 'good')
  assert.equal(b.ok, true)
  assert.ok(seen >= 3)
})

test('a rate limit on the first attempt still answers on the second', async () => {
  let attempts = 0
  const intelligence = createIntelligence({
    provider: async () => {
      attempts += 1
      if (attempts === 1) throw new ProviderError('rate_limited', 'slow down', true)
      return { text: JSON.stringify(valid), model: 'm', stopReason: 'stop', usage: { inputTokens: 1, outputTokens: 2 } }
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.ok, true)
  assert.equal(attempts, 2)
})

test('an endpoint that answers with content parts is read, and extra envelope fields are ignored', async () => {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      model: 'free-model',
      id: 'chatcmpl-1',
      choices: [{ message: { content: [{ type: 'text', text: '{"a":' }, { type: 'text', text: '1}' }] }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 5, completion_tokens: 6, total_tokens: 11 },
    }),
  })
  const provider = httpProvider(
    { baseUrl: 'http://localhost:11434/v1', model: 'm', apiKey: '', jsonMode: 'object', timeoutMs: 500, maxInputChars: 1_000, maxOutputTokens: 100, maxSources: 4, hosted: false },
    { fetchImpl },
  )
  const reply = await provider({ system: 's', user: 'u', schema: {}, maxOutputTokens: 10, timeoutMs: 500, jsonMode: 'object' })
  assert.equal(reply.text, '{"a":1}')
  assert.equal(reply.model, 'free-model')
  assert.deepEqual(reply.usage, { inputTokens: 5, outputTokens: 6 })
})

test('a fit score refuses numeric strings and non-integer values', () => {
  const ratings = (value) => ({ experience: { value, sourceIds: ['s'] }, access: { value, sourceIds: ['s'] }, resources: { value, sourceIds: ['s'] }, budget: { value, sourceIds: ['s'] }, ease: { value, sourceIds: ['s'] }, time: { value, sourceIds: ['s'] }, interest: { value, sourceIds: ['s'] } })
  assert.equal(scoreFit(ratings('5')), null)
  assert.equal(scoreFit(ratings(4.5)), null)
  assert.equal(scoreFit(ratings(5)), 100)
})

test('an Arabic source under an English request is still read', async () => {
  const result = await run(valid).runIntelligence(request('interview', interviewInput, [source('s1', 'شوفت محل بيسجل طلبات')], { locale: 'en' }))
  assert.equal(result.ok, true)
})
