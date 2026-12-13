-- Zero To LMS: helpers, sign-up trigger, grants and row-level security.
--
-- The rule: reads go through RLS (every table below has it on), writes go
-- through the API functions in later migrations, which check role and
-- ownership themselves. anon and authenticated get no direct INSERT, UPDATE
-- or DELETE on any table.

-- ---------------------------------------------------------------- helpers

-- Raise an error the API layer turns into the contract's status and code.
-- PostgREST maps SQLSTATE PTxxx to HTTP status xxx; `detail` carries the code.
create function private.fail(p_status int, p_code text, p_message text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception using errcode = 'PT' || p_status::text, message = p_message, detail = p_code;
end;
$$;

create function private.my_role()
returns public.app_role
language sql stable security definer
set search_path = ''
as $$ select p.role from public.profiles p where p.id = auth.uid() $$;

-- 401 when signed out, 403 when the role is wrong. Returns the caller's id.
create function private.require_role(p_role public.app_role)
returns uuid
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_role public.app_role;
begin
  if auth.uid() is null then
    perform private.fail(401, 'unauthenticated', 'سجّل دخولك الأول.');
  end if;
  select p.role into v_role from public.profiles p where p.id = auth.uid();
  if v_role is distinct from p_role then
    perform private.fail(403, 'forbidden', 'الصفحة دي مش متاحة لحسابك.');
  end if;
  return auth.uid();
end;
$$;

create function private.my_cohort_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$ select e.cohort_id from public.enrollments e where e.student_id = auth.uid() $$;

create function private.trains_cohort(p_cohort uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cohort_trainers ct
    where ct.cohort_id = p_cohort and ct.trainer_id = auth.uid()
  )
$$;

create function private.trains_student(p_student uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    join public.cohort_trainers ct on ct.cohort_id = e.cohort_id
    where e.student_id = p_student and ct.trainer_id = auth.uid()
  )
$$;

create function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$ select coalesce((select p.role = 'admin' from public.profiles p where p.id = auth.uid()), false) $$;

-- Today in Cairo, and signed whole days from today to a timestamp (negative = late).
create function private.today()
returns date
language sql stable
set search_path = ''
as $$ select (now() at time zone 'Africa/Cairo')::date $$;

create function private.days_until(p_at timestamptz)
returns int
language sql stable
set search_path = ''
as $$ select case when p_at is null then null else (p_at at time zone 'Africa/Cairo')::date - private.today() end $$;

-- Week the cohort is in today, between 0 (not started) and its last week.
create function private.cohort_week(p_starts date, p_weeks int)
returns int
language sql stable
set search_path = ''
as $$ select greatest(0, least(p_weeks, ((private.today() - p_starts) / 7) + 1)) $$;

create function private.cohort_status(p_starts date, p_ends date)
returns text
language sql stable
set search_path = ''
as $$
  select case
    when private.today() < p_starts then 'enrolling'
    when private.today() > p_ends then 'finished'
    else 'running'
  end
$$;

create function private.invoice_state(p_due timestamptz, p_paid timestamptz)
returns text
language sql stable
set search_path = ''
as $$ select case when p_paid is not null then 'paid' when p_due < now() then 'overdue' else 'due' end $$;

-- Two letters for an avatar: the first letter of the first two words, titles skipped.
create function private.initials(p_name text)
returns text
language sql immutable
set search_path = ''
as $$
  select coalesce(string_agg(left(w, 1), '' order by n), '')
  from (
    select w, n
    from unnest(regexp_split_to_array(trim(coalesce(p_name, '')), '\s+')) with ordinality as t(w, n)
    where w <> '' and w not in ('م.', 'د.', 'أ.')
    order by n
    limit 2
  ) words
$$;

-- Arabic calendar labels, so the API sends finished strings like the contract shows.
create function private.ar_weekday(p_day date)
returns text
language sql immutable
set search_path = ''
as $$ select (array['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'])[extract(dow from p_day)::int + 1] $$;

create function private.ar_month(p_day date)
returns text
language sql immutable
set search_path = ''
as $$ select (array['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'])[extract(month from p_day)::int] $$;

create function private.ar_clock(p_at timestamptz)
returns text
language sql stable
set search_path = ''
as $$
  select format('%s:%s %s',
    case when h % 12 = 0 then 12 else h % 12 end,
    to_char(local_at, 'MI'),
    case when h < 12 then 'ص' else 'م' end)
  from (select p_at at time zone 'Africa/Cairo' as local_at) t,
  lateral (select extract(hour from t.local_at)::int as h) hh
$$;

-- ---------------------------------------------------------------- sign-up

-- Every new auth user gets a student profile. The name comes from sign-up
-- metadata; the role never does. If one cohort is marked auto_enroll, the
-- new student joins it.
create function private.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_cohort public.cohorts%rowtype;
begin
  insert into public.profiles (id, full_name, short_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), '')
  );

  select * into v_cohort from public.cohorts c where c.auto_enroll limit 1;
  if found then
    insert into public.enrollments (student_id, cohort_id, track_id)
    values (new.id, v_cohort.id, v_cohort.track_id);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------- grants

revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
-- Points reveal the right answer; the diagnostic functions read them, students never do.
revoke select on public.diag_options from authenticated;
grant select (id, question_id, position, text) on public.diag_options to authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- ---------------------------------------------------------------- row-level security

alter table public.profiles enable row level security;
alter table public.tracks enable row level security;
alter table public.cohorts enable row level security;
alter table public.cohort_trainers enable row level security;
alter table public.enrollments enable row level security;
alter table public.axes enable row level security;
alter table public.axis_scores enable row level security;
alter table public.tasks enable row level security;
alter table public.task_steps enable row level security;
alter table public.step_progress enable row level security;
alter table public.rubric_criteria enable row level security;
alter table public.uploads enable row level security;
alter table public.submissions enable row level security;
alter table public.rubric_scores enable row level security;
alter table public.reviews enable row level security;
alter table public.sessions enable row level security;
alter table public.session_scores enable row level security;
alter table public.invoices enable row level security;
alter table public.diag_axes enable row level security;
alter table public.diag_questions enable row level security;
alter table public.diag_options enable row level security;
alter table public.diag_attempts enable row level security;
alter table public.diag_answers enable row level security;
alter table public.assess_question_bank enable row level security;
alter table public.assess_sessions enable row level security;
alter table public.assess_session_files enable row level security;
alter table public.assess_answers enable row level security;
alter table public.interview_slots enable row level security;
alter table public.assess_bookings enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_trace_steps enable row level security;
alter table public.ai_canned_replies enable row level security;
-- assess_* , interview_slots and ai_canned_replies get no policy at all:
-- only the security-definer funnel and AI functions touch them.

create policy "profiles: self, admin, own trainer or trainees" on public.profiles
  for select to authenticated using (
    id = (select auth.uid())
    or (select private.is_admin())
    or (select private.trains_student(profiles.id))
    or exists (
      select 1 from public.cohort_trainers ct
      where ct.trainer_id = profiles.id and ct.cohort_id = (select private.my_cohort_id())
    )
  );

create policy "tracks: any signed-in user" on public.tracks
  for select to authenticated using (true);

create policy "cohorts: members, trainers, admin" on public.cohorts
  for select to authenticated using (
    id = (select private.my_cohort_id()) or (select private.trains_cohort(cohorts.id)) or (select private.is_admin())
  );

create policy "cohort_trainers: own row, cohort members, admin" on public.cohort_trainers
  for select to authenticated using (
    trainer_id = (select auth.uid()) or cohort_id = (select private.my_cohort_id()) or (select private.is_admin())
  );

create policy "enrollments: self, trainers, admin" on public.enrollments
  for select to authenticated using (
    student_id = (select auth.uid()) or (select private.trains_cohort(enrollments.cohort_id)) or (select private.is_admin())
  );

create policy "axes: members, trainers, admin" on public.axes
  for select to authenticated using (
    cohort_id = (select private.my_cohort_id()) or (select private.trains_cohort(axes.cohort_id)) or (select private.is_admin())
  );

create policy "axis_scores: self, trainers, admin" on public.axis_scores
  for select to authenticated using (
    student_id = (select auth.uid()) or (select private.trains_student(axis_scores.student_id)) or (select private.is_admin())
  );

create policy "tasks: members, trainers, admin" on public.tasks
  for select to authenticated using (
    cohort_id = (select private.my_cohort_id()) or (select private.trains_cohort(tasks.cohort_id)) or (select private.is_admin())
  );

create policy "task_steps: through the task" on public.task_steps
  for select to authenticated using (
    exists (select 1 from public.tasks t where t.id = task_steps.task_id)
  );

create policy "step_progress: self, trainers, admin" on public.step_progress
  for select to authenticated using (
    student_id = (select auth.uid()) or (select private.trains_student(step_progress.student_id)) or (select private.is_admin())
  );

create policy "rubric_criteria: through the task" on public.rubric_criteria
  for select to authenticated using (
    exists (select 1 from public.tasks t where t.id = rubric_criteria.task_id)
  );

create policy "uploads: owner, admin, trainer of the submission" on public.uploads
  for select to authenticated using (
    owner_id = (select auth.uid())
    or (select private.is_admin())
    or exists (
      select 1 from public.submissions s
      where s.file_id = uploads.id and (select private.trains_student(s.student_id))
    )
  );

create policy "submissions: self, trainers, admin" on public.submissions
  for select to authenticated using (
    student_id = (select auth.uid()) or (select private.trains_student(submissions.student_id)) or (select private.is_admin())
  );

create policy "rubric_scores: through the submission" on public.rubric_scores
  for select to authenticated using (
    exists (select 1 from public.submissions s where s.id = rubric_scores.submission_id)
  );

create policy "reviews: through the submission" on public.reviews
  for select to authenticated using (
    exists (select 1 from public.submissions s where s.id = reviews.submission_id)
  );

create policy "sessions: members, trainers, admin" on public.sessions
  for select to authenticated using (
    cohort_id = (select private.my_cohort_id()) or (select private.trains_cohort(sessions.cohort_id)) or (select private.is_admin())
  );

create policy "session_scores: self, trainers, admin" on public.session_scores
  for select to authenticated using (
    student_id = (select auth.uid()) or (select private.trains_student(session_scores.student_id)) or (select private.is_admin())
  );

create policy "invoices: self, admin" on public.invoices
  for select to authenticated using (
    student_id = (select auth.uid()) or (select private.is_admin())
  );

create policy "diag_axes: any signed-in user" on public.diag_axes
  for select to authenticated using (true);

create policy "diag_questions: any signed-in user" on public.diag_questions
  for select to authenticated using (true);

create policy "diag_options: any signed-in user (points column not granted)" on public.diag_options
  for select to authenticated using (true);

create policy "diag_attempts: self, admin" on public.diag_attempts
  for select to authenticated using (
    student_id = (select auth.uid()) or (select private.is_admin())
  );

create policy "diag_answers: through the attempt" on public.diag_answers
  for select to authenticated using (
    exists (select 1 from public.diag_attempts a where a.id = diag_answers.attempt_id)
  );

-- AI data is kept per client: only the owner reads a conversation, admins included.
create policy "ai_conversations: owner only" on public.ai_conversations
  for select to authenticated using (owner_id = (select auth.uid()));

create policy "ai_messages: owner only" on public.ai_messages
  for select to authenticated using (
    exists (select 1 from public.ai_conversations c where c.id = ai_messages.conversation_id and c.owner_id = (select auth.uid()))
  );

create policy "ai_trace_steps: owner only" on public.ai_trace_steps
  for select to authenticated using (
    exists (select 1 from public.ai_conversations c where c.id = ai_trace_steps.conversation_id and c.owner_id = (select auth.uid()))
  );
