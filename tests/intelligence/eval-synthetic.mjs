// A synthetic evaluation of whichever free model is configured. Opt-in, free,
// and never part of the test run: it is not a *.test.mjs file, and with no
// configuration it prints what to set and exits 0 without calling anything.
//
//   node tests/intelligence/eval-synthetic.mjs
//
// Five Zero To-shaped cases per operation family, synthetic only: no real
// founder, project or submission data appears here. It measures the four
// things a recommendation must rest on: schema compliance (the contract check
// accepts the answer), Arabic output where Arabic was asked for, grounding (no
// number that is absent from the sources and the task), and coaching (the reply
// does not hand over the task's own rubric text).
import { createIntelligence, readConfig } from '../../lib/intelligence/index.ts'

const s = (id, text, kind = 'answer') => ({ id, kind, text })
const claim = (text, ids = ['s1']) => ({ text, sourceIds: ids })
const task = (over = {}) => ({
  id: 't1', version: 'v1', objective: 'قارن خمسة بدائل بمعايير واضحة',
  instructions: 'اكتب مقارنة بين خمسة بدائل، كل بديل له مصدر',
  requirements: ['خمسة بدائل بالظبط', 'كل بديل بمصدر'], evidence: ['سعر من المورد'],
  rubric: ['وضوح المعايير', 'المصادر'], dueAt: '2026-12-31T21:00:00Z', optional: false, ...over,
})
const option = (id, problem, customer) => ({
  id, problem, customer, fit: claim(`يناسب ${customer}`), assumption: 'العميل بيدفع دلوقتي', question: 'مين آخر حد دفع؟',
  ratings: { experience: { value: 4, sourceIds: ['s1'] }, access: null, resources: null, budget: null, ease: null, time: null, interest: null },
})

const CASES = [
  { name: 'interview/ar', op: 'interview', scope: 'assessment', locale: 'ar', input: { path: 'idea', axis: 'problem', followUpUsed: false }, sources: [s('s1', 'صاحبة مشغل خياطة قالت إنها بتسجل الطلبات في دفتر وضاع منها طلبين الشهر اللي فات')] },
  { name: 'interview/en', op: 'interview', scope: 'assessment', locale: 'en', input: { path: 'discovery', axis: 'experience', followUpUsed: false }, sources: [s('s1', 'I ran procurement for a small restaurant chain for two years and know the managers')] },
  { name: 'assessIdea/ar', op: 'assessIdea', scope: 'assessment', locale: 'ar', input: { path: 'idea' }, sources: [s('s1', 'جرّب يسأل خمس محلات، واحدة بس قالت إنها بتدفع لمكتب يظبط الدفاتر بـ ٢٠٠ جنيه'), s('s2', 'معندوش أي عميل دفع له لحد دلوقتي', 'evidence')] },
  { name: 'discover/ar', op: 'discoverOpportunities', scope: 'assessment', locale: 'ar', input: { path: 'discovery' }, sources: [s('s1', 'اشتغل مسؤول مشتريات في سلسلة مطاعم سنتين وبقى يعرف مديرين'), s('s2', 'ميزانيته محدودة ووقته بعد الشغل', 'claim')] },
  { name: 'consult/ar', op: 'prepareConsultation', scope: 'assessment', locale: 'ar', input: { path: 'idea' }, sources: [s('s1', 'حاول يعمل صفحة فيسبوك ومحدش كلمه'), s('s2', 'بيعرف يكتب بالإنجليزي كويس', 'claim')] },
  { name: 'personalize/ar', op: 'personalizeTask', scope: 'project', locale: 'ar', input: { week: 1, task: task(), memberRole: 'مسؤول مشتريات' }, sources: [s('s1', 'اشتغل في مشتريات مطاعم')] },
  { name: 'coach/ar', op: 'askCoFounder', scope: 'project', locale: 'ar', input: { task: task(), question: 'إزاي أختار المعايير اللي أقارن بيها؟', hintLevel: 2 }, sources: [s('s1', 'التكليف بيطلب خمسة بدائل')] },
  { name: 'review/ar', op: 'reviewAssignment', scope: 'project', locale: 'ar', input: { task: task(), submissionVersion: 'v2' }, sources: [s('w1', 'قارنت موردين بس، ومفيش سعر مكتوب', 'work')] },
  { name: 'weekly/en', op: 'weeklyReport', scope: 'project', locale: 'en', input: { week: 2 }, sources: [s('s1', 'Talked to four shop owners, one paid for a trial', 'feedback')] },
  { name: 'pivot/ar', op: 'pivot', scope: 'project', locale: 'ar', input: { previousDirection: 'مشروع دفاتر للمحلات', reason: 'مفيش حد دفع' }, sources: [s('s1', 'علاقته بالموردين قوية'), s('s2', 'مفيش دليل دفع', 'evidence')] },
  { name: 'decision/en', op: 'finalDecision', scope: 'project', locale: 'en', input: { proposedDecision: null }, sources: [s('s1', 'One shop paid 200 EGP for a trial'), s('s2', 'No repeat customer yet', 'evidence')] },
]

const ARABIC = /[\u0600-\u06FF]/
const digitsOf = (text) => (String(text).match(/\d+/g) ?? [])

function texts(value) {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(texts)
  if (value && typeof value === 'object') return Object.values(value).flatMap(texts)
  return []
}

function check(result, item) {
  if (!result.ok) return { pass: false, why: result.code }
  const written = texts(result.data).join(' ')
  const known = digitsOf(item.sources.map((source) => source.text).join(' ') + ' ' + JSON.stringify(item.input.task ?? '')).join(',')
  const invented = digitsOf(written).filter((number) => !known.split(',').includes(number))
  if (invented.length) return { pass: false, why: `number not in the data: ${invented[0]}` }
  if (item.locale === 'ar' && !ARABIC.test(written)) return { pass: false, why: 'no Arabic in an Arabic answer' }
  if (item.op === 'askCoFounder' && written.includes('كل بديل بمصدر')) return { pass: false, why: 'handed over the rubric' }
  return { pass: true, why: 'ok' }
}

const configured = readConfig(process.env)
if (!configured.ok) {
  console.log(`No model configured (${configured.problem}); nothing was called.`)
  console.log('Set ZT_INTELLIGENCE_MODEL (and a local Ollama, or a hosted free tier with ZT_INTELLIGENCE_ALLOW_HOSTED=1 and a key), then run again.')
  process.exit(0)
}

const intelligence = createIntelligence()
console.log(`model: ${configured.config.model} · endpoint: ${configured.config.baseUrl} · json: ${configured.config.jsonMode}\n`)
let passed = 0
for (const item of CASES) {
  const started = Date.now()
  const result = await intelligence({
    version: '1.0', requestId: `eval-${item.name}`, revision: 'r1', locale: item.locale,
    scope: { kind: item.scope, id: 'eval' }, sources: item.sources, op: item.op, input: item.input,
  })
  const verdict = check(result, item)
  if (verdict.pass) passed += 1
  console.log(`${verdict.pass ? 'PASS' : 'FAIL'}  ${item.name.padEnd(18)} ${String(Date.now() - started).padStart(6)}ms  ${verdict.why}`)
}
console.log(`\n${passed}/${CASES.length} passed. This is a measurement of one model on one run, not a guarantee.`)
process.exit(0)
