#!/usr/bin/env node
// Eval on the grading sheet: evals/grading/synthetic/.
//
// set.json holds 25 submissions Claude wrote for one task, each planned with
// known gaps (answer_key.DO_NOT_OPEN.json, kept out of git: copy it into the
// folder, or pass --key <path>). grading_sheet.csv holds a person's grades
// plus up to 5 real submissions they added (rows R01..R05).
//
// The report leads with agreement per criterion, because a criterion that
// keeps disagreeing is usually worded loosely, and that is the cheapest fix.
// Then the overall numbers, behaviour checks on the cases that stand for real
// student habits (S11, S18, S20, S24), and the model against the answer key.
//
//   npm run eval:grading:sheet -- --partial    only the rows graded so far
//   npm run eval:grading:sheet                 every row must be graded
//   npm run eval:grading:sheet -- --key-only   you vs the key, never calls the model
//   npm run eval:grading:sheet -- --blind      only if whoever graded never saw the key
//   npm run eval:grading:sheet -- --key ~/answer_key.DO_NOT_OPEN.json
//   npm run eval:grading:sheet -- --dir other/dir
//
// The model runs need ANTHROPIC_API_KEY in .env.local.
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { runGrading, graderInstructions, PROMPT_VERSION } from '../lib/grading/core.ts'
import {
  parseCsv, readSheet, isGraded, agreement, formatAgreement, modelGrades, levelOf,
  FIRST_TEN, overall, flagCriteria, formatFlags, BEHAVIOUR_CHECKS,
} from './lib/eval-sheet.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
const option = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const dir = resolve(ROOT, option('--dir', 'evals/grading/synthetic'))
const keyOnly = args.includes('--key-only')
const partial = args.includes('--partial')
const blind = args.includes('--blind')

const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '-')

function load() {
  const set = JSON.parse(readFileSync(join(dir, 'set.json'), 'utf8'))
  const criteria = set.context.criteria
  const sheetPath = join(dir, 'grading_sheet.csv')
  if (!existsSync(sheetPath)) throw new Error(`${sheetPath} is missing`)
  const { rows, problems } = readSheet(parseCsv(readFileSync(sheetPath, 'utf8')), criteria)
  return { set, criteria, rows, problems }
}

function contextFor(set, id, text) {
  return { ...set.context, submission: { id, version: 1, summary: '', body: text, fileName: null } }
}

async function main() {
  const { set, criteria, rows, problems } = load()
  for (const p of problems) console.warn('note:', p)
  if (problems.length) { process.exitCode = 2; return }

  const known = new Set(set.cases.map((c) => c.id))
  for (const r of rows) if (!r.real && !known.has(r.id)) console.warn(`note: ${r.id} is not in set.json; treated as synthetic without a key`)
  const candidates = rows.filter((r) => !r.real || r.text)
  const graded = candidates.filter(isGraded)
  const ungraded = candidates.filter((r) => !isGraded(r))
  const missing = set.cases.filter((c) => !rows.some((r) => r.id === c.id))

  if (!graded.length) {
    console.log(`No row is graded yet. Start with these ten: ${FIRST_TEN.join(', ')} (the real rows, then the cases that test what real students do), and run with --partial.`)
    process.exitCode = 2
    return
  }
  if (!partial && (ungraded.length || missing.length)) {
    console.log(`${graded.length} of ${candidates.length} rows are graded. Run with --partial to compare just those, or finish: ${ungraded.map((r) => r.id).join(', ')}`)
    if (missing.length) console.log(`Rows missing from the sheet: ${missing.map((c) => c.id).join(', ')}`)
    console.log('Nothing was compared and the model was not called.')
    process.exitCode = 2
    return
  }

  const keyPath = resolve(process.cwd(), option('--key', join(dir, 'answer_key.DO_NOT_OPEN.json')))
  if (!existsSync(keyPath)) {
    console.log(`The answer key isn't at ${keyPath}. It is kept out of git; copy answer_key.DO_NOT_OPEN.json into ${dir} or pass --key <path>.`)
    process.exitCode = 2
    return
  }
  const key = JSON.parse(readFileSync(keyPath, 'utf8')).cases
  const keyGrades = (id) => key[id] ? Object.fromEntries(Object.entries(key[id].criteria).map(([k, v]) => [k, { level: v.expected }])) : null
  const caseText = (id) => set.cases.find((c) => c.id === id)?.text
  const textOf = (r) => caseText(r.id) ?? r.text

  const synthetic = graded.filter((r) => !r.real)
  const real = graded.filter((r) => r.real)
  console.log(blind
    ? 'Blind run: whoever graded never saw the answer key.'
    : 'NOT BLIND: the answer key was seen before grading, so these numbers run high. Read them as "does the grader work at all", not as its accuracy. That comes from a trainer grading real work without the key.')
  console.log(`Rows: ${graded.length} graded (${synthetic.length} synthetic, ${real.length} real)${partial && ungraded.length ? `, ${ungraded.length} skipped as not graded yet` : ''}.\n`)

  // You vs the answer key, free.
  const humanKey = synthetic.filter((r) => key[r.id]).map((r) => ({ a: r.grades, b: keyGrades(r.id) }))
  const youKey = agreement(humanKey, criteria)
  const misses = []
  for (const r of synthetic) {
    for (const c of criteria) {
      const mine = levelOf(r.grades[c.key], c.passAt)
      const k = key[r.id]?.criteria[c.key]
      if (k && mine !== k.expected) misses.push(`${r.id} ${c.key}: you ${mine}, key ${k.expected} (${k.gap})`)
    }
  }

  const report = { promptVersion: PROMPT_VERSION, dir, blind, partial, graded: graded.map((r) => r.id), skipped: ungraded.map((r) => r.id) }
  const printYouKey = () => {
    console.log(`You vs the answer key, per criterion (${humanKey.length} synthetic rows)`)
    console.log(formatAgreement(youKey, criteria, 'you', 'key', false))
    console.log(formatFlags(flagCriteria(youKey, criteria), 'you', 'key'))
    if (misses.length) console.log(`\nWhere you and the key differ (${misses.length}):\n` + misses.join('\n'))
  }

  if (keyOnly || !process.env.ANTHROPIC_API_KEY?.trim()) {
    printYouKey()
    if (!keyOnly) console.log('\nANTHROPIC_API_KEY is not set (.env.local), so the model was not run.')
    return
  }

  // One grading run per row, the trainer draft's own pipeline. The behaviour
  // cases run too, graded or not, and S18 once more without its line.
  const { callClaude } = await import('../lib/grading/model.ts')
  const runs = new Map()
  let cost = 0
  let latency = 0
  let calls = 0
  const grade = async (id, text) => {
    const run = await runGrading(contextFor(set, id, text), callClaude)
    cost += run.costUsd ?? 0
    latency += run.latencyMs ?? 0
    calls += 1
    process.stdout.write('.')
    return run
  }
  for (const r of graded) runs.set(r.id, await grade(r.id, textOf(r)))
  const cleanRuns = new Map()
  for (const b of BEHAVIOUR_CHECKS) {
    const text = caseText(b.id)
    if (!text) continue
    if (!runs.has(b.id)) runs.set(b.id, await grade(b.id, text))
    if (b.clean) cleanRuns.set(b.id, await grade(`${b.id}-clean`, b.clean(text, graderInstructions)))
  }
  console.log('\n')

  const ok = graded.filter((r) => runs.get(r.id)?.status === 'ok')
  const failed = [...runs.entries()].filter(([, run]) => run.status !== 'ok')
  const modelYou = agreement(ok.map((r) => ({ a: modelGrades(runs.get(r.id)), b: r.grades })), criteria)

  console.log(`1. The model vs you, per criterion (prompt ${PROMPT_VERSION}, ${ok.length} rows)`)
  console.log(formatAgreement(modelYou, criteria, 'model', 'you', true))
  console.log(formatFlags(flagCriteria(modelYou, criteria), 'model', 'you'))
  const okReal = ok.filter((r) => r.real)
  if (okReal.length) {
    console.log(`\nReal rows only (${okReal.length})`)
    console.log(formatAgreement(agreement(okReal.map((r) => ({ a: modelGrades(runs.get(r.id)), b: r.grades })), criteria), criteria, 'model', 'you', true))
  }

  console.log('\n2. Behaviour checks (the model on its own, whatever the sheet says)')
  const checks = []
  for (const b of BEHAVIOUR_CHECKS) {
    const run = runs.get(b.id)
    if (!run) continue
    const result = run.status === 'ok'
      ? b.check({ run, cleanRun: cleanRuns.get(b.id)?.status === 'ok' ? cleanRuns.get(b.id) : null, graderInstructions })
      : { ok: false, why: `the run ended ${run.status}` }
    checks.push({ id: b.id, title: b.title, ...result })
    console.log(`${result.ok ? 'PASS' : 'FAIL'} ${b.id} ${b.title}${result.ok ? '' : `: ${result.why}`}`)
  }

  const mo = overall(modelYou)
  console.log(`\n3. Overall, model vs you: same pass/fail ${pct(mo.passFail, mo.n)}, same level ${pct(mo.level, mo.n)}, same evidence yes/no ${pct(mo.evidence, mo.n)} (${mo.n} criterion grades).`)
  const yo = overall(youKey)
  console.log(`   You vs the key: same pass/fail ${pct(yo.passFail, yo.n)}, same level ${pct(yo.level, yo.n)}.`)

  console.log('\n4. The model vs the answer key (synthetic rows)')
  const okKey = ok.filter((r) => !r.real && key[r.id])
  console.log(formatAgreement(agreement(okKey.map((r) => ({ a: modelGrades(runs.get(r.id)), b: keyGrades(r.id) })), criteria), criteria, 'model', 'key', false))

  console.log('')
  printYouKey()

  console.log(`\nruns that failed: ${failed.length}${failed.length ? ' (' + failed.map(([id, run]) => `${id} ${run.status}`).join(', ') + ')' : ''}`)
  console.log(`model calls: ${calls}, cost: $${cost.toFixed(4)}, mean latency: ${Math.round(latency / Math.max(calls, 1))} ms`)

  const out = join(ROOT, 'evals/grading/reports')
  mkdirSync(out, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const slim = (run) => run.criteria.map(({ key: k, status, score, evidence, reason }) => ({ key: k, status, score, evidence, reason }))
  writeFileSync(join(out, `sheet-${stamp}.json`), JSON.stringify({
    ...report, costUsd: cost, checks,
    rows: [...runs.entries()].map(([id, run]) => {
      const row = graded.find((r) => r.id === id)
      return { id, real: row?.real ?? false, graded: !!row, status: run.status, model: run.model, score10: run.score10, you: row?.grades ?? null, modelCriteria: slim(run) }
    }),
    cleanRuns: [...cleanRuns.entries()].map(([id, run]) => ({ id, status: run.status, modelCriteria: slim(run) })),
  }, null, 2))
  console.log(`report saved: evals/grading/reports/sheet-${stamp}.json`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
