-- What the remaining screens need: a join link on sessions, the student's
-- cohort mates and profile name, and the admin's cohort and trainer tools.
-- Writes are security definer and check the caller themselves.

-- ---------------------------------------------------------------- sessions

alter table public.sessions
  add column join_url text check (join_url is null or join_url ~ '^https://[^\s]+$');
comment on column public.sessions.join_url is 'Meeting link shown on the student''s session card. Only https links.';

-- GET /me/sessions, now with joinUrl on the upcoming session.
create or replace function public.me_sessions()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_cohort uuid := private.my_cohort_id();
begin
  return jsonb_build_object(
    'upcoming', (
      select jsonb_build_object(
        'id', s.id, 'startsAt', s.starts_at, 'minutes', s.minutes, 'coach', coalesce(p.full_name, ''),
        'title', s.title, 'agenda', to_jsonb(s.agenda), 'prepTask', t.title, 'joinUrl', s.join_url
      )
      from public.sessions s
      left join public.profiles p on p.id = s.trainer_id
      left join public.tasks t on t.id = s.prep_task_id
      where s.cohort_id = v_cohort and s.starts_at > now()
      order by s.starts_at limit 1
    ),
    'past', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'startsAt', s.starts_at, 'title', s.title, 'coach', coalesce(p.short_name, p.full_name, ''),
        'minutes', s.minutes, 'hasNotes', s.has_notes, 'hasRecording', s.has_recording, 'score', ss.score
      ) order by s.starts_at desc)
      from public.sessions s
      left join public.profiles p on p.id = s.trainer_id
      left join public.session_scores ss on ss.session_id = s.id and ss.student_id = v_me
      where s.cohort_id = v_cohort and s.starts_at <= now()
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------- student

-- GET /me/peers: the other students in the caller's cohort. Names and how
-- many tasks each has handed in, never scores or feedback.
create function public.me_peers()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_cohort uuid := private.my_cohort_id();
begin
  if v_cohort is null then
    return jsonb_build_object('cohortName', '', 'peers', '[]'::jsonb, 'trainers', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'cohortName', (select c.name from public.cohorts c where c.id = v_cohort),
    'peers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.full_name, 'initials', private.initials(p.full_name),
        'submitted', (select count(distinct s.task_id) from public.submissions s
                      where s.student_id = p.id and s.state in ('reviewing', 'returned', 'graded')),
        'isMe', p.id = v_me
      ) order by p.id <> v_me, p.full_name)
      from public.enrollments e
      join public.profiles p on p.id = e.student_id
      where e.cohort_id = v_cohort
    ), '[]'::jsonb),
    'trainers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.full_name, 'initials', private.initials(p.full_name), 'title', coalesce(p.title, '')
      ) order by p.full_name)
      from public.cohort_trainers ct
      join public.profiles p on p.id = ct.trainer_id
      where ct.cohort_id = v_cohort
    ), '[]'::jsonb)
  );
end;
$$;

-- PATCH /me/profile: the caller changes their own display name. Role stays
-- with the admin.
create function public.me_update_name(p_full_name text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_full_name, ''));
begin
  if auth.uid() is null then
    perform private.fail(401, 'unauthenticated', 'سجّل دخولك الأول.');
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    perform private.fail(422, 'invalid_name', 'الاسم لازم يكون من حرفين لـ 80 حرف.');
  end if;
  update public.profiles set full_name = v_name where id = auth.uid();
  return jsonb_build_object('fullName', v_name);
end;
$$;

-- ---------------------------------------------------------------- admin

create function private.copy_id(p_cohort uuid, p_old uuid)
returns uuid
language sql immutable
set search_path = ''
as $$ select md5(p_cohort::text || ':' || p_old::text)::uuid $$;

-- POST /admin/cohorts: a new cohort copied from an existing one. Axes,
-- tasks, steps, rubric and sessions come over, with every date moved by the
-- gap between the two start dates. Students, trainers, submissions and
-- invoices do not.
create function public.admin_create_cohort(p_source uuid, p_name text, p_starts_on date)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_src public.cohorts%rowtype;
  v_id uuid;
  v_name text := btrim(coalesce(p_name, ''));
  v_shift interval;
begin
  perform private.require_role('admin');
  select * into v_src from public.cohorts where id = p_source;
  if v_src.id is null then
    perform private.fail(404, 'cohort_not_found', 'الدفعة اللي بتنسخ منها مش موجودة.');
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    perform private.fail(422, 'invalid_name', 'اسم الدفعة لازم يكون من حرفين لـ 80 حرف.');
  end if;
  if p_starts_on is null or p_starts_on < private.today() then
    perform private.fail(422, 'invalid_start', 'تاريخ البداية لازم يكون النهارده أو بعد كده.');
  end if;
  if exists (select 1 from public.cohorts c where lower(c.name) = lower(v_name)) then
    perform private.fail(409, 'name_taken', 'فيه دفعة بالاسم ده.');
  end if;

  v_shift := (p_starts_on - v_src.starts_on) * interval '1 day';
  insert into public.cohorts (name, badge_short, track_id, starts_on, ends_on, weeks, axis_count, span_weeks,
    total_tasks, seats_total, currency, auto_enroll)
  values (v_name, v_src.badge_short, v_src.track_id, p_starts_on, p_starts_on + (v_src.ends_on - v_src.starts_on),
    v_src.weeks, v_src.axis_count, v_src.span_weeks, v_src.total_tasks, v_src.seats_total, v_src.currency, false)
  returning id into v_id;

  -- New ids are derived from the new cohort's id and the old row's id, so
  -- children can find their copied parents without a lookup table.
  insert into public.axes (id, cohort_id, name, position)
    select private.copy_id(v_id, a.id), v_id, a.name, a.position
    from public.axes a where a.cohort_id = p_source;
  insert into public.tasks (id, cohort_id, axis_id, week, position, title, brief, due_at, graded_by_trainer)
    select private.copy_id(v_id, t.id), v_id, case when t.axis_id is not null then private.copy_id(v_id, t.axis_id) end,
      t.week, t.position, t.title, t.brief, t.due_at + v_shift, t.graded_by_trainer
    from public.tasks t where t.cohort_id = p_source;
  insert into public.task_steps (task_id, position, text, progress_total)
    select private.copy_id(v_id, s.task_id), s.position, s.text, s.progress_total
    from public.task_steps s join public.tasks t on t.id = s.task_id where t.cohort_id = p_source;
  insert into public.rubric_criteria (task_id, position, name, hint, max_score)
    select private.copy_id(v_id, r.task_id), r.position, r.name, r.hint, r.max_score
    from public.rubric_criteria r join public.tasks t on t.id = r.task_id where t.cohort_id = p_source;
  insert into public.sessions (cohort_id, title, starts_at, minutes, mode, prep_task_id, agenda)
    select v_id, s.title, s.starts_at + v_shift, s.minutes, s.mode,
      case when s.prep_task_id is not null then private.copy_id(v_id, s.prep_task_id) end, s.agenda
    from public.sessions s where s.cohort_id = p_source;

  return jsonb_build_object('id', v_id, 'name', v_name);
end;
$$;

-- POST /admin/cohorts/{id}/trainers: give an existing account the trainer
-- role, put it on the cohort, and make it the trainer of the cohort's
-- sessions that have none yet. An admin can't be turned into a trainer here.
create function public.admin_assign_trainer(p_cohort uuid, p_email text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_role public.app_role;
  v_sessions int;
begin
  perform private.require_role('admin');
  if not exists (select 1 from public.cohorts c where c.id = p_cohort) then
    perform private.fail(404, 'cohort_not_found', 'الدفعة دي مش موجودة.');
  end if;
  select u.id into v_user from auth.users u where lower(u.email) = lower(btrim(coalesce(p_email, '')));
  if v_user is null then
    perform private.fail(404, 'user_not_found', 'مفيش حساب بالإيميل ده. خلّي المرشد يعمل حساب الأول.');
  end if;
  select p.role into v_role from public.profiles p where p.id = v_user;
  if v_role = 'admin' then
    perform private.fail(409, 'is_admin', 'الحساب ده أدمن، مينفعش يتحوّل لمرشد من هنا.');
  end if;
  if v_role = 'student' and exists (select 1 from public.submissions s where s.student_id = v_user) then
    perform private.fail(409, 'has_submissions', 'الحساب ده طالب عنده تسليمات، مينفعش يتحوّل لمرشد.');
  end if;

  update public.profiles set role = 'trainer' where id = v_user;
  delete from public.enrollments where student_id = v_user;
  insert into public.cohort_trainers (cohort_id, trainer_id) values (p_cohort, v_user) on conflict do nothing;
  update public.sessions set trainer_id = v_user
  where cohort_id = p_cohort and trainer_id is null and starts_at > now();
  get diagnostics v_sessions = row_count;

  return jsonb_build_object('trainerId', v_user, 'sessionsAssigned', v_sessions);
end;
$$;

-- GET /admin/overview: the inactive-students action now opens the cohorts
-- screen; reminders by email need SMTP and are not built.
create or replace function public.admin_overview()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_currency text;
  v_inactive text[];
  v_inactive_count int;
  v_overdue_count int;
  v_overdue_students int;
  v_overdue_amount numeric;
  v_overdue_oldest int;
  v_late_count int;
  v_late_tasks int;
  v_late_oldest int;
  v_actions jsonb := '[]'::jsonb;
  v_session record;
begin
  perform private.require_role('admin');
  select coalesce((select c.currency from public.cohorts c order by c.starts_on desc limit 1), 'EGP') into v_currency;

  select count(*), (array_agg(p.full_name order by p.last_active_at nulls first))[1:3]
  into v_inactive_count, v_inactive
  from public.profiles p
  where p.role = 'student' and coalesce(p.last_active_at, p.created_at) < now() - interval '5 days';

  select count(*), count(distinct i.student_id), coalesce(sum(i.amount), 0),
    coalesce(max(private.today() - (i.due_at at time zone 'Africa/Cairo')::date), 0)
  into v_overdue_count, v_overdue_students, v_overdue_amount, v_overdue_oldest
  from public.invoices i where i.paid_at is null and i.due_at < now();

  select count(*), count(distinct l.task_id), coalesce(max(l.days), 0)
  into v_late_count, v_late_tasks, v_late_oldest
  from public.cohorts c cross join lateral private.late_items(c.id) l
  where private.cohort_status(c.starts_on, c.ends_on) = 'running';

  if v_inactive_count > 0 then
    v_actions := v_actions || jsonb_build_object(
      'id', 'inactive_students',
      'title', v_inactive_count || case when v_inactive_count = 1 then ' طالب مفتحش' else ' طلاب مفتحوش' end || ' المنصة من 5 أيام',
      'meta', array_to_string(v_inactive, ' · '),
      'cta', 'افتح الدفعات'
    );
  end if;
  if v_overdue_count > 0 then
    v_actions := v_actions || jsonb_build_object(
      'id', 'overdue_invoices',
      'title', v_overdue_count || case when v_overdue_count = 1 then ' فاتورة متأخرة' else ' فواتير متأخرة' end,
      'meta', v_overdue_students || ' طالب · ' || private.money(v_overdue_amount) || ' جنيه · أقدم واحدة متأخرة ' || v_overdue_oldest || ' يوم',
      'cta', 'افتح المدفوعات'
    );
  end if;
  for v_session in
    select s.id, s.starts_at, c.name from public.sessions s join public.cohorts c on c.id = s.cohort_id
    where s.trainer_id is null and s.starts_at between now() and now() + interval '7 days'
    order by s.starts_at limit 2
  loop
    v_actions := v_actions || jsonb_build_object(
      'id', 'session_' || v_session.id,
      'title', 'جلسة يوم ' || to_char(v_session.starts_at at time zone 'Africa/Cairo', 'FMDD') || ' '
        || private.ar_month((v_session.starts_at at time zone 'Africa/Cairo')::date) || ' من غير مرشد',
      'meta', v_session.name,
      'cta', 'عيّن مرشد'
    );
  end loop;

  return jsonb_build_object(
    'cohorts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name,
        'students', (select count(*) from public.enrollments e where e.cohort_id = c.id),
        'week', private.cohort_week(c.starts_on, c.weeks), 'weeks', c.weeks
      ) order by c.starts_on desc)
      from public.cohorts c where private.cohort_status(c.starts_on, c.ends_on) <> 'finished'
    ), '[]'::jsonb),
    'invoices', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'amount', i.amount, 'currency', i.currency,
        'state', private.invoice_state(i.due_at, i.paid_at), 'issuedAt', i.issued_at
      ) order by i.issued_at desc)
      from public.invoices i
    ), '[]'::jsonb),
    'collected', coalesce((select sum(i.amount) from public.invoices i where i.paid_at is not null), 0),
    'outstanding', coalesce((select sum(i.amount) from public.invoices i where i.paid_at is null), 0),
    'students', jsonb_build_object(
      'active', (select count(*) from public.profiles p where p.role = 'student' and p.last_active_at > now() - interval '5 days'),
      'total', (select count(*) from public.profiles p where p.role = 'student'),
      'inactiveFiveDays', v_inactive_count
    ),
    'lateSubmissions', jsonb_build_object('count', v_late_count, 'tasks', v_late_tasks, 'oldestDays', v_late_oldest),
    'duePayments', jsonb_build_object('count', v_overdue_count, 'amount', v_overdue_amount, 'currency', v_currency),
    'actions', v_actions
  );
end;
$$;

revoke execute on function private.copy_id(uuid, uuid) from public, anon;
grant execute on function private.copy_id(uuid, uuid) to authenticated;

revoke execute on function public.me_peers(), public.me_update_name(text),
  public.admin_create_cohort(uuid, text, date), public.admin_assign_trainer(uuid, text) from public, anon;
grant execute on function public.me_peers(), public.me_update_name(text),
  public.admin_create_cohort(uuid, text, date), public.admin_assign_trainer(uuid, text) to authenticated;
