// Personalisation adds an opening, an example and helper questions. The task
// itself is fixed by the platform, and an answer that softens it is refused.
import type { Outputs } from '../contract.ts'
import { escapeForPrompt } from '../context.ts'
import { compose, field, type Handler } from '../prepared.ts'
import { checkOutput, OutputError } from '../validate.ts'
import { taskBlock } from '../texts.ts'

/** Wording that lowers a requirement rather than personalising it. */
const SOFTENING =
  /(مش لازم|مش مطلوب|متلزمش|مش ضروري|تقدر تستغنى|ينفع تستغنى|اختياري|not required|you (can|may) skip|is optional)/iu

export const personalizeTask: Handler<'personalizeTask'> = {
  user: (prepared) =>
    compose(prepared, [
      field('week', prepared.req.input.week),
      field('member_role', escapeForPrompt(prepared.req.input.memberRole)),
      taskBlock(prepared.req.input.task),
    ]),
  read: (data, prepared) => {
    const output = checkOutput('personalizeTask', data, prepared.ids) as Outputs['personalizeTask']
    const task = prepared.req.input.task
    if (!task.optional) {
      const written = [output.intro, output.example, ...output.prompts]
      if (written.some((line) => SOFTENING.test(line))) {
        throw new OutputError('the personalisation softens a fixed requirement', ['data.intro', 'data.example', 'data.prompts'])
      }
    }
    return output
  },
}
