-- Zero To LMS: anon loses read and delete on the uploads bucket.
--
-- Both policies from 20261214195500_direct_uploads.sql were tied to "the path
-- is pending", not to the caller, so anyone with the public anon key could
-- list, download or delete another person's pending upload. The Next server
-- now reads and removes pending objects with the service_role key, after
-- checking ownership through upload_pending(). Deploy that code, with
-- SUPABASE_SERVICE_ROLE_KEY set, before applying this.
--
-- What stays: insert to a reserved path, and read for the owner, an admin or
-- the trainer of the submission.

drop policy "uploads bucket: read pending upload for verification" on storage.objects;
drop policy "uploads bucket: delete pending upload on failed check" on storage.objects;
