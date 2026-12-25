// The consultant's brief for a 30-minute call: facts with sources, the gaps,
// and the questions to ask. No verdict on the applicant is part of it.
import type { Outputs } from '../contract.ts'
import { escapeForPrompt } from '../context.ts'
import { compose, field, type Handler } from '../prepared.ts'
import type { Request } from '../contract.ts'
import { checkOutput } from '../validate.ts'

export const prepareConsultation: Handler = {
  user: (prepared) => {
    const input = (prepared.req as Request<'prepareConsultation'>).input
    return compose(prepared, [
      field('path', input.path),
      input.selectedOptionId ? field('selected_option', escapeForPrompt(input.selectedOptionId)) : '',
    ])
  },
  read: (data, prepared) => checkOutput('prepareConsultation', data, prepared.ids) as Outputs['prepareConsultation'],
}
