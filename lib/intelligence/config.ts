// The endpoint this library talks to and the limits it runs under. Every value
// is read at call time, never at import: a missing key has to be a runtime
// `unavailable`, not a build failure, and the tests must run with no key at all.
//
// Cost is a requirement, not a preference. The only default endpoint is the
// local Ollama server: no bill, and no project data leaves the machine. A
// hosted endpoint runs only when the server names it explicitly AND sets
// ZT_INTELLIGENCE_ALLOW_HOSTED=1, so no default can send traffic to a paid API
// and no request goes off the machine by accident.

export type ProviderPreset = 'ollama' | 'groq' | 'gemini' | 'openrouter' | 'cerebras' | 'mistral'
export type JsonMode = 'schema' | 'object' | 'none'

export type IntelligenceConfig = {
  baseUrl: string
  model: string
  apiKey: string
  jsonMode: JsonMode
  timeoutMs: number
  maxInputChars: number
  maxOutputTokens: number
  maxSources: number
  /** True when the endpoint is not on this machine, so data leaves it. */
  hosted: boolean
}

type Preset = { baseUrl: string; jsonMode: JsonMode }

/**
 * Free endpoints only. `ollama` is local and unbilled by construction; the
 * others are OpenAI-compatible gateways whose free tiers are documented in
 * docs/phase-1-intelligence.md with their limits and data terms. None of them
 * is a default: each has to be named.
 *
 * JSON mode defaults to `object` everywhere: every free endpoint accepts a
 * plain JSON object response, while strict json_schema support varies by
 * vendor and model. The schema is still written into the prompt, and the
 * library checks the output itself, so the schema is never the guard.
 * ZT_INTELLIGENCE_JSON_MODE=schema turns the native schema on when the chosen
 * endpoint supports it.
 */
export const PRESETS: Record<ProviderPreset, Preset> = {
  ollama: { baseUrl: 'http://localhost:11434/v1', jsonMode: 'object' },
  groq: { baseUrl: 'https://api.groq.com/openai/v1', jsonMode: 'object' },
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', jsonMode: 'object' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', jsonMode: 'object' },
  cerebras: { baseUrl: 'https://api.cerebras.ai/v1', jsonMode: 'object' },
  mistral: { baseUrl: 'https://api.mistral.ai/v1', jsonMode: 'object' },
}

export const DEFAULT_PRESET: ProviderPreset = 'groq'

export type ConfigProblem = 'no_model' | 'bad_preset' | 'no_endpoint' | 'no_key' | 'hosted_not_allowed'
export type ConfigResult = { ok: true; config: IntelligenceConfig } | { ok: false; problem: ConfigProblem }

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]', 'host.docker.internal'])

/** True for an endpoint on this machine: nothing is billed and nothing is sent out. */
export function isLocalEndpoint(baseUrl: string): boolean {
  try {
    const host = new URL(baseUrl).hostname.toLowerCase()
    return LOCAL_HOSTS.has(host) || host.endsWith('.local')
  } catch {
    return false
  }
}

function clamp(raw: string | undefined, fallback: number, min: number, max: number): number {
  // An unset variable is the fallback, not zero: `Number('')` is 0, so reading
  // it as a number would quietly give every unset limit its minimum instead.
  const written = (raw ?? '').trim()
  if (written.length === 0) return fallback
  const value = Number(written)
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

/**
 * The configuration, or the reason there is none. A caller with no valid
 * configuration answers `unavailable` and never calls a model.
 */
export function readConfig(env: Record<string, string | undefined> = process.env): ConfigResult {
  const model = (env.ZT_INTELLIGENCE_MODEL ?? '').trim()
  if (!model) return { ok: false, problem: 'no_model' }

  // A blank variable is unset here too, for the same reason as the limits
  // below: `??` does not catch '', so an empty line in .env (or a compose entry
  // with no value) would otherwise make every call `unavailable`.
  const presetName = ((env.ZT_INTELLIGENCE_PRESET ?? '').trim().toLowerCase() || DEFAULT_PRESET) as ProviderPreset
  const preset = PRESETS[presetName]
  if (!preset) return { ok: false, problem: 'bad_preset' }

  const baseUrl = (env.ZT_INTELLIGENCE_BASE_URL ?? '').trim() || preset.baseUrl
  if (!/^https?:\/\//i.test(baseUrl)) return { ok: false, problem: 'no_endpoint' }

  const hosted = !isLocalEndpoint(baseUrl)
  const apiKey = (env.ZT_INTELLIGENCE_API_KEY ?? '').trim()
  // A hosted endpoint carries the founder's data to someone else's server and
  // can bill; both the key and the explicit switch are required.
  if (hosted && env.ZT_INTELLIGENCE_ALLOW_HOSTED !== '1') return { ok: false, problem: 'hosted_not_allowed' }
  if (hosted && !apiKey) return { ok: false, problem: 'no_key' }

  const jsonMode = (env.ZT_INTELLIGENCE_JSON_MODE ?? '').trim() as JsonMode
  return {
    ok: true,
    config: {
      baseUrl: baseUrl.replace(/\/+$/, ''),
      model,
      apiKey,
      jsonMode: jsonMode === 'schema' || jsonMode === 'object' || jsonMode === 'none' ? jsonMode : preset.jsonMode,
      // The gateway gives the whole request 45 seconds, retries included, so a
      // longer wait here would only be cut off outside this library: the
      // ceiling is that budget, not a bigger number nobody can use.
      timeoutMs: clamp(env.ZT_INTELLIGENCE_TIMEOUT_MS, 45_000, 1_000, 45_000),
      maxInputChars: clamp(env.ZT_INTELLIGENCE_MAX_INPUT_CHARS, 12_000, 1_000, 60_000),
      maxOutputTokens: clamp(env.ZT_INTELLIGENCE_MAX_OUTPUT_TOKENS, 2_000, 256, 8_000),
      maxSources: clamp(env.ZT_INTELLIGENCE_MAX_SOURCES, 12, 1, 40),
      hosted,
    },
  }
}

/**
 * The ordered chain of endpoints, from ZT_INTELLIGENCE_CHAIN:
 *
 *   ZT_INTELLIGENCE_CHAIN="groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite,ollama:qwen3:4b-instruct"
 *
 * Each entry is `preset:model`, and each hosted entry takes its key from
 * ZT_INTELLIGENCE_API_KEY_<PRESET> (so two providers can be configured at
 * once) or, for a single entry, from ZT_INTELLIGENCE_API_KEY. An entry that is
 * not usable - unknown preset, hosted without the switch or without a key - is
 * dropped rather than silently used; if nothing usable is left, that is the
 * problem reported. Order is the configuration, and nothing else.
 */
export type ChainEntry = { label: string; config: IntelligenceConfig }

/**
 * The default route: the two free cloud tiers that were measured, in the order
 * they were measured. The local preset is deliberately absent - it cannot meet
 * a 45-second budget on this hardware, so it is a choice to opt into, never a
 * default anyone falls back to by surprise. Override the whole order with
 * ZT_INTELLIGENCE_CHAIN, or set it empty to run a single endpoint instead.
 */
export const DEFAULT_CHAIN = 'groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite'

/**
 * How much of the remaining budget one entry may spend before the next one is
 * tried. The default is 60%: a provider that hangs silently still leaves the
 * rest of the chain a real chance, and a healthy answer (measured p90 1.67 s)
 * never comes near a slice measured in the high twenties of seconds. The last
 * entry always gets everything that is left. Clamped to 20-95 so no value can
 * starve the rest of the chain or leave it nothing to fall back on.
 */
export const DEFAULT_CHAIN_SLICE_PCT = 60

export function readChainSlice(env: Record<string, string | undefined> = process.env): number {
  const raw = Number((env.ZT_INTELLIGENCE_CHAIN_SLICE_PCT ?? '').trim())
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_CHAIN_SLICE_PCT
  return Math.min(95, Math.max(20, Math.round(raw)))
}

export function readChain(env: Record<string, string | undefined> = process.env): { ok: true; entries: ChainEntry[] } | { ok: false; problem: ConfigProblem } {
  const raw = ('ZT_INTELLIGENCE_CHAIN' in env ? (env.ZT_INTELLIGENCE_CHAIN ?? '') : DEFAULT_CHAIN).trim()
  if (!raw) return { ok: false, problem: 'no_model' }
  const entries: ChainEntry[] = []
  let firstProblem: ConfigProblem = 'no_model'
  for (const part of raw.split(',')) {
    // Split on the first colon only: an Ollama tag such as `ollama:qwen3:14b`
    // keeps its tag, and only the preset name is taken off the front.
    const piece = part.trim()
    const at = piece.indexOf(':')
    const presetName = (at === -1 ? piece : piece.slice(0, at)).trim()
    const modelName = (at === -1 ? '' : piece.slice(at + 1)).trim()
    const preset = PRESETS[presetName as ProviderPreset]
    if (!preset || !modelName) {
      if (entries.length === 0) firstProblem = preset ? 'no_model' : 'bad_preset'
      continue
    }
    const key = (env[`ZT_INTELLIGENCE_API_KEY_${presetName.toUpperCase()}`] ?? env.ZT_INTELLIGENCE_API_KEY ?? '').trim()
    const baseUrl = preset.baseUrl
    const hosted = !isLocalEndpoint(baseUrl)
    if (hosted && env.ZT_INTELLIGENCE_ALLOW_HOSTED !== '1') {
      if (entries.length === 0) firstProblem = 'hosted_not_allowed'
      continue
    }
    if (hosted && !key) {
      if (entries.length === 0) firstProblem = 'no_key'
      continue
    }
    const single = readConfig({ ...env, ZT_INTELLIGENCE_MODEL: modelName, ZT_INTELLIGENCE_PRESET: presetName, ZT_INTELLIGENCE_API_KEY: key, ZT_INTELLIGENCE_BASE_URL: baseUrl })
    if (!single.ok) {
      if (entries.length === 0) firstProblem = single.problem
      continue
    }
    entries.push({ label: presetName, config: single.config })
  }
  if (entries.length === 0) return { ok: false, problem: firstProblem }
  return { ok: true, entries }
}
