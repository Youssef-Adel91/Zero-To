/**
 * Upload in three steps: reserve a private path (the function checks size and
 * type), put the bytes in the `uploads` bucket at that path, then confirm. The
 * bucket refuses any path that wasn't reserved in the last 15 minutes.
 */
import type { UploadedFile } from '@/lib/types'
import { mimeOf, sizeKb } from '@/lib/uploads'
import { supabaseServer } from '@/lib/supabase/server'
import { ApiError } from '../client'
import { rpc } from './rpc'
import { bytesMatch } from './sniff'
import { ensureVisitor } from './visitor'

/** Where the file is going: the public assessment (visitor cookie) or a signed-in user's task. */
export type UploadScope = 'assess' | 'task'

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
