// The week's documented results and its missing evidence. The team draws the
// conclusion; this operation only gathers.
import type { Outputs } from '../contract.ts'
import { compose, field, type Handler } from '../prepared.ts'
import { checkOutput } from '../validate.ts'

export const weeklyReport: Handler<'weeklyReport'> = {
  user: (prepared) => compose(prepared, [field('week', prepared.req.input.week)]),
  read: (data, prepared) => checkOutput('weeklyReport', data, prepared.ids) as Outputs['weeklyReport'],
}
