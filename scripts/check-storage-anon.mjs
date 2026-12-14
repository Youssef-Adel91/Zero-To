#!/usr/bin/env node
// Proves, against the real project, that the public anon key cannot list,
// read or delete a pending upload. It reserves and uploads a tiny file as a
// visitor, then tries each as anon. Storage answers a blocked delete with
// success and removes nothing, so the delete is judged by whether the file
// can still be confirmed afterwards.
// Run: npm run check:storage-anon   (SUPABASE_SERVICE_ROLE_KEY, if set, removes the file;
// the row in public.uploads stays, as no API role may delete it)
import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env
if (!url || !anonKey) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.')
  process.exit(2)
}

const options = { auth: { persistSession: false, autoRefreshToken: false } }
const anon = createClient(url, anonKey, options)
const storage = anon.storage.from('uploads')
const visitor = randomBytes(32).toString('base64url')

const must = ({ data, error }, step) => {
  if (error) throw new Error(`${step}: ${error.message}`)
  return data
}

const slot = must(await anon.rpc('upload_reserve', { p_name: 'anon-check.pdf', p_size_kb: 1, p_mime: 'application/pdf', p_visitor: visitor }), 'reserve')
const signed = must(await storage.createSignedUploadUrl(slot.path), 'sign upload')
must(await storage.uploadToSignedUrl(slot.path, signed.token, Buffer.from('%PDF-1.4\n% anon check\n'), { contentType: 'application/pdf' }), 'upload')

const name = slot.path.split('/').pop()
const listed = await storage.list('visitor', { search: name })
const downloaded = await storage.download(slot.path)
const url60 = await storage.createSignedUrl(slot.path, 60)
await storage.remove([slot.path])
const confirmed = await anon.rpc('upload_confirm', { p_id: slot.id, p_visitor: visitor })

const allowed = {
  'list (SELECT)': Boolean(listed.data?.some((item) => item.name === name)),
  'download (SELECT)': !downloaded.error,
  'signed read URL (SELECT)': !url60.error,
  'delete (DELETE)': Boolean(confirmed.error),
}
for (const [what, yes] of Object.entries(allowed)) console.log(`${yes ? 'FAIL  anon CAN  ' : 'PASS  refused   '}${what}`)

if (serviceKey) {
  must(await createClient(url, serviceKey, options).storage.from('uploads').remove([slot.path]), 'clean up')
} else {
  console.log('No service key: the test file stays in the bucket.')
}
console.log(`Test row left in public.uploads: ${slot.id}`)

process.exitCode = Object.values(allowed).some(Boolean) ? 1 : 0
