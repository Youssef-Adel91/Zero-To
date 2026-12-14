/**
 * The file attached to one submission, as bytes, for the grader on the
 * server. Everything goes through the caller's own session, so row-level
 * security decides: the student who owns it, the trainer of that student, or
 * an admin. Nobody else gets the file, here or from the bucket.
 */
import { supabaseServer } from '@/lib/supabase/server'
import { toApiError } from './rpc'

export type SubmissionFile = { name: string; mimeType: string; bytes: Uint8Array | null }

export async function getSubmissionFile(submissionId: string): Promise<SubmissionFile | null> {
  const client = supabaseServer()
  const { data: submission, error } = await client.from('submissions').select('id, file_id').eq('id', submissionId).maybeSingle()
  if (error) throw toApiError(error)
  if (!submission?.file_id) return null

  const { data: upload } = await client
    .from('uploads')
    .select('id, name, mime_type, object_path, size_kb, status')
    .eq('id', submission.file_id)
    .maybeSingle()
  if (!upload) return { name: '', mimeType: '', bytes: null }
  if (upload.status !== 'stored') return { name: upload.name, mimeType: upload.mime_type, bytes: null }

  const { data: blob, error: download } = await client.storage.from('uploads').download(upload.object_path)
  if (download || !blob) return { name: upload.name, mimeType: upload.mime_type, bytes: null }
  return { name: upload.name, mimeType: upload.mime_type, bytes: new Uint8Array(await blob.arrayBuffer()) }
}
