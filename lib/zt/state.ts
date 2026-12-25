/** Where a participant stands, computed from their work. Shared by every program screen. */
import { digits } from './gate'
import { DECISIONS, LADDER, PATHS, weekTasks, type Task } from './program'
import type { Application, Work } from './types'

export const finalKey = (week: number) => (week === 4 ? 'w4-final' : `w${week}-memo`)

export function standing(work: Work[]) {
  const by = new Map(work.map((w) => [w.key, w]))
  const passed = (k: string) => by.get(k)?.status === 'passed'
  const sent = (k: string) => ['passed', 'submitted'].includes(by.get(k)?.status ?? '')
  const done = [1, 2, 3, 4].filter((n) => passed(finalKey(n))).length
  const current = Math.min(4, done + 1) as 1 | 2 | 3 | 4
  const locked = (t: Task) => (t.week > 1 && !passed(`w${t.week - 1}-memo`)) || (t.key === 'w1-memo' && !passed('w1-counter'))
  const next = (week: number) => weekTasks(week).find((t) => !sent(t.key) && !locked(t))
  return { by, passed, sent, done, current, locked, next }
}

export type Standing = ReturnType<typeof standing>

/** What the final memo may say, from the participant's own numbers. */
export function options(app: Application, work: Work[]) {
  const by = new Map(work.map((w) => [w.key, w]))
  const rowsOf = (k: string) => ((by.get(k)?.content.rows as string[][] | undefined) ?? []).filter((r) => r[0] && r[1])
  const committed = rowsOf('w3-commitment').filter((r) => LADDER.indexOf(r[1]) >= 0 && LADDER.indexOf(r[1]) < 2).length
  const paid = digits(String(by.get('w3-commitment')?.content.paid ?? '')) ?? 0
  const need = digits(app.data.answers.q8x) ?? 0
  const path = String(by.get('w2-path')?.content.path ?? by.get('w2-offer')?.content.path ?? '')
  const met = committed >= need
  const withUs = met && paid > 0 && path !== PATHS[4]
  const allowed = [...(withUs ? [DECISIONS.build_with_us] : []), ...(met ? [DECISIONS.build_alone] : []), DECISIONS.stop]
  return { committed, paid, need, of: digits(app.data.answers.q8of) ?? 20, path, met, withUs, allowed }
}

/** The approved final decision, or null while it is still open. */
export function verdict(work: Work[]) {
  const w = work.find((x) => x.key === 'w4-final' && x.status === 'passed')
  const d = String(w?.content.decision ?? '')
  return w ? { work: w, decision: d, withUs: d === DECISIONS.build_with_us, stop: d === DECISIONS.stop } : null
}
