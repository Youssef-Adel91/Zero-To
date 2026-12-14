# Zero To LMS · API contract

The front end calls one typed layer (`lib/api/index.ts`). Every function below maps to exactly one endpoint.
Build the backend against this file; the UI does not change when the base URL is pointed at it.

## Conventions

- Base URL: `NEXT_PUBLIC_API_URL` (no trailing slash). All paths below are relative to it.
- Transport: JSON in, JSON out. `content-type: application/json`, `accept: application/json`. The one exception is `POST /uploads`, which takes `multipart/form-data`.
- Auth: cookie session (`credentials: 'include'`). Unauthenticated calls get `401`.
- Role rules are enforced server side: `/me/*` needs `STUDENT`, `/trainer/*` needs `TRAINER`, `/admin/*` needs `ADMIN`. Wrong role gets `403`.
- Dates: ISO 8601 with offset, e.g. `2026-12-14T19:00:00+02:00`. Scores are numbers (`6.0`), percentages are 0-100 integers.
- Ids: opaque strings.
- Error body: `{ "message": "human readable", "code": "machine_code" }`.
- Status codes: `400` bad request, `401` not signed in, `403` wrong role, `404` not found, `409` conflict (e.g. version already submitted), `413` file too large, `415` file type not allowed, `422` validation, `500` server error.
- Empty collections return `200` with empty arrays, never `null`. `null` is reserved for "no current value" fields such as `nextSession` or `currentTask`.

## Student

### GET /me/dashboard → `DashboardView`

Response:
```json
{
  "studentName": "يوسف عادل",
  "trackName": "مسار المنتج",
  "week": 3,
  "weeks": 12,
  "axisName": "محور التحقق من السوق",
  "lastSubmissionAt": "2026-12-07T21:00:00+02:00",
  "delta": 0.8,
  "score": 6.0,
  "tasksDone": 6,
  "tasksTotal": 12,
  "nextSession": { "id": "ses_005", "startsAt": "...", "minutes": 45, "coach": "م. سلمى", "title": "..." },
  "currentTask": {
    "id": "tsk_001", "week": 3, "title": "...", "brief": "...", "dueDays": 3,
    "submissionsCount": 3, "gradedByTrainer": true, "progressPct": 50,
    "steps": [{ "id": "stp_001", "text": "...", "done": true, "completedAt": "...", "progress": { "done": 3, "total": 5 } }]
  },
  "timeline": { "weeks": 12, "currentWeek": 3, "axisName": "محور المنتج", "axisCount": 6 },
  "review": { "id": "rev_009", "at": "...", "score": 6.0, "quote": { "before": "...", "mark": "...", "after": "..." }, "points": 3, "coachName": "...", "coachRole": "..." },
  "axes": [{ "id": "ax_market", "name": "فهم السوق", "score": 6.2 }]
}
```
`score` is the mean of `axes[].score`. `delta` is this week's score minus the previous week's. `dueDays` is signed days from today (negative = late).

### GET /me/tasks → `TasksView`

```json
{
  "counts": { "open": 3, "late": 1, "back": 2, "reviewing": 1, "graded": 6 },
  "groups": [
    { "key": "open", "items": [{ "id": "tsk_001", "title": "...", "state": "open", "dueDays": 3, "hasDraft": true, "started": true, "returnedAt": null, "submittedAt": null, "score": null, "note": null, "isActive": true }] },
    { "key": "back", "items": [] },
    { "key": "reviewing", "items": [] }
  ],
  "detail": {
    "id": "tsk_001", "week": 3, "axisName": "...", "title": "...", "dueDays": 3, "brief": "...",
    "versions": [{ "id": "sub_014", "version": 3, "state": "draft", "savedAt": "...", "submittedAt": null, "score": null, "note": null, "missing": "ناقص مقابلة" }]
  }
}
```
`state` ∈ `open | reviewing | back | graded`. `versions[].state` ∈ `draft | reviewing | returned | graded`. `detail` is the current task; `null` when the student has no open task.

### POST /me/tasks/{taskId}/submissions → `Submission`

Request: `{ "summary": "one line describing this version", "body": "the work itself, up to 8000 characters", "fileId": "upl_7f3a" }` (`body` and `fileId` optional; `fileId` from `POST /uploads`)
Response: `{ "id": "sub_015", "taskId": "tsk_001", "version": 4, "state": "reviewing", "summary": "...", "submittedAt": "..." }`
Errors: `404` task not yours, `409` a version is already in review, `422` `body_too_long`.

### POST /me/steps/{stepId} → `StepProgressResult`

Request: `{ "delta": 1 }` or `{ "delta": -1 }`. A plain step toggles between done and not done; a counted step («5 مقابلات») moves its count by one, from 0 to its total, and is done at the total.
Response: `{ "stepId": "...", "done": true, "count": 3 }`
Errors: `404` `step_not_found` (not in the student's cohort, or its week hasn't started), `422` `invalid_delta`.

### GET /me/sessions → `SessionsView`

```json
{
  "upcoming": { "id": "ses_005", "startsAt": "...", "minutes": 45, "coach": "م. سلمى عبد الرحمن", "title": "...", "agenda": ["..."], "prepTask": "...", "joinUrl": "https://..." },
  "past": [{ "id": "ses_004", "startsAt": "...", "title": "...", "coach": "م. سلمى", "minutes": 45, "hasNotes": true, "hasRecording": false, "score": 6.0 }]
}
```
`upcoming` is `null` when nothing is booked. `past` is newest first. `joinUrl` is an https meeting link or `null` until one is set.

### GET /me/peers → `PeersView`

```json
{
  "cohortName": "دفعة ديسمبر 2026",
  "peers": [{ "id": "...", "name": "نور مصطفى", "initials": "نم", "submitted": 2, "isMe": false }],
  "trainers": [{ "id": "...", "name": "م. سلمى عبد الرحمن", "initials": "سع", "title": "مدربة · منتج" }]
}
```
Students in the caller's cohort with how many tasks each handed in. Never scores or feedback.

### GET /me/account → `AccountView`
`{ "name": "يوسف عادل", "email": "..." }`. `email` is `null` where nobody signs in (the demo).

### PATCH /me/profile → `{ "fullName": "..." }`
Request: `{ "fullName": "يوسف عادل" }`. Errors: `422 invalid_name` outside 2 to 80 characters. The role can't be changed here.

### GET /me/submissions → `SubmissionsView`

```json
{
  "counts": { "all": 5, "reviewing": 1, "returned": 2, "graded": 2 },
  "groups": [{ "taskId": "tsk_001", "taskTitle": "...", "dueAt": "...", "rows": [{ "id": "sub_014", "version": 3, "state": "draft", "summary": "...", "at": "...", "score": null, "hasNotes": false }] }]
}
```

### GET /me/assessment → `AssessmentView`

```json
{
  "score": 66, "outOf": 100,
  "firstWeek": { "tasks": 4, "dueAt": "2026-12-16T23:59:00+02:00" },
  "question": { "index": 7, "count": 18, "axis": "...", "text": "...", "secondsLeft": 760, "progressPct": 39,
    "options": [{ "id": "o_1", "text": "...", "selected": true }] },
  "axes": [{ "id": "dax_market", "name": "فهم السوق", "score": 80, "note": "...", "band": "high" }]
}
```
`band` ∈ `low | mid | high`. Before the assessment is finished, return the current question and `score: 0`; after, return the last question with `secondsLeft: 0`.

### GET /me/assistant/feedback-context → `CoachContext`
The signed-in student's latest version of their current task: `{ submission, task, track, criteria }` only. There is no `reference`, `material` or grade field, and the client refuses a response that has one. `404` `no_draft`, `429` `feedback_limit` (5 in 24 hours), `409` `no_track`.

### POST /me/assistant/feedback → `AiAssistantView`
Body: `{ "conversationId": "...", "run": GradingRun & { "submissionId": "..." } }`. Stores the run with surface `student_feedback` and posts the feedback as an assistant message, with no grade. `409` `stale_draft` when the run read an older version; `422` `invalid_run` when it carries a reference answer or passages, or its `promptVersion` isn't `coach-v1` or `coach-v2`.

### POST /me/assessment/answers → `AssessmentView`

Request: `{ "answers": [{ "questionId": "q_007", "optionId": "o_1" }] }`
Response: the same `AssessmentView` shape with the answers applied (and the score once the last question is answered).
Errors: `422` unknown question or option, `409` assessment already submitted.

## Trainer

### GET /trainer/queue → `TrainerQueueView`

```json
{ "trainerId": "usr_002", "items": [{ "id": "qi_001", "submissionId": "sub_021", "lateDays": 0, "submittedAt": "..." }] }
```
Oldest first. `lateDays` is days past the task due date at submission time.

### GET /trainer/submissions/{submissionId} → `Submission`
Full submission including `summary`, `note`, `score`, `savedAt`, `submittedAt`. `404` when it is not in this trainer's cohorts.

### GET /trainer/submissions/{submissionId}/grade → `GradeView`
Everything the grading screen renders.

```json
{
  "submissionId": "sub_021", "studentName": "يوسف عادل", "taskTitle": "تعريف الشريحة", "version": 3,
  "submittedAt": "...", "versionNote": "النسخة التالتة · بعد ملاحظاتك على تسليم 2",
  "body": ["paragraph", "paragraph"],
  "file": { "name": "تعريف-الشريحة-v3.pdf", "sizeKb": 240 },
  "rubric": [{ "id": "rub_1", "name": "وضوح الفئة", "hint": "...", "score": 7 }],
  "maxPerAxis": 10, "totalSoFar": 13, "maxTotal": 40
}
```
`rubric[].score` is `null` until the trainer scores that criterion.

### PATCH /trainer/submissions/{submissionId}/grade → `Submission`

Request: `{ "score": 6.5, "note": "what to fix", "returnToStudent": false, "rubric": [{ "criterionId": "...", "score": 7 }] }` (`rubric` optional; each score is stored against its criterion, so the grade view and the coach assistant see it)
Response: the updated `Submission` with `state: "graded"`, or `state: "returned"` when `returnToStudent` is true (the student then submits a new version).
Errors: `422` `invalid_score` (outside 0-10 or above the criterion's maximum) or `invalid_criterion` (not this task's), `409` `already_graded` by someone else. The UI turns `409` into a notice on the queue, not an error page.
On Supabase this is two calls: `trainer_save_rubric(p_id, p_scores)` then `trainer_grade`.

### GET /trainer/submissions/{submissionId}/grading-context → `GradingContext`
What one grading run reads: `submission`, `task`, `track`, active `criteria`, `material` and `reference`. Server use only. `409` `no_track` when the task's cohort has no track. On Supabase: `trainer_grading_context(p_id)`.

### POST /trainer/submissions/{submissionId}/grading-runs → `{ "runId": "..." }`
Body: a `GradingRun` from `lib/grading/core.ts` (status, model, promptVersion, attachment, latencyMs, tokens, costUsd, request, rawResponse, weightedTotal, maxTotal, score10, coverage, criteria). `422` `invalid_run`. The latest run shows as `aiDraft` in the grade view.

`GradeView` also carries `rubric[].maxScore`, `rubric[].weight`, `rubric[].trackCriterionId` and `aiDraft` (`null` when there is none): `AiGradingDraft` in `lib/types.ts`, i.e. `{ runId, status, error, createdAt, model, promptVersion, score10, weightedTotal, maxTotal, coverage, criteria: [{ taskCriterionId, key, label, status: "scored" | "insufficient_evidence", score, maxScore, weight, passed, evidence, evidenceSource: "text" | "file_text" | "file" | null, reason }], attachment: { name, kind: "document" | "image" | "text" | "unreadable", pages, truncated, note } | null }`. `evidenceSource` `file` is a quote from a PDF or image that code couldn't check.

### GET /trainer/cohorts/{cohortId} → `CohortView`
```json
{
  "cohortName": "دفعة ديسمبر 2026",
  "students": [{ "id": "stu_001", "name": "يوسف عادل", "trackName": "مسار المنتج", "doneTasks": 3, "totalTasks": 4, "score": 6.0, "lateDays": 0, "lastActiveAt": "..." }],
  "tracks": [{ "name": "مسار المنتج", "count": 5 }],
  "needsAttention": 3
}
```
`403` when the cohort is not the trainer's.

## Admin

### GET /admin/overview → `AdminOverviewView`

```json
{
  "cohorts": [{ "id": "coh_2026_12", "name": "دفعة ديسمبر 2026", "students": 24, "week": 3, "weeks": 12 }],
  "invoices": [{ "id": "inv_001", "amount": 4500, "currency": "EGP", "state": "paid", "issuedAt": "..." }],
  "collected": 4500,
  "outstanding": 9000
}
```
`collected` and `outstanding` are sums over `invoices`; do not send them un-aggregated.

### POST /admin/cohorts → `{ "id": "...", "name": "..." }`
Request: `{ "sourceId": "coh_...", "name": "دفعة مارس", "startsOn": "2027-03-01" }`. Copies the source cohort's axes, tasks, steps, rubric and sessions, moving every date by the gap between the start dates. No students, trainers, submissions or invoices. Errors: `404 cohort_not_found`, `422 invalid_name` / `invalid_start` (before today), `409 name_taken`.

### POST /admin/cohorts/{cohortId}/trainers → `{ "trainerId": "...", "sessionsAssigned": 3 }`
Request: `{ "email": "coach@..." }`. The account must exist. It becomes a trainer, joins the cohort, leaves any student enrollment, and takes the cohort's upcoming sessions that have no trainer. Errors: `404 user_not_found`, `409 is_admin`, `409 has_submissions`.

### GET /admin/rubrics → `AdminRubricsView`
### POST /admin/rubrics → `AdminRubricCriterion` (add) · PATCH /admin/rubrics/{criterionId} (edit)
Body: `RubricCriterionInput`. Errors `422` `invalid_key`, `invalid_label`, `invalid_weight`, `invalid_max`, `invalid_evidence`, `invalid_rules`; `409` `criterion_taken`; `404` `criterion_not_found`, `track_not_found`.

### GET /admin/tracks/{trackId}/material → `AdminMaterialView`
### POST /admin/tracks/{trackId}/material → `{ "id": "..." }`
### PATCH /admin/tracks/{trackId}/references/{week}/{position} → `{ "removed": false }`
Empty `body` removes the reference answer. Errors `422` `invalid_title`, `invalid_body`, `invalid_week`; `404` `material_not_found`, `task_not_found`.

### GET /admin/grading-runs → `GradingRunsView`
The last 50 runs and 30-day totals. `totals.draftsSent` counts trainer drafts whose submission was sent (graded or returned) and `totals.sentUnchanged` those sent with no edit to any criterion score or the final score; each run row carries `sentAt`, `sentScore`, `editedCriteria` and `sentUnchanged`.

### GET /admin/payments → `PaymentsView`
```json
{
  "rows": [{ "id": "inv_001", "invoiceNo": "ZT-2026-0412", "studentName": "يوسف عادل", "cohortName": "دفعة ديسمبر 2026", "period": "فاتورة نوفمبر", "amount": 18000, "currency": "EGP", "state": "overdue", "issuedAt": "...", "dueAt": "...", "paidAt": null, "daysOverdue": 12 }],
  "collected": 36000,
  "outstanding": 36000,
  "currency": "EGP"
}
```
`state` ∈ `paid | due | overdue`. `collected` and `outstanding` are sums over `rows`.

### GET /admin/cohorts → `AdminCohortRow[]`
```json
[{ "id": "coh_2026_12", "name": "ديسمبر 2026", "startsOn": "...", "status": "running", "week": 3, "weeks": 12, "seats": 12, "seatsTotal": 20, "collected": 36000, "outstanding": 36000, "currency": "EGP", "needsAttention": 3 }]
```
`status` ∈ `running | enrolling | finished`.

### GET /admin/sessions → `AdminSessionRow[]`
```json
[{ "id": "...", "title": "جلسة الأسبوع 3", "startsAt": "...", "cohortName": "دفعة تجريبية", "trainerName": "...", "joinUrl": null }]
```
Sessions from two hours ago on, oldest first.

### PATCH /sessions/{sessionId}/link → `{ "id": "...", "joinUrl": "https://..." }`

Request: `{ "url": "https://meet.example.com/abc" }`; an empty `url` removes the link. Allowed for an admin, or the coach of that session.
Errors: `422` `invalid_url` (not https, or over 500 characters), `404` `session_not_found`.

## Uploads

### POST /uploads → `UploadedFile`

The only binary endpoint. One file per request.

- Request: `multipart/form-data` with one field, `file`.
- Auth: none for the public funnel (the upload is tied to the visitor's assessment cookie); the student and trainer surfaces send their session cookie as usual.
- Limits: at most **10 MB** per file (`UPLOAD_MAX_KB` = 10240 in `lib/uploads.ts`) and at most **6 files** per assessment session. A visitor can upload 12 files a day and a signed-in user 50 (`429` `too_many_uploads`). After the bytes are stored, the server checks the stored object's real size and type, not the ones the browser sent.
- Allowed types (`UPLOAD_TYPES` in `lib/uploads.ts`): `application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `text/csv`, `text/plain`, `application/vnd.ms-excel`, and the Office Open XML types for `.xlsx`, `.docx`, `.pptx`. The server checks the bytes, not only the extension.

Response:
```json
{ "id": "upl_7f3a", "name": "deck.pdf", "sizeKb": 2458, "mimeType": "application/pdf" }
```

Errors (Arabic `message`, stable `code`):

| Status | `code` | `message` |
| --- | --- | --- |
| `413` | `file_too_large` | الملف أكبر من ١٠ ميجا. صغّره أو ابعت جزء منه. |
| `415` | `unsupported_type` | نوع الملف ده مش مدعوم. ابعت PDF أو صورة أو Excel أو Word أو PowerPoint. |
| `422` | `file_missing` | مفيش ملف في الطلب. |

The front end sends the file from a server action (`uploadFileAction` in `app/actions.ts`), which receives the `FormData`, checks the same limits and forwards the file to this endpoint. Next's server action body limit is raised to 11 MB in `next.config.mjs` for that reason.

## Public assessment funnel

No auth, no role. One session per visitor, kept server side and keyed by cookie; every call below reads or advances that session.

### POST /assess/sessions → `{ "id": "assess_01" }`

Request:
```json
{ "story": "six to eight lines about the business", "files": [{ "id": "upl_7f3a" }] }
```
`files[]` takes ids returned by `POST /uploads`. For backward compatibility the older metadata form is still accepted: `[{ "name": "deck.pdf", "sizeKb": 2458 }]`. `files` may be empty: the reader then works from the story alone.

Errors: `422` with `code`:
- `story_too_short`: fewer than three non-empty lines. Message: «اكتب ٣ سطور على الأقل عشان نقدر نبني عليها أسئلة.»
- `too_many_files`: more than six files.
- `unknown_upload`: an id that `POST /uploads` did not return for this visitor.

### GET /assess/analysis → `AssessAnalysisView`

```json
{
  "files": [{ "id": "file_1", "name": "deck.pdf", "meta": "PDF · ٦ صفحات · ٢.٤ ميجا", "reading": "بيقرأ: العرض، الشريحة المستهدفة، الأسعار", "pct": 100, "state": "done" }],
  "findings": [{ "id": "fnd_price", "title": "...", "body": "..." }],
  "questionsCount": 7,
  "reading": false
}
```
`state` ∈ `reading | done`. `reading` is true while any file is still being read; the screen hides the continue button until it is false and asks again every 1.2 s (`router.refresh()`) until it is.

### GET /assess/questions → `AssessQuestionView`

```json
{
  "id": "q_3", "index": 3, "count": 7, "axis": "التحويل",
  "text": "...", "why": "why this question exists, naming the story or the file",
  "remaining": 4
}
```
The question is built from the story, the files and the answers so far. `remaining` is how many come after this one; `0` marks the last.

### POST /assess/answers → `AssessAnswerResult`

Request: `{ "questionId": "q_3", "text": "free text", "unsure": false }`
Response: `{ "question": AssessQuestionView, "finished": true }`
`unsure: true` means the founder picked «مش متأكد من الإجابة»; it counts as an answer but not as a confident one.
Errors: `422` (`unknown_question`) when the id is not the current question; the screen reloads the current one.

### DELETE /assess/answers/last → `AssessQuestionView`

Drops the last answer and returns the question it belonged to. Used by the back button.

### GET /assess/result → `AssessResultView`

```json
{
  "score": 78, "outOf": 100, "band": "above",
  "gaps": [{ "id": "gap_price", "title": "...", "body": "...", "quote": "«...»", "source": "من ملفك: deck.pdf · صفحة 3" }]
}
```
`band` ∈ `above | below`. `above` shows the booking call to action; `below` shows the explicit message plus the basics track. Every gap carries a quote taken from the founder's words or one of their files, and `source` says which.

### GET /assess/booking?dayId={dayId} → `AssessBookingView`

`dayId` is optional; without it the server picks the day of the booked slot, or the first sensible day. Slot ids are unique across days.

```json
{
  "monthLabel": "ديسمبر 2026", "timezone": "بتوقيت القاهرة",
  "days": [{ "id": "d_22", "label": "الاثنين", "day": "22", "selected": true }],
  "slots": [{ "id": "s_14", "time": "2:00 م", "state": "selected" }],
  "summary": { "day": "...", "time": "...", "place": "...", "price": "...", "note": "..." },
  "booked": null
}
```
`slots[].state` ∈ `free | taken | selected`. `booked` is `null` until the slot is confirmed, then the booked slot.

### POST /assess/booking → `AssessBookingView`

Request: `{ "slotId": "s_22_14" }`. Response is the same view with `booked` filled.
Errors: `409` (`slot_taken`, «الميعاد ده اتحجز من شوية. اختار ميعاد تاني.») when someone took the slot in the meantime; `422` (`unknown_slot`). The form shows the message and keeps the founder on the step.

## App shell

### GET /me/shell · GET /trainer/shell · GET /admin/shell → `ShellViewer`
Who is signed in and the numbers in the sidebar for that role: `{ user, badgeAv, badgeTitle, badgeTrack, badgeWeek, meter, counts }`. `counts` holds only keys that have something to show (e.g. `{ "queue": 7 }` for a trainer, `{ "tasks": 2 }` for a student). The three app layouts call it through `getShell(role)`.

## AI surfaces

Rules that hold for all three:

- **No number, price, name or date without data.** When the answer needs one the backend does not hold, the assistant says «مش متأكد», does not guess, and passes the question to a person. Such a message carries `handoff: true`.
- **Full trace per conversation.** Every view carries `trace: AiTrace` = `{ conversationId, steps: [{ id, kind: "model" | "tool", name, ms, costUsd }], totalMs, costUsd, capUsd }`. The UI shows the totals and lets the user open the steps.
- **Cost cap per conversation.** When the next reply would pass `capUsd`, the conversation's `state` turns `capped`, it stops answering, and the UI says so plainly. Later questions get `409 conversation_capped`.
- **Data kept per client.** Conversations, traces and anything the model reads are stored and queried by the signed-in client's id only. One client never reads another's.
- **AI assists, people decide.** The student assistant explains and never writes the submission; the coach's draft is edited and sent by the coach; every figure in the admin summary comes from the cohort data returned with it.
- **No prompt change without its test set.** The rules the assistant follows before any model call live in `lib/ai/policy.ts`. `npm run ai:eval` runs them against `evals/assistant-policy.json` (20 to 50 cases, all must pass). A prompt change on the backend needs the same: its own 20 to 50 cases, passing, before it ships.

### GET /me/assistant → `AiStudentView`
The task the student is on plus the assistant's conversation: `assistant = { conversationId, state: "open" | "capped", messages, chips, trace }`. `messages[].from` ∈ `assistant | me`.

### POST /me/assistant/messages → `AiAssistantView`
Request: `{ "conversationId": "conv_…", "text": "اشرحلي الخطوة 3" }`. Response: the conversation with the question, the reply and the updated trace.
Errors: `422` (`empty_message`), `404` (`unknown_conversation`), `409` (`conversation_capped`, «المحادثة دي وصلت لحدها. ابدأ محادثة جديدة أو اسأل المرشدة.»).

### GET /trainer/assistant → `AiCoachView`
The submission under review (`submissionId`, `null` when the queue is empty), the criteria, the assistant's draft feedback with `draft.suggestedScore` (0 to 10, or `null` until every criterion is scored), and `trace`. The draft is never sent on its own; the trainer edits and sends.

### GET /admin/insights → `AiAdminView`
The weekly numbers, the assistant's summary, the suggested interventions and `trace`. Every figure in the summary must come from the cohort data returned with it.

## Mutations used by the UI

| Screen | Action | Endpoint |
| --- | --- | --- |
| Task detail | upload a new version | `POST /me/tasks/{taskId}/submissions` |
| Grading panel | approve score / send back | `PATCH /trainer/submissions/{submissionId}/grade` |
| Assessment | answer the current question | `POST /me/assessment/answers` |
| Assessment funnel | upload one file | `POST /uploads` |
| Assessment funnel | start with a story and files | `POST /assess/sessions` |
| Assessment funnel | answer, go back, book | `POST /assess/answers`, `DELETE /assess/answers/last`, `POST /assess/booking` |
| Task assistant | ask a question | `POST /me/assistant/messages` |
| Coach draft | send the edited draft, or send it back | `PATCH /trainer/submissions/{submissionId}/grade` |
| Settings | change display name | `PATCH /me/profile` |
| Admin cohorts | new cohort from an existing one | `POST /admin/cohorts` |
| Admin cohorts | assign a coach | `POST /admin/cohorts/{cohortId}/trainers` |
| Admin cohorts | set a session's join link | `PATCH /sessions/{sessionId}/link` |
| Current task | tick a step, or count one more | `POST /me/steps/{stepId}` |

They are called from `app/actions.ts` and `app/admin-actions.ts` (server actions), which call `lib/api` like every read does.

## Front-end wiring

- Live whenever the Supabase values are set, in development and production. Without them, development uses the mock and production uses `NEXT_PUBLIC_API_URL`. `NEXT_PUBLIC_API_MODE=mock` forces the mock with sign-in off (design review only); `live` forces the real API. The rule lives in `lib/supabase/env.ts`.
- The mock lives in `lib/api/mock/` and is only imported from the mock branch in `lib/api/index.ts`.
- Every mutation goes through a server action in `app/actions.ts`, which calls `lib/api` and revalidates the paths it changed.
