import test from 'node:test'
import assert from 'node:assert/strict'
import { judgeGate, probe } from '../lib/zt/gate.ts'

const talk = { person: 'منى', source: 'جروب خياطات', when: 'الأسبوع اللي فات', action: 'دفعت ٢٠٠ جنيه لبنت ترد', quote: 'ضاع مني طلبين وأنا نايمة' }
const good = () => ({
  background: {}, idea: { who: '', today: '', gap: '' },
  conversations: Array.from({ length: 5 }, () => ({ ...talk })),
  answers: { q6: 'صاحبة المشغل بتضيع طلبات لأنها مش بترد بسرعة', q7a: 'جروب', q7aLink: 'fb.com/g', q7b: 'سوق', q7bLink: 'العنوان', q7from: 'منى', q8x: '٤', q8of: '٢٠', q8did: 'دفعوا عربون', q9person: 'منى صاحبة المشغل', q9row: '1', q10choice: 'evidence', q10why: 'عايز أعرف قبل ما أصرف' },
})

test('ten passes enter without a meeting', () => {
  const s = judgeGate(good())
  assert.equal(s.outcome, 'enter'); assert.equal(s.score, 100)
})
test('any failed item means not yet', () => {
  const d = good(); d.conversations[2].person = 'صاحبي علي'
  assert.equal(judgeGate(d).outcome, 'not_yet')
})
test('one or two borderline items mean a meeting, three mean not yet', () => {
  const d = good(); d.answers.q7bLink = ''; d.answers.q10why = ''
  assert.equal(judgeGate(d).outcome, 'meeting')
  d.answers.q8x = 'كتير'
  assert.equal(judgeGate(d).outcome, 'not_yet')
})
test('a promise is not evidence, a solution is not a problem', () => {
  const d = good(); Object.assign(d.conversations[0], { action: 'ولا حاجة', quote: 'لو عملت التطبيق هشتريه أكيد' })
  assert.equal(judgeGate(d).items[0].verdict, 'fail')
  d.answers.q6 = 'صاحبة المشغل محتاجة تطبيق يرد على الناس'
  assert.equal(judgeGate(d).items[5].verdict, 'fail')
})
test('empty answers never pass', () => {
  const s = judgeGate({ background: {}, idea: {}, conversations: [], answers: { q6: '', q7a: '', q7aLink: '', q7b: '', q7bLink: '', q7from: '', q8x: '', q8of: '', q8did: '', q9person: '', q9row: '', q10choice: '', q10why: '' } })
  assert.equal(s.score, 0); assert.equal(s.outcome, 'not_yet')
})
test('the follow-up question only fires when something is off', () => {
  assert.ok(probe('quote', 'هشتريه أكيد'))
  assert.equal(probe('quote', 'ضاع مني طلبين'), null)
})
