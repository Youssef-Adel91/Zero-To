# Phase 1 · AI Intelligence (`lib/intelligence`)

The server-side intelligence layer for Zero To: ten operations, one model call
each, a local check of every answer, and a deterministic fit score. It owns
`lib/intelligence/**`, `tests/intelligence/**` and this file. It touches no
other file: no UI, no route, no migration, no auth, no database client, no
`package.json`, no env file.

Branch: `feature/ai-intelligence`, from `main` at `4d7d099`. The shared contract
came from `1a4ed69`, which is an ancestor of that commit; the branch is built
from the current `HEAD` as the contract asks, not from the older commit.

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
```

## Running the tests

Node 22.18+ loads the TypeScript directly, as the grading tests already do:

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/intelligence/*.test.mjs
```

`package.json` is Platform's file, so no `test:intelligence` script was added;
Platform can add `"test:intelligence": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/intelligence/*.test.mjs"`
and put it next to `test:grading` in the merge. Current result: **66 tests, 66 pass, 0 fail**.
No test needs a key, a network or a paid call: every one injects a provider.

## Configuration (server env only)

| Variable | Purpose |
| --- | --- |
| `ZT_INTELLIGENCE_MODEL` | the model id. Required; there is no default model name. |
| `ZT_INTELLIGENCE_PRESET` | `ollama` (default) · `groq` · `gemini` · `openrouter` · `cerebras` · `mistral` |
| `ZT_INTELLIGENCE_BASE_URL` | an explicit OpenAI-compatible endpoint; wins over the preset |
| `ZT_INTELLIGENCE_API_KEY` | the key for a hosted endpoint. A local one needs none. |
| `ZT_INTELLIGENCE_ALLOW_HOSTED` | must be `1` before any non-local endpoint is used |
| `ZT_INTELLIGENCE_JSON_MODE` | `object` (default) · `schema` · `none` |
| `ZT_INTELLIGENCE_TIMEOUT_MS` | default 45 000, clamped 1 000–180 000 |
| `ZT_INTELLIGENCE_MAX_OUTPUT_TOKENS` | default 2 000, clamped 256–8 000 |
| `ZT_INTELLIGENCE_MAX_INPUT_CHARS` | default 12 000, clamped 1 000–60 000 |
| `ZT_INTELLIGENCE_MAX_SOURCES` | default 12, clamped 1–40 |

None of these may get a `NEXT_PUBLIC_` name: the key and the endpoint stay on the
server. With no valid configuration the answer is `unavailable` and no request
leaves the server — never a crash at import, never a default endpoint.

### Cost is a requirement: the model must be free

The brief named `ANTHROPIC_API_KEY`; the owner then asked twice (Telegram
255829364, 255833560) that the model the app actually uses be **free**. Those
instructions cannot both hold, and the later one wins, so there is no Anthropic
path in this code at all: no paid key, no paid fallback, no "trial" switch.

The only default endpoint is a **local Ollama server** (`http://localhost:11434/v1`):
zero cost, and no project data leaves the machine. A hosted endpoint is opt-in
and needs two things: `ZT_INTELLIGENCE_ALLOW_HOSTED=1` and a key. That switch
exists because a hosted free tier still carries the founder's project data to
someone else's server.

Recommended configuration, and what was verified:

| Option | Cost | Data | Verified how |
| --- | --- | --- | --- |
| Ollama + `jais-2-8b-chat` (Apache 2.0) or `qwen3:14b` (Apache 2.0) | free (your hardware) | stays on the server | **recommendation only, not run live here** (no Ollama in this environment) |
| Google AI Studio free tier (`gemini-4-hydrogen`, `gemini-helium`) | free of charge, rate-limited | free tier says "Used to improve our products: Yes" | pricing page read 2026-12-25: input/output "Free of charge", free-tier data used to improve products |
| Groq free plan | free, rate-limited | see Groq's terms | the rate-limits page states the Developer plan base limits and that upgrading raises them; the free plan is rate-limited |
| OpenRouter `:free` models | free | depends on the model's data policy | limits page read 2026-12-25: under $10 of credits bought, 20 requests/min and 50/day on `:free` variants |

Arabic–English alternative, and the strongest fit for his 16 GB machine:
**Jais-2-8B-Chat** (MBZUAI, Inception, Cerebras) — Apache 2.0, 8B parameters,
8K context, "trained from scratch on Arabic and English data ... captures Modern
Standard Arabic, regional dialects, and mixed Arabic–English code-switching".
That dialect-and-code-switching line is the closest published claim to Egyptian
Arabic + English mixing that this codebase needs, and Apache 2.0 is safe for a
startup. Source: https://huggingface.co/inceptionai/Jais-2-8B-Chat
It has no official Ollama tag that I verified; run it with llama.cpp or vLLM
from the HF weights, or use an Ollama tag only if a GGUF build exists.

**Recommendation** (nothing below was measured live, because a live call needs
either a local model or a key, and no paid test was run): start on local
**Ollama with `qwen3:14b`** for Egyptian Arabic + JSON, fall back to
`qwen3:14b` where a 14B fits, and `jais-2-8b-chat` where it does not.
Aya Expanse was my first suggestion and is **withdrawn**: its card says
`cc-by-nc-4.0`, non-commercial, so it cannot ship in a startup. If a hosted free tier is
wanted, Gemini's free tier is the strongest Arabic option, but its free tier
trains on the data, so it should not carry a founder's real project data
without the owner saying so.

`ZT_INTELLIGENCE_MODEL` stays configurable, so the model is a configuration
decision, not a code change.

### Timeouts, retries, cost

- One call per request, plus **at most one** extra attempt, and only when the
  first failure could be a glitch (timeout, 429, 5xx, unparseable reply). A
  contract violation, a refusal, a missing configuration or a bad request is
  never retried. The SDK is not in the loop, so nothing multiplies the retries.
- The second attempt only happens while the request's own deadline (default
  45 s) has not passed.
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
{"version":"1.0","op":"interview","requestId":"demo-01","revision":"r1","policyVersion":"1.0","ok":true,"data":{"extracted":[{"text":"المتقدم شاف محل بيسجل طلباته في دفتر","sourceIds":["s1"]}],"missing":[],"followUp":null},"usage":{"inputTokens":1200,"outputTokens":180,"model":"qwen3:14b"}}
```

## Example: failure

Same request, no configuration on the server:

```json
{"version":"1.0","op":"interview","requestId":"demo-01","revision":"r1","policyVersion":"1.0","ok":false,"code":"unavailable","retryable":false}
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
| ten operations, both languages, injection | 32 |
| config, free-only gates, provider failures | 17 |

## Measuring a model (opt-in, free, synthetic only)

```bash
node tests/intelligence/eval-synthetic.mjs
```

Eleven synthetic Zero To cases (five operation families, Arabic and English; no
real founder or project data). With no model configured it prints what to set
and calls nothing. With one configured it reports, per case: whether the answer
passed the contract check, whether the numbers in it appear in the data it was
given, whether an Arabic request came back in Arabic, and whether the coach
handed over the task's own rubric text. That is the only honest way to compare
two free models, and the run must be reported with the model id and
quantization it used.

## What needs a live test (not done here)

- A real model on a real endpoint. No live call was made: the environment has no
  Ollama and no key, and the owner asked for no paid test. Every check above
  used an injected provider.
- `npm run typecheck`, `npm run lint`, `npm run build` on a machine with a
  complete `npm install`. The sandbox's dependency install did not finish
  (network), so the repo-wide checks could not run here; the new files do load
  and run under Node's type stripping, and the tests pass.
- Arabic quality on real founder answers. The prompts are written for Egyptian
  Arabic; whether a given free model returns good Arabic is a measurement, not
  a claim, and it is the one thing that decides the model.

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
