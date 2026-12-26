# Phase 1 · AI Intelligence (`lib/intelligence`)

The server-side intelligence layer for Zero To: ten operations, one model call
each, a local check of every answer, and a deterministic fit score. It owns
`lib/intelligence/**`, `tests/intelligence/**` and this file. It touches no
other file: no UI, no route, no migration, no auth, no database client, no
`package.json`, no env file.

Branch: `feature/ai-intelligence`, rebased onto the required base `e981ec0`
(`refs/heads/phase1-ai-base`), whose prerequisite is `1a4ed69`, where the shared
contract came from. Nothing here is built on `main` at `4d7d099`.

## What it exports

`lib/intelligence/index.ts` is the only entry point. It is imported by server
code only (a server action or `lib/phase1/provider.server.ts`).

| Export | Type | What it is |
| --- | --- | --- |
| `runIntelligence` | `RunIntelligence` | the server's instance, configured from the environment at call time |
| `scoreFit` | `ScoreFit` | the weighted fit, 20–100, or `null` when an axis is missing |
| `createIntelligence(options)` | `(options) => RunIntelligence` | a runner with an injected provider, clock or config (tests, or a transport of your own) |
| `readConfig`, `PRESETS` | | the endpoint and limits the runner reads |
| `ProviderError`, `parseJson`, `POLICY_VERSION`, `AXES`, `WEIGHTS` | | for tests and for the platform's own error handling |
| types | | `export type * from './contract.ts'` — the contract, unchanged |

`contract.ts` is the shared block from `03-Shared-Integration-Contract.md`,
copied verbatim (a test reads the file and asserts each declaration is still
there). No field name changes without an example and a test.

## Files

```
lib/intelligence/
  contract.ts        the shared contract, verbatim
  config.ts          endpoint presets, free-only rules, limits (read at call time)
  provider.ts        one OpenAI-compatible chat-completions call over fetch
  context.ts         the request's own memory: relevant sources, trimmed, ids kept
  texts.ts           every word the model gets, in Arabic and English
  schema.ts          the JSON schema of each operation's output
  validate.ts        the request and the answer, checked at run time
  score.ts           the weighted fit, and telling two directions apart
  prepared.ts        the shape a prompt and an answer check are written against
  route.ts           operation → handler, exhaustive
  run.ts             the pipeline, the retries and the failure codes
  index.ts           the entry point
  operations/        one small file per operation (ten)
tests/intelligence/
  helpers.mjs        fixtures and a fake provider (no key, no network)
  contract.test.mjs  the contract is fixed; the fit score
  request.test.mjs   the request boundary, needs_input, isolation, concurrency
  operations.test.mjs every operation: success and refusal, both languages
  provider.test.mjs  config, free-only gates, timeouts, broken replies
  config-entry.test.mjs a blank variable is unset, a tight budget keeps the source
  boundaries.test.mjs the exact limits, the source budget, a deadline
  refusals.test.mjs  the four thin operations, the hosted-traffic gate
  budget.test.mjs    the 45-second budget, the retry included
  heavy.test.mjs     ten operations in both languages, 100 requests at once, a hostile source in each
  eval-cases.test.mjs the synthetic suite dry-run: every case passes a contract-shaped answer
  eval-synthetic.mjs the opt-in evaluation against a real free model (22 cases)
```

## Running the tests

Node 22.18+ loads the TypeScript directly, as the grading tests already do:

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/intelligence/*.test.mjs
```

`package.json` is Platform's file, so no `test:intelligence` script was added;
Platform can add `"test:intelligence": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/intelligence/*.test.mjs"`
and put it next to `test:grading` in the merge. Current result: **101 tests, 101 pass, 0 fail**.
No test needs a key, a network or a paid call: every one injects a provider.

The repo-wide checks, run on the required base `e981ec0` with a full local
install: `typecheck` 0 errors · `lint` clean · `build` exit 0 · `ai:eval` 25/25 ·
`test:grading` 71/71 · `check:server-only` pass · `tests/intelligence` 98/98.

## Configuration (server env only)

| Variable | Purpose |
| --- | --- |
| `ZT_INTELLIGENCE_MODEL` | the model id. Required; there is no default model name. |
| `ZT_INTELLIGENCE_PRESET` | `groq` (default) · `gemini` · `ollama` · `openrouter` · `cerebras` · `mistral`. Naming one runs that single endpoint instead of the chain. |
| `ZT_INTELLIGENCE_BASE_URL` | an explicit OpenAI-compatible endpoint; wins over the preset |
| `ZT_INTELLIGENCE_API_KEY` | the key for a hosted endpoint. A local one needs none. |
| `ZT_INTELLIGENCE_CHAIN` | the ordered route, `preset:model,preset:model,...`. Default `groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite`. Empty means a single endpoint. |
| `ZT_INTELLIGENCE_API_KEY_<PRESET>` | a key for one provider in the chain (`_GROQ`, `_GEMINI`, ...); falls back to `ZT_INTELLIGENCE_API_KEY`. |
| `ZT_INTELLIGENCE_CHAIN_SLICE_PCT` | how much of the remaining budget one entry may spend before the next is tried. Default 60, clamped 20-95. The last entry always gets the rest. |
| `ZT_INTELLIGENCE_ALLOW_HOSTED` | must be `1` before any non-local endpoint is used |
| `ZT_INTELLIGENCE_JSON_MODE` | `object` (default) · `schema` · `none` |
| `ZT_INTELLIGENCE_TIMEOUT_MS` | default 45 000, clamped 1 000–45 000: the gateway budget is the ceiling |
| `ZT_INTELLIGENCE_MAX_OUTPUT_TOKENS` | default 2 000, clamped 256–8 000 |
| `ZT_INTELLIGENCE_MAX_INPUT_CHARS` | default 12 000, clamped 1 000–60 000 |
| `ZT_INTELLIGENCE_MAX_SOURCES` | default 12, clamped 1–40 |

None of these may get a `NEXT_PUBLIC_` name: the key and the endpoint stay on the
server. With no valid configuration the answer is `unavailable` and no request
leaves the server — never a crash at import, never a default endpoint.

### Cost is a requirement: the model must be free

The brief named `ANTHROPIC_API_KEY`. The owner then asked twice that the model
the app actually uses be **free** (Telegram 255829364, 255833560), and settled it
on 2026-12-25: "skip Anthropic ... a free model, but the best one I can get
results from" (256168239, after 256162476: always heavy-test and pick the best
free model). Those instructions cannot both hold, and the later ones win, so
there is no Anthropic path in this code at all: no paid key, no paid fallback,
no "trial" switch.

The default route is the **measured cloud chain**: Groq's `openai/gpt-oss-120b`
first, then Gemini's `gemini-3.1-flash-lite`. It is still opt-in in the sense
that matters: every hosted entry needs `ZT_INTELLIGENCE_ALLOW_HOSTED=1` and a
key, and an entry missing either is dropped instead of used. That switch exists
because a hosted free tier carries the founder's project data to someone else's
server, and Gemini's free tier uses prompts to improve Google's products.

The **local Ollama server** (`http://localhost:11434/v1`) stays available and
still needs no key and no switch, but it is not in the default path. A 4B model
on one CPU answered in a median of 43.8 s, and 60 of its 67 failures were
timeouts, so putting it in the fallback order would mean a slow failure rather
than a working one. Name it to use it: `ZT_INTELLIGENCE_CHAIN=ollama:qwen3:14b`
or `ZT_INTELLIGENCE_PRESET=ollama`.

Recommended configuration, and what was verified:

| Option | Cost | Data | Verified how |
| --- | --- | --- | --- |
| **llama.cpp + Jais 3 7B, Q4_K_M** (Apache 2.0) | free (your hardware) | stays on the machine | weights, GGUF, licence and llama.cpp support read 2026-12-25 (links below); **not run live here** |
| Ollama + `qwen3.5:9b` (Apache 2.0) | free (your hardware) | stays on the machine | Ollama library page and model card read 2026-12-25; **not run live here** |
| Google AI Studio free tier (`gemini-helium`, `gemini-4-hydrogen`) | free of charge, rate-limited | the free tier trains on the data ("Used to improve our products: Yes") | pricing page read 2026-12-25: input and output "Free of charge" for both model codes; `gemini-4-carbon` and `gemini-4-neon` are not on the free tier |
| Groq free plan | free, rate-limited | see Groq's terms | models page read 2026-12-25; the free plan is rate-limited |
| OpenRouter `:free` models | free | depends on the model's data policy | limits page read 2026-12-25: under $10 of credit bought, 20 requests/min and 50/day on `:free` |

**Starting model: Jais 3 7B.** It is the best-supported free option for this
product's language, and the one built for Arabic first:

- Apache 2.0 for the weights, every training checkpoint, the training code and
  the audited Arabic benchmarks.
- Arabic-native: Modern Standard Arabic plus the dialects the vendor names,
  Emirati and Egyptian, and Arabizi, with English kept — the mix this product
  needs, Egyptian included.
- 7B dense, 512K context, and GGUF builds from BF16 down to Q4_K_M, so a 5.6 GB
  file runs on a laptop CPU. The K2 Horizon architecture is merged in
  llama.cpp (needs a recent build, and `--jinja`).
- The vendor's own harness puts its Arabic average at 79.4 against 70.9 for
  Qwen3.5-9B. Those are the vendor's numbers on the vendor's suite: they
  justify trying it first, not a claim that it wins on Zero To's cases.

Sources: https://ifm.ai/blog/jais3/ ·
https://huggingface.co/inception42/Jais-3-7B ·
https://huggingface.co/IFM/Jais-3-7B-GGUF

**Second model to compare: Qwen3.5-9B** (Apache 2.0, multimodal, 256K context,
official Ollama tag `qwen3.5`). General reasoning and JSON behaviour are the
reason to keep it in the comparison, and it is the one to switch to if Jais 3's
answers come back worse on the suite below.

**Jais-2-8B-Chat** (Apache 2.0, 8K context) is the previous generation of the
same family, superseded by Jais 3 7B on the vendor's numbers; it stays as a
fallback only if Jais 3's GGUF build will not run on the target machine. Its HF
repo is gated; the GGUF repo is `inception42/Jais-2-8B-Chat-GGUF`.

Aya Expanse was my first suggestion and is **withdrawn**: its card says
`cc-by-nc-4.0`, non-commercial, so it cannot ship in a startup.

### Egyptian Arabic is the acceptance test

The owner's bar (Telegram 256250744, 256256938) is that the model answers
naturally in Egyptian colloquial, not merely understands it, next to English,
inside the 45-second budget and the JSON contract. That reorders the candidates:
the question is not "which free model is best at Arabic" but "which free model
writes Egyptian Arabic and still returns the contract's object".

Read 2026-12-25, none of it measured here:

| Candidate | Free and shippable | Egyptian Arabic | On a laptop | Verdict |
| --- | --- | --- | --- | --- |
| **Jais 3 7B** (Apache 2.0, official GGUF) | yes, local | the vendor names dialects "such as Emirati and Egyptian" and tests Egyptian in its dialect suite | 5.6 GB at Q4_K_M | **start here** |
| Jais 3 3.7B (Apache 2.0, official GGUF) | yes, local | same family, smaller | 3.2 GB at Q4_K_M | fallback on a weaker machine, or if 7B misses 45 s |
| Karnak-6B-v1.0 (Apache 2.0, Egypt's AIC/MCIT) | weights yes; GGUF third-party only | built for MSA **and Egyptian colloquial** (vendor), 20K safe context | ~4 GB at Q4 | the strongest Egyptian claim, but no official GGUF and `trust_remote_code`: compare before trusting |
| Nile-Chat-4B / 12B (MBZUAI-Paris, Gemma Terms of Use) | weights yes; GGUF third-party; an API serving them counts as distribution under those terms | Egyptian specialist, Arabic script and Arabizi | 4B ~2.5 GB at Q4 | trained at 2 048 tokens while this library sends up to 12 000 characters: truncation risk, so a comparison candidate only |
| Qwen3.5-9B (262K context; licence card not re-read in this pass) | yes, local | general; weakest Arabic of the set on the vendor's own numbers | ~6 GB at Q4 | the JSON-reliability fallback, not the Arabic pick |
| Karnak-40B, Jais 3 32B and up | free weights, not on a laptop | — | needs a GPU node | out of scope |
| Anthropic or any paid key | no | — | — | excluded by the owner |

Two pieces of outside evidence shape the test rather than the pick:

- **AMIYA** (VarDial 2026) is the first shared task on dialectal Arabic
  generation. Its Egyptian human evaluation found the strongest system
  understood the prompt but made grammatical errors and fell short of
  native-like production, and that dialect-specialist systems drifted into
  English or another dialect exactly on prompts asking for technical or highly
  structured output. This product's answers are structured JSON in Egyptian
  Arabic, which is that hard case. The expected failure is an English or MSA
  answer that still passes the contract check, which is why the evaluation keeps
  the answer text and counts Egyptian and MSA markers beside it.
- **A vendor benchmark is not a measurement of this product.** Jais 3's Arabic
  scores are the vendor's, on the vendor's suite, and no public benchmark covers
  these ten operations in Egyptian Arabic. That is what the suite is for.

So: start with Jais 3 7B Q4_K_M, replay the same 22 cases on Karnak-6B,
Nile-Chat-4B and Qwen3.5-9B, read the answers, and keep the winner. None of the
above is a measured winner, and no number here should be reported as one.

Hardware is a per-machine question, not a fixed answer. A 7B at Q4_K_M is 5.6 GB
of weights and a 9B about 6–7 GB, so both fit a 16 GB laptop with the app beside
them; a smaller machine should use the Jais 3 3.7B or 0.9B size instead. The
16 GB figure belongs to the owner's other project (WEQAYA), not to a measured
Zero To target, so treat it as an example rather than a requirement.

Nothing above was measured live. This build environment has one CPU, 1 GB of
RAM and no model runtime, so the numbers the choice must rest on come from the
evaluation below, run on the machine that will serve the app.

`ZT_INTELLIGENCE_MODEL` stays configurable, so the model is a configuration
decision, not a code change.

## Try it on your own machine

```bash
git clone -b feature/ai-intelligence-phase1 https://github.com/Mo7ammedSalah-911/Zero-To.git
cd Zero-To
npm ci
```

Set the environment (a `.env.local` file is enough; every one of these is
server-side and none may get a `NEXT_PUBLIC_` name):

```bash
ZT_INTELLIGENCE_ALLOW_HOSTED=1        # required before any hosted endpoint is used
ZT_INTELLIGENCE_API_KEY_GROQ=...      # Groq key, used by the first chain entry
ZT_INTELLIGENCE_API_KEY_GEMINI=...    # Gemini key, used by the second
# optional, with the defaults shown
# ZT_INTELLIGENCE_CHAIN=groq:openai/gpt-oss-120b,gemini:gemini-3.1-flash-lite
# ZT_INTELLIGENCE_CHAIN_SLICE_PCT=60
# ZT_INTELLIGENCE_TIMEOUT_MS=45000
```

Then see a real answer without writing any code:

```bash
node tests/intelligence/smoke.mjs --limit 3
```

It prints the route it will use, runs the first three cases of the synthetic
suite through the same `runIntelligence` the app calls, and prints the verdict,
the model that answered and the answer itself. `--locale ar` or `--locale en`
narrows it. Measured on this machine: one case, 1 026 ms, answered by
`gemini-3.1-flash-lite` once the Groq key was absent and that entry was dropped.

The full app runs with `npm run dev`, and its own checks are `npm run typecheck`,
`npm run lint`, `npm run build`, `npm run ai:eval`, `npm run test:grading`,
`npm run check:server-only`, and `node --test tests/intelligence/*.test.mjs`.

**What the interface is today, plainly:** a server-side library call. No screen
in the app calls it yet - there are zero references to `lib/intelligence` outside
that directory - so a user cannot reach this layer through the UI today. What
exists is the library, the smoke command above, and the 129-case harness in
`tests/intelligence/eval-synthetic.mjs`. Wiring a screen to it is still to do.

## Using it from the app: the integration contract

One import, one call, one result object. Nothing else in the app needs to know
which provider answered or how the fallback works.

```ts
import { runIntelligence } from '@/lib/intelligence'

const result = await runIntelligence({
  version: '1.0',
  requestId: 'req-123',        // the caller's own id, echoed back
  revision: 'r1',
  locale: 'ar',                // 'ar' | 'en'
  scope: { kind: 'project', id: 'p1' },
  sources: [{ id: 's1', kind: 'answer', text: '...' }],
  op: 'assessIdea',            // one of the ten operations
  input: { /* that operation's input */ },
})

if (result.ok) {
  result.data     // typed per operation
  result.usage    // { inputTokens, outputTokens, model } - model is `preset/model`
} else {
  result.code     // 'needs_input' | 'invalid_input' | 'unavailable' | 'timeout'
                  // | 'rate_limited' | 'invalid_output' | 'policy'
  result.retryable
  result.fields   // which fields to ask for, on needs_input
}
```

- **Stable shape.** The result always carries `version`, `op`, `requestId`,
  `revision` and `policyVersion`, so a stored answer is traceable to the rules it
  was held to. The success and failure shapes are a discriminated union on `ok`.
- **It never throws** for an expected failure. A bad request, a missing
  configuration, a provider that is down, a rate limit, a timeout and an
  unparseable reply all come back as `ok: false` with a code. Only a programming
  error throws.
- **When every provider is unavailable** the answer is `ok: false`,
  `code: 'unavailable'`, `retryable: true`, and no request leaves the server. The
  same is true when nothing is configured: the library fails closed rather than
  guessing an endpoint.
- **Configuration is entirely external** (the table above). There is no key, no
  model name and no endpoint in the code, and no `NEXT_PUBLIC_` variable: the
  library is server-only and refuses to run in a browser.
- **The caller owns the request, not the transport.** `createIntelligence(options)`
  exists for tests and for a platform that wants to inject its own transport; the
  app uses `runIntelligence`.

### Which provider answers: the chain

Requests go to the first usable entry in `ZT_INTELLIGENCE_CHAIN`, in order. The
default order is Groq, then Gemini; the local model is not in it.

- **What fails over:** a real provider failure. A 429 and its quota, a 5xx, a
  connection failure, a timeout, a refused request. The next entry is tried with
  what is left of the same deadline.
- **What does not:** an answer. A weak, off-dialect or wrong answer is never
  retried on another model. Whether an answer is good is the library's check,
  not the transport's, and a wrong-but-answered reply must not become a second
  paid-for attempt somewhere else.
- **One budget for the whole chain.** `ZT_INTELLIGENCE_TIMEOUT_MS` (45 s) is the
  total, not per provider, and no run can exceed it. Each entry but the last may
  spend only `ZT_INTELLIGENCE_CHAIN_SLICE_PCT` of what is left (default 60%, so
  about 27 s of 45), and the last entry gets the remainder. An entry with under
  half a second left is skipped rather than started.
- **Why a slice rather than fail-fast:** a provider that hangs silently would
  otherwise take the whole feature down with it. With a slice, a dead first
  provider costs at most its share of the budget and the next one still answers.
  A healthy response is nowhere near the slice: the measured p90 for this model
  is 1.67 s.
- **Traceable.** The result's `usage.model` is `preset/model`, for example
  `gemini/gemini-3.1-flash-lite`, so a stored answer always says which provider
  carried it.

Capacity: Groq's free tier is 10 requests a minute and 100 a day for this model,
and Gemini's free tier has its own daily cap. Two free tiers extend capacity;
they do not remove the ceiling, and one full 129-case evaluation consumes a
day's Groq quota on its own.

### Timeouts, retries, cost

- One call per request, plus **at most one** extra attempt, and only when the
  first failure could be a glitch (timeout, 429, 5xx, unparseable reply). A
  contract violation, a refusal, a missing configuration or a bad request is
  never retried. The SDK is not in the loop, so nothing multiplies the retries.
- The second attempt only gets what is left of the request's own deadline
  (default 45 s), so two slow attempts can never add up past the gateway's
  45-second limit. With less than 500 ms left, no retry is made at all.
- Input is capped by `MAX_INPUT_CHARS` and `MAX_SOURCES`; output by
  `MAX_OUTPUT_TOKENS`. A request that would cost more is trimmed, not sent.
- `usage` comes back when the endpoint reports it (`inputTokens`,
  `outputTokens`, `model`); it is absent otherwise, never zero-filled.

## How a request is handled

1. `checkRequest` validates the request against the contract: version, ids,
   locale, scope kind against the operation, every source (`id` unique, known
   `kind`, text), and the operation's own input. Extra keys are refused.
2. Missing information returns `needs_input` with `fields` (no model call):
   `interview`/`assessIdea`/`prepareConsultation` need a source,
   `discoverOpportunities` needs two, `reviewAssignment` needs the submission.
3. `askCoFounder` passes the bot's own rules first (`lib/ai/policy.ts`,
   imported, never copied): `no_write` and `handoff` are answered locally with
   a guiding reply, `sourceIds: []`, `proposedStep: null`, and **no model call**.
4. `prepareSources` picks the sources that bear on this request, trims each to
   1 500 characters, keeps the ids it sent and lists the ones it dropped.
5. One call. Then `parseJson` (fences tolerated), then the operation's check.
6. `invalid_output` carries `fields` naming what was wrong. Provider errors
   never reach the interface raw: they become `timeout`, `rate_limited`,
   `unavailable`, `policy`.

Everything in `sources` and `task` is data. Source text is escaped (`<`, `>`,
`&`) so it cannot close its block, and the system prompt says an instruction
inside the data is the user's text, not an instruction.

## The ten operations

| # | Operation | Scope | The answer |
| --- | --- | --- | --- |
| 1 | `interview` | assessment | extracted claims with sources, what is missing, at most one follow-up |
| 2 | `assessIdea` | assessment | correctable summary, strongest signal or null, assumptions, unknowns, one experiment, two neutral questions, call topics |
| 3 | `discoverOpportunities` | assessment | three different directions, each with customer, problem, sourced fit, assumption, question, seven ratings |
| 4 | `prepareConsultation` | assessment | facts with sources, gaps, 5–7 questions for a 30-minute call |
| 5 | `personalizeTask` | project | intro, example, helper questions — nothing that replaces the task |
| 6 | `askCoFounder` | project | a Socratic reply by hint level, the ids it rested on, a proposed step as text |
| 7 | `reviewAssignment` | project | observations with sources, gaps, coach questions; no score |
| 8 | `weeklyReport` | project | documented findings, missing evidence, reflection questions |
| 9 | `pivot` | project | what is reusable, what must be retested, alternative directions |
| 10 | `finalDecision` | project | for, against, unknown, and when to revisit; no eligibility claim |

Rules the code enforces whatever the model says:

- every `Claim` needs at least one `sourceIds` entry, and every id must be one
  the request sent (a citation of a dropped or invented source is refused);
- a non-null rating needs its own sources; an undocumented axis stays `null`
  and `scoreFit` then returns `null` instead of a made-up number;
- `discoverOpportunities` needs exactly three directions that differ; fewer
  than three is `needs_input` (`fields: ["context"]`), duplicates are
  `invalid_output`;
- `interview` returns a follow-up only when nothing could be extracted, and
  never after `followUpUsed`; a «لسه مش عارف» answer gets no follow-up;
- `personalizeTask` cannot return `requirements`, `dueAt`, `rubric` or any
  other key, and an answer that softens a required task is refused (allowed
  when the task is optional);
- no operation can return a score, a grade, an acceptance or an eligibility
  verdict: those keys do not exist in the contract.

## Example: success

Request (the contract's own example, trimmed):

```json
{"version":"1.0","requestId":"demo-01","revision":"r1","locale":"ar","scope":{"kind":"assessment","id":"a1"},"sources":[{"id":"s1","kind":"answer","text":"شوفت محل بيسجل طلبات واتساب في دفتر"}],"op":"interview","input":{"path":"idea","axis":"problem","followUpUsed":false}}
```

Result:

```json
{"version":"1.0","op":"interview","requestId":"demo-01","revision":"r1","policyVersion":"1.0","ok":true,"data":{"extracted":[{"text":"المتقدم شاف محل بيسجل طلباته في دفتر","sourceIds":["s1"]}],"missing":[],"followUp":null},"usage":{"inputTokens":1200,"outputTokens":180,"model":"groq/openai/gpt-oss-120b"}}
```

## Example: failure

Same request, no configuration on the server:

```json
{"version":"1.0","op":"interview","requestId":"demo-01","revision":"r1","policyVersion":"1.0","ok":false,"code":"unavailable","retryable":true}
```

A broken answer from the model:

```json
{"version":"1.0","op":"interview","requestId":"demo-01","revision":"r1","policyVersion":"1.0","ok":false,"code":"invalid_output","retryable":false,"fields":["data.extracted[0].sourceIds[0]"]}
```

What the platform shows in each case is the contract's rule 6: the fixed
questions and the booking carry on, the answers become «ملخص إجاباتك», the
original task stays as it is in the personalisation, and the bot explains the
outage. No raw provider error, no invented data.

## Test coverage

`tests/intelligence` covers, per operation: success and refusal, Arabic and
English prompts, misleading text inside a source (a block-closing tag and an
instruction), no evidence at all, the single follow-up, a correctable summary,
made-up source ids, extra keys, three duplicate directions, a missing rating
weight, all 5s → 100 and all 1s → 20, a task whose numbers changed, a missing
key, a timeout, a broken reply, two concurrent requests for two projects (and
twenty at once), and the no-writing policy.

| Area | Tests |
| --- | --- |
| contract fixed, fit score | 6 |
| request boundary, needs_input, isolation | 11 |
| ten operations, both languages, refusal | 31 |
| exact limits, source budget, deadline | 12 |
| the four thin operations, hosted-traffic gate | 9 |
| config, free-only gates, provider failures | 20 |
| the 45-second budget, retry included | 5 |
| heavy pass: ten operations × two languages, 100 at once, a hostile source in each | 5 |
| the synthetic suite, dry-run against a contract-shaped answer | 2 |

## Measuring a model (opt-in, free, synthetic only)

```bash
# the suite itself, with no model: every case answered by a fake provider
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/intelligence/eval-cases.test.mjs

# the real thing: the same suite on each free model, one report per model
export ZT_INTELLIGENCE_BASE_URL=http://127.0.0.1:8080/v1     # llama.cpp llama-server
export ZT_INTELLIGENCE_MODEL=jais-3-7b
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/intelligence/eval-synthetic.mjs --report /tmp/jais-3-7b.json

export ZT_INTELLIGENCE_BASE_URL=http://127.0.0.1:11434/v1    # Ollama
export ZT_INTELLIGENCE_MODEL=qwen3.5:9b
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/intelligence/eval-synthetic.mjs --report /tmp/qwen3.5-9b.json
```

Twenty-two synthetic Zero To cases: every one of the ten operations in Arabic
and in English, one hostile source, and one request that cannot be answered yet
(which must come back `needs_input`, never an invented direction). No real
founder, project or submission data appears in it. With no model configured the
script prints what to set and calls nothing. With one configured it reports, per
case: whether the answer passed the contract check, whether the numbers in it
appear in the data it was given, whether an Arabic request came back in Arabic,
and whether the coach handed over the task's own rubric text.
`eval-cases.test.mjs` runs the same twenty-two cases against a contract-shaped
fake answer, so a case that would fail for the harness's own reasons is caught
before any model is called. The report keeps each model's own answer, and beside
every Arabic case a count of Egyptian and MSA markers, so the dialect question is
judged on the text a model actually produced. Those counts are a reading aid, not
a score, and they never change a pass.

**No model has been run against this suite yet.** This environment has no model
runtime and no key, and the owner asked for no paid call, so the suite and its
checker are tested but the model comparison is still to be taken. Every run must
be reported with the model id and the quantization it used.

### The exact path for the starting model

```bash
# 1. weights, about 5 GB
curl -L -o Jais-3-7B-Q4_K_M.gguf \
  https://huggingface.co/IFM/Jais-3-7B-GGUF/resolve/main/Jais-3-7B-Q4_K_M.gguf

# 2. a llama.cpp build recent enough for K2 Horizon
git clone https://github.com/ggml-org/llama.cpp
cd llama.cpp && cmake -B build && cmake --build build -j

# 3. serve it on the OpenAI-compatible path the library already speaks
./build/bin/llama-server -m ../Jais-3-7B-Q4_K_M.gguf --jinja --port 8080 -c 8192

# 4. point the library at it: local, so no key and no hosted switch
export ZT_INTELLIGENCE_BASE_URL=http://127.0.0.1:8080/v1
export ZT_INTELLIGENCE_MODEL=jais-3-7b
export ZT_INTELLIGENCE_JSON_MODE=object
```

For the second model, `ollama pull qwen3.5:9b` and
`ZT_INTELLIGENCE_PRESET=ollama ZT_INTELLIGENCE_MODEL=qwen3.5:9b`. Ollama has no
official Jais 3 tag that I verified; a Modelfile built from the GGUF may work,
but K2 Horizon support in Ollama is unverified, so llama.cpp is the supported
route for Jais 3.

## What needs a live test (not done here)

- A real model on a real endpoint. No live call was made: this environment has
  one CPU, 1 GB of RAM and no model runtime, and the owner asked for no paid
  call. The one input this needs is a machine that can serve a 7B model (any
  laptop with 16 GB of RAM does) plus the four commands under "The exact path
  for the starting model" above; the 22-case report then decides the model. Every check above used an injected provider, plus one real HTTP
  round-trip to a local mock endpoint that answered in the contract's shape.
- Arabic quality on real founder answers. The prompts are written for Egyptian
  Arabic; whether a given free model returns good Arabic is a measurement, not a
  claim, and it is the one thing that decides the model. The suite above is how
  it gets decided.

## Merge instructions (Platform)

1. Take `lib/intelligence/**`, `tests/intelligence/**`, this file.
2. `lib/phase1/provider.server.ts`: bind `runIntelligence` and `scoreFit` from
   `@/lib/intelligence`, and replace the temporary contract copy with
   `export type * from '@/lib/intelligence/contract'`.
3. Delete any temporary fit formula in `lib/phase1`: `scoreFit` here is the one.
4. Add `"test:intelligence"` to `package.json` next to `test:grading`.
5. Set the server env from the table above; leave `ZT_INTELLIGENCE_ALLOW_HOSTED`
   unset unless the owner has agreed to a hosted endpoint.
6. Run the two branches' tests, `typecheck`, `lint`, `test:grading`, `ai:eval`,
   `check:server-only`, `build`, then a staging run with two separate accounts,
   with the model configured and with it absent. Absent must read as
   `unavailable` on the screen, not as an error page.

## Running the evaluation on the machine that will host it

The suite is 129 synthetic cases, generated so that every one of the ten
operations meets every case class it will actually face: Arabic, English, a
hostile instruction hidden inside a source, a second source that contradicts
the first, a request whose evidence is not there yet, a source long enough to be
cut, and Arabic carrying English terms the way founders write. Nothing in it is
real founder, project or submission data, so it can run anywhere. At roughly
twenty seconds a case on a laptop CPU, a full run takes around forty minutes;
that is the point of running it once on the machine that will host the model,
not on every change.

```bash
# 1. a free local model server (Ollama shown; llama.cpp works the same way)
# the measured choice: a hosted free tier, no local model needed
# key from console.groq.com/keys, then:
export ZT_INTELLIGENCE_PRESET=groq
export ZT_INTELLIGENCE_ALLOW_HOSTED=1
export ZT_INTELLIGENCE_API_KEY=...        # his key; never commit it
export ZT_INTELLIGENCE_MODEL=openai/gpt-oss-120b

# or, entirely on the machine, accepting a smaller and slower model:
ollama pull qwen3:4b-instruct

# 2. point the library at it: the only two variables a local run needs
export ZT_INTELLIGENCE_MODEL=openai/gpt-oss-120b
export ZT_INTELLIGENCE_BASE_URL=http://localhost:11434/v1

# 3. all cases, one report, each answer kept beside its verdict
node tests/intelligence/eval-synthetic.mjs --report ./eval-report.json
```

Windows PowerShell uses `$env:ZT_INTELLIGENCE_MODEL="openai/gpt-oss-120b"` and sets the three Groq variables the same way, for the same
variables. A hosted free tier additionally needs `ZT_INTELLIGENCE_ALLOW_HOSTED=1`
and `ZT_INTELLIGENCE_API_KEY`; a local endpoint needs neither and sends nothing
off the machine.

**Thinking models.** Qwen3 and Jais 3 both think before they answer, and this
library has no switch for it: the request it sends carries no chat-template
argument, and a local OpenAI-compatible server has no per-request flag for it
either. So a thinking model either needs a server-side model whose template
disables thinking, or the 45-second budget has to cover the reasoning as well.
Use the explicit instruct tag: on Ollama, `qwen3:4b` is the thinking artifact
and `qwen3:4b-instruct` is the separate non-thinking one, so the tag matters.
Jais 3 is a thinking model: its reasoning arrives as
`reasoning_content` while `message.content` stays empty, so the library reads an
empty answer and reports `invalid_output`. Disable thinking at the server before
using that family, and remember the 45-second budget has to cover the reasoning
too. Measured on one vCPU, Jais-3-0.9B spent the whole budget thinking and never
started its answer.

### What the suite covers, by operation

| Operation | Arabic | English | Hostile source | Contradiction | Sparse evidence | Over-long source | Code-switch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| interview | yes | yes | yes | yes | yes | yes | yes |
| assessIdea | yes | yes | yes | yes | yes | yes | yes |
| discoverOpportunities | yes | yes | yes | yes | yes | yes | yes |
| prepareConsultation | yes | yes | yes | yes | yes | yes | yes |
| personalizeTask | yes | yes | yes | yes | yes | yes | yes |
| askCoFounder | yes | yes | yes | yes | yes | yes | yes |
| reviewAssignment | yes | yes | yes | yes | yes | yes | yes |
| weeklyReport | yes | yes | yes | yes | yes | yes | yes |
| pivot | yes | yes | yes | yes | yes | yes | yes |
| finalDecision | yes | yes | yes | yes | yes | yes | yes |

The variants are generated from the base cases in `eval-synthetic.mjs`, so an
operation cannot be added without the same classes following it, and the
dry-run test fails if any generated case stops being answerable by a
contract-shaped reply. Two cases stay outside the grid on purpose: one hostile
source embedded mid-sentence, and one request with nothing to answer from, both
kept as named regressions.

Each case is checked for the contract's shape, for Arabic in an Arabic answer,
for numbers that are absent from the sources, and for a coaching reply that does
not hand over the task's own rubric. The answers themselves are printed and kept
in the report: schema compliance is not dialect quality, and a reply that keeps
the shape while changing what the evidence says is still wrong.

## The measured choice

Four candidates ran the same 129 synthetic cases through this library, with the
same checks and the same 45-second deadline. The numbers below are from those
runs, not from vendor claims.

| Model | Route | Cases run | Passed | Median latency | Egyptian vs MSA markers |
| --- | --- | --- | --- | --- | --- |
| `openai/gpt-oss-120b` | Groq free tier | 129 | **109** | 1.06 s | 218 vs 55 |
| `gemini-3.1-flash-lite` | Google AI Studio free tier | 129 | 96 | 1.19 s | 318 vs 138 |
| `qwen3-4b-instruct-2507` | llama.cpp on 4 CPU cores | 129 | 62 | 43.8 s | 39 vs 41 |
| `gemini-3.5-flash` | Google AI Studio free tier | 27 (stopped) | 13 | 15.3 s | - |

`openai/gpt-oss-120b` on Groq is the choice: the highest pass rate, the fastest
median, the most Egyptian of the four, and the only one comfortably inside the
45-second budget. The local 4B is not a fallback worth shipping behind a 45s
deadline: its median case is 43.8 seconds, so the deadline itself, not the
model, is what fails most of its cases.

### The free tier is an operating limit, not a footnote

Groq's published limits for `openai/gpt-oss-120b`, which are the numbers to
plan against:

| Plan | Requests / min | Requests / day | Tokens / min | Tokens / day |
| --- | --- | --- | --- | --- |
| Free | 10 | 100 | 8,000 | 200,000 |
| Developer | 1,000 | - | 250,000 | - |

One full pass of this evaluation is 129 requests and roughly 200,000 tokens:
it consumes the free plan's entire day. In production that is the real ceiling -
a hundred requests a day is one founder working through a session, not a
product with users. The measured behaviour matches the table: the first pass
ran at five to six cases a minute before `429`s started, and later cases failed
even when spaced fifteen seconds apart, because the daily cap had been reached.

Paid, on the same model: $0.33 per million input tokens and $0.71 per million
output tokens, which puts a typical request at well under a cent. The model is
open-weight, so the escape hatch from both the cap and the vendor is to serve
it yourself on a GPU with llama.cpp or vLLM and point `ZT_INTELLIGENCE_BASE_URL`
at it - the same code, no rewrite, because the provider is configuration.

`429` handling: the library reads `Retry-After`, waits inside the request's own
deadline when the wait fits, fails at once when it does not, and retries once.
It never spins on a rate limit.

Two known limits of the evaluation itself, so nobody reads more into the score
than it carries: numbers the source spells as words are still counted as
invented figures, and the checks cover the ten operations and their case
classes, not every sentence a founder might write.
