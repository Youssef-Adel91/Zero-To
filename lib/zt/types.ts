/** The idea-founder journey: gate (module 0) → four weeks → written decision. */
export type Verdict = 'pass' | 'borderline' | 'fail'
export type GateStatus = 'draft' | 'submitted' | 'enter' | 'meeting' | 'not_yet' | 'enrolled'

export interface Background {
  role: string // student | employee | developer | founder_with_budget | other
  ideaKind: string // app | brand | service
  tech: string // none | some | builder
  selling: string // never | some | regular
  hours: string // under5 | 5to10 | over10
}
export interface IdeaSheet { who: string; today: string; gap: string }
export interface Conversation { person: string; source: string; when: string; action: string; quote: string }
export interface GateAnswers {
  q6: string
  q7a: string; q7aLink: string; q7b: string; q7bLink: string; q7from: string
  q8x: string; q8of: string; q8did: string
  q9person: string; q9row: string
  q10choice: string; q10why: string
}
export interface GateData { background: Background; idea: IdeaSheet; conversations: Conversation[]; answers: GateAnswers }

export interface ItemResult { n: number; label: string; verdict: Verdict; reason: string; fix: string }
export interface GateScore { items: ItemResult[]; score: number; outcome: 'enter' | 'meeting' | 'not_yet' }

export interface Application {
  userId: string
  name: string
  status: GateStatus
  data: GateData
  decisionNote: string
  meetingTimes: string
  submittedAt: string | null
}

export type WorkStatus = 'draft' | 'submitted' | 'passed' | 'returned'
export interface Work {
  userId: string
  key: string
  content: Record<string, unknown>
  status: WorkStatus
  coachNote: string
  updatedAt: string
}

export type Level = 'guided' | 'coached' | 'challenged'
export interface Skill { key: SkillKey; label: string; value: number; level: Level; evidence: string }
export type SkillKey = 'problem' | 'evidence' | 'reach' | 'discipline' | 'payer'
export interface Profile { background: Background; skills: Skill[]; idea: IdeaSheet; goal: string; flags: string[] }

export const emptyData = (): GateData => ({
  background: { role: '', ideaKind: '', tech: '', selling: '', hours: '' },
  idea: { who: '', today: '', gap: '' },
  conversations: [],
  answers: { q6: '', q7a: '', q7aLink: '', q7b: '', q7bLink: '', q7from: '', q8x: '', q8of: '', q8did: '', q9person: '', q9row: '', q10choice: '', q10why: '' },
})
