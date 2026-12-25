// The closing summary of a decision: for it, against it, unknown, and when to
// look again. The programme's own path is not promoted here.
import type { Outputs } from '../contract.ts'
import { compose, field, type Handler } from '../prepared.ts'
import { checkOutput } from '../validate.ts'

export const finalDecision: Handler<'finalDecision'> = {
  user: (prepared) => compose(prepared, [field('proposed_decision', prepared.req.input.proposedDecision ?? 'none')]),
  read: (data, prepared) => checkOutput('finalDecision', data, prepared.ids) as Outputs['finalDecision'],
}
