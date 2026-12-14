// Mock data for the grading pipeline: a rubric built from the demo grading
// screen's rows, and the drafts saved in this process. No model is called
// here; the server action calls it only when a key is set.
import type { GradingContext, GradingRun } from '@/lib/grading/core'
import type {
  AdminMaterialView,
  AdminRubricsView,
  AiGradingDraft,
  GradeView,
  GradingRunsView,
  MaterialInput,
  RubricCriterionInput,
} from '@/lib/types'

const TRACK = { id: 'track-demo', name: 'مسار المنتج (تجريبي)' }

const rubrics: AdminRubricsView = { tracks: [{ id: TRACK.id, name: TRACK.name, weightTotal: 0, criteria: [] }] }
const material: AdminMaterialView = { material: [], references: [] }
const drafts = new Map<string, AiGradingDraft>()
const runs: GradingRunsView = { runs: [], totals: { runs: 0, costUsd: 0, failed: 0, draftsSent: 0, sentUnchanged: 0 } }

function ensureRubric(grade: GradeView) {
  const track = rubrics.tracks[0]
  if (track.criteria.length) return
  track.criteria = grade.rubric.map((row, i) => ({
    id: `crit-${i + 1}`,
    key: `criterion_${i + 1}`,
    position: i + 1,
    label: row.name,
    weight: 25,
    maxScore: row.maxScore ?? 10,
    requiredEvidence: row.hint,
    passAt: 6,
    rules: [],
    active: true,
    updatedAt: new Date().toISOString(),
  }))
  track.weightTotal = track.criteria.reduce((sum, c) => sum + c.weight, 0)
}

/** The demo grading screen with the track's weights and any saved draft. */
export function withDraft(grade: GradeView): GradeView {
  ensureRubric(grade)
  const criteria = rubrics.tracks[0].criteria
  return {
    ...grade,
    rubric: grade.rubric.map((row) => {
      const c = criteria.find((item) => item.label === row.name && item.active)
      return { ...row, maxScore: c?.maxScore ?? row.maxScore ?? 10, trackCriterionId: c?.id ?? null, weight: c?.weight ?? null }
    }),
    aiDraft: drafts.get(grade.submissionId) ?? null,
  }
}

export function gradingContext(grade: GradeView): GradingContext {
  const view = withDraft(grade)
  return {
    submission: { id: view.submissionId, version: view.version, summary: view.body[0] ?? '', body: view.body.join('\n'), fileName: view.file?.name ?? null },
    task: { id: 'task-demo', title: view.taskTitle, brief: '', week: 1, position: 1 },
    track: TRACK,
    criteria: rubrics.tracks[0].criteria
      .filter((c) => c.active)
      .map((c) => ({ ...c, taskCriterionId: view.rubric.find((row) => row.trackCriterionId === c.id)?.id ?? null })),
    material: material.material.filter((m) => m.active).map(({ id, week, title, body }) => ({ id, week, title, body })),
    reference: null,
  }
}

export function saveRun(submissionId: string, run: GradingRun, grade: GradeView) {
  const view = withDraft(grade)
  const id = `run-${runs.runs.length + 1}`
  drafts.set(submissionId, {
    runId: id,
    status: run.status,
    error: run.error,
    createdAt: new Date().toISOString(),
    model: run.model,
    promptVersion: run.promptVersion,
    score10: run.score10,
    weightedTotal: run.weightedTotal,
    maxTotal: run.maxTotal,
    coverage: run.coverage,
    attachment: run.attachment,
    criteria: run.criteria.map((c) => ({
      ...c,
      taskCriterionId: view.rubric.find((row) => row.trackCriterionId === c.trackCriterionId)?.id ?? null,
    })),
  })
  runs.runs.unshift({
    id, createdAt: new Date().toISOString(), surface: 'trainer_draft', status: run.status, error: run.error,
    model: run.model, promptVersion: run.promptVersion, latencyMs: run.latencyMs, inputTokens: run.inputTokens,
    outputTokens: run.outputTokens, costUsd: run.costUsd, score10: run.score10, coverage: run.coverage,
    taskTitle: view.taskTitle, studentName: view.studentName,
  })
  runs.totals = {
    runs: runs.runs.length,
    costUsd: runs.runs.reduce((sum, r) => sum + (r.costUsd ?? 0), 0),
    failed: runs.runs.filter((r) => r.status !== 'ok').length,
    draftsSent: runs.runs.filter((r) => r.sentAt).length,
    sentUnchanged: runs.runs.filter((r) => r.sentUnchanged).length,
  }
  return { runId: id }
}

export function getRubrics(grade: GradeView): AdminRubricsView {
  ensureRubric(grade)
  return rubrics
}

export function saveCriterion(input: RubricCriterionInput, grade: GradeView) {
  ensureRubric(grade)
  const track = rubrics.tracks[0]
  const row = {
    id: input.id ?? `crit-${track.criteria.length + 1}`,
    key: input.key,
    position: track.criteria.length + 1,
    label: input.label,
    weight: input.weight,
    maxScore: input.maxScore,
    requiredEvidence: input.requiredEvidence,
    passAt: input.passAt,
    rules: input.rules,
    active: input.active,
    updatedAt: new Date().toISOString(),
  }
  const i = track.criteria.findIndex((c) => c.id === input.id)
  if (i >= 0) track.criteria[i] = { ...row, key: track.criteria[i].key, position: track.criteria[i].position }
  else track.criteria.push(row)
  track.weightTotal = track.criteria.filter((c) => c.active).reduce((sum, c) => sum + c.weight, 0)
  return row
}

export const getMaterial = (): AdminMaterialView => material

export function saveMaterial(input: MaterialInput) {
  const id = input.id ?? `mat-${material.material.length + 1}`
  const row = { id, week: input.week, title: input.title, body: input.body, active: input.active }
  const i = material.material.findIndex((m) => m.id === id)
  if (i >= 0) material.material[i] = row
  else material.material.push(row)
  return { id }
}

export const getRuns = (): GradingRunsView => runs

/** Same rule as private.mark_draft_sent: unchanged when every criterion and the final score match the draft. */
export function markSent(submissionId: string, sent: { score: number; rubric?: { criterionId: string; score: number }[] }) {
  const draft = drafts.get(submissionId)
  const row = runs.runs.find((r) => r.id === draft?.runId)
  if (!draft || !row || draft.status !== 'ok' || row.sentAt) return
  const rubric = sent.rubric ?? []
  const edited =
    draft.criteria.filter((c) => {
      const s = rubric.find((item) => item.criterionId === c.taskCriterionId)
      return c.status !== 'scored' || c.score === null || !s || Math.round(s.score * 10) !== Math.round(c.score * 10)
    }).length + rubric.filter((s) => !draft.criteria.some((c) => c.taskCriterionId === s.criterionId)).length
  row.sentAt = new Date().toISOString()
  row.sentScore = sent.score
  row.editedCriteria = edited
  row.sentUnchanged = edited === 0 && draft.score10 !== null && Math.round(sent.score * 10) === Math.round(draft.score10 * 10)
  runs.totals.draftsSent = runs.runs.filter((r) => r.sentAt).length
  runs.totals.sentUnchanged = runs.runs.filter((r) => r.sentUnchanged).length
}
