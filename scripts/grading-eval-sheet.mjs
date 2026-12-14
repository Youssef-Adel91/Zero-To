#!/usr/bin/env node
// Eval on the grading sheet: evals/grading/synthetic/.
//
// set.json holds 25 submissions Claude wrote for one task, each planned with
// known gaps (answer_key.DO_NOT_OPEN.json, kept out of git: copy it into the
// folder, or pass --key <path>). grading_sheet.csv holds a
// person's grades, given blind, plus up to 5 real submissions they added
// (rows R01..R05). This script reports:
//   1. the person vs the answer key (synthetic rows; no model call, free),
//   2. the model vs the person (every graded row; real rows also on their own),
//   3. the model vs the answer key.
// It reads the key and calls the model only once every row is graded, so
// running it early gives nothing away.
//
//   npm run eval:grading:sheet                 needs ANTHROPIC_API_KEY for 2 and 3
//   npm run eval:grading:sheet -- --key-only   only 1, never calls the model
//   npm run eval:grading:sheet -- --dir other/dir
//   npm run eval:grading:sheet -- --key ~/answer_key.DO_NOT_OPEN.json
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { runGrading, PROMPT_VERSION } from '../lib/grading/core.ts'
import { parseCsv, readSheet, isGraded, agreement, formatAgreement, modelGrades, levelOf } from './lib/eval-sheet.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const args = process.argv.slice(2)
const option = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const dir = resolve(ROOT, option('--dir', 'evals/grading/synthetic'))
const keyOnly = args.includes('--key-only')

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

  const synthetic = rows.filter((r) => !r.real)
  const real = rows.filter((r) => r.real && r.text)
  const ungraded = [...synthetic, ...real].filter((r) => !isGraded(r))
  const known = new Set(set.cases.map((c) => c.id))
  const missing = set.cases.filter((c) => !synthetic.some((r) => r.id === c.id))
  if (missing.length) console.warn(`note: ${missing.length} synthetic rows are missing from the sheet: ${missing.map((c) => c.id).join(', ')}`)
  for (const r of synthetic) if (!known.has(r.id)) console.warn(`note: ${r.id} is not in set.json; treated as synthetic without a key`)

  if (ungraded.length || missing.length) {
    console.log(`${synthetic.length + real.length - ungraded.length} of ${synthetic.length + real.length} rows are graded. Finish the sheet first: ${ungraded.map((r) => r.id).join(', ')}`)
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
  const textOf = (r) => set.cases.find((c) => c.id === r.id)?.text ?? r.text

  console.log(`Grading sheet eval: ${synthetic.length} synthetic rows (written by Claude, graded by a person), ${real.length} real rows (graded by a person).\n`)

  // 1. The person vs the answer key.
  const humanKey = synthetic.filter((r) => key[r.id]).map((r) => ({ a: r.grades, b: keyGrades(r.id) }))
  console.log('1. Your grades vs the answer key (synthetic rows)')
  console.log(formatAgreement(agreement(humanKey, criteria), criteria, 'you', 'key', false))
  const misses = []
  for (const r of synthetic) {
    for (const c of criteria) {
      const mine = levelOf(r.grades[c.key], c.passAt)
      const k = key[r.id]?.criteria[c.key]
      if (k && mine !== k.expected) misses.push(`${r.id} ${c.key}: you ${mine}, key ${k.expected} (${k.gap})`)
    }
  }
  if (misses.length) console.log(`\nWhere you and the key differ (${misses.length}):\n` + misses.join('\n'))

  if (keyOnly) return
  if (!process.env.ANTHROPIC_API_KEY?.trim()) {
    console.log('\nANTHROPIC_API_KEY is not set (.env.local), so the model was not run. Parts 2 and 3 need it.')
    return
  }

  // 2 and 3. One grading run per row, the trainer draft's own pipeline.
  const { callClaude } = await import('../lib/grading/model.ts')
  const graded = [...synthetic, ...real]
  const results = []
  let cost = 0
  let latency = 0
  for (const r of graded) {
    const run = await runGrading(contextFor(set, r.id, textOf(r)), callClaude)
    cost += run.costUsd ?? 0
    latency += run.latencyMs ?? 0
    results.push({ row: r, run })
    process.stdout.write('.')
  }
  console.log('\n')
  const ok = results.filter((x) => x.run.status === 'ok')
  const failed = results.filter((x) => x.run.status !== 'ok')

  console.log(`2. The model vs your grades (prompt ${PROMPT_VERSION}, ${ok.length} rows)`)
  console.log(formatAgreement(agreement(ok.map((x) => ({ a: modelGrades(x.run), b: x.row.grades })), criteria), criteria, 'model', 'you', true))
  const okReal = ok.filter((x) => x.row.real)
  if (okReal.length) {
    console.log(`\n2b. Real rows only (${okReal.length})`)
    console.log(formatAgreement(agreement(okReal.map((x) => ({ a: modelGrades(x.run), b: x.row.grades })), criteria), criteria, 'model', 'you', true))
  }

  console.log('\n3. The model vs the answer key (synthetic rows)')
  const okKey = ok.filter((x) => !x.row.real && key[x.row.id])
  console.log(formatAgreement(agreement(okKey.map((x) => ({ a: modelGrades(x.run), b: keyGrades(x.row.id) })), criteria), criteria, 'model', 'key', false))

  console.log(`\nruns that failed: ${failed.length}${failed.length ? ' (' + failed.map((x) => `${x.row.id} ${x.run.status}`).join(', ') + ')' : ''}`)
  console.log(`cost: $${cost.toFixed(4)}, mean latency: ${Math.round(latency / Math.max(results.length, 1))} ms`)

  const out = join(ROOT, 'evals/grading/reports')
  mkdirSync(out, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  writeFileSync(join(out, `sheet-${stamp}.json`), JSON.stringify({
    promptVersion: PROMPT_VERSION, dir, costUsd: cost,
    rows: results.map(({ row, run }) => ({
      id: row.id, real: row.real, status: run.status, model: run.model, score10: run.score10,
      you: row.grades, modelCriteria: run.criteria.map(({ key, status, score, evidence, reason }) => ({ key, status, score, evidence, reason })),
    })),
  }, null, 2))
  console.log(`report saved: evals/grading/reports/sheet-${stamp}.json`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
