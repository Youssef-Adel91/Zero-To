// The founder's interview: what the answer said, what it left out, and at most
// one follow-up. The follow-up rule is code, not the model's mood.
import type { Outputs } from '../contract.ts'
import { escapeForPrompt } from '../context.ts'
import { compose, field, type Handler } from '../prepared.ts'
import { checkOutput } from '../validate.ts'

export const interview: Handler<'interview'> = {
  user: (prepared) =>
    compose(prepared, [
      field('path', prepared.req.input.path),
      field('axis', escapeForPrompt(prepared.req.input.axis)),
      field('follow_up_used', prepared.req.input.followUpUsed),
    ]),
  read: (data, prepared) => {
    const output = checkOutput('interview', data, prepared.ids) as Outputs['interview']
    const input = prepared.req.input
    // One follow-up at most: never after one was used, and never when the
    // answer already gave something to extract (a «لسه مش عارف» included).
    const followUp = input.followUpUsed || output.extracted.length > 0 ? null : output.followUp
    const missing =
      output.extracted.length === 0 && !output.missing.includes(input.axis) ? [...output.missing, input.axis] : output.missing
    return { ...output, followUp, missing }
  },
}
