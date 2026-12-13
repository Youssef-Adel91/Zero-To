'use client'

import Icon from '@/components/icons'
import { common, assessFlow as t } from '@/lib/i18n'
import { fileSize, fill, num } from '@/lib/format'
import { UPLOAD_ACCEPT } from '@/lib/uploads'
import type { UploadItem } from './useUploads'

/** The optional upload area of step 1: picker, the files and their state. */
export default function UploadBox({
  items,
  full,
  onAdd,
  onRemove,
}: {
  items: UploadItem[]
  full: boolean
  onAdd: (list: FileList | null) => void
  onRemove: (key: string) => void
}) {
  return (
    <>
      <div className="mt-4 border border-dashed border-line rounded-[12px] bg-chip px-[16px] py-[14px] flex items-center gap-3">
        <span className="w-[30px] h-[30px] rounded-[9px] bg-surface border border-line flex items-center justify-center text-teal-deep shrink-0">
          <Icon name="up" size={15} />
        </span>
        <div className="min-w-0">
          <b className="block text-[12.5px] font-semibold">{t.intro.uploadTitle}</b>
          <span className="block text-[11px] text-muted mt-[2px]">{t.intro.uploadBody}</span>
          <span className="block text-[11px] text-faint mt-[2px]">{t.intro.uploadRules}</span>
        </div>
        <label className={'ms-auto shrink-0 text-[11.5px] font-semibold border border-line rounded-[8px] px-3 py-[7px] bg-surface ' +
          (full ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer')}>
          {t.intro.pick}
          <input type="file" multiple accept={UPLOAD_ACCEPT} disabled={full} className="hidden"
            onChange={(event) => {
              onAdd(event.target.files)
              event.target.value = ''
            }} />
        </label>
      </div>

      {items.length ? (
        <div className="mt-3 flex flex-col gap-2">
          <span className="text-[11px] font-bold text-faint">{fill(t.intro.fileCount, { n: num(items.length) })}</span>
          {items.map((item) => (
            <div key={item.key} className="flex items-center gap-3 border border-line rounded-[10px] px-3 py-2">
              <span className="text-[10px] font-bold text-muted bg-chip border border-linesoft rounded-[6px] px-[6px] py-[2px]">
                {item.name.split('.').pop()?.toUpperCase().slice(0, 4) ?? t.intro.fileKind}
              </span>
              <div className="min-w-0">
                <b className="block text-[12px] font-semibold truncate">{item.name}</b>
                {item.state === 'failed' && item.error ? (
                  <span className="block text-[11px] text-amber mt-[2px]">{t.intro.uploadError[item.error]}</span>
                ) : null}
              </div>
              <span className="text-[11px] text-muted shrink-0"><bdi>{fileSize(item.sizeKb, common.size)}</bdi></span>
              <span className={'text-[10.5px] font-bold rounded-full px-2 py-[2px] shrink-0 ' +
                (item.state === 'done' ? 'bg-teal-wash text-teal-deep' : item.state === 'failed' ? 'bg-amber-wash text-amber' : 'bg-chip text-muted')}>
                {t.intro.uploadState[item.state]}
              </span>
              <button type="button" onClick={() => onRemove(item.key)} className="ms-auto text-[11px] text-faint">{t.intro.remove}</button>
            </div>
          ))}
        </div>
      ) : null}
    </>
  )
}
