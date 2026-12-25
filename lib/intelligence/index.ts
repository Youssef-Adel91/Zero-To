// The library's only entry point, for server code. A route or a server action
// calls runIntelligence with the contract's request and gets the contract's
// result; nothing here is a public endpoint and no UI or Supabase client is
// passed in.
//
// Configuration (server env only, never a NEXT_PUBLIC_ name):
//   ZT_INTELLIGENCE_CHAIN          the ordered route, preset:model,preset:model
//                                  (default groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite)
//   ZT_INTELLIGENCE_MODEL          the model id, for a single-endpoint deployment
//   ZT_INTELLIGENCE_PRESET         groq (default) | gemini | ollama | openrouter | cerebras | mistral
//   ZT_INTELLIGENCE_BASE_URL       an explicit OpenAI-compatible endpoint
//   ZT_INTELLIGENCE_API_KEY        the key for a hosted endpoint (local needs none)
//   ZT_INTELLIGENCE_API_KEY_<PRESET>  a key for one chain entry, e.g. _GROQ, _GEMINI
//   ZT_INTELLIGENCE_ALLOW_HOSTED   must be 1 before any hosted endpoint is used
//   ZT_INTELLIGENCE_JSON_MODE      object (default) | schema | none
//   ZT_INTELLIGENCE_TIMEOUT_MS, ZT_INTELLIGENCE_MAX_OUTPUT_TOKENS,
//   ZT_INTELLIGENCE_MAX_INPUT_CHARS, ZT_INTELLIGENCE_MAX_SOURCES
import type { RunIntelligence } from './contract.ts'
import { createIntelligence } from './run.ts'

export { createIntelligence, POLICY_VERSION, parseJson } from './run.ts'
export type { IntelligenceOptions } from './run.ts'
export { scoreFit, AXES, WEIGHTS, MAX_FIT } from './score.ts'
export { readConfig, readChain, readChainSlice, PRESETS, DEFAULT_CHAIN, DEFAULT_CHAIN_SLICE_PCT } from './config.ts'
export type { ChainEntry } from './config.ts'
export { chainProvider, ProviderError } from './provider.ts'
export type { IntelligenceProvider, ModelReply, ModelRequest } from './provider.ts'
export type * from './contract.ts'

/** The server's entry point: configured from the environment at call time. */
export const runIntelligence: RunIntelligence = createIntelligence()
