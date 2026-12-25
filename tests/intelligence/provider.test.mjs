// The endpoint and the failure paths: no key, no config, a hosted endpoint
// nobody allowed, a timeout, a rate limit, a broken reply. No test touches the
// network: the transport is injected everywhere.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readConfig, createIntelligence, ProviderError } from '../../lib/intelligence/index.ts'
import { httpProvider } from '../../lib/intelligence/provider.ts'
import { run, request, claim } from './helpers.mjs'

const config = (over = {}) => ({
  baseUrl: 'http://localhost:11434/v1',
  model: 'qwen3:14b',
  apiKey: '',
  jsonMode: 'object',
  timeoutMs: 50,
  maxInputChars: 12_000,
  maxOutputTokens: 500,
  maxSources: 12,
  hosted: false,
  ...over,
})

const interviewInput = { path: 'idea', axis: 'problem', followUpUsed: false }
const validOutput = { extracted: [claim('شاف محل')], missing: [], followUp: null }

function transport(answer) {
  const seen = []
  const fetchImpl = async (url, init) => {
    seen.push({ url, init })
    return answer(url, init)
  }
  return { fetchImpl, seen }
}

const reply = (body, init = {}) => ({ ok: true, status: 200, ...init, json: async () => body })
const envelope = (text, finish = 'stop') => ({ model: 'free-model', choices: [{ message: { content: text }, finish_reason: finish }], usage: { prompt_tokens: 100, completion_tokens: 40 } })

test('no model configured is a reason, not a guess', () => {
  assert.deepEqual(readConfig({}), { ok: false, problem: 'no_model' })
})

test('the default preset is Groq, and it stays refused until the switch and the key are both set', () => {
  assert.deepEqual(readConfig({ ZT_INTELLIGENCE_MODEL: 'openai/gpt-oss-120b' }), { ok: false, problem: 'hosted_not_allowed' })
  assert.deepEqual(
    readConfig({ ZT_INTELLIGENCE_MODEL: 'openai/gpt-oss-120b', ZT_INTELLIGENCE_ALLOW_HOSTED: '1' }),
    { ok: false, problem: 'no_key' },
  )
  const result = readConfig({ ZT_INTELLIGENCE_MODEL: 'openai/gpt-oss-120b', ZT_INTELLIGENCE_ALLOW_HOSTED: '1', ZT_INTELLIGENCE_API_KEY: 'k' })
  assert.equal(result.ok, true)
  assert.equal(result.config.baseUrl, 'https://api.groq.com/openai/v1')
  assert.equal(result.config.hosted, true)
  assert.equal(result.config.jsonMode, 'object')
})

test('the local preset is still one env var away, with no key and no bill', () => {
  const result = readConfig({ ZT_INTELLIGENCE_MODEL: 'qwen3:14b', ZT_INTELLIGENCE_PRESET: 'ollama' })
  assert.equal(result.ok, true)
  assert.equal(result.config.baseUrl, 'http://localhost:11434/v1')
  assert.equal(result.config.hosted, false)
  assert.equal(result.config.apiKey, '')
  assert.equal(result.config.jsonMode, 'object')
})

test('a hosted endpoint needs both the explicit switch and a key', () => {
  assert.deepEqual(readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'gemini' }), { ok: false, problem: 'hosted_not_allowed' })
  assert.deepEqual(
    readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'gemini', ZT_INTELLIGENCE_ALLOW_HOSTED: '1' }),
    { ok: false, problem: 'no_key' },
  )
  const allowed = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'gemini', ZT_INTELLIGENCE_ALLOW_HOSTED: '1', ZT_INTELLIGENCE_API_KEY: 'k' })
  assert.equal(allowed.ok, true)
  assert.equal(allowed.config.hosted, true)
  assert.equal(allowed.config.baseUrl, 'https://generativelanguage.googleapis.com/v1beta/openai')
})

test('an unknown preset and a bad endpoint are refused', () => {
  assert.deepEqual(readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'somewhere' }), { ok: false, problem: 'bad_preset' })
  assert.deepEqual(readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_BASE_URL: 'ftp://x' }), { ok: false, problem: 'no_endpoint' })
})

test('the limits are clamped to a sane range and the JSON mode can be chosen', () => {
  const result = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'ollama', ZT_INTELLIGENCE_TIMEOUT_MS: '10', ZT_INTELLIGENCE_MAX_SOURCES: '0', ZT_INTELLIGENCE_JSON_MODE: 'schema', ZT_INTELLIGENCE_MAX_OUTPUT_TOKENS: '999999' })
  assert.equal(result.config.timeoutMs, 1_000)
  assert.equal(result.config.maxSources, 1)
  assert.equal(result.config.jsonMode, 'schema')
  assert.equal(result.config.maxOutputTokens, 8_000)
})

test('an unset limit is the documented default, not its minimum', () => {
  const unset = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'ollama' })
  assert.equal(unset.config.timeoutMs, 45_000)
  assert.equal(unset.config.maxInputChars, 12_000)
  assert.equal(unset.config.maxOutputTokens, 2_000)
  assert.equal(unset.config.maxSources, 12)
})

test('a timeout longer than the gateway budget is clamped to the budget', () => {
  const asked = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'ollama', ZT_INTELLIGENCE_TIMEOUT_MS: '120000' })
  assert.equal(asked.config.timeoutMs, 45_000)
})

test('the request body is the OpenAI-compatible shape, with no key when local', async () => {
  const { fetchImpl, seen } = transport(() => reply(envelope('{"a":1}')))
  const provider = httpProvider(config(), { fetchImpl })
  const result = await provider({ system: 'sys', user: 'usr', schema: { type: 'object' }, maxOutputTokens: 500, timeoutMs: 50, jsonMode: 'object' })
  const body = JSON.parse(seen[0].init.body)
  assert.equal(seen[0].url, 'http://localhost:11434/v1/chat/completions')
  assert.equal(body.model, 'qwen3:14b')
  assert.deepEqual(body.messages.map((message) => message.role), ['system', 'user'])
  assert.deepEqual(body.response_format, { type: 'json_object' })
  assert.equal(seen[0].init.headers.authorization, undefined)
  assert.equal(result.text, '{"a":1}')
  assert.deepEqual(result.usage, { inputTokens: 100, outputTokens: 40 })
  assert.equal(result.stopReason, 'stop')
})

test('a hosted key goes in the header and schema mode asks for a real schema', async () => {
  const { fetchImpl, seen } = transport(() => reply(envelope('{}')))
  const provider = httpProvider(config({ apiKey: 'secret', jsonMode: 'schema' }), { fetchImpl })
  await provider({ system: 's', user: 'u', schema: { type: 'object', properties: {} }, maxOutputTokens: 100, timeoutMs: 50, jsonMode: 'schema' })
  assert.equal(seen[0].init.headers.authorization, 'Bearer secret')
  assert.equal(JSON.parse(seen[0].init.body).response_format.type, 'json_schema')
})

test('each HTTP failure maps to one code, and only a retryable one is retried', async () => {
  for (const [status, code, retryable] of [[429, 'rate_limited', true], [500, 'unavailable', true], [400, 'unavailable', false], [401, 'unavailable', false]]) {
    const { fetchImpl } = transport(() => ({ ok: false, status, json: async () => ({}) }))
    const provider = httpProvider(config(), { fetchImpl })
    await assert.rejects(
      () => provider({ system: 's', user: 'u', schema: {}, maxOutputTokens: 10, timeoutMs: 50, jsonMode: 'object' }),
      (error) => error instanceof ProviderError && error.code === code && error.retryable === retryable,
    )
  }
})

test('a call that outlives its timeout is a timeout, not a hang', async () => {
  const fetchImpl = (url, init) =>
    new Promise((_, reject) => {
      init.signal.addEventListener('abort', () => reject(new Error('aborted')))
    })
  const provider = httpProvider(config({ timeoutMs: 10 }), { fetchImpl })
  await assert.rejects(
    () => provider({ system: 's', user: 'u', schema: {}, maxOutputTokens: 10, timeoutMs: 10, jsonMode: 'object' }),
    (error) => error instanceof ProviderError && error.code === 'timeout' && error.retryable === true,
  )
})

test('no configuration means unavailable, and no call is made', async () => {
  const intelligence = createIntelligence({ env: {} })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'unavailable')
  assert.equal(result.retryable, false)
})

test('a transient failure is tried once more, then reported', async () => {
  let calls = 0
  const intelligence = createIntelligence({
    provider: async () => {
      calls += 1
      throw new ProviderError('timeout', 'slow', true)
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'timeout')
  assert.equal(result.retryable, true)
  assert.equal(calls, 2)
})

test('no second attempt once the deadline has passed', async () => {
  let ticks = 0
  let calls = 0
  const intelligence = createIntelligence({
    now: () => (ticks += 1_000_000),
    provider: async () => {
      calls += 1
      throw new ProviderError('unavailable', 'down', true)
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'unavailable')
  assert.equal(calls, 1)
})

test('a broken reply is retried once, then refused as invalid_output', async () => {
  const { runIntelligence, calls } = run('not json')
  const result = await runIntelligence(request('interview', interviewInput))
  assert.equal(result.code, 'invalid_output')
  assert.equal(calls.length, 2)
})

test('a reply that breaks the contract is not retried at all', async () => {
  const { runIntelligence, calls } = run({ extracted: [], missing: [], followUp: null, extra: 1 })
  const result = await runIntelligence(request('interview', interviewInput))
  assert.equal(result.code, 'invalid_output')
  assert.equal(calls.length, 1)
})

test('a refusal is a policy result, not a retry', async () => {
  let calls = 0
  const intelligence = createIntelligence({
    provider: async () => {
      calls += 1
      return { text: '', model: 'm', stopReason: 'refusal', usage: null }
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'policy')
  assert.equal(result.retryable, false)
  assert.equal(calls, 1)
})

test('a reply cut off by the output limit is invalid_output', async () => {
  const { runIntelligence } = run((call) => ({ extracted: [claim('x')], missing: [], followUp: null }))
  const intelligence = createIntelligence({
    provider: async () => ({ text: '{"extracted":', model: 'm', stopReason: 'max_tokens', usage: null }),
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'invalid_output')
  assert.equal(result.retryable, false)
})

test('a provider that throws something else is unavailable and is not retried', async () => {
  let calls = 0
  const intelligence = createIntelligence({
    provider: async () => {
      calls += 1
      throw new TypeError('bug in a transport')
    },
  })
  const result = await intelligence(request('interview', interviewInput))
  assert.equal(result.code, 'unavailable')
  assert.equal(result.retryable, false)
  assert.equal(calls, 1)
})

test('usage is passed through only when the endpoint reported it', async () => {
  const withUsage = await run(validOutput).runIntelligence(request('interview', interviewInput))
  assert.ok(withUsage.usage)
  const intelligence = createIntelligence({
    provider: async () => ({ text: JSON.stringify(validOutput), model: 'm', stopReason: 'stop', usage: null }),
  })
  const without = await intelligence(request('interview', interviewInput))
  assert.equal(without.ok, true)
  assert.equal('usage' in without, false)
})
