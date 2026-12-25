// A qualitative read of one submission version: evidence, gaps, and questions
// for the coach. No score and no approval: the grading system owns those.
import type { Outputs } from '../contract.ts'
import { escapeForPrompt } from '../context.ts'
import { compose, field, type Handler } from '../prepared.ts'
import { checkOutput } from '../validate.ts'
import { taskBlock } from '../texts.ts'

export const reviewAssignment: Handler<'reviewAssignment'> = {
  user: (prepared) =>
    compose(prepared, [
      field('submission_version', escapeForPrompt(prepared.req.input.submissionVersion)),
      taskBlock(prepared.req.input.task),
    ]),
  read: (data, prepared) => checkOutput('reviewAssignment', data, prepared.ids) as Outputs['reviewAssignment'],
}
