// The request boundary: what is refused before a call, what asks for input,
// and that two requests never see each other. Run: node --test tests/intelligence/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run, request, source, claim, task } from './helpers.mjs'

const interviewOutput = { extracted: [claim('شاف محل بيسجل طلباته في دفتر')], missing: [], followUp: null }
const interviewInput = { path: 'idea', axis: 'problem', followUpUsed: false }

test('a valid request answers with its own tracking fields', async () => {
  const { runIntelligence } = run(interviewOutput)
  const result = await runIntelligence(request('interview', interviewInput))
  assert.equal(result.ok, true)
  assert.equal(result.version, '1.0')
  assert.equal(result.op, 'interview')
  assert.equal(result.requestId, 'req-interview')
  assert.equal(result.revision, 'r1')
  assert.equal(typeof result.policyVersion, 'string')
  assert.deepEqual(result.usage, { inputTokens: 12, outputTokens: 34, model: 'test-model' })
})

test('an unknown operation is invalid_input, not a guess', async () => {
  const { runIntelligence, calls } = run(interviewOutput)
  const result = await runIntelligence({ ...request('interview', interviewInput), op: 'inventSomething' })
  assert.equal(result.ok, false)
  assert.equal(result.code, 'invalid_input')
  assert.ok(result.fields.includes('op'))
  assert.equal(calls.length, 0)
})

test('the scope kind must match the operation', async () => {
  const { runIntelligence } = run(interviewOutput)
  const result = await runIntelligence({ ...request('interview', interviewInput), scope: { kind: 'project', id: 'p1' } })
  assert.equal(result.ok, false)
  assert.ok(result.fields.includes('scope.kind'))
})

test('extra fields on the request and on the input are refused', async () => {
  const { runIntelligence } = run(interviewOutput)
  const withExtra = await runIntelligence({ ...request('interview', interviewInput), injected: 'x' })
  assert.equal(withExtra.ok, false)
  assert.ok(withExtra.fields.includes('injected'))
  const extraInput = await runIntelligence(request('interview', { ...interviewInput, extra: 1 }))
  assert.equal(extraInput.ok, false)
  assert.ok(extraInput.fields.includes('input.extra'))
})

test('a malformed request echoes its tracking fields and invents nothing', async () => {
  const { runIntelligence } = run(interviewOutput)
  const result = await runIntelligence({ ...request('interview', interviewInput), requestId: '', locale: 'fr' })
  assert.equal(result.ok, false)
  assert.equal(result.code, 'invalid_input')
  assert.equal(result.requestId, '')
  assert.ok(result.fields.includes('locale'))
})

test('duplicate source ids and unknown source kinds are refused', async () => {
  const { runIntelligence } = run(interviewOutput)
  const duplicated = await runIntelligence(request('interview', interviewInput, [source('s1', 'أ'), source('s1', 'ب')]))
  assert.equal(duplicated.ok, false)
  assert.ok(duplicated.fields.includes('sources[1].id'))
  const badKind = await runIntelligence(request('interview', interviewInput, [source('s1', 'أ', 'rumour')]))
  assert.equal(badKind.ok, false)
  assert.ok(badKind.fields.includes('sources[0].kind'))
})

test('a task with a wrong shape is refused before any call', async () => {
  const { runIntelligence, calls } = run({ reply: 'x', sourceIds: [], proposedStep: null })
  const result = await runIntelligence(request('askCoFounder', { task: { ...task(), requirements: 'not-a-list' }, question: 'إيه رأيك؟', hintLevel: 2 }))
  assert.equal(result.ok, false)
  assert.equal(result.code, 'invalid_input')
  assert.ok(result.fields.includes('input.task.requirements'))
  assert.equal(calls.length, 0)
})

test('missing information asks for input instead of guessing', async () => {
  const { runIntelligence, calls } = run(interviewOutput)
  const noSources = await runIntelligence(request('interview', interviewInput, []))
  assert.equal(noSources.code, 'needs_input')
  assert.deepEqual(noSources.fields, ['sources'])
  const oneSource = await runIntelligence(request('discoverOpportunities', { path: 'discovery' }, [source('s1', 'خبرة مشتريات')]))
  assert.equal(oneSource.code, 'needs_input')
  assert.deepEqual(oneSource.fields, ['experience', 'access'])
  const noSubmission = await runIntelligence(request('reviewAssignment', { task: task(), submissionVersion: 'v1' }, []))
  assert.equal(noSubmission.code, 'needs_input')
  assert.deepEqual(noSubmission.fields, ['submission'])
  assert.equal(calls.length, 0)
})

test('two requests for two projects at the same time never mix', async () => {
  const { runIntelligence, calls } = run((call) =>
    call.user.includes('مشروع أ') ? { extracted: [claim('أ', ['a1'])], missing: [], followUp: null } : { extracted: [claim('ب', ['b1'])], missing: [], followUp: null },
  )
  const a = request('interview', interviewInput, [source('a1', 'مشروع أ بيسجل الطلبات')], { requestId: 'A', revision: 'ra', scope: { kind: 'assessment', id: 'project-a' } })
  const b = request('interview', interviewInput, [source('b1', 'مشروع ب بيسجل الطلبات')], { requestId: 'B', revision: 'rb', scope: { kind: 'assessment', id: 'project-b' } })
  const [ra, rb] = await Promise.all([runIntelligence(a), runIntelligence(b)])
  assert.equal(ra.requestId, 'A')
  assert.equal(rb.requestId, 'B')
  assert.equal(ra.revision, 'ra')
  assert.equal(rb.revision, 'rb')
  assert.equal(calls.length, 2)
  const forA = calls.find((call) => call.user.includes('مشروع أ'))
  const forB = calls.find((call) => call.user.includes('مشروع ب'))
  assert.ok(forA && forB)
  assert.ok(!forA.user.includes('مشروع ب'))
  assert.ok(!forB.user.includes('مشروع أ'))
  assert.equal(ra.data.extracted[0].text, 'أ')
  assert.equal(rb.data.extracted[0].text, 'ب')
})

test('twenty requests at once each keep their own answer', async () => {
  const { runIntelligence } = run((call) => {
    const scope = call.user.match(/<scope>\n(.*)\n<\/scope>/)[1]
    const index = scope.split('-')[1]
    return { extracted: [claim(`جواب ${scope}`, [`s${index}`])], missing: [], followUp: null }
  })
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, index) =>
      runIntelligence(
        request('interview', interviewInput, [source(`s${index}`, `مشروع رقم ${index}`)], {
          requestId: `req-${index}`,
          scope: { kind: 'assessment', id: `p-${index}` },
        }),
      ),
    ),
  )
  results.forEach((result, index) => {
    assert.equal(result.requestId, `req-${index}`)
    assert.equal(result.data.extracted[0].text, `جواب assessment:p-${index}`)
  })
})

test('a citation of a source the model was not sent is refused', async () => {
  const { runIntelligence } = run({ extracted: [claim('ادعاء', ['s9'])], missing: [], followUp: null })
  const result = await runIntelligence(request('interview', interviewInput))
  assert.equal(result.ok, false)
  assert.equal(result.code, 'invalid_output')
  assert.ok(result.fields.some((field) => field.includes('data.extracted[0].sourceIds')))
})
