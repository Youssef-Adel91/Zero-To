'use client'

import { useState } from 'react'
import { uploadFileAction } from '@/app/actions'
import type { UploadErrorCode } from '@/lib/types'
import { checkUpload, sizeKb, UPLOAD_MAX_FILES } from '@/lib/uploads'

export interface UploadItem {
  key: string
  name: string
  sizeKb: number
  state: 'uploading' | 'done' | 'failed'
  /** Set once POST /uploads stored the file. */
  id?: string
  error?: UploadErrorCode
}

let sequence = 0

/**
 * Sends each picked file to POST /uploads as soon as it is chosen, so the
 * founder sees which ones made it before starting. Files that break the rules
 * fail on the spot without a request.
 */
export function useUploads() {
  const [items, setItems] = useState<UploadItem[]>([])

  function patch(key: string, change: Partial<UploadItem>) {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)))
  }

  async function send(key: string, file: File) {
    const body = new FormData()
    body.append('file', file, file.name)
    try {
      const result = await uploadFileAction(body)
      patch(key, result.ok ? { state: 'done', id: result.file.id } : { state: 'failed', error: result.code })
    } catch {
      patch(key, { state: 'failed', error: 'upload_failed' })
    }
  }

  function add(list: FileList | null) {
    if (!list) return
    const room = Math.max(0, UPLOAD_MAX_FILES - items.length)
    const picked = Array.from(list).slice(0, room)
    const next = picked.map((file): UploadItem => {
      sequence += 1
      const rejected = checkUpload(file)
      return {
        key: `up_${sequence}`,
        name: file.name,
        sizeKb: sizeKb(file.size),
        state: rejected ? 'failed' : 'uploading',
        error: rejected ?? undefined,
      }
    })
    setItems((current) => [...current, ...next])
    next.forEach((item, index) => {
      if (item.state === 'uploading') void send(item.key, picked[index])
    })
  }

  function remove(key: string) {
    setItems((current) => current.filter((item) => item.key !== key))
  }

  return {
    items,
    add,
    remove,
    busy: items.some((item) => item.state === 'uploading'),
    full: items.length >= UPLOAD_MAX_FILES,
    ids: items.flatMap((item) => (item.state === 'done' && item.id ? [item.id] : [])),
  }
}
