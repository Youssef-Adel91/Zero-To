-- Zero To LMS: fixes from the pre-demo review.
--   1. The rubric scores a trainer types are stored (trainer_save_rubric).
--   2. Students can tick task steps (me_step_progress).
--   3. A submission can carry details beyond its one-line summary (me_submit_task).
--   4. Admins, and a session's own trainer, set the session's join link (staff_set_session_link, admin_sessions).
--   5. The assistant's decision is made here from the question, never taken from the caller.
--   6. upload_confirm checks the stored object's real size and type.
--   7. A cap on the public funnel as a whole, since a visitor can always mint a new token.

-- ------------------------------------------------------------ 5. assistant

-- Same rules as lib/ai/policy.ts (keep them in step; evals/assistant-policy.json covers both).
create function private.decide_ask(p_text text)
returns text
language sql immutable
set search_path = ''
as $$
  select case when t ~* any(array['(?<![a-zA-Z\u0621-\u063A\u0641-\u064A\u0671-\u06D3])(بكام|كام|سعر|سعره|تمن|تمنه|تكلفة|مصاريف|اسم|اسمه|اسمها|امتى|إمتى|ميعاد|تاريخ|نسبة|رقم|درجتي|سكوري)(?![a-zA-Z\u0621-\u063A\u0641-\u064A\u0671-\u06D3])','\yhow much\y','\yhow many\y','\yprice\y','\ycost\y','\ywhen\y','\ywho is\y','\yname of\y','\ydeadline\y','\ymy score\y']) then 'handoff' when t ~* any(array['اشرح','وضّ?ح','يعني إيه','\yexplain\y','مش عايز الإجابة','مش عايز الاجابة']) then 'explain' when t ~* any(array['اكتبلي','اكتب لي','اكتبهالي','حلّ?ها','حلّ?هالي','الحل','الإجابة','الاجابة','اعملهالي','\ywrite (it|this|the)\y','\ydo it for me\y','\ysolve\y','\ythe answer\y']) then 'no_write' else 'explain' end
  from (select btrim(coalesce(p_text, '')) as t) s
$$;

-- p_decision stays in the signature for old callers and is ignored.
create or replace function public.me_assistant_ask(p_conversation uuid, p_text text, p_decision text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_conv public.ai_conversations%rowtype;
  v_reply public.ai_canned_replies%rowtype;
  v_decision text := private.decide_ask(p_text);
  v_cost numeric;
begin
  select c.* into v_conv from public.ai_conversations c
  where c.id = p_conversation and c.owner_id = v_me and c.surface = 'student'
  for update;
  if v_conv.id is null then
    perform private.fail(404, 'unknown_conversation', 'المحادثة دي مش موجودة.');
  end if;
  if coalesce(trim(p_text), '') = '' then
    perform private.fail(422, 'empty_message', 'اكتب سؤالك الأول.');
  end if;
  if v_conv.state = 'capped' then
    perform private.fail(409, 'conversation_capped', 'المحادثة دي وصلت لحدها. ابدأ محادثة جديدة أو اسأل المرشدة.');
  end if;
  select r.* into v_reply from public.ai_canned_replies r where r.decision = v_decision;
  if v_reply.decision is null then
    perform private.fail(422, 'unknown_decision', 'السؤال ده مش واضح.');
  end if;

  insert into public.ai_messages (conversation_id, sender, text) values (v_conv.id, 'me', left(trim(p_text), 2000));
  insert into public.ai_trace_steps (conversation_id, kind, name, ms, cost_usd) values (v_conv.id, 'tool', 'read_task', 60, 0);
  if v_decision = 'handoff' then
    insert into public.ai_trace_steps (conversation_id, kind, name, ms, cost_usd) values (v_conv.id, 'tool', 'notify_coach', 90, 0);
  end if;
  insert into public.ai_trace_steps (conversation_id, kind, name, ms, cost_usd) values (v_conv.id, 'model', 'reply', 1500, v_reply.cost_usd);
  insert into public.ai_messages (conversation_id, sender, text, handoff)
  values (v_conv.id, 'assistant', v_reply.text, v_decision = 'handoff');

  select coalesce(sum(s.cost_usd), 0) into v_cost from public.ai_trace_steps s where s.conversation_id = v_conv.id;
  if v_cost + v_reply.cost_usd > v_conv.cap_usd then
    update public.ai_conversations set state = 'capped' where id = v_conv.id;
  end if;

  return private.ai_assistant_view(v_conv.id);
end;
$$;

-- ------------------------------------------------------------ 1. rubric

-- PATCH /trainer/submissions/{id}/rubric with [{criterionId, score}]. Only while the version is in review.
create function public.trainer_save_rubric(p_id uuid, p_scores jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_sub public.submissions%rowtype;
  v_item jsonb;
  v_criterion public.rubric_criteria%rowtype;
  v_score numeric;
  v_saved int := 0;
begin
  perform private.require_role('trainer');
  v_sub := private.require_trained_submission(p_id);
  if v_sub.state <> 'reviewing' then
    perform private.fail(409, 'already_graded', 'التسليم ده اتقيّم خلاص.');
  end if;
  if jsonb_typeof(coalesce(p_scores, '[]'::jsonb)) <> 'array' then
    perform private.fail(422, 'invalid_score', 'الدرجات مش مفهومة.');
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_scores, '[]'::jsonb)) loop
    select rc.* into v_criterion from public.rubric_criteria rc
    where rc.id = (case when v_item ->> 'criterionId' ~ '^[0-9a-fA-F-]{36}$' then (v_item ->> 'criterionId')::uuid end)
      and rc.task_id = v_sub.task_id;
    if v_criterion.id is null then
      perform private.fail(422, 'invalid_criterion', 'المعيار ده مش من معايير المهمة.');
    end if;
    v_score := case when jsonb_typeof(v_item -> 'score') = 'number' then (v_item ->> 'score')::numeric end;
    if v_score is null or v_score < 0 or v_score > least(v_criterion.max_score, 10) then
      perform private.fail(422, 'invalid_score', 'الدرجة لازم تكون من 0 لـ ' || least(v_criterion.max_score, 10) || '.');
    end if;
    insert into public.rubric_scores (submission_id, criterion_id, score)
    values (v_sub.id, v_criterion.id, round(v_score, 1))
    on conflict (submission_id, criterion_id) do update set score = excluded.score;
    v_saved := v_saved + 1;
  end loop;

  return jsonb_build_object('submissionId', v_sub.id, 'saved', v_saved);
end;
$$;

-- ------------------------------------------------------------ 2. task steps

-- POST /me/steps/{id} with delta 1 or -1. A plain step is done or not;
-- a counted step (3 of 5 interviews) moves by one and is done at its total.
create function public.me_step_progress(p_step uuid, p_delta int)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_step public.task_steps%rowtype;
  v_cohort public.cohorts%rowtype;
  v_count int;
  v_done boolean;
begin
  if p_delta is null or p_delta not in (-1, 1) then
    perform private.fail(422, 'invalid_delta', 'الخطوة بتتقدم واحدة واحدة.');
  end if;
  select st.* into v_step from public.task_steps st
  join public.tasks t on t.id = st.task_id
  join public.enrollments e on e.cohort_id = t.cohort_id and e.student_id = v_me
  where st.id = p_step;
  if v_step.id is null then
    perform private.fail(404, 'step_not_found', 'الخطوة دي مش موجودة.');
  end if;
  select c.* into v_cohort from public.cohorts c join public.tasks t on t.cohort_id = c.id where t.id = v_step.task_id;
  if (select t.week from public.tasks t where t.id = v_step.task_id) > greatest(1, private.cohort_week(v_cohort.starts_on, v_cohort.weeks)) then
    perform private.fail(404, 'step_not_found', 'الخطوة دي مش موجودة.');
  end if;

  if v_step.progress_total is null then
    v_count := 0;
    v_done := p_delta = 1;
  else
    select greatest(0, least(v_step.progress_total, coalesce(sp.done_count, 0) + p_delta)) into v_count
    from (select 1) one
    left join public.step_progress sp on sp.step_id = v_step.id and sp.student_id = v_me;
    v_done := v_count >= v_step.progress_total;
  end if;

  insert into public.step_progress (student_id, step_id, done_count, completed_at)
  values (v_me, v_step.id, v_count, case when v_done then now() end)
  on conflict (student_id, step_id) do update
  set done_count = excluded.done_count,
      completed_at = case when v_done then coalesce(public.step_progress.completed_at, now()) end;

  return jsonb_build_object('stepId', v_step.id, 'done', v_done, 'count', v_count);
end;
$$;

-- ------------------------------------------------------------ 3. submission details

-- POST /me/tasks/{id}/versions with an optional body: the details the trainer reads.
create function public.me_submit_task(p_task_id uuid, p_summary text, p_body text default null, p_file_id uuid default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
begin
  if v_body is not null and char_length(v_body) > 8000 then
    perform private.fail(422, 'body_too_long', 'التفاصيل أطول من 8000 حرف. اختصرها أو حطها في ملف.');
  end if;
  v_result := public.me_submit_version(p_task_id, p_summary, p_file_id);
  update public.submissions set body = v_body
  where id = (v_result ->> 'id')::uuid and student_id = auth.uid();
  return v_result;
end;
$$;

-- ------------------------------------------------------------ 4. session links

-- GET /admin/sessions: sessions from today on, for setting their links.
create function public.admin_sessions()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
begin
  perform private.require_role('admin');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id, 'title', s.title, 'startsAt', s.starts_at, 'cohortName', c.name,
      'trainerName', p.full_name, 'joinUrl', s.join_url
    ) order by s.starts_at)
    from public.sessions s
    join public.cohorts c on c.id = s.cohort_id
    left join public.profiles p on p.id = s.trainer_id
    where s.starts_at > now() - interval '2 hours'
  ), '[]'::jsonb);
end;
$$;

-- PATCH /sessions/{id}/link. An admin, or the trainer running the session. Empty clears it.
create function public.staff_set_session_link(p_session uuid, p_url text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_session public.sessions%rowtype;
  v_url text := nullif(btrim(coalesce(p_url, '')), '');
begin
  if auth.uid() is null then
    perform private.fail(401, 'unauthenticated', 'سجّل دخولك الأول.');
  end if;
  select s.* into v_session from public.sessions s where s.id = p_session;
  if v_session.id is null or not (private.is_admin() or v_session.trainer_id = auth.uid()) then
    perform private.fail(404, 'session_not_found', 'الجلسة دي مش موجودة.');
  end if;
  if v_url is not null and (v_url !~ '^https://[^\s]+$' or char_length(v_url) > 500) then
    perform private.fail(422, 'invalid_url', 'اللينك لازم يبدأ بـ https://');
  end if;
  update public.sessions set join_url = v_url where id = v_session.id;
  return jsonb_build_object('id', v_session.id, 'joinUrl', v_url);
end;
$$;

-- ------------------------------------------------------------ 6. uploads

-- Step 2 again, with the daily cap's message matching the cap (12 a day per visitor).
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

-- Step 4 again: the size and type come from the stored object, not from what the caller said.
-- The bucket already refuses files over 10 MB and types outside the list; this catches a
-- caller who reserved one type and stored another, and records the real size.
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
  if v_size > 10485760 then
    perform private.fail(413, 'file_too_large', 'الملف أكبر من ١٠ ميجا. صغّره أو ابعت جزء منه.');
  end if;
  if v_mime is distinct from v_upload.mime_type or not (v_mime = any (private.upload_types())) then
    perform private.fail(415, 'unsupported_type', 'نوع الملف ده مش مدعوم. ابعت PDF أو صورة أو Excel أو Word أو PowerPoint.');
  end if;

  update public.uploads set status = 'stored', size_kb = greatest(1, ceil(v_size / 1024.0)::int) where id = v_upload.id
  returning * into v_upload;
  return jsonb_build_object('id', v_upload.id, 'name', v_upload.name, 'sizeKb', v_upload.size_kb, 'mimeType', v_upload.mime_type);
end;
$$;

-- ------------------------------------------------------------ 7. funnel-wide caps

-- Per-token limits stop one visitor; these stop a flood of new tokens.
-- The real fix for abuse is at the edge (a CAPTCHA or a rate limit by IP), see docs/backend.md.
create function private.guard_funnel_volume()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'assess_sessions' then
    if (select count(*) from public.assess_sessions s where s.created_at > now() - interval '1 hour') >= 150 then
      perform private.fail(429, 'busy', 'التقييم عليه ضغط دلوقتي. جرّب كمان شوية.');
    end if;
  elsif new.visitor_hash is not null then
    if (select count(*) from public.uploads u where u.visitor_hash is not null and u.created_at > now() - interval '1 hour') >= 300 then
      perform private.fail(429, 'busy', 'الرفع عليه ضغط دلوقتي. جرّب كمان شوية.');
    end if;
  end if;
  return new;
end;
$$;

create trigger assess_sessions_volume before insert on public.assess_sessions
  for each row execute function private.guard_funnel_volume();
create trigger uploads_visitor_volume before insert on public.uploads
  for each row execute function private.guard_funnel_volume();

create index if not exists assess_sessions_created_at on public.assess_sessions (created_at);
create index if not exists uploads_created_at on public.uploads (created_at);

-- ------------------------------------------------------------ grants

revoke execute on function private.decide_ask(text), private.guard_funnel_volume() from public, anon, authenticated;
revoke execute on function public.trainer_save_rubric(uuid, jsonb), public.me_step_progress(uuid, int),
  public.me_submit_task(uuid, text, text, uuid), public.admin_sessions(), public.staff_set_session_link(uuid, text)
  from public, anon;
grant execute on function public.trainer_save_rubric(uuid, jsonb), public.me_step_progress(uuid, int),
  public.me_submit_task(uuid, text, text, uuid), public.admin_sessions(), public.staff_set_session_link(uuid, text)
  to authenticated;
