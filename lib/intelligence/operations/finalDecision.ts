// The closing summary of a decision: for it, against it, unknown, and when to
// look again. The programme's own path is not promoted here.
import type { Outputs } from '../contract.ts'
import { compose, field, type Handler } from '../prepared.ts'
import type { Request } from '../contract.ts'
import { checkOutput } from '../validate.ts'

export const finalDecision: Handler = {
  user: (prepared) => compose(prepared, [field('proposed_decision', (prepared.req as Request<'finalDecision'>).input.proposedDecision ?? 'none')]),
  read: (data, prepared) => checkOutput('finalDecision', data, prepared.ids) as Outputs['finalDecision'],
}
