/**
 * Demo data for the cohort-mates page, the account screen and the admin
 * cohort tools. Writes answer as the live backend would and change nothing.
 */
import type { AccountView, AdminSessionRow, CreateCohortInput, PeersView, StepProgressResult } from '@/lib/types'

export const peers: PeersView = {
  cohortName: 'دفعة ديسمبر 2026',
  peers: [
    { id: 'stu_001', name: 'يوسف عادل', initials: 'يع', submitted: 3, isMe: true },
    { id: 'stu_002', name: 'نور مصطفى', initials: 'نم', submitted: 2, isMe: false },
    { id: 'stu_003', name: 'كريم رشاد', initials: 'كر', submitted: 3, isMe: false },
    { id: 'stu_004', name: 'منة الله حسن', initials: 'مح', submitted: 1, isMe: false },
  ],
  trainers: [
    { id: 'trn_001', name: 'م. سلمى عبد الرحمن', initials: 'سع', title: 'مدربة · منتج' },
    { id: 'trn_002', name: 'م. طارق فؤاد', initials: 'طف', title: 'مدرب · تسويق' },
  ],
}

export const account: AccountView = { name: 'يوسف عادل', email: null }

export function createCohort(input: CreateCohortInput) {
  return { id: `coh_mock_${input.startsOn}`, name: input.name }
}

export function assignTrainer() {
  return { trainerId: 'trn_mock', sessionsAssigned: 0 }
}

export const adminSessions: AdminSessionRow[] = [
  { id: 'ses_mock_14', title: 'جلسة 1:1 · مراجعة الشريحة', startsAt: '2026-12-16T15:00:00Z', cohortName: 'دفعة ديسمبر 2026', trainerName: 'م. سلمى عبد الرحمن', joinUrl: null },
  { id: 'ses_mock_16', title: 'ورشة التسعير', startsAt: '2026-12-18T16:00:00Z', cohortName: 'دفعة ديسمبر 2026', trainerName: null, joinUrl: null },
]

export function setSessionLink(sessionId: string, url: string) {
  return { id: sessionId, joinUrl: url.trim() || null }
}

export function stepProgress(stepId: string, delta: 1 | -1): StepProgressResult {
  return { stepId, done: delta === 1, count: 0 }
}
