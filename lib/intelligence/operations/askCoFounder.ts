// The Socratic coach. The hint level shapes the reply; a proposed step is text
// for the platform to confirm, never an action taken here.
import type { Outputs } from '../contract.ts'
import { escapeForPrompt } from '../context.ts'
import { compose, field, type Handler } from '../prepared.ts'
import { checkOutput } from '../validate.ts'
import { taskBlock } from '../texts.ts'

export const askCoFounder: Handler<'askCoFounder'> = {
  user: (prepared) =>
    compose(prepared, [
      field('hint_level', prepared.req.input.hintLevel),
      field('question', escapeForPrompt(prepared.req.input.question)),
      taskBlock(prepared.req.input.task),
    ]),
  read: (data, prepared) => checkOutput('askCoFounder', data, prepared.ids) as Outputs['askCoFounder'],
}
