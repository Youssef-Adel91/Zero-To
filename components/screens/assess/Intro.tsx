'use client'

import { useState } from 'react'
import { startAssessmentAction } from '@/app/actions'
import Icon from '@/components/icons'
import { fill, num } from '@/lib/format'
import { assessFlow as t } from '@/lib/i18n'
import AssessFrame from './Frame'
import Submit from './Submit'

interface Attached {
  name: string
  sizeKb: number
}

export default function AssessIntro() {
  const [story, setStory] = useState('')
  const [files, setFiles] = useState<Attached[]>([])
  const [error, setError] = useState('')

  function attach(list: FileList | null) {
    if (!list) return
    const next = Array.from(list).map((file) => ({ name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) }))
    setFiles((current) => [...current, ...next].slice(0, 6))
  }

  const lines = story.trim() ? story.trim().split(/\n+/).length : 0

  return (
    <AssessFrame
      step={1}
      name={t.step.intro}
      footer={
        <>
          <div className="text-[11.5px] text-faint leading-[1.7] max-w-[420px]">{t.intro.meta}</div>
          <span className="ms-auto" />
          <Submit label={t.intro.cta} form="assess-start" icon />
        </>
      }
    >
      <div>
        <h1 className="text-[26px] font-bold tracking-[-.4px] leading-[1.35]">{t.intro.title}</h1>
        <p className="text-[13px] text-muted leading-[1.95] mt-2 max-w-[640px]">{t.intro.body}</p>
      </div>

      <form id="assess-start" action={startAssessmentAction} className="card p-5"
        onSubmit={(event) => {
          if (lines < 3) {
            event.preventDefault()
            setError(t.intro.short)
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
            if (error) setError('')
          }}
          placeholder={t.intro.placeholder}
          rows={8}
          className="w-full mt-[10px] border border-line rounded-[11px] bg-surface px-[14px] py-3 text-[13px] leading-[1.95] outline-none focus:border-teal resize-y"
        />

        <div className="flex items-center justify-between text-[11px] text-faint mt-[6px]">
          <span>{fill(t.intro.chars, { n: num(story.length) })}</span>
          <span>{t.intro.edit}</span>
        </div>

        {error ? <p className="text-[11.5px] text-amber mt-2">{error}</p> : null}

        <div className="mt-4 border border-dashed border-line rounded-[12px] bg-chip px-[16px] py-[14px] flex items-center gap-3">
          <span className="w-[30px] h-[30px] rounded-[9px] bg-surface border border-line flex items-center justify-center text-teal-deep shrink-0">
            <Icon name="up" size={15} />
          </span>
          <div className="min-w-0">
            <b className="block text-[12.5px] font-semibold">{t.intro.uploadTitle}</b>
            <span className="block text-[11px] text-muted mt-[2px]">{t.intro.uploadBody}</span>
          </div>
          <label className="ms-auto shrink-0 cursor-pointer text-[11.5px] font-semibold border border-line rounded-[8px] px-3 py-[7px] bg-surface">
            {t.intro.pick}
            <input type="file" multiple className="hidden" onChange={(event) => attach(event.target.files)} />
          </label>
        </div>

        {files.length ? (
          <div className="mt-3 flex flex-col gap-2">
            <span className="text-[11px] font-bold text-faint">{fill(t.intro.fileCount, { n: num(files.length) })}</span>
            {files.map((file, index) => (
              <div key={`${file.name}-${index}`} className="flex items-center gap-3 border border-line rounded-[10px] px-3 py-2">
                <span className="text-[10px] font-bold text-muted bg-chip border border-linesoft rounded-[6px] px-[6px] py-[2px]">
                  {file.name.split('.').pop()?.toUpperCase().slice(0, 3) ?? 'DOC'}
                </span>
                <b className="text-[12px] font-semibold truncate">{file.name}</b>
                <span className="text-[11px] text-muted">{file.sizeKb >= 1024 ? `${(file.sizeKb / 1024).toFixed(1)} ميجا` : `${file.sizeKb} كيلو`}</span>
                <button type="button" onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                  className="ms-auto text-[11px] text-faint">{t.intro.remove}</button>
              </div>
            ))}
            {files.map((file, index) => (
              <span key={`hidden-${file.name}-${index}`}>
                <input type="hidden" name="fileName" value={file.name} />
                <input type="hidden" name="fileSize" value={file.sizeKb} />
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-4 text-[11.5px] text-muted flex items-center gap-2">
          <span className="w-[6px] h-[6px] rounded-full bg-teal" />
          {t.intro.noFiles}
        </div>
      </form>
    </AssessFrame>
  )
}
