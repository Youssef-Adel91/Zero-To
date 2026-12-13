import type { AiDict } from '@/i18n/ar/ai'

const en: AiDict = {
  student: {
    deliver: 'Submit the task',
    stepsTitle: 'Task steps',
    assistantTitle: 'Task assistant',
    assistantSub: 'Explains and points · does not solve',
    assistantWho: 'Assistant',
    meWho: 'You',
    composer: 'Ask about any step in the task…',
    foot: 'The assistant does not submit for you. The work is graded on your own words.',
    send: 'Ask',
    handoff: 'Passed to your coach',
    capped: 'This conversation reached its cost limit and stopped. If you still have a question, ask your coach in the next session.',
    askError: {
      empty: 'Write your question first.',
      capped: 'This conversation reached its limit and takes no more questions.',
      ask_failed: 'Your question did not go through. Try again.',
    },
  },
  trace: {
    summary: '{steps} steps · {sec}s · cost ${cost} of ${cap}',
    kind: { model: 'Model', tool: 'Tool' },
    ms: '{ms} ms',
  },
  coach: {
    previous: 'Previous submission',
    quoteLabel: 'What the student wrote',
    quoteMeta: 'One file attached',
    criteriaTitle: 'What you grade against',
    draftTitle: 'Draft feedback',
    draftSub: 'Written from the submission · never sent on its own',
    draftLabel: 'Draft',
    draftState: 'Editable',
    edit: 'Edit the draft',
    send: 'Finish and send',
    assistantWho: 'Assistant',
    foot: 'The assistant proposes wording and a score. The last word and the grade are yours, and the feedback goes out in your name.',
    note: 'The draft is built from this submission — review and edit before sending.',
  },
  admin: {
    title: 'Weekly insights',
    export: 'Export the summary',
    kpi: { onTime: 'On-time submissions', late: 'Late students', atRisk: 'Need a coach to step in' },
    summaryTitle: 'Assistant summary',
    summaryMeta: 'From the cohort data itself',
    actionsTitle: 'Suggested interventions',
    actionsSub: 'Three suggestions · you decide',
    open: 'Open',
    foot: 'The assistant suggests an order. The decision and the outreach belong to operations.',
  },
}
export default en
