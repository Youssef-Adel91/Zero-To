'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ApiError } from '@/lib/api/client'
import * as store from '@/lib/zt/store'
import { ask } from '@/lib/zt/coach'
import { buildProfile } from '@/lib/zt/profile'
import { taskByKey } from '@/lib/zt/program'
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
  if (step === 'background') for (const k of Object.keys(data.background) as (keyof GateData['background'])[]) data.background[k] = str(form, k, 30)
  if (step === 'idea') data.idea = { who: str(form, 'who'), today: str(form, 'today'), gap: str(form, 'gap') }
  if (step === 'talks') {
    data.conversations = [0, 1, 2, 3, 4].map((i) => ({
      person: str(form, `c${i}.person`, 200), source: str(form, `c${i}.source`, 200), when: str(form, `c${i}.when`, 200),
      action: str(form, `c${i}.action`, 500), quote: str(form, `c${i}.quote`, 800),
    }))
  }
  if (step === 'questions') for (const k of Object.keys(data.answers) as (keyof GateData['answers'])[]) data.answers[k] = str(form, k, 800)
  const submit = str(form, 'intent') === 'send'
  const next = { background: 'idea', idea: 'talks', talks: 'questions', questions: 'review', review: 'review' }[step] ?? 'background'
  await guard(`/journey/gate?step=${step}`, () => store.saveApplication(data, submit))
  revalidatePath('/journey')
  redirect(submit ? '/journey' : `/journey/gate?step=${str(form, 'intent') === 'stay' ? step : next}`)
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
  const intent = str(form, 'intent', 20)
  const back = `/journey/task/${key}`
  if (intent === 'send') {
    const empty = task.fields.find((f) => (f.kind === 'rows' ? (content[f.key] as string[][]).length < (f.min ?? 1) : !content[f.key]))
    if (empty) {
      await guard(back, () => store.saveWork(key, content, false))
      redirect(`${back}?error=${encodeURIComponent(empty.kind === 'rows' ? `«${empty.label}» محتاج ${empty.min} صف على الأقل. اللي كتبته اتحفظ.` : `«${empty.label}» لسه فاضي. اللي كتبته اتحفظ.`)}`)
    }
  }
  await guard(back, () => store.saveWork(key, content, intent === 'send'))
  revalidatePath(back)
  redirect(`${back}?saved=${intent === 'send' ? 'sent' : 'draft'}`)
}

export async function askCoach(form: FormData) {
  const key = str(form, 'key', 40)
  const task = taskByKey(key)
  const question = str(form, 'question', 1500)
  const back = `/journey/task/${key}`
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
  const back = `/admin/applications/${id}`
  await guard(back, () => store.decide(id, str(form, 'intent', 20), str(form, 'note'), str(form, 'meeting', 500)))
  revalidatePath('/admin/applications')
  redirect(back)
}

export async function reviewTask(form: FormData) {
  const id = str(form, 'userId', 60)
  const key = str(form, 'key', 40)
  await guard(`/trainer/journey/${id}/${key}`, () => store.reviewWork(id, key, str(form, 'intent') === 'pass', str(form, 'note')))
  revalidatePath('/trainer/journey')
  redirect('/trainer/journey')
}
