-- Zero To LMS: POST /uploads on Supabase Storage.
--
-- Flow (lib/api/supabase/uploads.ts runs it on the Next server):
--   1. The server action checks size, type and the file's first bytes.
--   2. upload_reserve() records a pending upload and returns a random object path.
--   3. The file goes to the private `uploads` bucket at that path. The storage
--      policy only lets a caller write to a path that is reserved and pending,
--      so nobody can write anywhere else in the bucket.
--   4. upload_confirm() checks the object exists and marks the upload stored.
-- A public-funnel visitor has no account: the Next server keeps a random token
-- in an httpOnly cookie and passes it here; only its SHA-256 is stored.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'uploads', 'uploads', false, 10485760,
  array[
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/csv', 'text/plain',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
);

create function private.upload_types()
returns text[]
language sql immutable
set search_path = ''
as $$
  select array[
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/csv', 'text/plain',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
$$;

-- SHA-256 of the visitor's cookie token; 401 when the token is missing or short.
create function private.visitor_hash(p_token text)
returns text
language plpgsql immutable
set search_path = ''
as $$
begin
  if p_token is null or length(p_token) < 32 then
    perform private.fail(401, 'no_visitor', 'ابدأ التقييم من الأول.');
  end if;
  return encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
end;
$$;

-- Used by the storage insert policy: is this object path reserved and still pending?
create function private.upload_slot_open(p_path text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.uploads u
    where u.object_path = p_path and u.status = 'pending' and u.created_at > now() - interval '15 minutes'
  )
$$;

-- Used by the storage select policy: the owner, an admin, or the trainer of the submission it is attached to.
create function private.can_read_object(p_path text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.uploads u
    where u.object_path = p_path
      and (
        u.owner_id = auth.uid()
        or private.is_admin()
        or exists (select 1 from public.submissions s where s.file_id = u.id and private.trains_student(s.student_id))
      )
  )
$$;

grant execute on function private.upload_slot_open(text) to anon;
grant execute on function private.fail(int, text, text) to anon;
grant execute on function private.visitor_hash(text) to anon;

create policy "uploads bucket: write only to a reserved path"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'uploads' and (select private.upload_slot_open(name)));

create policy "uploads bucket: owner, admin, trainer read"
  on storage.objects for select to authenticated
  using (bucket_id = 'uploads' and (select private.can_read_object(name)));

-- Step 2. p_visitor is the funnel cookie token; leave it null when signed in.
create function public.upload_reserve(p_name text, p_size_kb int, p_mime text, p_visitor text default null)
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
      perform private.fail(422, 'too_many_files', 'أقصى عدد ملفات ٦.');
    end if;
    v_path := format('visitor/%s', v_id);
  else
    v_owner := auth.uid();
    if v_owner is null then
      perform private.fail(401, 'unauthenticated', 'سجّل دخولك الأول.');
    end if;
    v_path := format('user/%s/%s', v_owner, v_id);
  end if;

  if coalesce(trim(p_name), '') = '' or coalesce(p_size_kb, 0) <= 0 then
    perform private.fail(422, 'file_missing', 'مفيش ملف في الطلب.');
  end if;
  if p_size_kb > 10240 then
    perform private.fail(413, 'file_too_large', 'الملف أكبر من ١٠ ميجا. صغّره أو ابعت جزء منه.');
  end if;
  if not (p_mime = any (private.upload_types())) then
    perform private.fail(415, 'unsupported_type', 'نوع الملف ده مش مدعوم. ابعت PDF أو صورة أو Excel أو Word أو PowerPoint.');
  end if;

  insert into public.uploads (id, owner_id, visitor_hash, object_path, name, size_kb, mime_type)
  values (v_id, v_owner, v_visitor, v_path, left(trim(p_name), 200), p_size_kb, p_mime);

  return jsonb_build_object('id', v_id, 'path', v_path);
end;
$$;

-- Step 4. Returns the contract's UploadedFile.
create function public.upload_confirm(p_id uuid, p_visitor text default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_upload public.uploads%rowtype;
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
  if not exists (select 1 from storage.objects o where o.bucket_id = 'uploads' and o.name = v_upload.object_path) then
    perform private.fail(422, 'file_missing', 'مفيش ملف في الطلب.');
  end if;

  update public.uploads set status = 'stored' where id = v_upload.id;
  return jsonb_build_object('id', v_upload.id, 'name', v_upload.name, 'sizeKb', v_upload.size_kb, 'mimeType', v_upload.mime_type);
end;
$$;

revoke execute on function public.upload_reserve(text, int, text, text) from public;
revoke execute on function public.upload_confirm(uuid, text) from public;
grant execute on function public.upload_reserve(text, int, text, text) to anon, authenticated;
grant execute on function public.upload_confirm(uuid, text) to anon, authenticated;
