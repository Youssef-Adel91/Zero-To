// The surface the rest of the app is supposed to use, and the failure paths a
// senior tester would force: a bad key, a 429, a hang, garbage. No test touches
// the network: every one injects a transport.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createIntelligence, runIntelligence, readConfig, readChain, chainProvider, ProviderError } from '../../lib/intelligence/index.ts'
import { request as harnessRequest, claim } from './helpers.mjs'

const valid = { extracted: [claim('شاف محل')], missing: [], followUp: null }
const body = (content, model = 'm') => ({
  model,
  choices: [{ message: { content }, finish_reason: 'stop' }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
})
const ok200 = (content, model) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body(content, model) })
const status = (code, extra = {}) => ({ ok: false, status: code, headers: { get: () => null }, json: async () => ({}), ...extra })

const CHAIN_ENV = {
  ZT_INTELLIGENCE_CHAIN: 'groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite',
  ZT_INTELLIGENCE_ALLOW_HOSTED: '1',
  ZT_INTELLIGENCE_API_KEY_GROQ: 'groq-key',
  ZT_INTELLIGENCE_API_KEY_GEMINI: 'gemini-key',
}

const ask = (intelligence) => intelligence(harnessRequest('interview', { path: 'idea', axis: 'problem', followUpUsed: false }))

test('the package exposes one entry point and the contract it speaks', () => {
  assert.equal(typeof runIntelligence, 'function')
  assert.equal(typeof createIntelligence, 'function')
  assert.equal(typeof readConfig, 'function')
  assert.equal(typeof readChain, 'function')
  assert.equal(typeof chainProvider, 'function')
  assert.equal(typeof ProviderError, 'function')
  // A caller never has to build a provider to use the library.
  assert.equal(typeof createIntelligence().then, 'undefined')
})

test('every preset runs on its own once it is configured, with no code change', () => {
  const expected = {
    ollama: 'http://localhost:11434/v1',
    groq: 'https://api.groq.com/openai/v1',
    gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
    openrouter: 'https://openrouter.ai/api/v1',
    cerebras: 'https://api.cerebras.ai/v1',
    mistral: 'https://api.mistral.ai/v1',
  }
  for (const [preset, baseUrl] of Object.entries(expected)) {
    const result = readConfig({ ZT_INTELLIGENCE_PRESET: preset, ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_ALLOW_HOSTED: '1', ZT_INTELLIGENCE_API_KEY: 'k' })
    assert.equal(result.ok, true, preset)
    assert.equal(result.config.baseUrl, baseUrl, preset)
  }
})

test('the chain runs in the order it is configured, either way round', () => {
  const forward = readChain(CHAIN_ENV)
  assert.deepEqual(forward.entries.map((e) => e.label), ['groq', 'gemini'])
  const reverse = readChain({ ...CHAIN_ENV, ZT_INTELLIGENCE_CHAIN: 'gemini:gemini-3.1-flash-lite,groq:openai/gpt-oss-120b' })
  assert.deepEqual(reverse.entries.map((e) => e.label), ['gemini', 'groq'])
})

test('a bad key on the first provider fails over to the second', async () => {
  const hosts = []
  const intelligence = createIntelligence({
    env: CHAIN_ENV,
    fetchImpl: async (url) => {
      hosts.push(new URL(url).host)
      return new URL(url).host === 'api.groq.com' ? status(401) : ok200(JSON.stringify(valid), 'gemini-3.1-flash-lite')
    },
  })
  const result = await ask(intelligence)
  assert.equal(result.ok, true)
  assert.deepEqual(hosts, ['api.groq.com', 'generativelanguage.googleapis.com'])
  assert.equal(result.usage.model, 'gemini/gemini-3.1-flash-lite')
})

test('a rate limit on the first provider fails over to the second', async () => {
  const intelligence = createIntelligence({
    env: CHAIN_ENV,
    fetchImpl: async (url) => (new URL(url).host === 'api.groq.com' ? status(429) : ok200(JSON.stringify(valid), 'gemini-3.1-flash-lite')),
  })
  const result = await ask(intelligence)
  assert.equal(result.ok, true)
  assert.equal(result.usage.model, 'gemini/gemini-3.1-flash-lite')
})

test('a provider that hangs is cut at its slice, and the backup still answers', async () => {
  const hosts = []
  const intelligence = createIntelligence({
    env: { ...CHAIN_ENV, ZT_INTELLIGENCE_TIMEOUT_MS: '3000' },
    fetchImpl: async (url, init) => {
      hosts.push(new URL(url).host)
      if (new URL(url).host !== 'api.groq.com') return ok200(JSON.stringify(valid), 'gemini-3.1-flash-lite')
      // A real fetch rejects when the request aborts; so does this one.
      return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')))
      })
    },
  })
  const started = Date.now()
  const result = await ask(intelligence)
  assert.equal(result.ok, true, 'a dead first provider must not take the feature down')
  assert.deepEqual(hosts, ['api.groq.com', 'generativelanguage.googleapis.com'])
  assert.equal(result.usage.model, 'gemini/gemini-3.1-flash-lite')
  assert.ok(Date.now() - started <= 3000, 'and the whole chain still ended inside its deadline')
})

test('even two hung providers end the request inside the one budget', async () => {
  const intelligence = createIntelligence({
    env: { ...CHAIN_ENV, ZT_INTELLIGENCE_TIMEOUT_MS: '2500' },
    fetchImpl: async (_url, init) => new Promise((_, reject) => {
      init.signal.addEventListener('abort', () => reject(new Error('aborted')))
    }),
  })
  const started = Date.now()
  const result = await ask(intelligence)
  const elapsed = Date.now() - started
  assert.equal(result.ok, false)
  assert.ok(['timeout', 'unavailable'].includes(result.code))
  assert.ok(elapsed <= 3000, `the request took ${elapsed}ms, past its own 2500ms budget`)
})

test('a connection failure fails over at once, with the whole budget still available', async () => {
  const hosts = []
  const intelligence = createIntelligence({
    env: { ...CHAIN_ENV, ZT_INTELLIGENCE_TIMEOUT_MS: '3000' },
    fetchImpl: async (url) => {
      hosts.push(new URL(url).host)
      if (new URL(url).host === 'api.groq.com') throw new TypeError('fetch failed')
      return ok200(JSON.stringify(valid), 'gemini-3.1-flash-lite')
    },
  })
  const result = await ask(intelligence)
  assert.equal(result.ok, true)
  assert.deepEqual(hosts, ['api.groq.com', 'generativelanguage.googleapis.com'])
  assert.equal(result.usage.model, 'gemini/gemini-3.1-flash-lite')
})

test('garbage from the first provider is not retried on the second', async () => {
  const hosts = []
  const intelligence = createIntelligence({
    env: CHAIN_ENV,
    fetchImpl: async (url) => {
      hosts.push(new URL(url).host)
      return ok200('this is not json at all', 'gpt-oss-120b')
    },
  })
  const result = await ask(intelligence)
  assert.equal(result.ok, false)
  assert.equal(result.code, 'invalid_output')
  // The library retries the same provider once on an unparseable reply; what
  // must never happen is the backup being asked to answer the same question.
  assert.equal(hosts.every((host) => host === 'api.groq.com'), true)
})

test('every provider down is a clean unavailable result, not a throw', async () => {
  const intelligence = createIntelligence({
    env: CHAIN_ENV,
    fetchImpl: async () => status(503),
  })
  const result = await ask(intelligence)
  assert.equal(result.ok, false)
  assert.ok(['unavailable', 'timeout', 'rate_limited'].includes(result.code))
  assert.equal(result.requestId, 'req-interview')
  assert.equal(result.op, 'interview')
})

test('no configuration at all is unavailable, and nothing is sent', async () => {
  const hosts = []
  const intelligence = createIntelligence({
    env: {},
    fetchImpl: async (url) => {
      hosts.push(url)
      return ok200(JSON.stringify(valid))
    },
  })
  const result = await ask(intelligence)
  assert.equal(result.ok, false)
  assert.equal(result.code, 'unavailable')
  assert.deepEqual(hosts, [])
})
