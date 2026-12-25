// Which handler answers which operation. The table is exhaustive: an operation
// added without a handler fails the type check instead of failing the user.
import type { Operation } from './contract.ts'
import type { Handler } from './prepared.ts'
import { assessIdea } from './operations/assessIdea.ts'
import { askCoFounder } from './operations/askCoFounder.ts'
import { discoverOpportunities } from './operations/discoverOpportunities.ts'
import { finalDecision } from './operations/finalDecision.ts'
import { interview } from './operations/interview.ts'
import { personalizeTask } from './operations/personalizeTask.ts'
import { pivot } from './operations/pivot.ts'
import { prepareConsultation } from './operations/prepareConsultation.ts'
import { reviewAssignment } from './operations/reviewAssignment.ts'
import { weeklyReport } from './operations/weeklyReport.ts'

const HANDLERS: { [K in Operation]: Handler<K> } = {
  interview,
  assessIdea,
  discoverOpportunities,
  prepareConsultation,
  personalizeTask,
  askCoFounder,
  reviewAssignment,
  weeklyReport,
  pivot,
  finalDecision,
}

export function handlerFor<K extends Operation>(op: K): Handler<K> {
  return HANDLERS[op]
}
