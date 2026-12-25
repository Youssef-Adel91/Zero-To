// The entry point with only documented env, and the two failure shapes found by
// running it against a real endpoint: a blank variable must mean "unset", and a
// character budget smaller than one source must still send that source.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createIntelligence, readConfig } from '../../lib/intelligence/index.ts'

const MIN = { ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_BASE_URL: 'http://127.0.0.1:11434/v1' }

test('a blank preset is unset, not a bad preset, so the default applies', () => {
  // No BASE_URL: the preset alone has to produce the endpoint. Blank falls
  // through to the default preset, which is hosted and therefore still needs
  // the explicit switch and a key before it is usable.
  assert.deepEqual(readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: '' }), { ok: false, problem: 'hosted_not_allowed' })
  const result = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: '', ZT_INTELLIGENCE_ALLOW_HOSTED: '1', ZT_INTELLIGENCE_API_KEY: 'k' })
  assert.equal(result.ok, true)
  if (result.ok) assert.equal(result.config.baseUrl, 'https://api.groq.com/openai/v1')
})

test('a preset written in another case is still the same preset', () => {
  const result = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: ' Ollama ' })
  assert.equal(result.ok, true)
  if (result.ok) assert.equal(result.config.baseUrl, 'http://localhost:11434/v1')
})

test('an unknown preset is still refused', () => {
  const result = readConfig({ ...MIN, ZT_INTELLIGENCE_PRESET: 'gpt-4' })
  assert.equal(result.ok, false)
  if (!result.ok) assert.equal(result.problem, 'bad_preset')
})

const config = (over = {}) => ({
  baseUrl: 'http://127.0.0.1:11434/v1', model: 'm', apiKey: '', jsonMode: 'object',
  timeoutMs: 5_000, maxInputChars: 1_000, maxOutputTokens: 300, maxSources: 12, hosted: false, ...over,
})

const longSource = (id) => ({ id, kind: 'answer', text: 'المتقدم شاف محل بيسجل الطلبات في دفتر وضاع منها طلبين الشهر اللي فات. '.repeat(50) })

const ask = (sources) => ({
  version: '1.0', requestId: 'r', revision: 'r1', locale: 'ar', scope: { kind: 'assessment', id: 'a' },
  sources, op: 'interview', input: { path: 'idea', axis: 'problem', followUpUsed: false },
})

const reply = JSON.stringify({ extracted: [{ text: 'شاف محل', sourceIds: ['s1'] }], missing: [], followUp: null })

test('a budget smaller than one source still sends that source, cut to the budget', async () => {
  let user = ''
  const intelligence = createIntelligence({
    config: config(),
    provider: async (request) => { user = request.user; return { text: reply, model: 'm', stopReason: 'stop', usage: null } },
  })
  const result = await intelligence(ask([longSource('s1')]))
  assert.match(user, /<source id="s1"/)
  assert.equal(result.ok, true)
  // The source is cut to the budget instead of being dropped whole.
  assert.ok(user.length < 1_000 + 1_500, `prompt grew to ${user.length} chars`)
})

test('the most relevant source survives a tight budget, wherever it sits', async () => {
  let user = ''
  const intelligence = createIntelligence({
    config: config(),
    provider: async (request) => { user = request.user; return { text: reply, model: 'm', stopReason: 'stop', usage: null } },
  })
  await intelligence(ask([
    { id: 'f1', kind: 'answer', text: 'ملاحظة عامة عن المشروع '.repeat(60) },
    { id: 'r1', kind: 'evidence', text: 'محل واحد دفع ٢٠٠ جنيه تجربة '.repeat(40) },
  ]))
  assert.match(user, /<source id="r1"/)
})

test('a request with no usable source still asks for input, not the model', async () => {
  let called = false
  const intelligence = createIntelligence({
    config: config(),
    provider: async () => { called = true; return { text: reply, model: 'm', stopReason: 'stop', usage: null } },
  })
  const result = await intelligence(ask([{ id: 's1', kind: 'answer', text: '   ' }]))
  assert.equal(result.ok, false)
  if (!result.ok) assert.equal(result.code, 'needs_input')
  assert.equal(called, false)
})
