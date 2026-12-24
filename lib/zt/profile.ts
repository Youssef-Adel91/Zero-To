/** What the program AI knows about a participant, derived from the gate. */
import { judgeGate } from './gate'
import type { GateData, ItemResult, Level, Profile, Skill, SkillKey, Work } from './types'

const points = (i: ItemResult) => (i.verdict === 'pass' ? 100 : i.verdict === 'borderline' ? 50 : 0)
export const levelOf = (value: number): Level => (value < 50 ? 'guided' : value < 80 ? 'coached' : 'challenged')

const MAP: { key: SkillKey; label: string; items: number[] }[] = [
  { key: 'problem', label: 'وضوح المشكلة', items: [6] },
  { key: 'evidence', label: 'جمع الدليل', items: [1, 2, 3, 4, 5] },
  { key: 'reach', label: 'الوصول للناس', items: [7] },
  { key: 'discipline', label: 'قرار بالأرقام', items: [8] },
  { key: 'payer', label: 'مين بيدفع', items: [9] },
]

export function buildProfile(data: GateData, work: Work[] = []): Profile {
  const { items } = judgeGate(data)
  const flags: string[] = []
  const skills: Skill[] = MAP.map(({ key, label, items: ns }) => {
    const mine = items.filter((i) => ns.includes(i.n))
    let value = Math.round(mine.reduce((s, i) => s + points(i), 0) / mine.length)
    // Later coach reviews move the picture: the gate is only the starting point.
    const reviewed = work.filter((w) => SKILL_TASKS[key].includes(w.key) && (w.status === 'passed' || w.status === 'returned'))
    for (const w of reviewed) value = Math.max(0, Math.min(100, value + (w.status === 'passed' ? 15 : -15)))
    const weak = mine.find((i) => i.verdict !== 'pass')
    return { key, label, value, level: levelOf(value), evidence: weak?.reason ?? 'ماشي كويس في البوابة.' }
  })
  const b = data.background
  if (b.tech === 'builder') flags.push('بيعرف يبني: نبّهه ما يبنيش قبل الالتزام.')
  if (b.selling === 'never') flags.push('أول مرة يبيع: محتاج تمرين على طلب الالتزام.')
  if (b.hours === 'under5') flags.push('وقته قليل: قسّم التاسك لخطوات صغيرة.')
  if (data.answers.q10choice === 'working') flags.push('عايز نسخة شغالة: ذكّره إن الدليل قبل البناء.')
  return { background: b, skills, idea: data.idea, goal: data.answers.q10choice, flags }
}

export const SKILL_TASKS: Record<SkillKey, string[]> = {
  problem: ['w1-assumptions', 'w2-promise'],
  evidence: ['w1-script', 'w1-conversations', 'w1-counter'],
  reach: ['w1-people', 'w3-message', 'w3-outreach'],
  discipline: ['w1-memo', 'w3-memo', 'w4-final'],
  payer: ['w2-offer', 'w3-commitment'],
}

/** The task as it applies to this participant: shown above the form, no model needed. */
export function forYou(profile: Profile, skill: SkillKey): string[] {
  const s = profile.skills.find((x) => x.key === skill)!
  const how = {
    guided: 'ابدأ بصف واحد بس، واعرضه على المساعد قبل ما تكمّل الباقي.',
    coached: 'اكتب مسودتك كاملة، وبعدين اسأل المساعد عن أضعف سطر فيها.',
    challenged: 'سلّم من غير مساعدة لو تقدر، وزوّد على المطلوب دليل أقوى.',
  }[s.level]
  return [...(s.level === 'challenged' ? [] : [`من البوابة: ${s.evidence}`]), how, ...profile.flags]
}
