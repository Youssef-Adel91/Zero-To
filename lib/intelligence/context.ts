// The request's own memory, built fresh from the sources Platform sent with it.
// A pure function: same request, same context, nothing kept between calls and
// nothing read from another project. The model never sees more than this.
import type { Source } from './contract.ts'
import type { AnyRequest } from './anyRequest.ts'

export type SourceBudget = { maxSources: number; maxChars: number; perSourceChars?: number }

/** Evidence and finished work carry more weight than a passing answer. */
const KIND_WEIGHT: Record<Source['kind'], number> = { evidence: 3, work: 3, answer: 2, feedback: 2, claim: 1 }

/** How many sources a request keeps even when none of them match the focus words. */
const FLOOR = 3

function tokens(text: string): Set<string> {
  const out = new Set<string>()
  for (const word of text.toLowerCase().split(/[^\p{L}\p{N}]+/u)) if (word.length >= 3) out.add(word)
  return out
}

/**
 * What this operation is about, in the request's own words. It only decides
 * which sources are relevant; it is never sent to the model.
 */
export function focusFor(req: AnyRequest): string {
  switch (req.op) {
    case 'interview':
      return `${req.input.axis} ${req.input.path}`
    case 'assessIdea':
      return 'idea problem customer alternative attempt evidence payment'
    case 'discoverOpportunities':
      return 'experience skill access resource budget time preference goal customer'
    case 'prepareConsultation':
      return `consultation ${req.input.selectedOptionId ?? ''} ${req.input.path}`
    case 'personalizeTask':
      return `${req.input.task.objective} ${req.input.task.instructions} ${req.input.task.requirements.join(' ')}`
    case 'askCoFounder':
      return `${req.input.question} ${req.input.task.objective}`
    case 'reviewAssignment':
      return `${req.input.task.objective} ${req.input.task.requirements.join(' ')} ${req.input.submissionVersion}`
    case 'weeklyReport':
      return `week ${req.input.week} progress evidence`
    case 'pivot':
      return `${req.input.previousDirection} ${req.input.reason}`
    case 'finalDecision':
      return `${req.input.proposedDecision ?? ''} decision evidence unknown`
  }
}

/** Keeps the text of the prompt from closing the block it sits in. */
export function escapeForPrompt(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export type PreparedSources = { sent: Source[]; omitted: string[] }

/**
 * Picks the sources that bear on this request, trims each one, and keeps every
 * id it sends. A source it leaves out is named in `omitted`, so a citation of
 * it is refused rather than silently trusted.
 */
export function prepareSources(req: AnyRequest, budget: SourceBudget): PreparedSources {
  // One source may never be longer than what the whole budget allows, or a
  // budget smaller than the per-source cap would drop every source at once.
  const perSource = Math.min(budget.perSourceChars ?? 1_500, Math.max(1, budget.maxChars - 1))
  const focus = tokens(focusFor(req))
  const scored = req.sources.map((source, index) => {
    let shared = 0
    for (const word of tokens(source.text)) if (focus.has(word)) shared += 1
    return { source, index, shared, weight: KIND_WEIGHT[source.kind] ?? 1 }
  })
  const ranked = [...scored].sort(
    (a, b) => b.shared - a.shared || b.weight - a.weight || a.index - b.index,
  )
  const keep = new Set<number>()
  for (const item of ranked) {
    if (keep.size >= budget.maxSources) break
    if (item.shared > 0) keep.add(item.index)
  }
  for (const item of ranked) {
    if (keep.size >= Math.min(FLOOR, req.sources.length, budget.maxSources)) break
    keep.add(item.index)
  }

  // The character budget is spent in ranked order, so a tight budget drops the
  // least relevant source rather than whichever one happens to come last.
  const chosen = new Set<number>()
  let used = 0
  for (const item of ranked) {
    if (!keep.has(item.index)) continue
    const length = item.source.text.length > perSource ? perSource + 1 : item.source.text.length
    if (used + length > budget.maxChars) continue
    used += length
    chosen.add(item.index)
  }

  // A budget too small for even the best source would otherwise send nothing,
  // while the request already passed the "enough sources" check: the model
  // then cites ids it never saw and the call fails for the harness's reason,
  // not the model's. One source, cut to the budget, is the honest answer.
  if (chosen.size === 0) {
    const best = ranked.find((item) => keep.has(item.index))
    if (best) chosen.add(best.index)
  }

  const sent: Source[] = []
  const omitted: string[] = []
  for (const item of scored) {
    if (!chosen.has(item.index)) {
      omitted.push(item.source.id)
      continue
    }
    const text = item.source.text.length > perSource ? `${item.source.text.slice(0, perSource)}…` : item.source.text
    sent.push({ id: item.source.id, kind: item.source.kind, text })
  }
  return { sent, omitted }
}
