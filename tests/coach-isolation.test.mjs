// The student coach must never see the reference answer, the track material
// or anyone's grades. These tests fail if any path lets one through.
// Run: npm run test:grading
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runCoachFeedback, toCoachContext, buildCoachPrompt, CoachContextError } from '../lib/grading/core.ts';

const REFERENCE = 'إجابة مرجعية سرية: 30% من المواعيد بتتلغى';
const MATERIAL = 'مادة المسار: وصف الشركة الكويس بيقول مين العميل';

const criteria = [
  { id: 't1', key: 'clarity', label: 'الوضوح', weight: 25, maxScore: 10, requiredEvidence: 'جمل كاملة', passAt: 6, rules: [] },
  { id: 't2', key: 'numbers', label: 'الأرقام', weight: 30, maxScore: 10, requiredEvidence: 'رقم له مصدر', passAt: 6, rules: [] },
];
const coachCtx = {
  submission: { id: 's1', version: 2, summary: 'عيادات الأسنان بتخسر 12 ميعاد في الأسبوع.', body: '' },
  task: { id: 'k1', title: 'جملة المشكلة', brief: 'اكتب المشكلة بالأرقام', week: 3, position: 1 },
  track: { id: 'tr', name: 'مسار' },
  criteria,
};
const trainerCtx = {
  ...coachCtx,
  material: [{ id: 'm1', week: 3, title: 'وصف', body: MATERIAL }],
  reference: { id: 'tr:3:1', body: REFERENCE },
};

const fakeModel = (seen) => async (request) => {
  seen.push(request);
  return {
    text: JSON.stringify({ criteria: [
      { key: 'clarity', status: 'scored', score: 7, evidence: 'عيادات الأسنان بتخسر 12 ميعاد', reason: 'واضحة' },
      { key: 'numbers', status: 'insufficient_evidence', score: null, evidence: null, reason: 'مفيش مصدر للرقم' },
    ] }),
    model: 'claude-opus-5-5', requestedModel: 'claude-opus-5-5', stopReason: 'end_turn',
    usage: { inputTokens: 1000, outputTokens: 200, cacheReadTokens: 0, cacheWriteTokens: 0 }, raw: {},
  };
};

test('the coach refuses a context that carries a reference answer or material', async () => {
  assert.throws(() => toCoachContext(trainerCtx), CoachContextError);
  assert.throws(() => toCoachContext({ ...coachCtx, reference: null }), CoachContextError);
  assert.throws(() => toCoachContext({ ...coachCtx, material: [] }), CoachContextError);
  assert.throws(() => toCoachContext({ ...coachCtx, otherGrades: [] }), CoachContextError);
  const seen = [];
  await assert.rejects(runCoachFeedback(trainerCtx, fakeModel(seen)), CoachContextError);
  assert.equal(seen.length, 0, 'the model must not be called with a trainer context');
});

test('the coach copies only allowed fields, also inside nested objects', () => {
  const ctx = toCoachContext({
    ...coachCtx,
    submission: { ...coachCtx.submission, score: 9, reference: REFERENCE },
    criteria: criteria.map((c) => ({ ...c, trainerScore: 8, reference: REFERENCE })),
  });
  const all = JSON.stringify(ctx);
  assert.ok(!all.includes(REFERENCE));
  assert.ok(!/score"\s*:\s*9|trainerScore/.test(all));
});

test('the coach prompt holds the rubric and the draft, and no reference or material', async () => {
  const seen = [];
  const run = await runCoachFeedback(coachCtx, fakeModel(seen));
  assert.equal(seen.length, 1);
  const sent = seen[0].system + '\n' + seen[0].user;
  assert.ok(!sent.includes(REFERENCE));
  assert.ok(!sent.includes(MATERIAL));
  assert.ok(!/reference|material/i.test(sent), 'the coach prompt must not mention a reference or material');
  assert.match(seen[0].user, /<rubric>/);
  assert.match(seen[0].user, /12 ميعاد/);
  assert.equal(run.status, 'ok');
  assert.equal(run.promptVersion, 'coach-v1');
  assert.equal(run.referenceId, null);
  assert.deepEqual(run.passageIds, []);
  const { user } = buildCoachPrompt(toCoachContext(coachCtx));
  assert.ok(!user.includes('<material>') && !user.includes('<reference_answer>'));
});

// ---------------------------------------------------------- source guards

function sqlFunction(sql, name) {
  const start = sql.indexOf(`create function ${name}(`);
  assert.ok(start >= 0, `${name} not found`);
  const end = sql.indexOf('\n$$;', start);
  return sql.slice(start, end);
}

test('the database feeds the coach from its own function, which reads no reference, material or grades', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261214150300_student_feedback.sql', import.meta.url), 'utf8');
  for (const name of ['private.coach_context', 'public.me_feedback_context']) {
    const body = sqlFunction(sql, name).toLowerCase();
    for (const banned of ['track_reference_answers', 'track_material', 'grading_context', 'grading_run', 'submission_scores', '.score']) {
      assert.ok(!body.includes(banned), `${name} must not read ${banned}`);
    }
  }
  assert.match(sqlFunction(sql, 'public.me_feedback_context'), /private\.coach_context\(/);
  assert.match(sqlFunction(sql, 'public.me_save_feedback_run'), /'coach-v1'/);
});

test('the student feedback action runs the coach, not the grader', () => {
  const src = readFileSync(new URL('../lib/grading/server.ts', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('export async function makeStudentFeedback'));
  assert.match(fn, /runCoachFeedback\(/);
  assert.ok(!/runGrading\(|getGradingContext\(|buildPrompt\(/.test(fn));
});
