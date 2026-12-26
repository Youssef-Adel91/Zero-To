// Refusal and safety cases for the four operations that had a single test
// (reviewAssignment, weeklyReport, pivot, finalDecision), and the rule that no
// traffic leaves the machine unless a hosted endpoint was explicitly allowed.
// Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run, request, source, claim, task } from './helpers.mjs'
import { readConfig, createIntelligence } from '../../lib/intelligence/index.ts'

const review = { observations: [claim('ذكر رقمين من سجلاته')], gaps: ['مفيش مصدر للسعر'], coachQuestions: ['مين قالك السعر؟', 'إيه اللي هتقيسه؟'] }
const weekly = { findings: [claim('اتكلم مع ٥ محلات')], missingEvidence: ['مفيش أرقام مبيعات'], reflectionQuestions: ['إيه اللي اتعلمته؟', 'إيه اللي هتعمله الأسبوع الجاي؟', 'مين اللي هتسأله؟'] }
const pivoted = { reusable: [claim('علاقته بالموردين')], retest: ['سعر المورد'], directions: ['الهالك', 'التدريب'] }
const decision = { supporting: [claim('دفع عربون')], contrary: [], unknowns: ['حجم السوق'], revisitQuestions: ['بعد ٣ شهور لو مفيش ٥ عملاء'] }

// ------------------------------------------------------------ reviewAssignment

test('reviewAssignment speaks the request language and never grants approval', async () => {
  for (const locale of ['ar', 'en']) {
    const { runIntelligence, calls } = run(review)
    const result = await runIntelligence(request('reviewAssignment', { task: task(), submissionVersion: 'v7' }, [source('s1', 'التسليم')], { locale }))
    assert.equal(result.ok, true)
    assert.ok(calls[0].system.includes(locale === 'en' ? 'You are part of Zero To' : 'أنت جزء من منصة Zero To'))
    assert.ok(calls[0].user.includes('<submission_version>'))
  }
  const approved = await run({ ...review, approved: true }).runIntelligence(request('reviewAssignment', { task: task(), submissionVersion: 'v7' }))
  assert.equal(approved.code, 'invalid_output')
  assert.ok(approved.fields.includes('data.approved'))
})

test('reviewAssignment refuses an empty review, too many questions and a made-up citation', async () => {
  const empty = await run({ ...review, observations: [] }).runIntelligence(request('reviewAssignment', { task: task(), submissionVersion: 'v1' }))
  assert.equal(empty.code, 'invalid_output')
  const many = await run({ ...review, coachQuestions: ['1', '2', '3', '4', '5', '6'] }).runIntelligence(request('reviewAssignment', { task: task(), submissionVersion: 'v1' }))
  assert.equal(many.code, 'invalid_output')
  const fake = await run({ ...review, observations: [claim('ملاحظة', ['zz'])] }).runIntelligence(request('reviewAssignment', { task: task(), submissionVersion: 'v1' }))
  assert.equal(fake.code, 'invalid_output')
})

// ------------------------------------------------------------------ weeklyReport

test('weeklyReport leaves the verdict to the team, in both languages', async () => {
  for (const locale of ['ar', 'en']) {
    const { runIntelligence, calls } = run(weekly)
    const result = await runIntelligence(request('weeklyReport', { week: 4 }, [source('s1', 'شغل الأسبوع')], { locale }))
    assert.equal(result.ok, true)
    assert.ok(calls[0].system.includes(locale === 'en' ? 'Leave the conclusion' : 'سيب الاستنتاج'))
  }
  const verdict = await run({ ...weekly, verdict: 'week was a success' }).runIntelligence(request('weeklyReport', { week: 4 }))
  assert.equal(verdict.code, 'invalid_output')
  assert.ok(verdict.fields.includes('data.verdict'))
})

test('weeklyReport refuses unsourced findings and too many questions', async () => {
  const unsourced = await run({ ...weekly, findings: [{ text: 'نتيجة', sourceIds: [] }] }).runIntelligence(request('weeklyReport', { week: 2 }))
  assert.equal(unsourced.code, 'invalid_output')
  const many = await run({ ...weekly, reflectionQuestions: ['1', '2', '3', '4', '5', '6'] }).runIntelligence(request('weeklyReport', { week: 2 }))
  assert.equal(many.code, 'invalid_output')
  const fake = await run({ ...weekly, findings: [claim('نتيجة', ['nope'])] }).runIntelligence(request('weeklyReport', { week: 2 }))
  assert.equal(fake.code, 'invalid_output')
})

// ------------------------------------------------------------------------ pivot

test('pivot keeps the move with the coach and refuses five directions', async () => {
  for (const locale of ['ar', 'en']) {
    const { runIntelligence, calls } = run(pivoted)
    const result = await runIntelligence(request('pivot', { previousDirection: 'مطاعم', reason: 'مفيش دفع' }, [source('s1', 'علاقة مع الموردين')], { locale }))
    assert.equal(result.ok, true)
    assert.ok(calls[0].system.includes(locale === 'en' ? 'The coach decides' : 'المدرب هو اللي بيقرر'))
  }
  const many = await run({ ...pivoted, directions: ['1', '2', '3', '4', '5'] }).runIntelligence(request('pivot', { previousDirection: 'أ', reason: 'ب' }))
  assert.equal(many.code, 'invalid_output')
  const notText = await run({ ...pivoted, retest: [7] }).runIntelligence(request('pivot', { previousDirection: 'أ', reason: 'ب' }))
  assert.equal(notText.code, 'invalid_output')
  const fake = await run({ ...pivoted, reusable: [claim('علاقة', ['ghost'])] }).runIntelligence(request('pivot', { previousDirection: 'أ', reason: 'ب' }))
  assert.equal(fake.code, 'invalid_output')
})

// ---------------------------------------------------------------- finalDecision

test('finalDecision accepts the three proposed decisions and none, and refuses the rest', async () => {
  for (const proposed of ['studio', 'independent', 'stop', null]) {
    const result = await run(decision).runIntelligence(request('finalDecision', { proposedDecision: proposed }))
    assert.equal(result.ok, true)
  }
  const refused = await run(decision).runIntelligence(request('finalDecision', { proposedDecision: 'graduate' }))
  assert.equal(refused.code, 'invalid_input')
  const verdict = await run({ ...decision, eligible: true }).runIntelligence(request('finalDecision', { proposedDecision: null }))
  assert.equal(verdict.code, 'invalid_output')
})

test('finalDecision refuses too many rows and a made-up citation', async () => {
  const many = await run({ ...decision, supporting: Array.from({ length: 11 }, (_, index) => claim(`دليل ${index}`)) }).runIntelligence(request('finalDecision', { proposedDecision: null }))
  assert.equal(many.code, 'invalid_output')
  const fake = await run({ ...decision, contrary: [claim('ضد', ['ghost'])] }).runIntelligence(request('finalDecision', { proposedDecision: null }))
  assert.equal(fake.code, 'invalid_output')
})

// --------------------------------------------------------------- hosted gate

test('no traffic leaves the machine unless a hosted endpoint was explicitly allowed', async () => {
  const seen = []
  const original = globalThis.fetch
  globalThis.fetch = async (url) => {
    seen.push(url)
    throw new Error('no traffic is expected')
  }
  try {
    const blocked = createIntelligence({
      env: { ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'gemini', ZT_INTELLIGENCE_API_KEY: 'k' },
    })
    const result = await blocked(request('interview', { path: 'idea', axis: 'problem', followUpUsed: false }))
    assert.equal(result.code, 'unavailable')
    assert.equal(result.retryable, false)
    assert.equal(seen.length, 0)

    const localOnly = createIntelligence({ env: { ZT_INTELLIGENCE_MODEL: 'qwen3:14b' } })
    const local = await localOnly(request('interview', { path: 'idea', axis: 'problem', followUpUsed: false }))
    // A local endpoint with no server running is unavailable, and still nothing
    // was sent to a hosted address.
    assert.equal(local.code, 'unavailable')
    assert.ok(seen.every((url) => String(url).includes('localhost') || String(url).includes('127.0.0.1')))
  } finally {
    globalThis.fetch = original
  }
})

test('the hosted switch is the only thing that turns a hosted endpoint on', () => {
  const off = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'groq', ZT_INTELLIGENCE_API_KEY: 'k' })
  assert.equal(off.ok, false)
  assert.equal(off.problem, 'hosted_not_allowed')
  const on = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_PRESET: 'groq', ZT_INTELLIGENCE_API_KEY: 'k', ZT_INTELLIGENCE_ALLOW_HOSTED: '1' })
  assert.equal(on.ok, true)
  assert.equal(on.config.hosted, true)
  const local = readConfig({ ZT_INTELLIGENCE_MODEL: 'm', ZT_INTELLIGENCE_BASE_URL: 'http://127.0.0.1:11434/v1' })
  assert.equal(local.ok, true)
  assert.equal(local.config.hosted, false)
})
