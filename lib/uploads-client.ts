'use client'

import { createBrowserClient } from '@supabase/ssr'
import { confirmUploadAction, reserveUploadAction, uploadFileAction } from '@/app/actions'
import type { UploadScope } from '@/lib/api/supabase/uploads'
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL, useMock } from '@/lib/supabase/env'
import type { UploadResult } from '@/lib/types'
import { checkUpload, mimeOf } from '@/lib/uploads'

let browserClient: ReturnType<typeof createBrowserClient> | null = null

function getBrowserClient() {
  if (!browserClient) browserClient = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  return browserClient
}

/**
 * Uploads one file from the browser. On Supabase, reserves a path via Server Action,
 * PUTs the bytes directly to Supabase Storage using the signed upload token (bypassing
 * Next.js / Vercel's 4.5 MB body limit), then confirms on the server.
 */
export async function uploadFileFromBrowser(file: File, scope: UploadScope = 'assess'): Promise<UploadResult> {
  const rejected = checkUpload(file)
  if (rejected) return { ok: false, code: rejected }

  if (!useMock && hasSupabase) {
    const reserved = await reserveUploadAction({
      name: file.name,
      sizeBytes: file.size,
      mimeType: mimeOf(file),
      scope,
    })
    if (!reserved.ok) return reserved

    const { error } = await getBrowserClient()
      .storage.from('uploads')
      .uploadToSignedUrl(reserved.path, reserved.token, file, { contentType: reserved.mimeType })
    if (error) return { ok: false, code: 'upload_failed' }

    return confirmUploadAction({ id: reserved.id, scope })
  }

  const body = new FormData()
  body.append('file', file, file.name)
  return uploadFileAction(body)
}
