/** Data access for the journey. Server only. Mock mode keeps everything in memory. */
import type { SupabaseClient } from '@supabase/supabase-js'
import { ApiError } from '@/lib/api/client'
import { toApiError } from '@/lib/api/supabase/rpc'
import { supabaseServer } from '@/lib/supabase/server'
import { useMock } from '@/lib/supabase/env'
import { emptyData, type Application, type GateData, type Work, type WorkStatus } from './types'

export interface Message { role: 'user' | 'assistant'; text: string; level: number }

const db = () => supabaseServer() as unknown as SupabaseClient
const check = <T>(res: { data: T; error: unknown }): T => {
  if (res.error) throw toApiError(res.error as never)
  return res.data
}

type Mock = { apps: Map<string, Application>; work: Work[]; messages: (Message & { userId: string; task: string })[]; extra: Map<string, Extra> }
const g = globalThis as unknown as { __zt?: Mock }
const mock = (): Mock => (g.__zt ??= { apps: new Map(), work: [], messages: [], extra: new Map() })
const ME = 'mock-student'

export async function viewer(): Promise<{ id: string; name: string }> {
  if (useMock) return { id: ME, name: 'مشارك تجريبي' }
  const { data } = await supabaseServer().auth.getUser()
  if (!data.user) throw new ApiError(401, 'سجّل دخولك الأول.', 'unauthenticated')
  return { id: data.user.id, name: String(data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || '') }
}

function toApplication(row: Record<string, any>, name: string): Application {
  const base = emptyData()
  const data = (row.data ?? {}) as Partial<GateData>
  return {
    userId: row.user_id,
    name,
    status: row.status,
    data: {
      background: { ...base.background, ...data.background },
      idea: { ...base.idea, ...data.idea },
      conversations: data.conversations ?? [],
      answers: { ...base.answers, ...data.answers },
    },
    decisionNote: row.decision_note ?? '',
    meetingTimes: row.meeting_times ?? '',
    submittedAt: row.submitted_at ?? null,
  }
}
const toWork = (r: Record<string, any>): Work => ({ userId: r.user_id, key: r.key, content: r.content ?? {}, status: r.status, coachNote: r.coach_note ?? '', updatedAt: r.updated_at })

export async function getApplication(userId: string): Promise<Application | null> {
  if (useMock) return mock().apps.get(userId) ?? null
  const row = check(await db().from('zt_applications').select('*, profiles!zt_applications_user_id_fkey(full_name)').eq('user_id', userId).maybeSingle()) as Record<string, any> | null
  return row ? toApplication(row, row.profiles?.full_name ?? '') : null
}

export async function listApplications(): Promise<Application[]> {
  if (useMock) return [...mock().apps.values()].filter((a) => a.status !== 'draft')
  const rows = check(await db().from('zt_applications').select('*, profiles!zt_applications_user_id_fkey(full_name)').neq('status', 'draft').order('submitted_at', { ascending: false }).limit(200)) as Record<string, any>[]
  return rows.map((r) => toApplication(r, r.profiles?.full_name || 'مشارك'))
}

export async function listWork(userId: string): Promise<Work[]> {
  if (useMock) return mock().work.filter((w) => w.userId === userId)
  return (check(await db().from('zt_work').select('*').eq('user_id', userId)) as Record<string, any>[]).map(toWork)
}

export async function listWaiting(): Promise<(Work & { name: string })[]> {
  if (useMock) return mock().work.filter((w) => w.status === 'submitted').map((w) => ({ ...w, name: 'مشارك تجريبي' }))
  const rows = check(await db().from('zt_work').select('*, profiles!zt_work_user_id_fkey(full_name)').eq('status', 'submitted').order('updated_at').limit(200)) as Record<string, any>[]
  return rows.map((r) => ({ ...toWork(r), name: r.profiles?.full_name || 'مشارك' }))
}

export async function listMessages(userId: string, task: string): Promise<Message[]> {
  if (useMock) return mock().messages.filter((m) => m.userId === userId && m.task === task)
  const rows = check(await db().from('zt_messages').select('role,text,level').eq('user_id', userId).eq('task_key', task).order('id', { ascending: false }).limit(20)) as Message[]
  return rows.reverse()
}

export async function saveApplication(data: GateData, submit: boolean) {
  if (useMock) {
    const old = mock().apps.get(ME)
    if (old && !['draft', 'not_yet'].includes(old.status)) throw new ApiError(409, 'طلبك اتبعت ومينفعش يتعدّل.', 'locked')
    mock().apps.set(ME, { userId: ME, name: 'مشارك تجريبي', status: submit ? 'submitted' : 'draft', data, decisionNote: old?.decisionNote ?? '', meetingTimes: '', submittedAt: submit ? new Date().toISOString() : null })
    return
  }
  check(await db().rpc('zt_save_application', { p_data: data, p_submit: submit }))
}

export async function decide(userId: string, status: string, note: string, meeting: string) {
  if (useMock) {
    const app = mock().apps.get(userId)
    if (app) mock().apps.set(userId, { ...app, status: status as Application['status'], decisionNote: note, meetingTimes: meeting })
    return
  }
  check(await db().rpc('zt_decide', { p_user: userId, p_status: status, p_note: note, p_meeting: meeting }))
}

export async function saveWork(key: string, content: Record<string, unknown>, submit: boolean) {
  if (useMock) {
    const next: WorkStatus = submit ? (/-(review|secret)$/.test(key) ? 'passed' : 'submitted') : 'draft'
    const old = mock().work.find((w) => w.userId === ME && w.key === key)
    if (old) Object.assign(old, { content, status: next })
    else mock().work.push({ userId: ME, key, content, status: next, coachNote: '', updatedAt: new Date().toISOString() })
    return
  }
  check(await db().rpc('zt_save_work', { p_key: key, p_content: content, p_submit: submit }))
}

export async function reviewWork(userId: string, key: string, passed: boolean, note: string) {
  if (useMock) {
    const w = mock().work.find((x) => x.userId === userId && x.key === key)
    if (w) Object.assign(w, { status: passed ? 'passed' : 'returned', coachNote: note })
    return
  }
  check(await db().rpc('zt_review_work', { p_user: userId, p_key: key, p_passed: passed, p_note: note }))
}

export async function addMessage(task: string, role: Message['role'], text: string, level: number) {
  if (useMock) {
    mock().messages.push({ userId: ME, task, role, text, level })
    return
  }
  check(await db().rpc('zt_add_message', { p_task: task, p_role: role, p_text: text, p_level: level }))
}

export type ExtraKind = 'booking' | 'seat' | 'welcome' | 'contract' | 'number' | 'match' | 'membership'
export type Extra = Record<string, string>

export async function getExtra(userId: string, kind: ExtraKind): Promise<Extra | null> {
  if (useMock) return mock().extra.get(`${userId}:${kind}`) ?? null
  const row = check(await db().from('zt_extra').select('data').eq('user_id', userId).eq('kind', kind).maybeSingle()) as { data: Extra } | null
  return row?.data ?? null
}

export async function putExtra(kind: ExtraKind, data: Extra) {
  if (useMock) {
    mock().extra.set(`${ME}:${kind}`, data)
    return
  }
  check(await db().rpc('zt_put_extra', { p_kind: kind, p_data: data }))
}

/** Everything for the founder tables, drafts included. */
export async function listAllApplications(): Promise<Application[]> {
  if (useMock) return [...mock().apps.values()]
  const rows = check(await db().from('zt_applications').select('*, profiles!zt_applications_user_id_fkey(full_name)').order('updated_at', { ascending: false }).limit(500)) as Record<string, any>[]
  return rows.map((r) => toApplication(r, r.profiles?.full_name || 'مشارك'))
}

export async function listAllWork(): Promise<Work[]> {
  if (useMock) return mock().work
  return (check(await db().from('zt_work').select('*').order('updated_at', { ascending: false }).limit(2000)) as Record<string, any>[]).map(toWork)
}
