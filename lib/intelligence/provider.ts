// The one place this library talks to a model. Server only: the endpoint, the
// key and the request all stay here, and nothing is read at import time.
//
// It speaks the OpenAI-compatible chat-completions shape, which the free
// endpoints in config.ts and a local Ollama server all serve, so the app needs
// no new package: global fetch is enough. There is no fallback to another
// model or another vendor: one endpoint, one model, at most one retry.
import type { IntelligenceConfig, JsonMode } from './config.ts'

export type ModelRequest = {
  system: string
  user: string
  schema: Record<string, unknown>
  maxOutputTokens: number
  timeoutMs: number
  jsonMode: JsonMode
}

export type StopReason = 'stop' | 'max_tokens' | 'refusal' | 'other'

export type ModelReply = {
  text: string
  model: string
  stopReason: StopReason
  usage: { inputTokens: number; outputTokens: number } | null
}

export type IntelligenceProvider = (request: ModelRequest) => Promise<ModelReply>

export type ProviderErrorCode = 'timeout' | 'rate_limited' | 'unavailable'

export class ProviderError extends Error {
  code: ProviderErrorCode
  /** True when asking again, on the same model, could work. */
  retryable: boolean

  constructor(code: ProviderErrorCode, message: string, retryable: boolean) {
    super(message)
    this.name = 'ProviderError'
    this.code = code
    this.retryable = retryable
  }
}


/** `Retry-After` is seconds or an HTTP date; anything else is no instruction. */
export function retryAfterMs(header: string | null): number | null {
  if (!header) return null
  const trimmed = header.trim()
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000
  const at = Date.parse(trimmed)
  if (Number.isNaN(at)) return null
  return Math.max(0, at - Date.now())
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

type FetchLike = (input: string, init: Record<string, unknown>) => Promise<Response>

function stopReasonOf(finish: unknown): StopReason {
  if (finish === 'stop' || finish === 'end_turn' || finish === 'tool_calls') return 'stop'
  if (finish === 'length' || finish === 'max_tokens') return 'max_tokens'
  if (finish === 'content_filter' || finish === 'refusal') return 'refusal'
  return 'other'
}

function textOf(content: unknown): string {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string' ? (part as { text: string }).text : ''))
      .join('')
  }
  return ''
}

function usageOf(usage: unknown): ModelReply['usage'] {
  if (!usage || typeof usage !== 'object') return null
  const raw = usage as { prompt_tokens?: unknown; completion_tokens?: unknown }
  const input = typeof raw.prompt_tokens === 'number' ? raw.prompt_tokens : null
  const output = typeof raw.completion_tokens === 'number' ? raw.completion_tokens : null
  if (input === null && output === null) return null
  return { inputTokens: input ?? 0, outputTokens: output ?? 0 }
}

/** The body a free endpoint expects. `schema` is sent as a real schema when the endpoint takes one. */
export function requestBody(config: IntelligenceConfig, request: ModelRequest): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: config.model,
    messages: [
      { role: 'system', content: request.system },
      { role: 'user', content: request.user },
    ],
    temperature: 0.2,
    max_tokens: request.maxOutputTokens,
    stream: false,
  }
  if (request.jsonMode === 'schema') {
    body.response_format = {
      type: 'json_schema',
      json_schema: { name: 'intelligence_output', strict: true, schema: request.schema },
    }
  } else if (request.jsonMode === 'object') {
    body.response_format = { type: 'json_object' }
  }
  return body
}

/** A provider that calls one configured endpoint over HTTP. */
export function httpProvider(config: IntelligenceConfig, deps: { fetchImpl?: FetchLike } = {}): IntelligenceProvider {
  return async function callModel(request: ModelRequest): Promise<ModelReply> {
    if (typeof window !== 'undefined') {
      throw new ProviderError('unavailable', 'the intelligence library runs on the server only', false)
    }
    const fetchImpl = deps.fetchImpl ?? (globalThis.fetch as unknown as FetchLike | undefined)
    if (typeof fetchImpl !== 'function') {
      throw new ProviderError('unavailable', 'this runtime has no fetch', false)
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), request.timeoutMs)
    let response: Response
    try {
      response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
        },
        body: JSON.stringify(requestBody(config, request)),
        signal: controller.signal,
      })
    } catch {
      // The raw provider error never reaches the interface: the caller only
      // sees the code, and the message stays here for the server log.
      if (controller.signal.aborted) {
        throw new ProviderError('timeout', 'the model did not answer in time', true)
      }
      throw new ProviderError('unavailable', 'the model endpoint could not be reached', true)
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      const status = response.status
      if (status === 429) {
        // A free tier says how long to wait, and hammering it just burns the
        // deadline: wait inside the budget when the provider asks for a wait
        // that fits, and fail at once when it does not.
        const after = retryAfterMs(response.headers?.get?.('retry-after') ?? null)
        if (after !== null && after > request.timeoutMs) {
          throw new ProviderError('rate_limited', `the endpoint asked for ${after} ms, past the deadline`, false)
        }
        if (after !== null && after > 0) await sleep(after)
        throw new ProviderError('rate_limited', 'the endpoint is rate limited', true)
      }
      if (status === 408 || status === 504) throw new ProviderError('timeout', 'the endpoint timed out', true)
      if (status >= 500) throw new ProviderError('unavailable', `the endpoint failed with ${status}`, true)
      // 400/401/403/404: a wrong key, a wrong model name or a rejected body.
      // Asking again changes nothing, so this one is not retried.
      throw new ProviderError('unavailable', `the endpoint refused the request with ${status}`, false)
    }

    let data: unknown
    try {
      data = await response.json()
    } catch {
      throw new ProviderError('unavailable', 'the endpoint returned no JSON envelope', true)
    }
    const envelope = (data ?? {}) as {
      model?: unknown
      choices?: { message?: { content?: unknown }; finish_reason?: unknown }[]
      usage?: unknown
    }
    const choice = envelope.choices?.[0]
    return {
      text: textOf(choice?.message?.content),
      model: typeof envelope.model === 'string' && envelope.model ? envelope.model : config.model,
      stopReason: stopReasonOf(choice?.finish_reason),
      usage: usageOf(envelope.usage),
    }
  }
}

/**
 * Several endpoints behind one provider, tried in the configured order.
 *
 * Failover is for provider failures only - a 429 and its quota, a 5xx, a
 * connection that never opened, a timeout with no budget left. An answer that
 * arrives and then fails the contract is the model's answer, and is never sent
 * to a second model: that would turn the chain into a lottery for a better
 * reply. The whole chain shares the caller's deadline, so a first attempt that
 * eats it fails instead of cascading.
 */
export function chainProvider(entries: { label: string; call: IntelligenceProvider }[], options: { slicePct?: number } = {}): IntelligenceProvider {
  const slicePct = options.slicePct && options.slicePct > 0 ? Math.min(95, Math.max(20, options.slicePct)) : 60
  return async function callChain(request: ModelRequest): Promise<ModelReply> {
    const deadline = Date.now() + request.timeoutMs
    let last: ProviderError | null = null
    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i]
      const remaining = deadline - Date.now()
      // Under half a second left is not a try, it is a guaranteed timeout.
      if (remaining < 500) break
      // A silent hang must not take the rest of the chain with it: every entry
      // but the last is capped at its share of what is left, and the last gets
      // the remainder. The whole chain still ends inside the one deadline.
      const lastEntry = i === entries.length - 1
      const budget = lastEntry ? remaining : Math.min(remaining, Math.max(500, Math.floor((remaining * slicePct) / 100)))
      try {
        const reply = await entry.call({ ...request, timeoutMs: budget })
        return { ...reply, model: `${entry.label}/${reply.model}` }
      } catch (err) {
        if (!(err instanceof ProviderError)) throw err
        last = err
      }
    }
    throw last ?? new ProviderError('unavailable', 'no endpoint in the chain had time left', false)
  }
}
