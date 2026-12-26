export type Path = 'idea' | 'discovery'
export type Source = { id: string; kind: 'answer'|'claim'|'evidence'|'feedback'|'work'; text: string }
export type Claim = { text: string; sourceIds: string[] }
export type Axis = 'experience'|'access'|'resources'|'budget'|'ease'|'time'|'interest'
export type Option = {
  id: string; problem: string; customer: string; fit: Claim; assumption: string
  question: string; ratings: Record<Axis, { value: 1|2|3|4|5; sourceIds: string[] } | null>
}
export type Context = {
  version: '1.0'; requestId: string; revision: string; locale: 'ar'|'en'
  scope: { kind: 'assessment'|'project'; id: string }
  sources: Source[]
}
export type Task = {
  id: string; version: string; objective: string; instructions: string
  requirements: string[]; evidence: string[]; rubric: string[]
  dueAt: string | null; optional: boolean
}
export type Inputs = {
  interview: { path: Path; axis: string; followUpUsed: boolean }
  assessIdea: { path: 'idea' }
  discoverOpportunities: { path: 'discovery' }
  prepareConsultation: { path: Path; selectedOptionId?: string }
  personalizeTask: { week: 1|2|3|4; task: Task; memberRole: string }
  askCoFounder: { task: Task; question: string; hintLevel: 1|2|3|4 }
  reviewAssignment: { task: Task; submissionVersion: string }
  weeklyReport: { week: 1|2|3|4 }
  pivot: { previousDirection: string; reason: string }
  finalDecision: { proposedDecision: 'studio'|'independent'|'stop'|null }
}
export type Outputs = {
  interview: { extracted: Claim[]; missing: string[]; followUp: string|null }
  assessIdea: { summary: Claim; strongest: Claim|null; assumptions: string[]
    unknowns: string[]; nextExperiment: string; questions: [string,string]; consultationTopics: string[] }
  discoverOpportunities: { profile: Claim; options: [Option,Option,Option]; unknowns: string[] }
  prepareConsultation: { facts: Claim[]; gaps: string[]; questions: string[] }
  personalizeTask: { intro: string; example: string; prompts: string[] }
  askCoFounder: { reply: string; sourceIds: string[]; proposedStep: string|null }
  reviewAssignment: { observations: Claim[]; gaps: string[]; coachQuestions: string[] }
  weeklyReport: { findings: Claim[]; missingEvidence: string[]; reflectionQuestions: string[] }
  pivot: { reusable: Claim[]; retest: string[]; directions: string[] }
  finalDecision: { supporting: Claim[]; contrary: Claim[]; unknowns: string[]; revisitQuestions: string[] }
}
export type Operation = keyof Inputs
export type Request<K extends Operation> = Context & { op: K; input: Inputs[K] }
export type Failure = 'needs_input'|'invalid_input'|'unavailable'|'timeout'|'rate_limited'|'invalid_output'|'policy'
export type Result<K extends Operation> = {
  version: '1.0'; op: K; requestId: string; revision: string; policyVersion: string
  usage?: { inputTokens: number; outputTokens: number; model: string }
} & ({ ok: true; data: Outputs[K] } | { ok: false; code: Failure; retryable: boolean; fields?: string[] })
export type RunIntelligence = <K extends Operation>(req: Request<K>) => Promise<Result<K>>
export type ScoreFit = (ratings: Option['ratings']) => number | null
