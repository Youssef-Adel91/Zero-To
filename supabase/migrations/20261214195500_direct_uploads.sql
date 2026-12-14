-- Zero To LMS: Direct browser uploads to Supabase Storage via signed upload URLs.
--
-- Raises the bucket and per-type limits back to what the grading pipeline expects
-- (20 MB PDF, 7 MB images, 10 MB Office/text) now that file bytes no longer pass
-- through Next.js Server Actions. Also lets the server read the first 4 KB of a
-- pending visitor upload to run the magic-bytes check (bytesMatch) in upload_confirm,
-- and delete a pending object when that check fails.

update storage.buckets
set file_size_limit = 20971520
where id = 'uploads';

alter table public.uploads drop constraint if exists uploads_size_kb_check;
alter table public.uploads add constraint uploads_size_kb_check check (size_kb between 1 and 20480);

create or replace function private.upload_max_kb(p_mime text)
returns int
language sql immutable
set search_path = ''
as $$
  select case
    when p_mime = 'application/pdf' then 20480
    when p_mime in ('image/png', 'image/jpeg', 'image/webp') then 7168
    else 10240
  end
$$;

-- Allow the Next server (acting as anon for a public-funnel visitor) to read the
-- first bytes of a pending upload for magic-byte verification, and to delete it if
-- verification fails. Once upload_confirm marks the row 'stored', upload_slot_open()
-- becomes false and anon loses all access immediately.
create policy "uploads bucket: read pending upload for verification"
  on storage.objects for select to anon
  using (bucket_id = 'uploads' and (select private.upload_slot_open(name)));

create policy "uploads bucket: delete pending upload on failed check"
  on storage.objects for delete to anon, authenticated
  using (bucket_id = 'uploads' and (select private.upload_slot_open(name)));

-- Step 2: reserve a slot using per-type size limits.
create or replace function public.upload_reserve(p_name text, p_size_kb int, p_mime text, p_visitor text default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_owner uuid := null;
  v_visitor text := null;
  v_id uuid := gen_random_uuid();
  v_path text;
begin
  if p_visitor is not null then
    v_visitor := private.visitor_hash(p_visitor);
    if (select count(*) from public.uploads u where u.visitor_hash = v_visitor and u.created_at > now() - interval '1 day') >= 12 then
      perform private.fail(429, 'too_many_uploads', 'رفعت ١٢ ملف النهارده، وده الحد. ارجع بكرة.');
    end if;
    v_path := format('visitor/%s', v_id);
  else
    v_owner := auth.uid();
    if v_owner is null then
      perform private.fail(401, 'unauthenticated', 'سجّل دخولك الأول.');
    end if;
    if (select count(*) from public.uploads u where u.owner_id = v_owner and u.created_at > now() - interval '1 day') >= 50 then
      perform private.fail(429, 'too_many_uploads', 'رفعت ٥٠ ملف النهارده، وده الحد. ارجع بكرة.');
    end if;
    v_path := format('user/%s/%s', v_owner, v_id);
  end if;

  if coalesce(trim(p_name), '') = '' or coalesce(p_size_kb, 0) <= 0 then
    perform private.fail(422, 'file_missing', 'مفيش ملف في الطلب.');
  end if;
  if not (p_mime = any (private.upload_types())) then
    perform private.fail(415, 'unsupported_type', 'نوع الملف ده مش مدعوم. ابعت PDF أو صورة أو Excel أو Word أو PowerPoint.');
  end if;
  if p_size_kb > private.upload_max_kb(p_mime) then
    perform private.fail(413, 'file_too_large', 'الملف أكبر من الحد المسموح. صغّره أو ابعت جزء منه.');
  end if;

  insert into public.uploads (id, owner_id, visitor_hash, object_path, name, size_kb, mime_type)
  values (v_id, v_owner, v_visitor, v_path, left(trim(p_name), 200), p_size_kb, p_mime);

  return jsonb_build_object('id', v_id, 'path', v_path);
end;
$$;

-- Helper for the server's confirm step: returns path and expected MIME of a pending
-- upload belonging to this visitor/user so the server can verify its magic bytes.
create or replace function public.upload_pending(p_id uuid, p_visitor text default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_upload public.uploads%rowtype;
begin
  select * into v_upload from public.uploads u
  where u.id = p_id
    and u.status = 'pending'
    and (
      (p_visitor is not null and u.visitor_hash = private.visitor_hash(p_visitor))
      or (p_visitor is null and u.owner_id = auth.uid())
    );
  if not found then
    perform private.fail(404, 'unknown_upload', 'الملف ده مش موجود.');
  end if;
  return jsonb_build_object('path', v_upload.object_path, 'mimeType', v_upload.mime_type);
end;
$$;

-- Step 4: confirm the stored object against per-type limits and its reserved MIME.
create or replace function public.upload_confirm(p_id uuid, p_visitor text default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_upload public.uploads%rowtype;
  v_size bigint;
  v_mime text;
begin
  select * into v_upload from public.uploads u
  where u.id = p_id
    and (
      (p_visitor is not null and u.visitor_hash = private.visitor_hash(p_visitor))
      or (p_visitor is null and u.owner_id = auth.uid())
    );
  if not found then
    perform private.fail(404, 'unknown_upload', 'الملف ده مش موجود.');
  end if;
  select (o.metadata ->> 'size')::bigint, lower(btrim(split_part(o.metadata ->> 'mimetype', ';', 1))) into v_size, v_mime
  from storage.objects o where o.bucket_id = 'uploads' and o.name = v_upload.object_path;
  if not found then
    perform private.fail(422, 'file_missing', 'مفيش ملف في الطلب.');
  end if;
  if v_size is null or v_size <= 0 then
    perform private.fail(422, 'file_missing', 'مفيش ملف في الطلب.');
  end if;
  if v_size > (private.upload_max_kb(v_upload.mime_type)::bigint * 1024) then
    perform private.fail(413, 'file_too_large', 'الملف أكبر من الحد المسموح. صغّره أو ابعت جزء منه.');
  end if;
  if v_mime is distinct from v_upload.mime_type or not (v_mime = any (private.upload_types())) then
    perform private.fail(415, 'unsupported_type', 'نوع الملف ده مش مدعوم. ابعت PDF أو صورة أو Excel أو Word أو PowerPoint.');
  end if;

  update public.uploads set status = 'stored', size_kb = greatest(1, ceil(v_size / 1024.0)::int) where id = v_upload.id
  returning * into v_upload;
  return jsonb_build_object('id', v_upload.id, 'name', v_upload.name, 'sizeKb', v_upload.size_kb, 'mimeType', v_upload.mime_type);
end;
$$;

revoke execute on function private.upload_max_kb(text) from public, anon, authenticated;
revoke execute on function public.upload_pending(uuid, text) from public;
grant execute on function public.upload_pending(uuid, text) to anon, authenticated;
