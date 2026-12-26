// The idea assessment: a correctable summary, the strongest signal or none,
// what is assumed, what is unknown, one experiment and two neutral questions.
import type { Outputs } from '../contract.ts'
import { compose, field, type Handler } from '../prepared.ts'
import type { Request } from '../contract.ts'
import { checkOutput } from '../validate.ts'

export const assessIdea: Handler = {
  user: (prepared) => compose(prepared, [field('path', (prepared.req as Request<'assessIdea'>).input.path)]),
  read: (data, prepared) => checkOutput('assessIdea', data, prepared.ids) as Outputs['assessIdea'],
}
