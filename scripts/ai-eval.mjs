// Runs the assistant policy against evals/assistant-policy.json.
// Usage: npm run ai:eval  (Node 22.18+ loads the .ts module directly)
import { readFileSync } from 'node:fs'
import { decideAsk } from '../lib/ai/policy.ts'

const { cases } = JSON.parse(readFileSync(new URL('../evals/assistant-policy.json', import.meta.url), 'utf8'))
if (cases.length < 20 || cases.length > 50) {
  console.error(`The set holds ${cases.length} cases; keep it between 20 and 50.`)
  process.exit(1)
}
const failed = cases.filter((c) => decideAsk(c.text) !== c.expect)
for (const c of failed) console.error(`✗ "${c.text}": expected ${c.expect}, got ${decideAsk(c.text)}`)
console.log(`${cases.length - failed.length}/${cases.length} passed`)
process.exit(failed.length ? 1 : 0)
