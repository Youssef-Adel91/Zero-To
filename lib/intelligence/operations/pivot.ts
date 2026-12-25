// A change of direction: what carries over, what must be retested, and which
// directions are open. "No evidence" and "contrary evidence" are not the same.
import type { Outputs } from '../contract.ts'
import { escapeForPrompt } from '../context.ts'
import { compose, field, type Handler } from '../prepared.ts'
import type { Request } from '../contract.ts'
import { checkOutput } from '../validate.ts'

export const pivot: Handler = {
  user: (prepared) =>
    compose(prepared, [
      field('previous_direction', escapeForPrompt((prepared.req as Request<'pivot'>).input.previousDirection)),
      field('reason', escapeForPrompt((prepared.req as Request<'pivot'>).input.reason)),
    ]),
  read: (data, prepared) => checkOutput('pivot', data, prepared.ids) as Outputs['pivot'],
}
