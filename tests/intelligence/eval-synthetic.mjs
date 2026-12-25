// A synthetic evaluation of whichever free model is configured. Opt-in, free,
// and never part of the test run: it is not a *.test.mjs file, and with no
// configuration it prints what to set and exits 0 without calling anything.
//
//   node tests/intelligence/eval-synthetic.mjs
//   ZT_EVAL_MODELS="qwen3:14b,jais-2-8b-chat" node tests/intelligence/eval-synthetic.mjs
//   node tests/intelligence/eval-synthetic.mjs --report /tmp/eval.json
//
// Replaying the same suite across models is the point: one endpoint, several
// models, the identical cases. Naturalness and coaching are for a human to
// score; the report leaves those fields empty rather than filling them in.
//
// Five Zero To-shaped cases per operation family, synthetic only: no real
// founder, project or submission data appears here. It measures the four
// things a recommendation must rest on: schema compliance (the contract check
// accepts the answer), Arabic output where Arabic was asked for, grounding (no
// number that is absent from the sources and the task), and coaching (the reply
// does not hand over the task's own rubric text).
import { writeFileSync } from 'node:fs'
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

const reportAt = (() => {
  const index = process.argv.indexOf('--report')
  return index >= 0 ? process.argv[index + 1] : null
})()

const models = (process.env.ZT_EVAL_MODELS ?? '').split(',').map((entry) => entry.trim()).filter(Boolean)
if (models.length === 0 && process.env.ZT_INTELLIGENCE_MODEL) models.push(process.env.ZT_INTELLIGENCE_MODEL)

if (models.length === 0) {
  const problem = readConfig(process.env)
  console.log(`No model configured (${problem.ok ? 'no model listed' : problem.problem}); nothing was called.`)
  console.log('Set ZT_INTELLIGENCE_MODEL, or ZT_EVAL_MODELS="model-a,model-b" to replay the same suite across models.')
  console.log('A local Ollama needs no key; a hosted free tier needs ZT_INTELLIGENCE_ALLOW_HOSTED=1 and a key.')
  process.exit(0)
}

const report = { generatedAt: new Date().toISOString(), endpoint: null, jsonMode: null, models: [] }

for (const model of models) {
  const configured = readConfig({ ...process.env, ZT_INTELLIGENCE_MODEL: model })
  if (!configured.ok) {
    console.log(`\n${model}: not configured (${configured.problem}) — skipped.`)
    report.models.push({ model, error: configured.problem, cases: [] })
    continue
  }
  report.endpoint = configured.config.baseUrl
  report.jsonMode = configured.config.jsonMode
  const intelligence = createIntelligence({ config: configured.config })
  console.log(`\nmodel: ${model} · endpoint: ${configured.config.baseUrl} · json: ${configured.config.jsonMode}`)
  const rows = []
  for (const item of CASES) {
    const started = Date.now()
    const result = await intelligence({
      version: '1.0', requestId: `eval-${item.name}`, revision: 'r1', locale: item.locale,
      scope: { kind: item.scope, id: 'eval' }, sources: item.sources, op: item.op, input: item.input,
    })
    const verdict = check(result, item)
    rows.push({ name: item.name, op: item.op, locale: item.locale, pass: verdict.pass, why: verdict.why, ms: Date.now() - started })
    console.log(`${verdict.pass ? 'PASS' : 'FAIL'}  ${item.name.padEnd(18)} ${String(Date.now() - started).padStart(6)}ms  ${verdict.why}`)
  }
  const passed = rows.filter((row) => row.pass).length
  console.log(`${passed}/${CASES.length} passed on ${model}.`)
  report.models.push({
    model,
    cases: rows,
    objective: { passed, total: CASES.length },
    // For a human, not for this script: fill these in after reading the answers.
    human: { egyptianNaturalness: null, englishNaturalness: null, coachingQuality: null, notes: null },
  })
}

if (reportAt) {
  writeFileSync(reportAt, JSON.stringify(report, null, 2))
  console.log(`\nReport written to ${reportAt} (human scores left empty on purpose).`)
}
console.log('\nThese are objective checks on one run, not a quality claim: naturalness and coaching need a human score.')
process.exit(0)
