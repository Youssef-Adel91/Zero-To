// The pipeline: check the request, choose the sources it may see, ask one
// model once (twice only when the first failure could be a glitch), check the
// answer, and return a Result that always carries the request's own tracking
// fields. No state is kept between calls: two requests never see each other.
import type { Failure, Operation, Outputs, Request, Result, RunIntelligence } from './contract.ts'
import type { AnyRequest } from './anyRequest.ts'
import { readChain, readChainSlice, readConfig, type IntelligenceConfig } from './config.ts'
import { prepareSources } from './context.ts'
import { chainProvider, httpProvider, ProviderError, type IntelligenceProvider } from './provider.ts'
import { handlerFor } from './route.ts'
import { SCHEMAS } from './schema.ts'
import { systemFor } from './texts.ts'
import { checkRequest, InputError, minimumSources, NeedsInputError, OutputError } from './validate.ts'
import { decideAsk } from '../ai/policy.ts'

/** Tracks the wording and the rules the model was held to. */
export const POLICY_VERSION = '1.0'

type PolicyDecision = 'handoff' | 'no_write' | 'explain'

export type IntelligenceOptions = {
  /** Injected in tests, or by the platform when it wants its own transport. */
  provider?: IntelligenceProvider
  /** Skips the environment: a configuration the caller already built. */
  config?: IntelligenceConfig
  env?: Record<string, string | undefined>
  /** Injected clock, so a test can decide how much of the deadline is left. */
  now?: () => number
  /** Injected transport, so a chain can be tested without a network. */
  fetchImpl?: typeof fetch
  /** The bot's own rules. Defaults to lib/ai/policy.ts; never duplicated here. */
  decide?: (question: string) => PolicyDecision
}

const DEFAULT_LIMITS = { timeoutMs: 45_000, maxOutputTokens: 2_000, maxSources: 12, maxInputChars: 12_000 }

/** The two answers the bot gives without a model, so no data is invented and no work is written. */
const LOCAL_REPLY: Record<'ar' | 'en', Record<'handoff' | 'no_write', string>> = {
  ar: {
    no_write:
      'مش هكتب الواجب بدلًا منك، لأن ده هو اللي بيتقاس في البرنامج. تعالى نمشي خطوة خطوة: قولّي إيه اللي عندك دلوقتي، وأنا أسألك أسئلة توصلك للإجابة، والمهمة الأصلية زي ما هي في صفحة التكليف.',
    handoff:
      'الرقم أو المعلومة دي مش عندي في البيانات اللي وصلتني، ومش هخترعها. اسأل المدرب أو راجع بيانات مشروعك في المنصة، وأول ما يبقى عندك الرقم تعالى نحسبها مع بعض خطوة خطوة.',
  },
  en: {
    no_write:
      'I will not write the assignment for you: that is the part being assessed. Let us go step by step. Tell me what you have so far and I will ask questions that lead you to the answer; the task itself stays as it is on the task page.',
    handoff:
      'I do not hold that number or fact in the data I was given, and I will not invent it. Ask the coach or check your project data in the platform, and once you have the figure we can work through it together, step by step.',
  },
}

/** The JSON object in a reply, with any code fence or stray prose around it removed. */
export function parseJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('the reply carries no JSON object')
  return JSON.parse(cleaned.slice(start, end + 1))
}

function envelope(req: { op: Operation; requestId: string; revision: string }) {
  return { version: '1.0' as const, op: req.op, requestId: req.requestId, revision: req.revision, policyVersion: POLICY_VERSION }
}

function failure(
  echo: { op: Operation; requestId: string; revision: string },
  code: Failure,
  retryable: boolean,
  fields?: string[],
): Result<Operation> {
  return { ...envelope(echo), ok: false, code, retryable, ...(fields && fields.length ? { fields } : {}) }
}

/** The tracking fields of a request that may not have passed validation. */
function echoOf(raw: Request<Operation>): { op: Operation; requestId: string; revision: string } {
  const any = (raw ?? {}) as { op?: unknown; requestId?: unknown; revision?: unknown }
  return {
    op: any.op as Operation,
    requestId: typeof any.requestId === 'string' ? any.requestId : '',
    revision: typeof any.revision === 'string' ? any.revision : '',
  }
}

export function createIntelligence(options: IntelligenceOptions = {}): RunIntelligence {
  const now = options.now ?? (() => Date.now())
  const decide = options.decide ?? decideAsk

  /**
   * One pipeline serves all ten operations, so it works on the union of their
   * requests. The public signature is the contract's generic one; the cast at
   * the end is where the two meet. It is a type-level seam only: the value is
   * exactly a Result<K> for the request that came in, and every field of it is
   * built from that request.
   */
  async function run(raw: Request<Operation>): Promise<Result<Operation>> {
    const echo = echoOf(raw)

    // 1. The request itself, against the contract, whatever the types said.
    let req: AnyRequest
    try {
      req = checkRequest(raw)
    } catch (err) {
      if (err instanceof InputError) return failure(echo, 'invalid_input', false, err.fields)
      throw err
    }

    // 2. Information the request cannot supply: the user answers, no retry helps.
    const usable = req.sources.filter((source) => source.text.trim().length > 0)
    const minimum = minimumSources(req.op)
    if (usable.length < minimum.count) return failure(req, 'needs_input', false, minimum.fields)

    // 3. The bot's own rules, before any call: no model writes the work or
    //    invents a figure. Only the coaching operation carries them.
    if (req.op === 'askCoFounder' && req.input.question.trim().length > 0) {
      const decision = decide(req.input.question)
      if (decision !== 'explain') {
        return {
          ...envelope(req),
          ok: true,
          data: { reply: LOCAL_REPLY[req.locale][decision], sourceIds: [], proposedStep: null } as Outputs['askCoFounder'],
        }
      }
    }

    // 4. The endpoint. With no valid configuration the answer is `unavailable`
    //    and no request leaves the server.
    // No injected env means the real process environment: this library is
    // server-only, and a deployment configures it through variables.
    const env = options.env ?? (typeof process !== 'undefined' ? process.env : {})
    const transport = options.fetchImpl ? { fetchImpl: options.fetchImpl as never } : {}
    let config: IntelligenceConfig | null = options.config ?? null
    let provider: IntelligenceProvider | null = options.provider ?? null
    if (!provider) {
      // The default route is the cloud chain, because that is the route that
      // was measured. A caller who names a preset or an endpoint explicitly,
      // or who sets ZT_INTELLIGENCE_CHAIN empty, asks for one endpoint instead
      // and gets exactly that: an explicit choice is never overridden.
      const chainOff = 'ZT_INTELLIGENCE_CHAIN' in env && !(env.ZT_INTELLIGENCE_CHAIN ?? '').trim()
      const single = Boolean((env.ZT_INTELLIGENCE_PRESET ?? '').trim() || (env.ZT_INTELLIGENCE_BASE_URL ?? '').trim())
      if (!config && !chainOff && !single) {
        const chain = readChain(env)
        if (chain.ok) {
          config = chain.entries[0].config
          provider = chainProvider(
            chain.entries.map((entry) => ({ label: entry.label, call: httpProvider(entry.config, transport) })),
            { slicePct: readChainSlice(env) },
          )
        }
      }
      if (!provider) {
        const one = readConfig(env)
        if (one.ok) {
          config = one.config
          provider = httpProvider(one.config, transport)
        }
      }
    }
    if (!provider) return failure(req, 'unavailable', false)

    const timeoutMs = config?.timeoutMs ?? DEFAULT_LIMITS.timeoutMs
    const maxOutputTokens = config?.maxOutputTokens ?? DEFAULT_LIMITS.maxOutputTokens
    const budget = {
      maxSources: config?.maxSources ?? DEFAULT_LIMITS.maxSources,
      maxChars: config?.maxInputChars ?? DEFAULT_LIMITS.maxInputChars,
    }

    // 5. The request's own memory: the relevant sources, trimmed, ids kept.
    const { sent, omitted } = prepareSources(req, budget)
    // The check in step 2 counted the sources the request carried. What the
    // model actually gets is what the budget allowed, and the two are not the
    // same number: a request that passes with sources it cannot send would ask
    // the model to answer from nothing.
    if (sent.length < minimum.count) return failure(req, 'needs_input', false, minimum.fields)
    const prepared = {
      req,
      locale: req.locale,
      sources: sent,
      omitted,
      ids: new Set(sent.map((source) => source.id)),
      jsonMode: config?.jsonMode ?? ('object' as const),
    }
    const handler = handlerFor(req.op)
    const system = systemFor(req.op, req.locale)
    const user = handler.user(prepared)
    const deadline = now() + timeoutMs

    // 6. One call, one extra attempt only when the first failure could pass.
    //    The first attempt may use the whole budget; a retry gets only what is
    //    left of it, so two slow attempts can never add up past the gateway's
    //    45-second limit. A retry with less than half a second left is not made:
    //    it would fail on the clock anyway.
    const MIN_RETRY_MS = 500
    let lastCode: Failure = 'unavailable'
    let lastRetryable = false
    let lastFields: string[] | undefined
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const attemptTimeoutMs = attempt === 1 ? timeoutMs : deadline - now()
      if (attempt > 1 && attemptTimeoutMs < MIN_RETRY_MS) break
      let reply
      try {
        reply = await provider({ system, user, schema: SCHEMAS[req.op], maxOutputTokens, timeoutMs: attemptTimeoutMs, jsonMode: prepared.jsonMode })
      } catch (err) {
        if (!(err instanceof ProviderError)) return failure(req, 'unavailable', false)
        lastCode = err.code
        lastRetryable = err.retryable
        if (!err.retryable || attempt === 2 || now() >= deadline) break
        continue
      }

      if (reply.stopReason === 'refusal') return failure(req, 'policy', false)
      if (reply.stopReason === 'max_tokens' || reply.stopReason === 'other') {
        lastCode = 'invalid_output'
        lastRetryable = false
        break
      }

      let data: unknown
      try {
        data = parseJson(reply.text)
      } catch {
        // A reply that is not JSON can be a one-off; one more try, no more.
        lastCode = 'invalid_output'
        lastRetryable = true
        if (attempt === 2 || now() >= deadline) break
        continue
      }

      try {
        const checked = handler.read(data, prepared)
        return {
          ...envelope(req),
          ok: true,
          data: checked,
          // Which model answered is part of the answer. The token counts are
          // only passed through when the endpoint reported them: an invented
          // zero is worse than a missing number. The model name carries the
          // chain label, so the caller can tell which provider answered.
          ...(reply.usage ? { usage: { inputTokens: reply.usage.inputTokens, outputTokens: reply.usage.outputTokens, model: reply.model } } : {}),
        }
      } catch (err) {
        if (err instanceof NeedsInputError) return failure(req, 'needs_input', false, err.fields)
        // A contract violation is the model's answer, not a glitch: asking
        // again with the same input would only cost another call.
        if (err instanceof OutputError) {
          lastCode = 'invalid_output'
          lastRetryable = false
          lastFields = err.fields
          break
        }
        throw err
      }
    }
    return failure(req, lastCode, lastRetryable, lastFields)
  }

  return run as RunIntelligence
}
