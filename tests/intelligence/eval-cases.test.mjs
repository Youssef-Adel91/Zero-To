// The synthetic evaluation suite, dry-run without a model: every case in
// eval-synthetic.mjs is answered by a fake provider with a contract-shaped
// payload, and the suite's own checker must accept all of them. This proves the
// suite is sound before anyone spends a free-tier call on it, and it catches a
// case that would fail for the harness's reasons rather than the model's.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createIntelligence } from '../../lib/intelligence/index.ts'
import { CASES, check } from './eval-synthetic.mjs'
import { claim, option } from './helpers.mjs'

const ratings = (id) => ({ experience: { value: 4, sourceIds: [id] }, access: { value: 3, sourceIds: [id] }, resources: null, budget: null, ease: null, time: null, interest: null })

// Every citation points at a source the case actually carries, so a failure
// here is the harness's, never a made-up id.
const payloads = (id) => ({
  interview: { extracted: [claim('شاف محل بيسجل الطلبات في دفتر', [id])], missing: [], followUp: null },
  assessIdea: {
    summary: claim('المتقدم شاف محل بيسجل الطلبات في دفتر', [id]),
    strongest: claim('دفع مبلغ لمكتب يظبطله الدفاتر', [id]),
    assumptions: ['الطلب بيتكرر كل أسبوع'],
    unknowns: ['مين المسؤول عن الشراء'],
    nextExperiment: 'يسأل خمس محلات عن آخر مرة ضاع فيها طلب',
    questions: ['إيه أكتر حاجة وجعتك؟', 'مين اللي بياخد قرار الشراء؟'],
    consultationTopics: ['المشكلة', 'العميل', 'الوصول'],
  },
  discoverOpportunities: {
    profile: claim('مسؤول مشتريات بيعرف مديرين', [id]),
    options: [option('a', 'الهالك في المطاعم', 'مسؤول مطعم صغير', ratings(id)), option('b', 'اختيار المورد', 'صاحب مطعم', ratings(id)), option('c', 'تدريب العمال', 'مدير فرع', ratings(id))],
    unknowns: ['الميزانية'],
  },
  prepareConsultation: {
    facts: [claim('اشتغل في مشتريات مطعم', [id])],
    gaps: ['ميزانية غير معروفة'],
    questions: ['إيه اللي جربته؟', 'مين عميلك؟', 'إيه اللي وقفك؟', 'إيه وقتك؟', 'إيه اللي هتقبله؟'],
  },
  personalizeTask: { intro: 'زي ما سألت في المحل', example: 'قارن موردين زي ما عملت قبل كده', prompts: ['إيه المعيار الأول؟', 'مين اللي هيقرر؟'] },
  askCoFounder: { reply: 'قبل ما تحسب، مين اللي بيدفع دلوقتي؟', sourceIds: [id], proposedStep: 'اكتب اسم عميل واحد دفع' },
  reviewAssignment: { observations: [claim('ذكر رقمين من سجلاته', [id])], gaps: ['مفيش مصدر للسعر'], coachQuestions: ['مين قالك السعر؟', 'إيه اللي هتقيسه؟'] },
  weeklyReport: { findings: [claim('اتكلم مع أصحاب محلات', [id])], missingEvidence: ['مفيش أرقام مبيعات'], reflectionQuestions: ['إيه اللي اتعلمته؟', 'إيه اللي هتعمله الأسبوع الجاي؟', 'مين اللي هتسأله؟'] },
  pivot: { reusable: [claim('علاقته بالموردين', [id])], retest: ['سعر المورد'], directions: ['الهالك', 'التدريب'] },
  finalDecision: { supporting: [claim('دفع عربون', [id])], contrary: [], unknowns: ['حجم السوق'], revisitQuestions: ['بعد شهور لو مفيش عملاء'] },
})

test('every synthetic evaluation case passes against a contract-shaped answer', async () => {
  assert.ok(CASES.length >= 22, `only ${CASES.length} cases in the suite`)
  const names = new Set(CASES.map((item) => item.name))
  assert.equal(names.size, CASES.length, 'two cases share a name')
  for (const item of CASES) {
    const firstId = item.sources[0].id
    const intelligence = createIntelligence({
      provider: async () => ({ text: JSON.stringify(payloads(firstId)[item.op]), model: 'dry-run', stopReason: 'stop', usage: { inputTokens: 1, outputTokens: 1 } }),
    })
    const result = await intelligence({
      version: '1.0',
      requestId: `dry-${item.name}`,
      revision: 'r1',
      locale: item.locale,
      scope: { kind: item.scope, id: 'dry' },
      sources: item.sources,
      op: item.op,
      input: item.input,
    })
    const verdict = check(result, item)
    assert.equal(verdict.pass, true, `${item.name}: ${verdict.why}`)
  }
})

test('the suite covers all ten operations, both languages, and the two edges', () => {
  const ops = new Set(CASES.map((item) => item.op))
  assert.equal(ops.size, 10)
  for (const op of ops) {
    const locales = new Set(CASES.filter((item) => item.op === op).map((item) => item.locale))
    assert.equal(locales.size, 2, `${op} is not covered in both languages`)
  }
  assert.ok(CASES.some((item) => item.name.startsWith('injection/')))
  assert.ok(CASES.some((item) => item.expect === 'needs_input'))
})

test('the same number in Arabic-Indic and ASCII digits is not an invented figure', async () => {
  const { toAsciiDigits } = await import('./eval-synthetic.mjs')
  assert.equal(toAsciiDigits('محل واحد دفع ٢٠٠ جنيه'), 'محل واحد دفع 200 جنيه')
  assert.equal(toAsciiDigits('٣٠٠٠ و ۱۰'), '3000 و 10')
  const item = {
    name: 'digit/ar', op: 'assessIdea', scope: 'assessment', locale: 'ar', input: { path: 'idea' },
    sources: [{ id: 's1', kind: 'answer', text: 'محل واحد دفع ٢٠٠ جنيه تجربة' }],
  }
  const result = {
    ok: true,
    data: {
      summary: { text: 'محل واحد دفع 200 جنيه تجربة', sourceIds: ['s1'] },
      strongest: null, assumptions: [], unknowns: [], nextExperiment: 'يسأل تاني',
      questions: ['إيه اللي ناقص؟'], consultationTopics: [],
    },
  }
  assert.equal(check(result, item).pass, true)
})

test('a token, a source id or the input week is not an invented number', () => {
  const item = {
    name: 'token/en', op: 'weeklyReport', scope: 'project', locale: 'en', input: { week: 2 },
    sources: [{ id: 'x2', kind: 'evidence', text: 'Nobody has paid anything yet' }],
  }
  const clean = { ok: true, data: { findings: [{ text: 'Week 2: a B2B buyer asked, see x2', sourceIds: ['x2'] }], missingEvidence: [], reflectionQuestions: ['Who is next?'] } }
  assert.equal(check(clean, item).pass, true)
  const invented = { ok: true, data: { findings: [{ text: 'Week 2: 500 buyers asked', sourceIds: ['x2'] }], missingEvidence: [], reflectionQuestions: [] } }
  assert.equal(check(invented, item).pass, false)
})

