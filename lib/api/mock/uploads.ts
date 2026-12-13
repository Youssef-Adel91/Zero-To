/**
 * Development mock for POST /uploads. It applies the same rules as the API,
 * keeps the file's metadata in memory and hands back a made-up id. The bytes
 * are read for their size only and then dropped: nothing is stored on disk.
 */
import type { AssessFileRef, UploadedFile } from '@/lib/types'
import { ApiError } from '../client'
import { checkUpload, mimeOf, sizeKb, UPLOAD_ERROR_STATUS } from '@/lib/uploads'

/** The messages the backend returns with each rejection (see the contract). */
const MESSAGES = {
  file_too_large: 'الملف أكبر من ١٠ ميجا. صغّره أو ابعت جزء منه.',
  unsupported_type: 'نوع الملف ده مش مدعوم. ابعت PDF أو صورة أو Excel أو Word أو PowerPoint.',
  file_missing: 'مفيش ملف في الطلب.',
} as const

const stored = new Map<string, UploadedFile>()
let counter = 0

export function uploadFile(file: File): UploadedFile {
  const code = checkUpload(file)
  if (code && code !== 'upload_failed') throw new ApiError(UPLOAD_ERROR_STATUS[code], MESSAGES[code], code)
  counter += 1
  const saved: UploadedFile = { id: `upl_mock_${counter}`, name: file.name, sizeKb: sizeKb(file.size), mimeType: mimeOf(file) }
  stored.set(saved.id, saved)
  return saved
}

/** Turns what the intro sent into name and size, whichever form it used. */
export function resolveFile(ref: AssessFileRef): { name: string; sizeKb: number } {
  if ('id' in ref) {
    const found = stored.get(ref.id)
    if (!found) throw new ApiError(422, 'الملف ده مش موجود. ارفعه تاني.', 'unknown_upload')
    return { name: found.name, sizeKb: found.sizeKb }
  }
  return ref
}
