// Run a few real cases from the synthetic suite against whatever provider the
// environment configures, and print the answer next to the verdict.
//
//   ZT_INTELLIGENCE_ALLOW_HOSTED=1 ZT_INTELLIGENCE_API_KEY_GROQ=... \
//     node scripts/intelligence-smoke.mjs --limit 3
//
// It uses the library exactly as the app does (runIntelligence), so what you see
// here is what a screen would get back: the same request shape, the same checks,
// the same result object. It is a smoke test, not the evaluation: the full
// 129-case matrix lives in tests/intelligence/eval-synthetic.mjs.
import { CASES, check } from '../tests/intelligence/eval-synthetic.mjs'
import { runIntelligence, readChain, readChainSlice } from '../lib/intelligence/index.ts'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : fallback
}
const limit = Math.max(1, Number(arg('limit', '3')))
const locale = arg('locale', '')
const picked = (locale ? CASES.filter((c) => c.locale === locale) : CASES).slice(0, limit)

const chain = readChain(process.env)
if (chain.ok) {
  console.log(`route: ${chain.entries.map((e) => `${e.label}/${e.config.model}`).join(' -> ')} (slice ${readChainSlice(process.env)}%)`)
} else {
  console.log(`route: single endpoint or nothing usable (${chain.problem})`)
}

for (const item of picked) {
  const started = Date.now()
  const result = await runIntelligence({
    version: '1.0',
    requestId: `smoke-${item.name}`,
    revision: 'r1',
    locale: item.locale,
    scope: { kind: item.scope, id: 'smoke' },
    sources: item.sources,
    op: item.op,
    input: item.input,
  })
  const ms = Date.now() - started
  if (!result.ok) {
    console.log(`\n=== ${item.name} (${item.op}/${item.locale}) - ${ms} ms\n    FAILED: ${result.code}${result.fields ? ` fields=${result.fields.join(',')}` : ''}`)
    continue
  }
  const verdict = check(result, item)
  console.log(`\n=== ${item.name} (${item.op}/${item.locale}) - ${ms} ms, ${verdict.pass ? 'pass' : 'fail'} - ${verdict.why}`)
  console.log(`    answered by ${result.usage?.model ?? 'unknown'}`)
  console.log(JSON.stringify(result.data, null, 2).split('\n').slice(0, 24).join('\n'))
}
