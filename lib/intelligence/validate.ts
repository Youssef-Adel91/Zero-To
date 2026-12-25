// Every rule the request and the model's answer have to pass, checked at run
// time even when the types already line up. A schema sent to a model is a
// request, not a promise: this file is the promise.
import type { Claim, Inputs, Operation, Option, Outputs, Source, Task } from './contract.ts'
import { AXES, sameDirection } from './score.ts'
import type { AnyRequest } from './anyRequest.ts'

export const OPERATIONS: Operation[] = [
  'interview',
  'assessIdea',
  'discoverOpportunities',
  'prepareConsultation',
  'personalizeTask',
  'askCoFounder',
  'reviewAssignment',
  'weeklyReport',
  'pivot',
  'finalDecision',
]

/** The four assessment operations; everything else belongs to a project. */
const ASSESSMENT: Operation[] = ['interview', 'assessIdea', 'discoverOpportunities', 'prepareConsultation']

const SOURCE_KINDS = new Set(['answer', 'claim', 'evidence', 'feedback', 'work'])
const PATHS = new Set(['idea', 'discovery'])
const DECISIONS = new Set(['studio', 'independent', 'stop'])

export function isOperation(value: unknown): value is Operation {
  return typeof value === 'string' && (OPERATIONS as string[]).includes(value)
}

export function scopeKindFor(op: Operation): 'assessment' | 'project' {
  return ASSESSMENT.includes(op) ? 'assessment' : 'project'
}

/** What the request must carry before a model call is worth making. */
export function minimumSources(op: Operation): { count: number; fields: string[] } {
  switch (op) {
    case 'interview':
      return { count: 1, fields: ['sources'] }
    case 'assessIdea':
      return { count: 1, fields: ['sources'] }
    case 'discoverOpportunities':
      return { count: 2, fields: ['experience', 'access'] }
    case 'prepareConsultation':
      return { count: 1, fields: ['sources'] }
    case 'reviewAssignment':
      return { count: 1, fields: ['submission'] }
    case 'pivot':
      return { count: 1, fields: ['previousDirection'] }
    case 'finalDecision':
      return { count: 1, fields: ['evidence'] }
    default:
      return { count: 0, fields: [] }
  }
}

export class InputError extends Error {
  fields: string[]
  constructor(message: string, fields: string[]) {
    super(message)
    this.name = 'InputError'
    this.fields = fields
  }
}

export class OutputError extends Error {
  fields: string[]
  constructor(message: string, fields: string[]) {
    super(message)
    this.name = 'OutputError'
    this.fields = fields
  }
}

/** The model could not name three different directions: the context is too thin, not the answer wrong. */
export class NeedsInputError extends Error {
  fields: string[]
  constructor(message: string, fields: string[]) {
    super(message)
    this.name = 'NeedsInputError'
    this.fields = fields
  }
}

// ------------------------------------------------------------------ reading

type Rec = Record<string, unknown>
const isRec = (value: unknown): value is Rec => typeof value === 'object' && value !== null && !Array.isArray(value)

type Collector = { add: (field: string) => void; any: () => boolean; list: () => string[] }

function collector(): Collector {
  const fields: string[] = []
  return {
    add: (field) => {
      if (!fields.includes(field)) fields.push(field)
    },
    any: () => fields.length > 0,
    list: () => fields,
  }
}

function record(value: unknown, field: string, report: Collector): Rec {
  if (!isRec(value)) {
    report.add(field)
    return {}
  }
  return value
}

/**
 * No key outside the contract: an extra key could restate the task, add a
 * score or answer a question nobody asked. A key that is missing is caught by
 * the reader for that key, which reports it with the same field path.
 */
function exactKeys(value: Rec, allowed: string[], field: string, report: Collector): void {
  for (const key of Object.keys(value)) if (!allowed.includes(key)) report.add(`${field}.${key}`)
}

function text(value: unknown, field: string, report: Collector, min = 1, max = 4_000): string {
  if (typeof value !== 'string') {
    report.add(field)
    return ''
  }
  const trimmed = value.trim()
  if (trimmed.length < min || value.length > max) {
    report.add(field)
    return ''
  }
  return trimmed
}

function nullableText(value: unknown, field: string, report: Collector, max = 600): string | null {
  if (value === null) return null
  return text(value, field, report, 1, max)
}

function whole(value: unknown, field: string, report: Collector, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    report.add(field)
    return min
  }
  return value
}

function textList(value: unknown, field: string, report: Collector, min: number, max: number, maxLen = 400): string[] {
  if (!Array.isArray(value)) {
    report.add(field)
    return []
  }
  if (value.length < min || value.length > max) report.add(field)
  const out: string[] = []
  for (const [index, item] of value.entries()) {
    const line = text(item, `${field}[${index}]`, report, 1, maxLen)
    if (line && !out.includes(line)) out.push(line)
  }
  if (out.length < min) report.add(field)
  return out
}

/** Source ids, each one an id the request actually sent. A made-up id fails the whole answer. */
function idList(value: unknown, field: string, report: Collector, ids: Set<string>, min: number): string[] {
  if (!Array.isArray(value)) {
    report.add(field)
    return []
  }
  const out: string[] = []
  for (const [index, item] of value.entries()) {
    if (typeof item !== 'string' || !item.trim()) {
      report.add(`${field}[${index}]`)
      continue
    }
    const id = item.trim()
    if (!ids.has(id)) {
      report.add(`${field}[${index}]`)
      continue
    }
    if (!out.includes(id)) out.push(id)
  }
  if (out.length < min) report.add(field)
  return out
}

function claim(value: unknown, field: string, report: Collector, ids: Set<string>): Claim {
  const item = record(value, field, report)
  exactKeys(item, ['text', 'sourceIds'], field, report)
  return {
    text: text(item.text, `${field}.text`, report, 1, 1_200),
    sourceIds: idList(item.sourceIds, `${field}.sourceIds`, report, ids, 1),
  }
}

function nullableClaim(value: unknown, field: string, report: Collector, ids: Set<string>): Claim | null {
  if (value === null) return null
  return claim(value, field, report, ids)
}

function claimList(value: unknown, field: string, report: Collector, ids: Set<string>, min: number, max: number): Claim[] {
  if (!Array.isArray(value)) {
    report.add(field)
    return []
  }
  if (value.length < min || value.length > max) report.add(field)
  return value.map((item, index) => claim(item, `${field}[${index}]`, report, ids))
}

function task(value: unknown, field: string, report: Collector): Task {
  const item = record(value, field, report)
  exactKeys(item, ['id', 'version', 'objective', 'instructions', 'requirements', 'evidence', 'rubric', 'dueAt', 'optional'], field, report)
  return {
    id: text(item.id, `${field}.id`, report, 1, 120),
    version: text(item.version, `${field}.version`, report, 1, 60),
    objective: text(item.objective, `${field}.objective`, report, 1, 2_000),
    instructions: text(item.instructions, `${field}.instructions`, report, 1, 4_000),
    requirements: textList(item.requirements, `${field}.requirements`, report, 0, 30),
    evidence: textList(item.evidence, `${field}.evidence`, report, 0, 30),
    rubric: textList(item.rubric, `${field}.rubric`, report, 0, 30),
    dueAt: item.dueAt === null ? null : text(item.dueAt, `${field}.dueAt`, report, 1, 100),
    optional: typeof item.optional === 'boolean' ? item.optional : (report.add(`${field}.optional`), false),
  }
}

// ------------------------------------------------------------------ request

function readInput(op: Operation, value: unknown, report: Collector): Inputs[Operation] {
  const input = record(value, 'input', report)
  const path = (field: string): 'idea' | 'discovery' => {
    const raw = input.path
    if (typeof raw !== 'string' || !PATHS.has(raw)) {
      report.add(field)
      return 'idea'
    }
    return raw as 'idea' | 'discovery'
  }
  switch (op) {
    case 'interview':
      exactKeys(input, ['path', 'axis', 'followUpUsed'], 'input', report)
      return {
        path: path('input.path'),
        axis: text(input.axis, 'input.axis', report, 1, 60),
        followUpUsed: typeof input.followUpUsed === 'boolean' ? input.followUpUsed : (report.add('input.followUpUsed'), false),
      }
    case 'assessIdea':
      exactKeys(input, ['path'], 'input', report)
      if (input.path !== 'idea') report.add('input.path')
      return { path: 'idea' }
    case 'discoverOpportunities':
      exactKeys(input, ['path'], 'input', report)
      if (input.path !== 'discovery') report.add('input.path')
      return { path: 'discovery' }
    case 'prepareConsultation': {
      exactKeys(input, ['path', 'selectedOptionId'], 'input', report)
      const selected = input.selectedOptionId === undefined ? undefined : text(input.selectedOptionId, 'input.selectedOptionId', report, 1, 120)
      return { path: path('input.path'), ...(selected ? { selectedOptionId: selected } : {}) }
    }
    case 'personalizeTask':
      exactKeys(input, ['week', 'task', 'memberRole'], 'input', report)
      return {
        week: whole(input.week, 'input.week', report, 1, 4) as 1 | 2 | 3 | 4,
        task: task(input.task, 'input.task', report),
        memberRole: text(input.memberRole, 'input.memberRole', report, 1, 120),
      }
    case 'askCoFounder':
      exactKeys(input, ['task', 'question', 'hintLevel'], 'input', report)
      return {
        task: task(input.task, 'input.task', report),
        question: text(input.question, 'input.question', report, 1, 2_000),
        hintLevel: whole(input.hintLevel, 'input.hintLevel', report, 1, 4) as 1 | 2 | 3 | 4,
      }
    case 'reviewAssignment':
      exactKeys(input, ['task', 'submissionVersion'], 'input', report)
      return { task: task(input.task, 'input.task', report), submissionVersion: text(input.submissionVersion, 'input.submissionVersion', report, 1, 120) }
    case 'weeklyReport':
      exactKeys(input, ['week'], 'input', report)
      return { week: whole(input.week, 'input.week', report, 1, 4) as 1 | 2 | 3 | 4 }
    case 'pivot':
      exactKeys(input, ['previousDirection', 'reason'], 'input', report)
      return {
        previousDirection: text(input.previousDirection, 'input.previousDirection', report, 1, 600),
        reason: text(input.reason, 'input.reason', report, 1, 1_000),
      }
    case 'finalDecision': {
      exactKeys(input, ['proposedDecision'], 'input', report)
      const raw = input.proposedDecision
      const proposed = raw === null ? null : typeof raw === 'string' && DECISIONS.has(raw) ? (raw as 'studio' | 'independent' | 'stop') : (report.add('input.proposedDecision'), null)
      return { proposedDecision: proposed }
    }
  }
}

/** The request as the contract defines it, or every field that is wrong with it. */
export function checkRequest(raw: unknown): AnyRequest {
  const report = collector()
  if (!isRec(raw)) throw new InputError('the request is not an object', ['request'])
  const request = raw

  for (const key of Object.keys(request)) {
    if (!['version', 'requestId', 'revision', 'locale', 'scope', 'sources', 'op', 'input'].includes(key)) report.add(key)
  }
  if (request.version !== '1.0') report.add('version')
  const requestId = typeof request.requestId === 'string' && request.requestId.trim().length > 0 && request.requestId.length <= 120 ? request.requestId.trim() : (report.add('requestId'), '')
  const revision = typeof request.revision === 'string' && request.revision.trim().length > 0 && request.revision.length <= 120 ? request.revision.trim() : (report.add('revision'), '')
  const locale = request.locale === 'ar' || request.locale === 'en' ? request.locale : (report.add('locale'), 'ar')

  const scopeRaw = record(request.scope, 'scope', report)
  exactKeys(scopeRaw, ['kind', 'id'], 'scope', report)
  const kind = scopeRaw.kind === 'assessment' || scopeRaw.kind === 'project' ? scopeRaw.kind : (report.add('scope.kind'), 'assessment')
  const scopeId = text(scopeRaw.id, 'scope.id', report, 1, 120)

  const op = isOperation(request.op) ? request.op : (report.add('op'), 'interview')
  if (isOperation(request.op) && scopeRaw.kind !== scopeKindFor(request.op)) report.add('scope.kind')

  const sources: Source[] = []
  if (!Array.isArray(request.sources)) report.add('sources')
  else {
    if (request.sources.length > 200) report.add('sources')
    const seen = new Set<string>()
    for (const [index, item] of request.sources.entries()) {
      const source = record(item, `sources[${index}]`, report)
      exactKeys(source, ['id', 'kind', 'text'], `sources[${index}]`, report)
      const id = text(source.id, `sources[${index}].id`, report, 1, 64)
      if (id && seen.has(id)) report.add(`sources[${index}].id`)
      if (id) seen.add(id)
      const sourceKind = typeof source.kind === 'string' && SOURCE_KINDS.has(source.kind) ? (source.kind as Source['kind']) : (report.add(`sources[${index}].kind`), 'answer')
      const body = typeof source.text === 'string' && source.text.length <= 8_000 ? source.text : (report.add(`sources[${index}].text`), '')
      sources.push({ id, kind: sourceKind, text: body })
    }
  }

  const input = readInput(op, request.input, report)
  if (report.any()) throw new InputError('the request does not follow the contract', report.list())
  return { version: '1.0', requestId, revision, locale, scope: { kind, id: scopeId }, sources, op, input } as unknown as AnyRequest
}

// ------------------------------------------------------------------- output

function readOption(value: unknown, field: string, report: Collector, ids: Set<string>): Option {
  const item = record(value, field, report)
  exactKeys(item, ['id', 'problem', 'customer', 'fit', 'assumption', 'question', 'ratings'], field, report)
  const ratingsRaw = record(item.ratings, `${field}.ratings`, report)
  exactKeys(ratingsRaw, AXES, `${field}.ratings`, report)
  const ratings = {} as Option['ratings']
  for (const axis of AXES) {
    const raw = ratingsRaw[axis]
    if (!(axis in ratingsRaw)) {
      report.add(`${field}.ratings.${axis}`)
      ratings[axis] = null
      continue
    }
    if (raw === null) {
      ratings[axis] = null
      continue
    }
    const rating = record(raw, `${field}.ratings.${axis}`, report)
    exactKeys(rating, ['value', 'sourceIds'], `${field}.ratings.${axis}`, report)
    const value = whole(rating.value, `${field}.ratings.${axis}.value`, report, 1, 5) as 1 | 2 | 3 | 4 | 5
    const sourceIds = idList(rating.sourceIds, `${field}.ratings.${axis}.sourceIds`, report, ids, 1)
    ratings[axis] = { value, sourceIds }
  }
  return {
    id: text(item.id, `${field}.id`, report, 1, 40),
    problem: text(item.problem, `${field}.problem`, report, 1, 400),
    customer: text(item.customer, `${field}.customer`, report, 1, 300),
    fit: claim(item.fit, `${field}.fit`, report, ids),
    assumption: text(item.assumption, `${field}.assumption`, report, 1, 400),
    question: text(item.question, `${field}.question`, report, 1, 400),
    ratings,
  }
}

/**
 * The answer, checked operation by operation. `ids` are the sources this
 * request sent, so a citation of a source the model never saw fails here.
 */
export function checkOutput(op: Operation, value: unknown, ids: Set<string>): Outputs[Operation] {
  const report = collector()
  const data = record(value, 'data', report)

  const build = (): Outputs[Operation] => {
    switch (op) {
      case 'interview': {
        exactKeys(data, ['extracted', 'missing', 'followUp'], 'data', report)
        const extracted = claimList(data.extracted, 'data.extracted', report, ids, 0, 12)
        const missing = textList(data.missing, 'data.missing', report, 0, 8, 200)
        const followUp = nullableText(data.followUp, 'data.followUp', report, 300)
        return { extracted, missing, followUp } as unknown as Outputs['interview']
      }
      case 'assessIdea': {
        exactKeys(data, ['summary', 'strongest', 'assumptions', 'unknowns', 'nextExperiment', 'questions', 'consultationTopics'], 'data', report)
        const questions = data.questions
        let pair: [string, string] = ['', '']
        if (!Array.isArray(questions) || questions.length !== 2) report.add('data.questions')
        else {
          pair = [
            text(questions[0], 'data.questions[0]', report, 1, 300),
            text(questions[1], 'data.questions[1]', report, 1, 300),
          ]
          if (pair[0] && pair[0] === pair[1]) report.add('data.questions[1]')
        }
        return {
          summary: claim(data.summary, 'data.summary', report, ids),
          strongest: nullableClaim(data.strongest, 'data.strongest', report, ids),
          assumptions: textList(data.assumptions, 'data.assumptions', report, 0, 8),
          unknowns: textList(data.unknowns, 'data.unknowns', report, 0, 10),
          nextExperiment: text(data.nextExperiment, 'data.nextExperiment', report, 1, 600),
          questions: pair,
          consultationTopics: textList(data.consultationTopics, 'data.consultationTopics', report, 3, 6),
        } as unknown as Outputs['assessIdea']
      }
      case 'discoverOpportunities': {
        exactKeys(data, ['profile', 'options', 'unknowns'], 'data', report)
        const raw = data.options
        const options: Option[] = []
        if (!Array.isArray(raw)) report.add('data.options')
        else if (raw.length > 3) report.add('data.options')
        else if (raw.length < 3) throw new NeedsInputError('not enough context for three different directions', ['context'])
        else raw.forEach((item, index) => options.push(readOption(item, `data.options[${index}]`, report, ids)))
        const idsSeen = new Set<string>()
        for (const [index, option] of options.entries()) {
          if (idsSeen.has(option.id)) report.add(`data.options[${index}].id`)
          idsSeen.add(option.id)
        }
        for (let a = 0; a < options.length; a += 1) {
          for (let b = a + 1; b < options.length; b += 1) {
            if (sameDirection(options[a], options[b])) {
              report.add(`data.options[${b}]`)
              report.add(`data.options[${a}]`)
            }
          }
        }
        return { profile: claim(data.profile, 'data.profile', report, ids), options: options as [Option, Option, Option], unknowns: textList(data.unknowns, 'data.unknowns', report, 0, 10) } as unknown as Outputs['discoverOpportunities']
      }
      case 'prepareConsultation':
        exactKeys(data, ['facts', 'gaps', 'questions'], 'data', report)
        return {
          facts: claimList(data.facts, 'data.facts', report, ids, 1, 10),
          gaps: textList(data.gaps, 'data.gaps', report, 0, 10),
          questions: textList(data.questions, 'data.questions', report, 5, 7),
        } as unknown as Outputs['prepareConsultation']
      case 'personalizeTask':
        exactKeys(data, ['intro', 'example', 'prompts'], 'data', report)
        return {
          intro: text(data.intro, 'data.intro', report, 1, 1_200),
          example: text(data.example, 'data.example', report, 1, 1_200),
          prompts: textList(data.prompts, 'data.prompts', report, 2, 4),
        } as unknown as Outputs['personalizeTask']
      case 'askCoFounder':
        exactKeys(data, ['reply', 'sourceIds', 'proposedStep'], 'data', report)
        return {
          reply: text(data.reply, 'data.reply', report, 1, 4_000),
          sourceIds: idList(data.sourceIds, 'data.sourceIds', report, ids, 0),
          proposedStep: nullableText(data.proposedStep, 'data.proposedStep', report, 400),
        } as unknown as Outputs['askCoFounder']
      case 'reviewAssignment':
        exactKeys(data, ['observations', 'gaps', 'coachQuestions'], 'data', report)
        return {
          observations: claimList(data.observations, 'data.observations', report, ids, 1, 10),
          gaps: textList(data.gaps, 'data.gaps', report, 0, 10),
          coachQuestions: textList(data.coachQuestions, 'data.coachQuestions', report, 2, 5),
        } as unknown as Outputs['reviewAssignment']
      case 'weeklyReport':
        exactKeys(data, ['findings', 'missingEvidence', 'reflectionQuestions'], 'data', report)
        return {
          findings: claimList(data.findings, 'data.findings', report, ids, 0, 10),
          missingEvidence: textList(data.missingEvidence, 'data.missingEvidence', report, 0, 10),
          reflectionQuestions: textList(data.reflectionQuestions, 'data.reflectionQuestions', report, 3, 5),
        } as unknown as Outputs['weeklyReport']
      case 'pivot':
        exactKeys(data, ['reusable', 'retest', 'directions'], 'data', report)
        return {
          reusable: claimList(data.reusable, 'data.reusable', report, ids, 0, 10),
          retest: textList(data.retest, 'data.retest', report, 0, 10),
          directions: textList(data.directions, 'data.directions', report, 2, 4),
        } as unknown as Outputs['pivot']
      case 'finalDecision':
        exactKeys(data, ['supporting', 'contrary', 'unknowns', 'revisitQuestions'], 'data', report)
        return {
          supporting: claimList(data.supporting, 'data.supporting', report, ids, 0, 10),
          contrary: claimList(data.contrary, 'data.contrary', report, ids, 0, 10),
          unknowns: textList(data.unknowns, 'data.unknowns', report, 0, 10),
          revisitQuestions: textList(data.revisitQuestions, 'data.revisitQuestions', report, 1, 5),
        } as unknown as Outputs['finalDecision']
    }
  }

  const output = build()
  if (report.any()) throw new OutputError('the answer does not follow the contract', report.list())
  return output
}
