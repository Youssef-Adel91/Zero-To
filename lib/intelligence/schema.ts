// The JSON schema of each operation's output, written once and used twice: it
// is sent to the endpoint when the endpoint takes a schema, and it is written
// into the prompt otherwise. It is not the guard: validate.ts checks every
// field again, because a schema is a request to the model, not a promise.
import type { Operation } from './contract.ts'

type JsonSchema = Record<string, unknown>

const claim = (): JsonSchema => ({
  type: 'object',
  additionalProperties: false,
  required: ['text', 'sourceIds'],
  properties: {
    text: { type: 'string' },
    sourceIds: { type: 'array', items: { type: 'string' }, minItems: 1 },
  },
})

const claims = (min: number, max: number): JsonSchema => ({ type: 'array', items: claim(), minItems: min, maxItems: max })
const strings = (min: number, max: number): JsonSchema => ({ type: 'array', items: { type: 'string' }, minItems: min, maxItems: max })
const nullable = (schema: JsonSchema): JsonSchema => ({ anyOf: [schema, { type: 'null' }] })

const rating = (): JsonSchema =>
  nullable({
    type: 'object',
    additionalProperties: false,
    required: ['value', 'sourceIds'],
    properties: {
      value: { type: 'integer', enum: [1, 2, 3, 4, 5] },
      sourceIds: { type: 'array', items: { type: 'string' }, minItems: 1 },
    },
  })

const ratings = (): JsonSchema => ({
  type: 'object',
  additionalProperties: false,
  required: ['experience', 'access', 'resources', 'budget', 'ease', 'time', 'interest'],
  properties: {
    experience: rating(),
    access: rating(),
    resources: rating(),
    budget: rating(),
    ease: rating(),
    time: rating(),
    interest: rating(),
  },
})

const option = (): JsonSchema => ({
  type: 'object',
  additionalProperties: false,
  required: ['id', 'problem', 'customer', 'fit', 'assumption', 'question', 'ratings'],
  properties: {
    id: { type: 'string' },
    problem: { type: 'string' },
    customer: { type: 'string' },
    fit: claim(),
    assumption: { type: 'string' },
    question: { type: 'string' },
    ratings: ratings(),
  },
})

export const SCHEMAS: Record<Operation, JsonSchema> = {
  interview: {
    type: 'object',
    additionalProperties: false,
    required: ['extracted', 'missing', 'followUp'],
    properties: { extracted: claims(0, 12), missing: strings(0, 8), followUp: nullable({ type: 'string' }) },
  },
  assessIdea: {
    type: 'object',
    additionalProperties: false,
    required: ['summary', 'strongest', 'assumptions', 'unknowns', 'nextExperiment', 'questions', 'consultationTopics'],
    properties: {
      summary: claim(),
      strongest: nullable(claim()),
      assumptions: strings(0, 8),
      unknowns: strings(0, 10),
      nextExperiment: { type: 'string' },
      questions: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 },
      consultationTopics: strings(3, 6),
    },
  },
  discoverOpportunities: {
    type: 'object',
    additionalProperties: false,
    required: ['profile', 'options', 'unknowns'],
    properties: { profile: claim(), options: { type: 'array', items: option(), minItems: 3, maxItems: 3 }, unknowns: strings(0, 10) },
  },
  prepareConsultation: {
    type: 'object',
    additionalProperties: false,
    required: ['facts', 'gaps', 'questions'],
    properties: { facts: claims(1, 10), gaps: strings(0, 10), questions: strings(5, 7) },
  },
  personalizeTask: {
    type: 'object',
    additionalProperties: false,
    required: ['intro', 'example', 'prompts'],
    properties: { intro: { type: 'string' }, example: { type: 'string' }, prompts: strings(2, 4) },
  },
  askCoFounder: {
    type: 'object',
    additionalProperties: false,
    required: ['reply', 'sourceIds', 'proposedStep'],
    properties: {
      reply: { type: 'string' },
      sourceIds: { type: 'array', items: { type: 'string' } },
      proposedStep: nullable({ type: 'string' }),
    },
  },
  reviewAssignment: {
    type: 'object',
    additionalProperties: false,
    required: ['observations', 'gaps', 'coachQuestions'],
    properties: { observations: claims(1, 10), gaps: strings(0, 10), coachQuestions: strings(2, 5) },
  },
  weeklyReport: {
    type: 'object',
    additionalProperties: false,
    required: ['findings', 'missingEvidence', 'reflectionQuestions'],
    properties: { findings: claims(0, 10), missingEvidence: strings(0, 10), reflectionQuestions: strings(3, 5) },
  },
  pivot: {
    type: 'object',
    additionalProperties: false,
    required: ['reusable', 'retest', 'directions'],
    properties: { reusable: claims(0, 10), retest: strings(0, 10), directions: strings(2, 4) },
  },
  finalDecision: {
    type: 'object',
    additionalProperties: false,
    required: ['supporting', 'contrary', 'unknowns', 'revisitQuestions'],
    properties: {
      supporting: claims(0, 10),
      contrary: claims(0, 10),
      unknowns: strings(0, 10),
      revisitQuestions: strings(1, 5),
    },
  },
}
