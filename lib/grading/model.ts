// The one place the grading pipeline talks to a model. Server code only:
// the key is read from process.env (ANTHROPIC_API_KEY in .env.local) and is
// never sent to the browser. scripts/check-server-only.mjs fails the build
// check if a client component imports this file or a key gets a NEXT_PUBLIC_ name.
import Anthropic from '@anthropic-ai/sdk'
import type { ModelCall, ModelReply, ModelRequest } from './core'

export const DEFAULT_GRADER_MODEL = 'claude-opus-5-5'

// Models that take the server-side refusal fallback. With it, a request a
// safety check declines is re-run on another model inside the same call;
// the run log keeps the model that actually answered.
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5', 'claude-fable-5-2', 'claude-fable-5-1'])

export function graderModel(): string {
  return process.env.ZT_GRADER_MODEL?.trim() || DEFAULT_GRADER_MODEL
}

/** True when a key is set; the grading buttons stay off without one. */
export function graderConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim())
}

let client: Anthropic | null = null

function anthropic(): Anthropic {
  if (typeof window !== 'undefined') throw new Error('The grader runs on the server only.')
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim()
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set')
  client ??= new Anthropic({ apiKey, timeout: 120_000, maxRetries: 2 })
  return client
}

/**
 * The user turn: the student's PDF or image first, then the prompt text.
 * Only the server builds this; the bytes come from the private bucket.
 */
export function userContent(request: ModelRequest): string | Anthropic.Beta.BetaContentBlockParam[] {
  const files = request.attachments ?? []
  if (files.length === 0) return request.user
  return [
    ...files.map((file): Anthropic.Beta.BetaContentBlockParam =>
      file.type === 'document'
        ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: file.data }, title: 'student attachment' }
        : { type: 'image', source: { type: 'base64', media_type: file.mediaType as 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif', data: file.data } },
    ),
    { type: 'text', text: request.user },
  ]
}

/** One grading call: structured JSON out, no streaming, nothing else. */
export const callClaude: ModelCall = async (request: ModelRequest): Promise<ModelReply> => {
  const model = graderModel()
  const response = await anthropic().beta.messages.create({
    model,
    max_tokens: 16000,
    ...(FALLBACK_MODELS.has(model) ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    output_config: {
      effort: 'medium',
      format: { type: 'json_schema', schema: request.schema },
    },
    system: request.system,
    messages: [{ role: 'user', content: userContent(request) }],
  })

  const text = response.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('')
  return {
    text,
    model: response.model,
    requestedModel: model,
    stopReason: response.stop_reason ?? null,
    usage: {
      inputTokens: response.usage.input_tokens ?? 0,
      outputTokens: response.usage.output_tokens ?? 0,
      cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
      cacheWriteTokens: response.usage.cache_creation_input_tokens ?? 0,
    },
    raw: response,
  }
}
