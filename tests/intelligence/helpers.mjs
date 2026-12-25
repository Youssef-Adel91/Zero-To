// Shared fixtures for the intelligence tests. A fake provider stands in for the
// model everywhere: no test needs a key, a network or a paid call.
import { createIntelligence } from '../../lib/intelligence/index.ts'

export const SCOPE = {
  interview: 'assessment',
  assessIdea: 'assessment',
  discoverOpportunities: 'assessment',
  prepareConsultation: 'assessment',
  personalizeTask: 'project',
  askCoFounder: 'project',
  reviewAssignment: 'project',
  weeklyReport: 'project',
  pivot: 'project',
  finalDecision: 'project',
}

export const source = (id, text, kind = 'answer') => ({ id, kind, text })

export function request(op, input, sources = [source('s1', 'شوفت محل بيسجل طلبات واتساب في دفتر')], extra = {}) {
  return {
    version: '1.0',
    requestId: `req-${op}`,
    revision: 'r1',
    locale: 'ar',
    scope: { kind: SCOPE[op], id: 'a1' },
    sources,
    op,
    input,
    ...extra,
  }
}

/** A provider that answers with `reply` (object, string, or a function of the request). */
export function fake(reply) {
  const calls = []
  const provider = async (call) => {
    calls.push(call)
    const next = typeof reply === 'function' ? reply(call, calls.length) : reply
    if (next instanceof Error) throw next
    return {
      text: typeof next === 'string' ? next : JSON.stringify(next),
      model: 'test-model',
      stopReason: 'stop',
      usage: { inputTokens: 12, outputTokens: 34 },
    }
  }
  return { provider, calls }
}

export function run(reply, options = {}) {
  const { provider, calls } = fake(reply)
  const intelligence = createIntelligence({ provider, ...options })
  return { calls, runIntelligence: intelligence }
}

export const task = (over = {}) => ({
  id: 't1',
  version: 'v3',
  objective: 'قارن خمسة بدائل',
  instructions: 'اكتب مقارنة بين خمسة بدائل بمعايير واضحة',
  requirements: ['خمسة بدائل بالظبط', 'كل بديل بمصدر'],
  evidence: ['سعر من المورد', 'تاريخ الطلب'],
  rubric: ['وضوح المعايير', 'المصادر'],
  dueAt: '2026-12-31T21:00:00Z',
  optional: false,
  ...over,
})

export const claim = (text, ids = ['s1']) => ({ text, sourceIds: ids })

export const option = (id, problem, customer, ratings = null) => ({
  id,
  problem,
  customer,
  fit: claim(`يناسب خبرة ${customer}`),
  assumption: 'العميل بيدفع دلوقتي',
  question: 'مين آخر حد دفع؟',
  ratings: ratings ?? {
    experience: { value: 4, sourceIds: ['s1'] },
    access: null,
    resources: null,
    budget: null,
    ease: null,
    time: null,
    interest: null,
  },
})
