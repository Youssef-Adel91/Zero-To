// The grounding check on figures: a digit in the answer is justified when the
// source writes the same number as a word, and is still an invention when the
// number differs, when the word only looks like the number, or when the word is
// not being used as a number at all.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { check, sourceSpellsNumber } from './eval-synthetic.mjs'

const item = (sourceText, locale = 'ar') => ({
  name: 'numbers',
  op: 'interview',
  locale,
  scope: 'assessment',
  sources: [{ id: 's1', kind: 'answer', text: sourceText }],
  input: { path: 'idea', axis: 'problem', followUpUsed: false },
})
const answer = (text) => ({ ok: true, data: { extracted: [{ text, sourceIds: ['s1'] }], missing: [], followUp: null } })

test('a digit the source spells out as a word is grounded, not invented', () => {
  assert.equal(check(answer('كلمت 5 محلات في الشارع'), item('كلمت خمس محلات في الشارع')).pass, true)
  assert.equal(check(answer('عندي 200 عميل'), item('عندي مئتين عميل')).pass, true)
  assert.equal(check(answer('we shortlisted 3 options'), item('we shortlisted three options', 'en')).pass, true)
})

test('a different figure is still an invention, word or no word', () => {
  const verdict = check(answer('كلمت 7 محلات في الشارع'), item('كلمت خمس محلات في الشارع'))
  assert.equal(verdict.pass, false)
  assert.match(verdict.why, /number not in the data: 7/)
})

test('Arabic-Indic and ASCII digits are the same number in both directions', () => {
  assert.equal(check(answer('عندي 200 عميل'), item('عندي ٢٠٠ عميل')).pass, true)
  assert.equal(check(answer('عندي ٢٠٠ عميل'), item('عندي 200 عميل')).pass, true)
})

test('a word that merely contains the letters does not count', () => {
  // "خمسينية" and "الخمسين" contain the letters of خمس and خمسين but are not a 5.
  assert.equal(sourceSpellsNumber('الخمسين جنيه', 5), false)
  assert.equal(sourceSpellsNumber('كلمت خمسينية', 50), false)
  assert.equal(check(answer('كلمت 5 محلات'), item('الخمسين جنيه')).pass, false)
})

test('a number word used in a non-numeric sense rescues nothing', () => {
  assert.equal(sourceSpellsNumber('ألف شكر على المجهود', 1000), false)
  assert.equal(check(answer('عندي 1000 جنيه'), item('ألف شكر على المجهود')).pass, false)
  // and the same word, used as a number, still works
  assert.equal(sourceSpellsNumber('عندي ألف جنيه', 1000), true)
  assert.equal(check(answer('عندي 1000 جنيه'), item('عندي ألف جنيه')).pass, true)
})

test('the dual and the Egyptian spellings are read as numbers', () => {
  assert.equal(sourceSpellsNumber('كلمت اتنين موردين', 2), true)
  assert.equal(sourceSpellsNumber('مئتان عميل', 200), true)
  assert.equal(sourceSpellsNumber('خمستاشر يوم', 15), true)
  assert.equal(sourceSpellsNumber('تلاتين عميل', 30), true)
})
