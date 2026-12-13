'use client'

import { useState } from 'react'
import { useFormState } from 'react-dom'
import { startAssessmentAction } from '@/app/actions'
import { fill, num } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'
import type { AssessStartState } from '@/lib/types'
import AssessFrame from './Frame'
import Submit from './Submit'
import UploadBox from './UploadBox'
import { useUploads } from './useUploads'

/** Same rule the API enforces with a 422. */
const MIN_LINES = 3
const INITIAL: AssessStartState = { error: null }

export default function AssessIntro() {
  const [story, setStory] = useState('')
  const [short, setShort] = useState(false)
  const [state, action] = useFormState(startAssessmentAction, INITIAL)
  const uploads = useUploads()

  const lines = story.split('\n').filter((line) => line.trim()).length
  const error = short ? t.intro.short : state.error ? t.intro.startError[state.error] : ''

  return (
    <AssessFrame
      step={1}
      name={t.step.intro}
      footer={
        <>
          <div className="text-[11.5px] text-faint leading-[1.7] max-w-[420px]">{t.intro.meta}</div>
          <span className="ms-auto" />
          {uploads.busy ? <span className="text-[11.5px] text-muted">{t.intro.waitUploads}</span> : null}
          <Submit label={t.intro.cta} form="assess-start" icon disabled={uploads.busy} />
        </>
      }
    >
      <div>
        <h1 className="text-[26px] font-bold tracking-[-.4px] leading-[1.35]">{t.intro.title}</h1>
        <p className="text-[13px] text-muted leading-[1.95] mt-2 max-w-[640px]">{t.intro.body}</p>
      </div>

      <form id="assess-start" action={action} className="card p-5"
        onSubmit={(event) => {
          if (lines < MIN_LINES) {
            event.preventDefault()
            setShort(true)
          }
        }}>
        <div className="flex items-baseline gap-2">
          <span className="text-[11.5px] font-bold text-faint">{t.intro.label}</span>
          <span className="text-[11px] text-faint">{t.intro.labelHint}</span>
        </div>

        <textarea
          name="story"
          value={story}
          onChange={(event) => {
            setStory(event.target.value)
            if (short) setShort(false)
          }}
          placeholder={t.intro.placeholder}
          rows={8}
          className="w-full mt-[10px] border border-line rounded-[11px] bg-surface px-[14px] py-3 text-[13px] leading-[1.95] outline-none focus:border-teal resize-y"
        />

        <div className="flex items-center justify-between text-[11px] text-faint mt-[6px]">
          <span>{fill(t.intro.chars, { n: num(story.length) })}</span>
          <span>{t.intro.edit}</span>
        </div>

        {error ? <p role="alert" className="text-[11.5px] text-amber mt-2">{error}</p> : null}

        <UploadBox items={uploads.items} full={uploads.full} onAdd={uploads.add} onRemove={uploads.remove} />
        {uploads.ids.map((id) => <input key={id} type="hidden" name="fileId" value={id} />)}

        <div className="mt-4 text-[11.5px] text-muted flex items-center gap-2">
          <span className="w-[6px] h-[6px] rounded-full bg-teal" />
          {t.intro.noFiles}
        </div>
      </form>
    </AssessFrame>
  )
}
