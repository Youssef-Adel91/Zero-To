#!/usr/bin/env node
// Eval harness for the rubric grading pipeline (lib/grading).
// Runs every case in evals/grading/human-graded.json through runGrading, the same
// function the trainer's AI draft uses, and prints how often the model agrees with
// the trainer per criterion. Run it before changing the prompt, the rubric format
// or the model, and before adding grading features.
//
//   npm run eval:grading                  real run; needs ANTHROPIC_API_KEY in .env.local
//   npm run eval:grading -- --self-test   checks the harness itself with a stub that copies
//                                         the trainer's scores. Its numbers are NOT agreement.
//   npm run eval:grading -- --file other.json --limit 10
//
// Every case must be graded by a person (source "trainer"). Model-made or invented
// grades are refused, because agreement with them measures nothing.
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { runGrading, finalScore, PROMPT_VERSION } from '../lib/grading/core.ts'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const option = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}

const selfTest = flag('--self-test')
const file = option('--file', 'evals/grading/human-graded.json')
const limit = Number(option('--limit', '0')) || Infinity
const MIN_CASES = 20

function loadCases() {
  const path = join(ROOT, file)
  if (!existsSync(path)) return { cases: [], problems: [`${file} does not exist`] }
  const data = JSON.parse(readFileSync(path, 'utf8'))
  const problems = []
  const cases = []
  for (const item of data.cases ?? []) {
    if (item.source !== 'trainer') { problems.push(`${item.id}: source is "${item.source}", not "trainer"; skipped`); continue }
    if (!item.human || !Object.keys(item.human).length) { problems.push(`${item.id}: no trainer scores; skipped`); continue }
    if (!item.context?.criteria?.length) { problems.push(`${item.id}: no rubric criteria in context; skipped`); continue }
    cases.push(item)
  }
  return { cases: cases.slice(0, limit), problems }
}

/** A stub that answers with the trainer's own scores. Only proves the harness wiring. */
function stubFor(item) {
  return async () => {
    const body = (item.context.submission.body || item.context.submission.summary || '').trim()
    const quote = body.slice(0, Math.min(40, body.length))
    const criteria = item.context.criteria.map((c) => {
      const human = item.human[c.key]
      const scored = typeof human === 'number' && quote.length > 0
      return {
        key: c.key,
        status: scored ? 'scored' : 'insufficient_evidence',
        score: scored ? human : null,
        evidence: scored ? quote : null,
        reason: 'self-test',
      }
    })
    return {
      text: JSON.stringify({ criteria }),
      model: 'self-test-stub',
      requestedModel: 'self-test-stub',
      stopReason: 'end_turn',
      usage: { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
      raw: null,
    }
  }
}

/** Two synthetic cases for --self-test when the human set is empty. Labelled so nobody mistakes them for data. */
function syntheticCases() {
  const criteria = [
    { id: 'c1', key: 'clarity', label: 'Clarity', weight: 25, maxScore: 10, requiredEvidence: '', passAt: 6, rules: [] },
    { id: 'c2', key: 'numbers', label: 'Numbers', weight: 30, maxScore: 10, requiredEvidence: '', passAt: 6, rules: [] },
    { id: 'c3', key: 'next_step', label: 'Next step', weight: 20, maxScore: 10, requiredEvidence: '', passAt: 5, rules: [] },
  ]
  const ctx = (id, body) => ({
    submission: { id, version: 1, summary: '', body },
    task: { id: 't', title: 'Synthetic task', brief: '', week: 1, position: 1 },
    track: { id: 'tr', name: 'Synthetic' },
    criteria,
    material: [],
    reference: null,
  })
  return [
    { id: 'synthetic-1', source: 'trainer', synthetic: true, human: { clarity: 7, numbers: 5, next_step: 8 }, context: ctx('s1', 'Synthetic submission text used only to test the harness.') },
    { id: 'synthetic-2', source: 'trainer', synthetic: true, human: { clarity: 4, numbers: 9, next_step: 6 }, context: ctx('s2', 'Another synthetic submission, also only for the harness.') },
  ]
}

function pct(part, whole) {
  return whole ? `${Math.round((part / whole) * 100)}%` : '-'
}

async function main() {
  let { cases, problems } = loadCases()
  for (const p of problems) console.warn('note:', p)

  if (selfTest && !cases.length) {
    console.log('Self-test: the human set is empty, so two labelled synthetic cases are used.\n')
    cases = syntheticCases()
  }

  if (!cases.length) {
    console.log(`No human-graded cases in ${file}. Nothing was run, and there are no agreement numbers.`)
    console.log('Fill it from supabase/eval/export_human_graded.sql with submissions a trainer graded by hand.')
    process.exitCode = 2
    return
  }

  let call = null
  if (!selfTest) {
    if (!process.env.ANTHROPIC_API_KEY?.trim()) {
      console.log(`Found ${cases.length} human-graded cases, but ANTHROPIC_API_KEY is not set (.env.local). Nothing was run.`)
      process.exitCode = 2
      return
    }
    const model = await import('../lib/grading/model.ts')
    call = model.callClaude
    if (cases.length < MIN_CASES) console.warn(`note: only ${cases.length} cases; fewer than ${MIN_CASES} makes these numbers noisy.`)
  }

  const perKey = new Map()
  const failures = []
  const rows = []
  let costUsd = 0
  let latency = 0
  let finalDiff = 0
  let finalN = 0

  for (const item of cases) {
    const run = await runGrading(item.context, selfTest ? stubFor(item) : call)
    costUsd += run.costUsd ?? 0
    latency += run.latencyMs ?? 0
    if (run.status !== 'ok') {
      failures.push({ id: item.id, status: run.status, error: run.error })
      rows.push({ id: item.id, status: run.status, error: run.error })
      continue
    }
    const byKey = new Map(run.criteria.map((c) => [c.key, c]))
    const humanRows = []
    for (const criterion of item.context.criteria) {
      const human = item.human[criterion.key]
      if (typeof human !== 'number') continue
      humanRows.push({ score: human, maxScore: criterion.maxScore, weight: criterion.weight })
      if (!perKey.has(criterion.key)) {
        perKey.set(criterion.key, { label: criterion.label, n: 0, scored: 0, abstained: 0, exact: 0, within1: 0, passAgree: 0, absError: 0 })
      }
      const stats = perKey.get(criterion.key)
      stats.n += 1
      const model = byKey.get(criterion.key)
      if (!model || model.status === 'insufficient_evidence') {
        stats.abstained += 1
        continue
      }
      stats.scored += 1
      const diff = Math.abs(model.score - human)
      stats.absError += diff
      if (diff < 0.5) stats.exact += 1
      if (diff <= 1) stats.within1 += 1
      if ((model.score >= criterion.passAt) === (human >= criterion.passAt)) stats.passAgree += 1
    }
    const humanFinal = finalScore(humanRows)
    if (run.score10 !== null && humanRows.length) {
      finalDiff += Math.abs(Math.round(run.score10 * 10) / 10 - humanFinal)
      finalN += 1
    }
    rows.push({ id: item.id, status: 'ok', model: run.model, score10: run.score10, humanFinal, coverage: run.coverage })
  }

  const header = selfTest
    ? 'SELF-TEST with a stub that copies the trainer scores. These numbers check the harness, they are NOT model agreement.'
    : `Grading eval, prompt ${PROMPT_VERSION}, ${cases.length} human-graded cases`
  console.log(header + '\n')
  console.log(['criterion', 'n', 'scored', 'abstained', 'exact', 'within 1', 'pass/fail', 'MAE'].join('\t'))
  for (const [key, s] of perKey) {
    console.log([
      `${key} (${s.label})`, s.n, s.scored, s.abstained,
      pct(s.exact, s.scored), pct(s.within1, s.scored), pct(s.passAgree, s.scored),
      s.scored ? (s.absError / s.scored).toFixed(2) : '-',
    ].join('\t'))
  }
  console.log(`\nfinal 0-10 score, mean absolute difference: ${finalN ? (finalDiff / finalN).toFixed(2) : '-'} over ${finalN} cases`)
  const failedList = failures.map((f) => `${f.id} ${f.status}`).join(', ')
  console.log(`runs that failed: ${failures.length}${failures.length ? ' (' + failedList + ')' : ''}`)

  if (!selfTest) {
    console.log(`cost: $${costUsd.toFixed(4)}, mean latency: ${Math.round(latency / cases.length)} ms`)
    const out = join(ROOT, 'evals/grading/reports')
    mkdirSync(out, { recursive: true })
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    writeFileSync(join(out, `${stamp}.json`), JSON.stringify({
      promptVersion: PROMPT_VERSION, file, cases: cases.length, costUsd,
      perCriterion: Object.fromEntries(perKey), rows,
    }, null, 2))
    console.log(`report saved: evals/grading/reports/${stamp}.json`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
