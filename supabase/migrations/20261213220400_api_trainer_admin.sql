-- Zero To LMS: the trainer and admin endpoints of docs/api-contract.md.
-- Reads are security invoker (row-level security scopes them); the one write,
-- grading, is security definer and checks that the caller trains the student.

-- Released tasks a student has not handed in on time, with days past due.
-- Called from invoker functions, so it only sees what the caller may see.
create function private.late_items(p_cohort uuid)
returns table (student_id uuid, task_id uuid, days int)
language sql stable
set search_path = ''
as $$
  select e.student_id, t.id, (private.today() - (t.due_at at time zone 'Africa/Cairo')::date)::int
  from public.enrollments e
  join public.cohorts c on c.id = e.cohort_id
  join public.tasks t on t.cohort_id = c.id
  where c.id = p_cohort
    and t.due_at < now()
    and t.week <= greatest(1, private.cohort_week(c.starts_on, c.weeks))
    and private.task_state(t.id, e.student_id) in ('open', 'back')
$$;

-- Days late at hand-in: Cairo days between the due date and the submission.
create function private.late_days(p_due timestamptz, p_at timestamptz)
returns int
language sql immutable
set search_path = ''
as $$
  select greatest(0, ((p_at at time zone 'Africa/Cairo')::date - (p_due at time zone 'Africa/Cairo')::date))::int
$$;

-- Thousands separators for amounts inside Arabic sentences.
create function private.money(p_amount numeric)
returns text
language sql immutable
set search_path = ''
as $$ select to_char(p_amount, 'FM999,999,999,990') $$;

-- ---------------------------------------------------------------- trainer

create function public.trainer_shell()
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('trainer');
  v_profile public.profiles%rowtype;
  v_cohort public.cohorts%rowtype;
  v_queue int;
  v_late int;
  v_oldest timestamptz;
  v_done int;
begin
  perform private.touch();
  select p.* into v_profile from public.profiles p where p.id = v_me;
  select c.* into v_cohort from public.cohort_trainers ct join public.cohorts c on c.id = ct.cohort_id
  where ct.trainer_id = v_me order by c.starts_on desc limit 1;

  select count(*), count(*) filter (where private.late_days(t.due_at, s.submitted_at) > 0), min(s.submitted_at)
  into v_queue, v_late, v_oldest
  from public.submissions s
  join public.tasks t on t.id = s.task_id
  join public.cohort_trainers ct on ct.cohort_id = t.cohort_id and ct.trainer_id = v_me
  where s.state = 'reviewing';

  select count(*) into v_done from public.submissions s
  where s.graded_by = v_me and (s.graded_at at time zone 'Africa/Cairo')::date = private.today();

  return jsonb_build_object(
    'badgeAv', private.initials(coalesce(nullif(v_profile.short_name, ''), v_profile.full_name)),
    'badgeTitle', v_profile.full_name,
    'badgeTrack', coalesce(v_profile.title, ''),
    'badgeWeek', coalesce(private.cohort_week(v_cohort.starts_on, v_cohort.weeks), 0),
    'meter', jsonb_build_object(
      'done', v_done, 'total', v_done + v_queue, 'weeksLeft', 0,
      'endsOn', coalesce(v_cohort.ends_on, private.today()),
      'lateStudents', v_late, 'oldestWait', coalesce(v_oldest, now())
    ),
    'user', jsonb_build_object('av', private.initials(v_profile.full_name), 'name', v_profile.full_name),
    'counts', case when v_queue > 0 then jsonb_build_object('queue', v_queue) else '{}'::jsonb end
  );
end;
$$;

-- GET /trainer/queue: versions waiting for review in my cohorts, oldest first.
create function public.trainer_queue()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('trainer');
begin
  return jsonb_build_object(
    'trainerId', v_me,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'submissionId', s.id, 'studentName', p.full_name, 'taskTitle', t.title,
        'version', s.version, 'summary', s.summary,
        'lateDays', coalesce(private.late_days(t.due_at, s.submitted_at), 0),
        'submittedAt', s.submitted_at,
        'waitingHours', floor(extract(epoch from now() - s.submitted_at) / 3600)::int
      ) order by s.submitted_at)
      from public.submissions s
      join public.tasks t on t.id = s.task_id
      join public.cohort_trainers ct on ct.cohort_id = t.cohort_id and ct.trainer_id = v_me
      join public.profiles p on p.id = s.student_id
      where s.state = 'reviewing'
    ), '[]'::jsonb)
  );
end;
$$;

create function private.require_trained_submission(p_id uuid)
returns public.submissions
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_sub public.submissions%rowtype;
begin
  select s.* into v_sub from public.submissions s
  join public.tasks t on t.id = s.task_id
  join public.cohort_trainers ct on ct.cohort_id = t.cohort_id and ct.trainer_id = auth.uid()
  where s.id = p_id;
  if v_sub.id is null then
    perform private.fail(404, 'submission_not_found', 'التسليم ده مش موجود.');
  end if;
  return v_sub;
end;
$$;

-- GET /trainer/submissions/{id}
create function public.trainer_submission(p_id uuid)
returns jsonb
language plpgsql stable
set search_path = ''
as $$
begin
  perform private.require_role('trainer');
  perform private.require_trained_submission(p_id);
  return private.submission_json(p_id);
end;
$$;

-- GET /trainer/submissions/{id}/grade
create function public.trainer_grade_view(p_id uuid)
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_sub public.submissions%rowtype;
begin
  perform private.require_role('trainer');
  v_sub := private.require_trained_submission(p_id);

  return (
    select jsonb_build_object(
      'submissionId', v_sub.id,
      'studentName', p.full_name,
      'taskTitle', t.title,
      'version', v_sub.version,
      'submittedAt', coalesce(v_sub.submitted_at, v_sub.saved_at),
      'versionNote', 'النسخة ' || v_sub.version
        || case when v_sub.version > 1 then ' · بعد ملاحظاتك على تسليم ' || (v_sub.version - 1) else '' end,
      'body', coalesce((
        select jsonb_agg(trim(line))
        from unnest(string_to_array(coalesce(nullif(v_sub.body, ''), v_sub.summary), E'\n')) line
        where trim(line) <> ''
      ), '[]'::jsonb),
      'file', (select jsonb_build_object('name', u.name, 'sizeKb', u.size_kb) from public.uploads u where u.id = v_sub.file_id),
      'rubric', coalesce((
        select jsonb_agg(jsonb_build_object('id', rc.id, 'name', rc.name, 'hint', rc.hint, 'score', rs.score) order by rc.position)
        from public.rubric_criteria rc
        left join public.rubric_scores rs on rs.criterion_id = rc.id and rs.submission_id = v_sub.id
        where rc.task_id = v_sub.task_id
      ), '[]'::jsonb),
      'maxPerAxis', 10,
      'totalSoFar', coalesce((
        select sum(rs.score) from public.rubric_scores rs where rs.submission_id = v_sub.id
      ), 0),
      'maxTotal', coalesce((select sum(rc.max_score) from public.rubric_criteria rc where rc.task_id = v_sub.task_id), 0)
    )
    from public.tasks t, public.profiles p
    where t.id = v_sub.task_id and p.id = v_sub.student_id
  );
end;
$$;

-- PATCH /trainer/submissions/{id}/grade
-- p_return = true sends the version back to the student (state returned)
-- instead of grading it. The axis score for the task's week follows the grade.
create function public.trainer_grade(p_id uuid, p_score numeric, p_note text, p_return boolean default false)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('trainer');
  v_sub public.submissions%rowtype;
  v_task public.tasks%rowtype;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  v_sub := private.require_trained_submission(p_id);
  if p_score is null or p_score < 0 or p_score > 10 then
    perform private.fail(422, 'invalid_score', 'الدرجة لازم تكون من 0 لـ 10.');
  end if;
  if v_sub.state <> 'reviewing' then
    perform private.fail(409, 'already_graded', 'التسليم ده اتقيّم خلاص.');
  end if;
  select t.* into v_task from public.tasks t where t.id = v_sub.task_id;

  update public.submissions
  set state = case when p_return then 'returned'::public.submission_state else 'graded'::public.submission_state end,
      score = round(p_score, 1), note = v_note, graded_by = v_me, graded_at = now()
  where id = p_id and state = 'reviewing';
  if not found then
    perform private.fail(409, 'already_graded', 'التسليم ده اتقيّم خلاص.');
  end if;

  insert into public.reviews (submission_id, trainer_id, quote_before, quote_mark, quote_after, points)
  values (
    p_id, v_me, '', coalesce(split_part(v_sub.summary, E'\n', 1), ''), '',
    coalesce(array(select trim(l) from unnest(string_to_array(coalesce(v_note, ''), E'\n')) l where trim(l) <> ''), '{}')
  )
  on conflict (submission_id) do update
  set trainer_id = excluded.trainer_id, points = excluded.points, created_at = now();

  if not p_return and v_task.axis_id is not null then
    insert into public.axis_scores (student_id, axis_id, week, score)
    values (v_sub.student_id, v_task.axis_id, v_task.week, round(p_score, 1))
    on conflict (student_id, axis_id, week) do update set score = excluded.score;
  end if;

  return private.submission_json(p_id);
end;
$$;

-- GET /trainer/cohorts/{id}; null means the trainer's most recent cohort.
create function public.trainer_cohort(p_cohort uuid default null)
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('trainer');
  v_cohort public.cohorts%rowtype;
  v_week int;
  v_rows jsonb;
begin
  if p_cohort is null then
    select c.* into v_cohort from public.cohort_trainers ct join public.cohorts c on c.id = ct.cohort_id
    where ct.trainer_id = v_me order by c.starts_on desc limit 1;
  else
    select c.* into v_cohort from public.cohorts c where c.id = p_cohort;
  end if;
  if v_cohort.id is null or not private.trains_cohort(v_cohort.id) then
    perform private.fail(403, 'forbidden', 'الدفعة دي مش من دفعاتك.');
  end if;
  v_week := greatest(1, private.cohort_week(v_cohort.starts_on, v_cohort.weeks));

  select coalesce(jsonb_agg(r order by (r ->> 'lateDays')::int desc, r ->> 'name'), '[]'::jsonb)
  into v_rows
  from (
    select jsonb_build_object(
      'id', p.id, 'name', p.full_name, 'trackName', coalesce(tr.name, ''),
      'doneTasks', (select count(*) from public.tasks t where t.cohort_id = v_cohort.id and private.task_state(t.id, p.id) = 'graded'),
      'totalTasks', (select count(*) from public.tasks t where t.cohort_id = v_cohort.id and t.week <= v_week),
      'score', coalesce((
        select round(avg(ls.score), 1) from public.axes a
        cross join lateral (
          select s.score from public.axis_scores s where s.axis_id = a.id and s.student_id = p.id order by s.week desc limit 1
        ) ls
        where a.cohort_id = v_cohort.id
      ), 0),
      'lateDays', coalesce((select max(l.days) from private.late_items(v_cohort.id) l where l.student_id = p.id), 0),
      'lastActiveAt', coalesce(p.last_active_at, p.created_at)
    ) as r
    from public.enrollments e
    join public.profiles p on p.id = e.student_id
    left join public.tracks tr on tr.id = e.track_id
    where e.cohort_id = v_cohort.id
  ) x;

  return jsonb_build_object(
    'cohortName', v_cohort.name,
    'students', v_rows,
    'tracks', coalesce((
      select jsonb_agg(jsonb_build_object('name', coalesce(tr.name, ''), 'count', n) order by n desc)
      from (select e.track_id, count(*) n from public.enrollments e where e.cohort_id = v_cohort.id group by e.track_id) g
      left join public.tracks tr on tr.id = g.track_id
    ), '[]'::jsonb),
    'needsAttention', (
      select count(*) from jsonb_array_elements(v_rows) s
      where (s ->> 'lateDays')::int > 0 or (s ->> 'lastActiveAt')::timestamptz < now() - interval '5 days'
    )
  );
end;
$$;

-- ---------------------------------------------------------------- admin

create function public.admin_shell()
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('admin');
  v_profile public.profiles%rowtype;
  v_cohort public.cohorts%rowtype;
  v_week int;
begin
  perform private.touch();
  select p.* into v_profile from public.profiles p where p.id = v_me;
  select c.* into v_cohort from public.cohorts c
  order by (private.cohort_status(c.starts_on, c.ends_on) = 'running') desc, c.starts_on desc limit 1;
  v_week := coalesce(private.cohort_week(v_cohort.starts_on, v_cohort.weeks), 0);

  return jsonb_build_object(
    'badgeAv', private.initials(coalesce(nullif(v_profile.short_name, ''), v_profile.full_name)),
    'badgeTitle', v_profile.full_name,
    'badgeTrack', coalesce(v_profile.title, ''),
    'badgeWeek', v_week,
    'meter', jsonb_build_object(
      'done', (select count(*) from public.profiles p where p.role = 'student' and p.last_active_at > now() - interval '5 days'),
      'total', (select count(*) from public.profiles p where p.role = 'student'),
      'weeksLeft', greatest(0, coalesce(v_cohort.weeks, 0) - v_week),
      'endsOn', coalesce(v_cohort.ends_on, private.today()),
      'lateStudents', coalesce((select count(distinct l.student_id) from private.late_items(v_cohort.id) l), 0),
      'oldestWait', coalesce(v_cohort.starts_on, private.today())
    ),
    'user', jsonb_build_object('av', private.initials(v_profile.full_name), 'name', v_profile.full_name),
    'counts', '{}'::jsonb
  );
end;
$$;

create function public.admin_overview()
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
      'cta', 'ابعت تذكير'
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

create function public.admin_payments()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
begin
  perform private.require_role('admin');
  return jsonb_build_object(
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'invoiceNo', i.invoice_no, 'studentName', coalesce(p.full_name, ''), 'cohortName', coalesce(c.name, ''),
        'period', i.period, 'amount', i.amount, 'currency', i.currency,
        'state', private.invoice_state(i.due_at, i.paid_at),
        'issuedAt', i.issued_at, 'dueAt', i.due_at, 'paidAt', i.paid_at,
        'daysOverdue', case when i.paid_at is null
          then greatest(0, private.today() - (i.due_at at time zone 'Africa/Cairo')::date) else 0 end
      ) order by i.paid_at is not null, i.due_at)
      from public.invoices i
      left join public.profiles p on p.id = i.student_id
      left join public.cohorts c on c.id = i.cohort_id
    ), '[]'::jsonb),
    'collected', coalesce((select sum(i.amount) from public.invoices i where i.paid_at is not null), 0),
    'outstanding', coalesce((select sum(i.amount) from public.invoices i where i.paid_at is null), 0),
    'currency', coalesce((select c.currency from public.cohorts c order by c.starts_on desc limit 1), 'EGP')
  );
end;
$$;

create function public.admin_cohorts()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
begin
  perform private.require_role('admin');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'name', c.name, 'startsOn', c.starts_on, 'endsOn', c.ends_on,
      'status', private.cohort_status(c.starts_on, c.ends_on),
      'week', private.cohort_week(c.starts_on, c.weeks), 'weeks', c.weeks,
      'seats', (select count(*) from public.enrollments e where e.cohort_id = c.id),
      'seatsTotal', c.seats_total,
      'collected', coalesce((select sum(i.amount) from public.invoices i where i.cohort_id = c.id and i.paid_at is not null), 0),
      'outstanding', coalesce((select sum(i.amount) from public.invoices i where i.cohort_id = c.id and i.paid_at is null), 0),
      'currency', c.currency,
      'needsAttention', (select count(distinct l.student_id) from private.late_items(c.id) l)
    ) order by c.starts_on desc)
    from public.cohorts c
  ), '[]'::jsonb);
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;

revoke execute on function public.trainer_shell(), public.trainer_queue(), public.trainer_submission(uuid),
  public.trainer_grade_view(uuid), public.trainer_grade(uuid, numeric, text, boolean), public.trainer_cohort(uuid),
  public.admin_shell(), public.admin_overview(), public.admin_payments(), public.admin_cohorts() from public, anon;
grant execute on function public.trainer_shell(), public.trainer_queue(), public.trainer_submission(uuid),
  public.trainer_grade_view(uuid), public.trainer_grade(uuid, numeric, text, boolean), public.trainer_cohort(uuid),
  public.admin_shell(), public.admin_overview(), public.admin_payments(), public.admin_cohorts() to authenticated;
