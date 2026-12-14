// Unit tests for lib/grading/core.ts. Run: npm run test:grading
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  retrievePassages, buildPrompt, outputSchema, parseGrading, scoreRubric, runGrading, costUsd, isVerbatim,
} from '../lib/grading/core.ts';

const criteria = [
  { id: 't1', key: 'clarity', label: 'الوضوح', weight: 25, maxScore: 10, requiredEvidence: 'جمل كاملة', passAt: 6, rules: [], taskCriterionId: 'r1' },
  { id: 't2', key: 'numbers', label: 'الأرقام', weight: 30, maxScore: 10, requiredEvidence: 'رقم له مصدر', passAt: 6, rules: ['كلمة كتير مش رقم'], taskCriterionId: 'r2' },
  { id: 't3', key: 'next_step', label: 'الخطوة الجاية', weight: 20, maxScore: 5, requiredEvidence: 'خطوة لها ميعاد', passAt: 3, rules: [], taskCriterionId: null },
];

const ctx = {
  submission: { id: 's1', version: 1, summary: 'عيادات الأسنان بتخسر 12 ميعاد في الأسبوع.', body: 'حسب سجلات 3 عيادات لشهر نوفمبر، الإلغاء بيكلّف حوالي 6000 جنيه.' },
  task: { id: 'k1', title: 'جملة المشكلة بالأرقام', brief: 'اكتب المشكلة بالأرقام', week: 3, position: 1 },
  track: { id: 'tr', name: 'مسار' },
  criteria,
  material: [
    { id: 'm1', week: 1, title: 'وصف الشركة', body: 'وصف الشركة الكويس بيقول مين العميل.' },
    { id: 'm3', week: 3, title: 'جملة المشكلة', body: 'جملة المشكلة فيها مين بيعاني وبيخسر كام.' },
    { id: 'mg', week: null, title: 'الخطوة الجاية', body: 'أي تسليم بيخلص بخطوة واحدة جاية.' },
    { id: 'm10', week: 10, title: 'قمع البيع', body: 'قمع البيع بالأرقام: كام واحد شاف وكام دفع.' },
  ],
  reference: { id: 'tr:3:1', body: 'إجابة مرجعية' },
};

const reply = (obj, stop = 'end_turn') => async () => ({
  text: JSON.stringify(obj), model: 'claude-opus-5-5', requestedModel: 'claude-opus-5-5', stopReason: stop,
  usage: { inputTokens: 3000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0 }, raw: { id: 'msg' },
});

test('retrieval puts the task week first and leaves out unrelated passages', () => {
  const picked = retrievePassages(ctx).map((p) => p.id);
  assert.equal(picked[0], 'm3');
  assert.ok(!picked.includes('m1'));
});

test('the prompt carries rubric, passages, reference and submission, and no total', () => {
  const { system, user } = buildPrompt(ctx, retrievePassages(ctx));
  assert.match(user, /<rubric>/);
  assert.match(user, /إجابة مرجعية/);
  assert.match(user, /12 ميعاد/);
  assert.match(system, /total is computed elsewhere/);
  const schema = JSON.stringify(outputSchema(criteria));
  assert.ok(!/total/i.test(schema));
});

test('scores are weighted in code and abstentions are left out', () => {
  const s = scoreRubric([
    { status: 'scored', score: 8, maxScore: 10, weight: 25 },
    { status: 'scored', score: 5, maxScore: 10, weight: 30 },
    { status: 'insufficient_evidence', score: null, maxScore: 5, weight: 20 },
  ]);
  assert.equal(s.weightedTotal, 35);       // 25*0.8 + 30*0.5
  assert.equal(s.maxTotal, 55);
  assert.equal(s.score10, 6.36);            // 10 * 35 / 55
  assert.equal(s.coverage, 0.733);          // 55 / 75
  assert.equal(scoreRubric([{ status: 'insufficient_evidence', score: null, maxScore: 10, weight: 1 }]).score10, null);
});

test('a quote that is not in the submission becomes insufficient evidence', () => {
  const results = parseGrading(JSON.stringify({ criteria: [
    { key: 'clarity', status: 'scored', score: 7, evidence: 'عيادات الأسنان بتخسر 12 ميعاد', reason: 'واضحة' },
    { key: 'numbers', status: 'scored', score: 9, evidence: 'بتكسب 50 مليون', reason: 'رقم' },
    { key: 'next_step', status: 'insufficient_evidence', score: null, evidence: null, reason: 'مفيش خطوة' },
  ], total: 99 }), ctx);
  assert.equal(results[0].status, 'scored');
  assert.equal(results[0].passed, true);
  assert.equal(results[1].status, 'insufficient_evidence');
  assert.equal(results[1].score, null);
  assert.equal(results[2].status, 'insufficient_evidence');
});

test('missing, duplicate or out-of-range criteria make the output invalid', () => {
  const ok = { key: 'clarity', status: 'insufficient_evidence', score: null, evidence: null, reason: '' };
  assert.throws(() => parseGrading(JSON.stringify({ criteria: [ok] }), ctx));
  assert.throws(() => parseGrading(JSON.stringify({ criteria: [ok, ok, { ...ok, key: 'numbers' }, { ...ok, key: 'next_step' }] }), ctx));
  assert.throws(() => parseGrading(JSON.stringify({ criteria: [
    ok, { ...ok, key: 'numbers' }, { key: 'next_step', status: 'scored', score: 6, evidence: '12 ميعاد', reason: '' },
  ] }), ctx));
  assert.throws(() => parseGrading('not json', ctx));
});

test('quotes match across spacing and letter variants', () => {
  assert.ok(isVerbatim('عيادات  الاسنان', 'عيادات الأسنان بتخسر'));
  assert.ok(!isVerbatim('', 'abc'));
});

test('a full run logs model, tokens, cost and the computed score', async () => {
  const run = await runGrading(ctx, reply({ criteria: [
    { key: 'clarity', status: 'scored', score: 8, evidence: 'عيادات الأسنان بتخسر 12 ميعاد في الأسبوع', reason: 'واضحة' },
    { key: 'numbers', status: 'scored', score: 5, evidence: 'حوالي 6000 جنيه', reason: 'رقم له مصدر' },
    { key: 'next_step', status: 'insufficient_evidence', score: null, evidence: null, reason: 'مفيش خطوة' },
  ] }));
  assert.equal(run.status, 'ok');
  assert.equal(run.score10, 6.36);
  assert.equal(run.costUsd, 0.022);         // 3000*4/1e6 + 500*20/1e6
  assert.deepEqual(run.passageIds.slice(0, 1), ['m3']);
  assert.equal(run.referenceId, 'tr:3:1');
});

test('refusals, truncation and failures are logged without a score', async () => {
  assert.equal((await runGrading(ctx, reply({}, 'refusal'))).status, 'refused');
  assert.equal((await runGrading(ctx, reply({}, 'max_tokens'))).status, 'invalid_output');
  const failed = await runGrading(ctx, async () => { throw new Error('network'); });
  assert.equal(failed.status, 'error');
  assert.equal(failed.score10, null);
});

test('cost is unknown for a model without a price', () => {
  assert.equal(costUsd('some-model', { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0 }), null);
});
