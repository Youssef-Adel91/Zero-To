'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ApiError } from '@/lib/api/client'
import * as store from '@/lib/zt/store'
import { ask } from '@/lib/zt/coach'
import { buildProfile } from '@/lib/zt/profile'
import { taskByKey } from '@/lib/zt/program'
import { options } from '@/lib/zt/state'
import { emptyData, type GateData } from '@/lib/zt/types'

const str = (f: FormData, k: string, max = 1500) => String(f.get(k) ?? '').slice(0, max).trim()

/** Runs a write and turns a refusal into ?error= on the same screen. */
async function guard(back: string, run: () => Promise<void>) {
  try {
    await run()
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    redirect(`${back}${back.includes('?') ? '&' : '?'}error=${encodeURIComponent(error.message)}`)
  }
}

export async function saveGate(form: FormData) {
  const step = str(form, 'step', 20)
  const me = await store.viewer()
  const data: GateData = (await store.getApplication(me.id))?.data ?? emptyData()
  const back = `/journey/gate?s=${step}`
  let next = str(form, 'next', 40)

  if (step === 'idea') data.idea = { who: str(form, 'who'), today: str(form, 'today'), gap: str(form, 'gap') }
  if (step === 'talk') {
    const i = Math.min(4, Math.max(0, Number(str(form, 'i', 2)) || 0))
    const talk = { person: str(form, 'person', 200), source: str(form, 'source', 200), when: str(form, 'when', 200), action: str(form, 'action', 500), quote: str(form, 'quote', 800) }
    if (!talk.person) redirect(`/journey/gate?s=talk&i=${i}&error=${encodeURIComponent('اكتب الشخص الأول.')}`)
    const list = [...data.conversations]
    list[Math.min(i, list.length)] = talk
    data.conversations = list
    next = 'talks'
  }
  // Each question screen posts only its own fields.
  for (const k of Object.keys(data.answers) as (keyof GateData['answers'])[]) if (form.has(k)) data.answers[k] = str(form, k, 800)

  const submit = str(form, 'intent') === 'send'
  if (submit) {
    const a = data.answers
    const missing =
      !(data.idea.who && data.idea.today && data.idea.gap) ? 'idea'
      : data.conversations.filter((c) => c.person).length < 5 ? 'talks'
      : !a.q6 ? 'q6' : !(a.q7a && a.q7b) ? 'q7' : !a.q8did ? 'q8' : !a.q9person ? 'q9' : !a.q10choice ? 'q10' : null
    if (missing) {
      await guard(back, () => store.saveApplication(data, false))
      redirect(`/journey/gate?s=${missing}&error=${encodeURIComponent('الخطوة دي لسه ناقصة.')}`)
    }
  }
  await guard(back, () => store.saveApplication(data, submit))
  revalidatePath('/journey')
  redirect(submit ? '/journey' : `/journey/gate?s=${next || step}`)
}

/** G8: the call slot, one of the times the founder offered. */
export async function bookCall(form: FormData) {
  const slot = str(form, 'slot', 60)
  const me = await store.viewer()
  const app = await store.getApplication(me.id)
  if (!app?.meetingTimes.split('\n').map((s) => s.trim()).includes(slot)) redirect('/journey/book')
  await guard('/journey/book', () => store.putExtra('booking', { slot }))
  revalidatePath('/journey')
  redirect('/journey')
}

/** G9: asks for the seat. No payment is taken; the founder confirms it. */
export async function holdSeat() {
  await guard('/journey/enroll', () => store.putExtra('seat', { asked: new Date().toISOString() }))
  revalidatePath('/journey')
  redirect('/journey')
}

export async function enterProgram() {
  await guard('/journey/welcome', () => store.putExtra('welcome', { seen: new Date().toISOString() }))
  redirect('/journey/week/1')
}

/** The small forms after the program: contract, monthly number, matching, membership. */
export async function saveExtra(form: FormData) {
  const kind = str(form, 'kind', 20) as store.ExtraKind
  const back = { contract: '/journey/build', number: '/journey/community', match: '/journey/matching', membership: '/journey/membership' }[kind as 'contract'] ?? '/journey'
  const data: Record<string, string> = {}
  for (const k of ['need', 'give', 'number', 'proof', 'answer']) if (form.has(k)) data[k] = str(form, k, 300)
  await guard(back, () => store.putExtra(kind, { ...data, at: new Date().toISOString() }))
  revalidatePath(back)
  redirect(`${back}?saved=1`)
}

/** Reads the task form: plain fields as f.<key>, table cells as r.<key>.<row>.<col>. */
function readContent(form: FormData, key: string) {
  const task = taskByKey(key)!
  const content: Record<string, unknown> = {}
  for (const field of task.fields) {
    if (field.kind !== 'rows') content[field.key] = str(form, `f.${field.key}`, 3000)
    else {
      const rows: string[][] = []
      for (let i = 0; i < 80; i++) {
        const row = field.columns!.map((_, c) => str(form, `r.${field.key}.${i}.${c}`, 300))
        if (row.some(Boolean)) rows.push(row)
      }
      content[field.key] = rows
    }
  }
  return content
}

export async function saveTask(form: FormData) {
  const key = str(form, 'key', 40)
  const task = taskByKey(key)
  if (!task) redirect('/journey')
  const content = readContent(form, key)
  const me = await store.viewer()
  const intent = str(form, 'intent', 20)
  const back = `/journey/task/${key}`
  if (key === 'w4-final' && intent === 'send') {
    const [app, work] = await Promise.all([store.getApplication(me.id), store.listWork(me.id)])
    const o = options(app!, work)
    if (!o.allowed.includes(String(content.decision) as never)) {
      redirect(`${back}?error=${encodeURIComponent(`القرار ده مش متاح بأرقامك. المتاح: ${o.allowed.join('، ')}.`)}`)
    }
  }
  if (intent === 'send') {
    const empty = task.fields.find((f) => (f.kind === 'rows' ? (content[f.key] as string[][]).length < (f.min ?? 1) : !content[f.key]))
    if (empty) {
      await guard(back, () => store.saveWork(key, content, false))
      redirect(`${back}?error=${encodeURIComponent(empty.kind === 'rows' ? `«${empty.label}» محتاج ${empty.min} صف على الأقل. اللي كتبته اتحفظ.` : `«${empty.label}» لسه فاضي. اللي كتبته اتحفظ.`)}`)
    }
  }
  await guard(back, () => store.saveWork(key, content, intent === 'send'))
  // The delivery path is picked beside the offer sheet but stored as its own task.
  const path = str(form, 'path', 80)
  if (key === 'w2-offer' && path) {
    const old = (await store.listWork(me.id)).find((w) => w.key === 'w2-path')
    if (!old || old.status === 'draft' || old.status === 'returned') await guard(back, () => store.saveWork('w2-path', { ...old?.content, path }, false))
  }
  revalidatePath(back)
  redirect(`${back}?saved=${intent === 'send' ? 'sent' : 'draft'}`)
}

export async function askCoach(form: FormData) {
  const key = str(form, 'key', 40)
  const task = taskByKey(key)
  const question = str(form, 'question', 1500)
  const back = str(form, 'from', 10) === 'coach' ? '/journey/coach' : `/journey/task/${key}`
  if (!task || !question) redirect(task ? back : '/journey')
  const me = await store.viewer()
  const [app, work, thread] = await Promise.all([store.getApplication(me.id), store.listWork(me.id), store.listMessages(me.id, key)])
  if (!app || app.status !== 'enrolled') redirect('/journey')
  // The ladder climbs one step per ask on this task.
  const level = Math.min(4, thread.filter((m) => m.role === 'user').length + 1)
  // Saving the question first is what enforces the daily cap, before any model cost.
  await guard(back, () => store.addMessage(key, 'user', question, level))
  const draft = work.find((w) => w.key === key)?.content ?? {}
  const reply = await ask(task, buildProfile(app.data, work), work, draft, thread, question, level)
  await guard(back, () => store.addMessage(key, 'assistant', reply, level))
  revalidatePath(back)
  redirect(`${back}#coach`)
}

export async function decideApplication(form: FormData) {
  const id = str(form, 'userId', 60)
  const back = `/founders/${id}`
  await guard(back, () => store.decide(id, str(form, 'intent', 20), str(form, 'note'), str(form, 'meeting', 500)))
  revalidatePath('/founders')
  redirect(back)
}

export async function reviewTask(form: FormData) {
  const id = str(form, 'userId', 60)
  const key = str(form, 'key', 40)
  await guard(`/coach/${id}/${key}`, () => store.reviewWork(id, key, str(form, 'intent') === 'pass', str(form, 'note')))
  revalidatePath('/coach')
  redirect('/coach')
}
