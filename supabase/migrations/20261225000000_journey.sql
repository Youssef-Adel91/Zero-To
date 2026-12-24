-- The idea-founder journey: gate (module 0), four weeks, written decision.
-- Additive only: nothing existing is altered. Same rule as the rest of the
-- schema: reads go through RLS, writes only through functions that check the
-- caller. Gate verdicts are not stored: the app computes them from the answers
-- (lib/zt/gate.ts), so there is no score a browser could forge.

create table public.zt_applications (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'enter', 'meeting', 'not_yet', 'enrolled')),
  decision_note text not null default '',
  meeting_times text not null default '',
  submitted_at timestamptz,
  decided_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.zt_work (
  user_id uuid not null references public.profiles (id) on delete cascade,
  key text not null check (key ~ '^w[1-4]-[a-z-]+$'),
  content jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'passed', 'returned')),
  coach_note text not null default '',
  reviewed_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table public.zt_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  task_key text not null,
  role text not null check (role in ('user', 'assistant')),
  text text not null check (char_length(text) <= 6000),
  level int not null default 0,
  created_at timestamptz not null default now()
);
create index zt_messages_user_task on public.zt_messages (user_id, task_key, id);

alter table public.zt_applications enable row level security;
alter table public.zt_work enable row level security;
alter table public.zt_messages enable row level security;
revoke all on public.zt_applications, public.zt_work, public.zt_messages from anon, authenticated;
grant select on public.zt_applications, public.zt_work, public.zt_messages to authenticated;

create policy zt_applications_read on public.zt_applications for select to authenticated
  using (user_id = auth.uid() or private.my_role() in ('trainer', 'admin'));
create policy zt_work_read on public.zt_work for select to authenticated
  using (user_id = auth.uid() or private.my_role() in ('trainer', 'admin'));
-- Coach chats are the participant's own; staff see the work, not the chat.
create policy zt_messages_read on public.zt_messages for select to authenticated
  using (user_id = auth.uid());

create function public.zt_save_application(p_data jsonb, p_submit boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v_status text;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 60000 then
    perform private.fail(422, 'bad_data', 'الإجابات أكبر من المسموح.');
  end if;
  select status into v_status from public.zt_applications where user_id = v_uid for update;
  if v_status in ('submitted', 'enter', 'meeting', 'enrolled') then
    perform private.fail(409, 'locked', 'طلبك اتبعت ومينفعش يتعدّل.');
  end if;
  insert into public.zt_applications as a (user_id, data, status, submitted_at)
  values (v_uid, p_data, case when p_submit then 'submitted' else 'draft' end, case when p_submit then now() end)
  on conflict (user_id) do update
    set data = excluded.data, status = excluded.status, submitted_at = excluded.submitted_at, updated_at = now();
end;
$$;

-- A founder (admin) confirms the outcome; the AI only marks.
create function public.zt_decide(p_user uuid, p_status text, p_note text, p_meeting text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('admin');
begin
  if p_status not in ('enter', 'meeting', 'not_yet', 'enrolled') then
    perform private.fail(422, 'bad_status', 'حالة غير معروفة.');
  end if;
  update public.zt_applications
  set status = p_status, decision_note = left(coalesce(p_note, ''), 2000),
      meeting_times = left(coalesce(p_meeting, ''), 500), decided_by = v_uid, updated_at = now()
  where user_id = p_user and status <> 'draft';
  if not found then
    perform private.fail(404, 'not_found', 'مفيش طلب مبعوت للمشارك ده.');
  end if;
end;
$$;

create function public.zt_save_work(p_key text, p_content jsonb, p_submit boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v_week int;
  v_status text;
  v_next text := 'draft';
begin
  if p_key is null or p_key !~ '^w[1-4]-[a-z-]+$' then
    perform private.fail(422, 'bad_key', 'تاسك غير معروف.');
  end if;
  if p_content is null or jsonb_typeof(p_content) <> 'object' or octet_length(p_content::text) > 60000 then
    perform private.fail(422, 'bad_data', 'التسليم أكبر من المسموح.');
  end if;
  if not exists (select 1 from public.zt_applications where user_id = v_uid and status = 'enrolled') then
    perform private.fail(403, 'not_enrolled', 'الأربع أسابيع لسه ماتفتحتش لحسابك.');
  end if;
  v_week := substr(p_key, 2, 1)::int;
  -- A week opens when the memo of the week before it has passed.
  if v_week > 1 and not exists (
    select 1 from public.zt_work
    where user_id = v_uid and key = 'w' || (v_week - 1) || '-memo' and status = 'passed'
  ) then
    perform private.fail(409, 'week_locked', 'الأسبوع ده بيفتح بعد ما مذكرة الأسبوع اللي قبله تعدّي.');
  end if;
  -- Item 7 stays locked until the coach passes the counter.
  if p_key = 'w1-memo' and not exists (
    select 1 from public.zt_work where user_id = v_uid and key = 'w1-counter' and status = 'passed'
  ) then
    perform private.fail(409, 'memo_locked', 'المذكرة بتفتح بعد ما المدرب يعدّي العدّاد.');
  end if;
  select status into v_status from public.zt_work where user_id = v_uid and key = p_key for update;
  if v_status in ('passed', 'submitted') then
    perform private.fail(409, 'locked', 'التسليم ده متقفل.');
  end if;
  if p_submit then
    -- Partner tasks are not graded by the coach.
    v_next := case when p_key ~ '-(review|secret)$' and p_key <> 'w4-final' then 'passed' else 'submitted' end;
  end if;
  insert into public.zt_work (user_id, key, content, status)
  values (v_uid, p_key, p_content, v_next)
  on conflict (user_id, key) do update
    set content = excluded.content, status = excluded.status, updated_at = now();
end;
$$;

create function public.zt_review_work(p_user uuid, p_key text, p_passed boolean, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or private.my_role() not in ('trainer', 'admin') then
    perform private.fail(403, 'forbidden', 'المراجعة للمدرب بس.');
  end if;
  if not p_passed and coalesce(trim(p_note), '') = '' then
    perform private.fail(422, 'note_required', 'اكتب إيه المطلوب يتعدّل.');
  end if;
  update public.zt_work
  set status = case when p_passed then 'passed' else 'returned' end,
      coach_note = left(coalesce(p_note, ''), 2000), reviewed_by = auth.uid(), updated_at = now()
  where user_id = p_user and key = p_key and status = 'submitted';
  if not found then
    perform private.fail(409, 'not_waiting', 'التسليم ده مش مستني مراجعة.');
  end if;
end;
$$;

-- One message of the coach chat. The daily cap bounds what one account can cost.
create function public.zt_add_message(p_task text, p_role text, p_text text, p_level int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v_today int;
begin
  if p_role not in ('user', 'assistant') or coalesce(trim(p_text), '') = '' then
    perform private.fail(422, 'bad_message', 'رسالة فاضية.');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 25));
  select count(*) into v_today from public.zt_messages
  where user_id = v_uid and role = p_role
    and (created_at at time zone 'Africa/Cairo')::date = private.today();
  if v_today >= 40 then
    perform private.fail(429, 'daily_limit', 'وصلت لحد رسايل النهارده.');
  end if;
  insert into public.zt_messages (user_id, task_key, role, text, level)
  values (v_uid, left(p_task, 40), p_role, left(p_text, 6000), greatest(0, least(coalesce(p_level, 0), 4)));
end;
$$;

revoke execute on function public.zt_save_application(jsonb, boolean), public.zt_decide(uuid, text, text, text),
  public.zt_save_work(text, jsonb, boolean), public.zt_review_work(uuid, text, boolean, text),
  public.zt_add_message(text, text, text, int) from public, anon;
grant execute on function public.zt_save_application(jsonb, boolean), public.zt_decide(uuid, text, text, text),
  public.zt_save_work(text, jsonb, boolean), public.zt_review_work(uuid, text, boolean, text),
  public.zt_add_message(text, text, text, int) to authenticated;
