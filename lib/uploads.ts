/**
 * Upload rules shared by the browser (instant feedback), the server action and
 * the mock. The backend enforces the same limits; see POST /uploads in
 * docs/api-contract.md.
 */
import type { UploadErrorCode } from '@/lib/types'

/** Largest file the API accepts, in kilobytes (10 MB). */
export const UPLOAD_MAX_KB = 10 * 1024

/** Most files one assessment session can attach. */
export const UPLOAD_MAX_FILES = 6

/** MIME types the API accepts, with the extensions the file picker offers. */
export const UPLOAD_TYPES: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg,.jpeg',
  'image/webp': '.webp',
  'text/csv': '.csv',
  'text/plain': '.txt',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
}

/** Value for the file input's accept attribute. */
export const UPLOAD_ACCEPT = Object.values(UPLOAD_TYPES).join(',')


/** HTTP status for each rejection, as the contract defines it. */
export const UPLOAD_ERROR_STATUS: Record<Exclude<UploadErrorCode, 'upload_failed' | 'too_many_uploads'>, number> = {
  file_too_large: 413,
  unsupported_type: 415,
  file_missing: 422,
}

export function sizeKb(bytes: number): number {
  return Math.max(1, Math.round(bytes / 1024))
}

/** Browsers leave type empty for some files; fall back to the extension. */
export function mimeOf(file: { name: string; type: string }): string {
  if (file.type && UPLOAD_TYPES[file.type]) return file.type
  const ext = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`
  const match = Object.entries(UPLOAD_TYPES).find(([, exts]) => exts.split(',').includes(ext))
  return match ? match[0] : file.type
}

/** Returns the rejection code, or null when the file is within the rules. */
export function checkUpload(file: { name: string; type: string; size: number }): Exclude<UploadErrorCode, 'upload_failed' | 'too_many_uploads'> | null {
  if (!file.name || file.size <= 0) return 'file_missing'
  if (sizeKb(file.size) > UPLOAD_MAX_KB) return 'file_too_large'
  if (!UPLOAD_TYPES[mimeOf(file)]) return 'unsupported_type'
  return null
}
