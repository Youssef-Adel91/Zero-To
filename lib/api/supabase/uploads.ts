/**
 * Upload in three steps:
 *   1. reserveUpload: checks size/type, reserves a private path (`upload_reserve`),
 *      and mints a signed upload URL (`createSignedUploadUrl`).
 *   2. Browser uploads the file bytes directly to Supabase Storage via `uploadToSignedUrl`
 *      so large files (up to 20 MB) never pass through Next.js / Vercel.
 *   3. confirmUpload: reads the first 4 KB of the stored object to verify magic bytes
 *      (`bytesMatch`), deletes the object if invalid, or confirms it via `upload_confirm`.
 *
 * The bucket refuses any path that wasn't reserved in the last 15 minutes.
 */
import type { UploadedFile } from '@/lib/types'
import { mimeOf, sizeKb } from '@/lib/uploads'
import { supabaseServer } from '@/lib/supabase/server'
import { ApiError } from '../client'
import { rpc } from './rpc'
import { bytesMatch } from './sniff'
import { ensureVisitor, readVisitor } from './visitor'

/** Where the file is going: the public assessment (visitor cookie) or a signed-in user's task. */
export type UploadScope = 'assess' | 'task'

export interface ReservedUpload {
  id: string
  path: string
  token: string
  mimeType: string
}

export async function reserveUpload(
  input: { name: string; sizeBytes: number; mimeType: string },
  scope: UploadScope = 'assess',
): Promise<ReservedUpload> {
  const mime = mimeOf({ name: input.name, type: input.mimeType })
  const visitor = scope === 'assess' ? ensureVisitor() : undefined
  const slot = await rpc<{ id: string; path: string }>('upload_reserve', {
    p_name: input.name,
    p_size_kb: sizeKb(input.sizeBytes),
    p_mime: mime,
    p_visitor: visitor,
  })

  const { data, error } = await supabaseServer().storage.from('uploads').createSignedUploadUrl(slot.path)
  if (error || !data) throw new ApiError(502, 'الملف ما اترفعش، جرّب تاني.', 'upload_failed')

  return { id: slot.id, path: slot.path, token: data.token, mimeType: mime }
}

export async function confirmUpload(id: string, scope: UploadScope = 'assess'): Promise<UploadedFile> {
  const visitor = scope === 'assess' ? readVisitor() : undefined
  const pending = await rpc<{ path: string; mimeType: string }>('upload_pending', {
    p_id: id,
    p_visitor: visitor,
  })

  const storage = supabaseServer().storage.from('uploads')
  const { data: signed, error: signError } = await storage.createSignedUrl(pending.path, 60)
  if (signError || !signed?.signedUrl) throw new ApiError(502, 'الملف ما اترفعش، جرّب تاني.', 'upload_failed')

  const res = await fetch(signed.signedUrl, { headers: { Range: 'bytes=0-4095' }, cache: 'no-store' })
  if (res.status === 416) {
    await storage.remove([pending.path]).catch(() => {})
    throw new ApiError(422, 'مفيش ملف في الطلب.', 'file_missing')
  }
  if (!res.ok) throw new ApiError(502, 'الملف ما اترفعش، جرّب تاني.', 'upload_failed')

  const firstBytes = new Uint8Array(await res.arrayBuffer())
  if (!bytesMatch(pending.mimeType, firstBytes)) {
    await storage.remove([pending.path]).catch(() => {})
    throw new ApiError(415, 'نوع الملف مش مطابق لمحتواه.', 'unsupported_type')
  }

  return rpc<UploadedFile>('upload_confirm', { p_id: id, p_visitor: visitor })
}

export async function uploadFile(file: File, scope: UploadScope = 'assess'): Promise<UploadedFile> {
  const mime = mimeOf(file)
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!bytesMatch(mime, bytes)) throw new ApiError(415, 'نوع الملف مش مطابق لمحتواه.', 'unsupported_type')

  const visitor = scope === 'assess' ? ensureVisitor() : undefined
  const slot = await rpc<{ id: string; path: string }>('upload_reserve', {
    p_name: file.name,
    p_size_kb: sizeKb(file.size),
    p_mime: mime,
    p_visitor: visitor,
  })

  const { error } = await supabaseServer().storage.from('uploads').upload(slot.path, bytes, { contentType: mime, upsert: false })
  if (error) throw new ApiError(502, 'الملف ما اترفعش، جرّب تاني.', 'upload_failed')

  return rpc<UploadedFile>('upload_confirm', { p_id: slot.id, p_visitor: visitor })
}
