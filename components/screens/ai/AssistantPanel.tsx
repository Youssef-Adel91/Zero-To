'use client'

import { useFormState } from 'react-dom'
import Icon from '@/components/icons'
import { askAssistantAction } from '@/app/actions'
import { ai } from '@/lib/i18n'
import type { AiAskState, AiAssistantView } from '@/lib/types'
import TraceLine from './TraceLine'

const initial: AiAskState = { error: null }

/** The assistant's side of the task screen: the conversation, quick questions and the composer. */
export default function AssistantPanel({ assistant }: { assistant: AiAssistantView }) {
  const [state, formAction] = useFormState(askAssistantAction, initial)
  const t = ai.student
  const capped = assistant.state === 'capped'

  return (
    <form action={formAction} key={assistant.messages.length} className="flex flex-col">
      <input type="hidden" name="conversationId" value={assistant.conversationId} />

      <div className="p-4 flex flex-col gap-2.5" aria-live="polite">
        {assistant.messages.map((message) => (
          <div
            key={message.id}
            className={
              'rounded-11 px-3.25 py-2.5 text-12 leading-1.9 ' +
              (message.from === 'me' ? 'bg-teal-wash text-ink border border-line ms-6' : 'bg-chip me-3')
            }
          >
            <span className={'flex items-center gap-2 text-10 font-bold mb-1 ' + (message.from === 'me' ? 'text-teal-deep' : 'text-faint')}>
              {message.from === 'me' ? t.meWho : t.assistantWho}
              {message.handoff ? <span className="st st-rev">{t.handoff}</span> : null}
            </span>
            {message.text}
          </div>
        ))}
      </div>

      {capped ? null : (
        <div className="px-4 flex flex-wrap gap-1.5">
          {assistant.chips.map((chip) => (
            <button
              key={chip}
              type="submit"
              name="chip"
              value={chip}
              className="text-10.5 text-muted border border-line rounded-full px-2.25 py-1 bg-surface hover:text-ink"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      <div className="p-4 flex flex-col gap-2.5">
        {capped ? (
          <p className="text-11.5 text-amber font-semibold leading-1.8" role="status">{t.capped}</p>
        ) : (
          <div className="border border-line rounded-10 bg-surface flex items-center gap-2 px-3 py-1.5">
            <input name="text" className="flex-1 bg-transparent text-12 outline-none placeholder:text-faint" placeholder={t.composer} aria-label={t.composer} />
            <button type="submit" className="text-teal-deep p-1" aria-label={t.send}>
              <Icon name="arrow" size={14} className="rotate-180" />
            </button>
          </div>
        )}
        {state.error && !capped ? <p className="text-11 text-amber" role="alert">{t.askError[state.error]}</p> : null}
        <div className="text-10.5 text-faint leading-1.7">{t.foot}</div>
        <TraceLine trace={assistant.trace} />
      </div>
    </form>
  )
}
