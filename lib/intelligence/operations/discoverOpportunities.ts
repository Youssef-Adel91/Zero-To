// Three different directions that fit this founder, each with the assumption
// to test first. Fit is rated from sources here and scored by scoreFit.
import type { Outputs } from '../contract.ts'
import { compose, field, type Handler } from '../prepared.ts'
import { checkOutput } from '../validate.ts'

export const discoverOpportunities: Handler<'discoverOpportunities'> = {
  user: (prepared) => compose(prepared, [field('path', prepared.req.input.path)]),
  read: (data, prepared) => checkOutput('discoverOpportunities', data, prepared.ids) as Outputs['discoverOpportunities'],
}
