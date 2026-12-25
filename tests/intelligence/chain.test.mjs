// The ordered fallback chain: order, what may fail over, what may not, and the
// one budget the whole chain shares. No test touches the network.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readChain, readChainSlice } from '../../lib/intelligence/config.ts'
import { chainProvider } from '../../lib/intelligence/provider.ts'
import { ProviderError } from '../../lib/intelligence/index.ts'

const request = (over = {}) => ({ system: 'sys', user: 'usr', schema: { type: 'object' }, maxOutputTokens: 100, timeoutMs: 5_000, jsonMode: 'object', ...over })

const answers = (model, text = '{"ok":true}') => {
  let calls = 0
  const call = async () => {
    calls += 1
    return { text, model, usage: { inputTokens: 1, outputTokens: 1 }, finishReason: 'stop' }
  }
  return { call, count: () => calls }
}

const fails = (code, retryable = true, delayMs = 0) => {
  let calls = 0
  const call = async () => {
    calls += 1
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs))
    throw new ProviderError(code, `failing with ${code}`, retryable)
  }
  return { call, count: () => calls }
}

test('the first entry that answers wins, and the answer says which provider gave it', async () => {
  const first = answers('model-a')
  const second = answers('model-b')
  const provider = chainProvider([{ label: 'groq', call: first.call }, { label: 'gemini', call: second.call }])
  const reply = await provider(request())
  assert.equal(reply.text, '{"ok":true}')
  assert.equal(reply.model, 'groq/model-a')
  assert.equal(second.count(), 0)
})

test('a rate limit fails over to the next provider', async () => {
  const limited = fails('rate_limited')
  const backup = answers('model-b')
  const provider = chainProvider([{ label: 'groq', call: limited.call }, { label: 'gemini', call: backup.call }])
  const reply = await provider(request())
  assert.equal(reply.model, 'gemini/model-b')
  assert.equal(limited.count(), 1)
})

test('a server error and an unreachable host both fail over', async () => {
  for (const code of ['unavailable', 'timeout']) {
    const broken = fails(code)
    const backup = answers('model-b')
    const provider = chainProvider([{ label: 'groq', call: broken.call }, { label: 'gemini', call: backup.call }])
    const reply = await provider(request())
    assert.equal(reply.model, 'gemini/model-b')
  }
})

test('a weak answer does NOT fail over: only a provider failure does', async () => {
  // The model answered. Whether the answer is any good is the library's
  // judgement, not the transport's, so the chain stops here.
  const weak = answers('model-a', 'not json at all')
  const backup = answers('model-b')
  const provider = chainProvider([{ label: 'groq', call: weak.call }, { label: 'gemini', call: backup.call }])
  const reply = await provider(request())
  assert.equal(reply.text, 'not json at all')
  assert.equal(reply.model, 'groq/model-a')
  assert.equal(backup.count(), 0)
})

test('a programming error is not a provider failure and is rethrown', async () => {
  const buggy = { call: async () => { throw new TypeError('bad argument') } }
  const backup = answers('model-b')
  const provider = chainProvider([{ label: 'groq', call: buggy.call }, { label: 'gemini', call: backup.call }])
  await assert.rejects(() => provider(request()), TypeError)
  assert.equal(backup.count(), 0)
})

test('the whole chain shares one budget: a first attempt that eats it fails instead of cascading', async () => {
  const slow = fails('timeout', true, 400)
  const backup = answers('model-b')
  const provider = chainProvider([{ label: 'groq', call: slow.call }, { label: 'gemini', call: backup.call }])
  const started = Date.now()
  await assert.rejects(() => provider(request({ timeoutMs: 600 })), (err) => err instanceof ProviderError)
  assert.equal(backup.count(), 0, 'no time was left, so the backup was never asked')
  assert.ok(Date.now() - started < 2_000)
})

test('an entry with under half a second left is skipped rather than guaranteed to time out', async () => {
  const never = answers('model-a')
  const provider = chainProvider([{ label: 'groq', call: never.call }])
  await assert.rejects(() => provider(request({ timeoutMs: 400 })), /no endpoint in the chain/)
  assert.equal(never.count(), 0)
})

test('the chain parses in the configured order, with a key per provider', () => {
  const result = readChain({
    ZT_INTELLIGENCE_CHAIN: 'groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite,ollama:qwen3:14b',
    ZT_INTELLIGENCE_ALLOW_HOSTED: '1',
    ZT_INTELLIGENCE_API_KEY_GROQ: 'groq-key',
    ZT_INTELLIGENCE_API_KEY_GEMINI: 'gemini-key',
  })
  assert.equal(result.ok, true)
  assert.deepEqual(result.entries.map((entry) => entry.label), ['groq', 'gemini', 'ollama'])
  assert.equal(result.entries[0].config.model, 'openai/gpt-oss-120b')
  assert.equal(result.entries[0].config.apiKey, 'groq-key')
  assert.equal(result.entries[1].config.apiKey, 'gemini-key')
  // An Ollama tag keeps its colon and needs no key.
  assert.equal(result.entries[2].config.model, 'qwen3:14b')
  assert.equal(result.entries[2].config.hosted, false)
  assert.equal(result.entries[2].config.apiKey, '')
})

test('the order is configuration: the same entries reversed come back reversed', () => {
  const env = { ZT_INTELLIGENCE_CHAIN: 'gemini:gemini-3.1-flash-lite,groq:openai/gpt-oss-120b', ZT_INTELLIGENCE_ALLOW_HOSTED: '1', ZT_INTELLIGENCE_API_KEY: 'one-key-for-both' }
  const result = readChain(env)
  assert.deepEqual(result.entries.map((entry) => entry.label), ['gemini', 'groq'])
  assert.equal(result.entries[0].config.apiKey, 'one-key-for-both')
})

test('entries that cannot run are dropped, and the rest still run in order', () => {
  const result = readChain({
    ZT_INTELLIGENCE_CHAIN: 'nowhere:model-x,groq:openai/gpt-oss-120b,ollama:qwen3:14b',
    ZT_INTELLIGENCE_ALLOW_HOSTED: '1',
  })
  // groq is dropped for want of a key; the unknown preset and the keyless
  // hosted entry never make it in.
  assert.deepEqual(result.entries.map((entry) => entry.label), ['ollama'])
})

test('a hosted entry without the switch is dropped, and nothing usable is a reason not a guess', () => {
  assert.deepEqual(readChain({ ZT_INTELLIGENCE_CHAIN: 'groq:openai/gpt-oss-120b', ZT_INTELLIGENCE_API_KEY: 'k' }), { ok: false, problem: 'hosted_not_allowed' })
  // No chain in the environment at all means the default chain, which is
  // still refused until someone sets the switch and a key.
  assert.deepEqual(readChain({}), { ok: false, problem: 'hosted_not_allowed' })
  // An empty chain is a deliberate single-endpoint deployment, not a default.
  assert.deepEqual(readChain({ ZT_INTELLIGENCE_CHAIN: '' }), { ok: false, problem: 'no_model' })
  assert.deepEqual(readChain({ ZT_INTELLIGENCE_CHAIN: 'nowhere:m' }), { ok: false, problem: 'bad_preset' })
})

test('the default chain is Groq then Gemini, and the local model is not in it', () => {
  const result = readChain({ ZT_INTELLIGENCE_ALLOW_HOSTED: '1', ZT_INTELLIGENCE_API_KEY: 'k' })
  assert.equal(result.ok, true)
  assert.deepEqual(result.entries.map((entry) => entry.label), ['groq', 'gemini'])
  assert.deepEqual(result.entries.map((entry) => entry.config.model), ['openai/gpt-oss-120b', 'gemini-3.1-flash-lite'])
  assert.equal(result.entries.every((entry) => entry.config.hosted), true)
})

test('the local model is still reachable when someone names it', () => {
  const named = readChain({ ZT_INTELLIGENCE_CHAIN: 'groq:openai/gpt-oss-120b,ollama:qwen3:14b', ZT_INTELLIGENCE_ALLOW_HOSTED: '1', ZT_INTELLIGENCE_API_KEY: 'k' })
  assert.deepEqual(named.entries.map((entry) => entry.label), ['groq', 'ollama'])
  const alone = readChain({ ZT_INTELLIGENCE_CHAIN: 'ollama:qwen3:14b' })
  assert.deepEqual(alone.entries.map((entry) => entry.label), ['ollama'])
})

// End to end through the pipeline: the chain is built from the environment, a
// rate-limited first provider hands the request to the second, and the result
// says which provider answered.
test('a run on a chain fails over and reports the provider that answered', async () => {
  const { createIntelligence } = await import('../../lib/intelligence/index.ts')
  const { request: harnessRequest, claim } = await import('./helpers.mjs')
  const hosts = []
  const fetchImpl = async (url) => {
    hosts.push(new URL(url).host)
    if (new URL(url).host === 'api.groq.com') {
      return { ok: false, status: 429, headers: { get: () => null }, json: async () => ({}) }
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({
        model: 'gemini-3.1-flash-lite',
        choices: [{ message: { content: JSON.stringify({ extracted: [claim('شاف محل')], missing: [], followUp: null }) }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 40, completion_tokens: 20 },
      }),
    }
  }
  const intelligence = createIntelligence({
    env: {
      ZT_INTELLIGENCE_CHAIN: 'groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite',
      ZT_INTELLIGENCE_ALLOW_HOSTED: '1',
      ZT_INTELLIGENCE_API_KEY_GROQ: 'groq-key',
      ZT_INTELLIGENCE_API_KEY_GEMINI: 'gemini-key',
    },
    fetchImpl,
  })
  const result = await intelligence(harnessRequest('interview', { path: 'idea', axis: 'problem', followUpUsed: false }))
  assert.equal(result.ok, true)
  assert.deepEqual(hosts, ['api.groq.com', 'generativelanguage.googleapis.com'])
  assert.equal(result.usage.model, 'gemini/gemini-3.1-flash-lite')
  assert.equal(result.usage.inputTokens, 40)
})

test('with no injected env the route comes from the process environment', async () => {
  const { createIntelligence } = await import('../../lib/intelligence/index.ts')
  const { request: harnessRequest, claim } = await import('./helpers.mjs')
  const saved = { ...process.env }
  const hosts = []
  try {
    for (const key of Object.keys(process.env)) if (key.startsWith('ZT_INTELLIGENCE_')) delete process.env[key]
    process.env.ZT_INTELLIGENCE_ALLOW_HOSTED = '1'
    process.env.ZT_INTELLIGENCE_API_KEY = 'k'
    const intelligence = createIntelligence({
      fetchImpl: async (url) => {
        hosts.push(new URL(url).host)
        return {
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: async () => ({
            model: 'gpt-oss-120b',
            choices: [{ message: { content: JSON.stringify({ extracted: [claim('شاف محل')], missing: [], followUp: null }) }, finish_reason: 'stop' }],
            usage: { prompt_tokens: 1, completion_tokens: 1 },
          }),
        }
      },
    })
    const result = await intelligence(harnessRequest('interview', { path: 'idea', axis: 'problem', followUpUsed: false }))
    assert.equal(result.ok, true)
    assert.deepEqual(hosts, ['api.groq.com'])
  } finally {
    for (const key of Object.keys(process.env)) if (key.startsWith('ZT_INTELLIGENCE_')) delete process.env[key]
    Object.assign(process.env, saved)
  }
})

test('one entry may spend only its slice, so a silent hang leaves the rest a chance', async () => {
  const hung = { call: (_req) => new Promise((_, reject) => { setTimeout(() => reject(new ProviderError('timeout', 'hung', true)), 900) }) }
  const backup = answers('model-b')
  const provider = chainProvider([{ label: 'groq', call: hung.call }, { label: 'gemini', call: backup.call }], { slicePct: 20 })
  const started = Date.now()
  const reply = await provider(request({ timeoutMs: 4_000 }))
  assert.equal(reply.model, 'gemini/model-b')
  assert.equal(backup.count(), 1)
  assert.ok(Date.now() - started < 2_000)
})

test('the slice is configuration, clamped so it can neither starve nor swallow the chain', () => {
  assert.equal(readChainSlice({}), 60)
  assert.equal(readChainSlice({ ZT_INTELLIGENCE_CHAIN_SLICE_PCT: '35' }), 35)
  assert.equal(readChainSlice({ ZT_INTELLIGENCE_CHAIN_SLICE_PCT: '5' }), 20)
  assert.equal(readChainSlice({ ZT_INTELLIGENCE_CHAIN_SLICE_PCT: '100' }), 95)
  assert.equal(readChainSlice({ ZT_INTELLIGENCE_CHAIN_SLICE_PCT: 'not a number' }), 60)
})
