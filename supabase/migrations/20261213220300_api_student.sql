-- Zero To LMS: the student endpoints of docs/api-contract.md, one function each.
-- Reads run as the caller (security invoker), so row-level security applies.
-- Writes are security definer and check the caller themselves.

-- Task state for one student, from their latest version:
-- none or a draft = open, reviewing = reviewing, returned = back, graded = graded.
create function private.task_state(p_task uuid, p_student uuid)
returns text
language sql stable
set search_path = ''
as $$
  select case s.state
    when 'reviewing' then 'reviewing'
    when 'returned' then 'back'
    when 'graded' then 'graded'
    else 'open'
  end
  from (select 1) one
  left join lateral (
    select x.state from public.submissions x
    where x.task_id = p_task and x.student_id = p_student
    order by x.version desc limit 1
  ) s on true
$$;

-- The task the dashboard surfaces: the first open or returned task, in programme order.
create function private.current_task_id(p_student uuid)
returns uuid
language sql stable
set search_path = ''
as $$
  select t.id
  from public.enrollments e
  join public.tasks t on t.cohort_id = e.cohort_id
  where e.student_id = p_student
    and private.task_state(t.id, p_student) in ('open', 'back')
  order by t.week, t.position, t.due_at nulls last
  limit 1
$$;

-- Records the visit; the trainer cohort table shows it as «last active».
create function private.touch()
returns void
language sql security definer
set search_path = ''
as $$ update public.profiles set last_active_at = now() where id = auth.uid() $$;

-- One submission in the contract's Submission shape.
create function private.submission_json(p_id uuid)
returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id, 'taskId', s.task_id, 'version', s.version, 'state', s.state,
    'summary', s.summary, 'savedAt', s.saved_at, 'submittedAt', s.submitted_at,
    'score', s.score, 'note', s.note, 'missing', s.missing, 'fileId', s.file_id
  )
  from public.submissions s where s.id = p_id
$$;

-- GET /me/shell
create function public.me_shell()
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_name text;
  v_cohort public.cohorts%rowtype;
  v_track text;
  v_week int;
  v_back int;
begin
  perform private.touch();
  select p.full_name into v_name from public.profiles p where p.id = v_me;
  select c.* into v_cohort from public.enrollments e join public.cohorts c on c.id = e.cohort_id where e.student_id = v_me;
  select t.name into v_track from public.enrollments e join public.tracks t on t.id = e.track_id where e.student_id = v_me;
  v_week := coalesce(private.cohort_week(v_cohort.starts_on, v_cohort.weeks), 0);
  select count(*) into v_back from public.tasks t
  where t.cohort_id = v_cohort.id and private.task_state(t.id, v_me) = 'back';

  return jsonb_build_object(
    'badgeAv', coalesce(nullif(v_cohort.badge_short, ''), private.initials(v_cohort.name)),
    'badgeTitle', coalesce(v_cohort.name, ''),
    'badgeTrack', coalesce(v_track, ''),
    'badgeWeek', v_week,
    'meter', jsonb_build_object(
      'done', v_week, 'total', coalesce(v_cohort.weeks, 0), 'weeksLeft', greatest(0, coalesce(v_cohort.weeks, 0) - v_week),
      'endsOn', coalesce(v_cohort.ends_on, private.today()), 'lateStudents', 0, 'oldestWait', coalesce(v_cohort.starts_on, private.today())
    ),
    'user', jsonb_build_object('av', private.initials(v_name), 'name', v_name),
    'counts', case when v_back > 0 then jsonb_build_object('tasks', v_back) else '{}'::jsonb end
  );
end;
$$;

-- GET /me/dashboard
create function public.me_dashboard()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_name text;
  v_cohort public.cohorts%rowtype;
  v_track text;
  v_week int;
  v_task public.tasks%rowtype;
  v_axis_name text := '';
  v_axes jsonb;
  v_score numeric;
  v_delta numeric;
  v_current jsonb := null;
begin
  select p.full_name into v_name from public.profiles p where p.id = v_me;
  select c.* into v_cohort from public.enrollments e join public.cohorts c on c.id = e.cohort_id where e.student_id = v_me;
  if v_cohort.id is null then
    perform private.fail(404, 'not_enrolled', 'حسابك لسه مش في دفعة. كلّم الإدارة.');
  end if;
  select t.name into v_track from public.enrollments e join public.tracks t on t.id = e.track_id where e.student_id = v_me;
  v_week := private.cohort_week(v_cohort.starts_on, v_cohort.weeks);

  select t.* into v_task from public.tasks t where t.id = private.current_task_id(v_me);
  if v_task.id is not null then
    select a.name into v_axis_name from public.axes a where a.id = v_task.axis_id;
    v_current := jsonb_build_object(
      'id', v_task.id,
      'week', v_task.week,
      'title', v_task.title,
      'brief', v_task.brief,
      'dueDays', coalesce(private.days_until(v_task.due_at), 0),
      'submissionsCount', (select count(*) from public.submissions s where s.task_id = v_task.id and s.student_id = v_me),
      'gradedByTrainer', v_task.graded_by_trainer,
      'progressPct', coalesce((
        select round(100.0 * count(*) filter (where sp.completed_at is not null) / nullif(count(*), 0))
        from public.task_steps st
        left join public.step_progress sp on sp.step_id = st.id and sp.student_id = v_me
        where st.task_id = v_task.id
      ), 0),
      'steps', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', st.id, 'text', st.text, 'done', sp.completed_at is not null, 'completedAt', sp.completed_at,
          'progress', case when st.progress_total is null then null
                      else jsonb_build_object('done', coalesce(sp.done_count, 0), 'total', st.progress_total) end
        ) order by st.position)
        from public.task_steps st
        left join public.step_progress sp on sp.step_id = st.id and sp.student_id = v_me
        where st.task_id = v_task.id
      ), '[]'::jsonb)
    );
  end if;

  select
    coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'score', coalesce(ls.score, 0)) order by a.position), '[]'::jsonb),
    coalesce(avg(coalesce(ls.score, 0)), 0)
  into v_axes, v_score
  from public.axes a
  left join lateral (
    select s.score from public.axis_scores s
    where s.axis_id = a.id and s.student_id = v_me
    order by s.week desc limit 1
  ) ls on true
  where a.cohort_id = v_cohort.id;

  -- This week's mean minus the previous week's.
  select coalesce(avg(s.score) filter (where s.week = mw.w) - avg(s.score) filter (where s.week = mw.w - 1), 0)
  into v_delta
  from public.axis_scores s
  cross join (select max(x.week) as w from public.axis_scores x where x.student_id = v_me) mw
  where s.student_id = v_me;

  return jsonb_build_object(
    'studentName', v_name,
    'trackName', coalesce(v_track, ''),
    'week', v_week,
    'weeks', v_cohort.weeks,
    'axisName', coalesce(v_axis_name, ''),
    'lastSubmissionAt', (select max(s.submitted_at) from public.submissions s where s.student_id = v_me),
    'delta', round(coalesce(v_delta, 0), 1),
    'score', round(v_score, 1),
    'tasksDone', (select count(*) from public.tasks t where t.cohort_id = v_cohort.id and private.task_state(t.id, v_me) = 'graded'),
    'tasksTotal', v_cohort.total_tasks,
    'nextSession', (
      select jsonb_build_object('id', s.id, 'startsAt', s.starts_at, 'minutes', s.minutes,
        'coach', coalesce(p.short_name, p.full_name, ''), 'title', s.title)
      from public.sessions s left join public.profiles p on p.id = s.trainer_id
      where s.cohort_id = v_cohort.id and s.starts_at > now()
      order by s.starts_at limit 1
    ),
    'currentTask', v_current,
    'timeline', jsonb_build_object('weeks', v_cohort.weeks, 'currentWeek', v_week, 'axisName', coalesce(v_axis_name, ''), 'axisCount', v_cohort.axis_count),
    'review', (
      select jsonb_build_object(
        'id', r.id, 'at', r.created_at, 'score', coalesce(sub.score, 0),
        'quote', jsonb_build_object('before', r.quote_before, 'mark', r.quote_mark, 'after', r.quote_after),
        'points', coalesce(array_length(r.points, 1), 0),
        'coachName', coalesce(p.full_name, ''), 'coachRole', coalesce(p.title, '')
      )
      from public.reviews r
      join public.submissions sub on sub.id = r.submission_id
      left join public.profiles p on p.id = r.trainer_id
      where sub.student_id = v_me
      order by r.created_at desc limit 1
    ),
    'axes', v_axes
  );
end;
$$;

-- GET /me/tasks
create function public.me_tasks()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_cohort public.cohorts%rowtype;
  v_week int;
  v_current uuid;
  v_detail uuid;
  v_items jsonb;
begin
  select c.* into v_cohort from public.enrollments e join public.cohorts c on c.id = e.cohort_id where e.student_id = v_me;
  if v_cohort.id is null then
    perform private.fail(404, 'not_enrolled', 'حسابك لسه مش في دفعة. كلّم الإدارة.');
  end if;
  v_week := greatest(1, private.cohort_week(v_cohort.starts_on, v_cohort.weeks));
  v_current := private.current_task_id(v_me);

  -- Released tasks only: this week and the weeks before it.
  with items as (
    select
      t.id, t.title, t.week, t.position,
      private.task_state(t.id, v_me) as state,
      private.days_until(t.due_at) as due_days,
      exists (select 1 from public.submissions s where s.task_id = t.id and s.student_id = v_me and s.state = 'draft') as has_draft,
      (exists (select 1 from public.submissions s where s.task_id = t.id and s.student_id = v_me)
        or exists (select 1 from public.step_progress sp join public.task_steps st on st.id = sp.step_id
                   where st.task_id = t.id and sp.student_id = v_me and (sp.completed_at is not null or sp.done_count > 0))) as started,
      (select max(s.graded_at) from public.submissions s where s.task_id = t.id and s.student_id = v_me and s.state = 'returned') as returned_at,
      (select max(s.submitted_at) from public.submissions s where s.task_id = t.id and s.student_id = v_me) as submitted_at,
      (select s.score from public.submissions s where s.task_id = t.id and s.student_id = v_me and s.state = 'graded' order by s.version desc limit 1) as score,
      (select s.note from public.submissions s where s.task_id = t.id and s.student_id = v_me and s.note is not null order by s.version desc limit 1) as note
    from public.tasks t
    where t.cohort_id = v_cohort.id and t.week <= v_week
  )
  select jsonb_agg(jsonb_build_object(
    'id', i.id, 'title', i.title, 'state', i.state, 'dueDays', i.due_days, 'hasDraft', i.has_draft,
    'started', i.started, 'returnedAt', i.returned_at, 'submittedAt', i.submitted_at,
    'score', i.score, 'note', i.note, 'isActive', i.id = v_current
  ) order by i.week, i.position)
  into v_items
  from items i;
  v_items := coalesce(v_items, '[]'::jsonb);

  v_detail := coalesce(v_current, (
    select t.id from public.tasks t where t.cohort_id = v_cohort.id and t.week <= v_week order by t.week desc, t.position desc limit 1
  ));

  return jsonb_build_object(
    'counts', jsonb_build_object(
      'open', (select count(*) from jsonb_array_elements(v_items) x where x ->> 'state' = 'open'),
      'late', (select count(*) from jsonb_array_elements(v_items) x where x ->> 'state' = 'open' and (x ->> 'dueDays')::int < 0),
      'back', (select count(*) from jsonb_array_elements(v_items) x where x ->> 'state' = 'back'),
      'reviewing', (select count(*) from jsonb_array_elements(v_items) x where x ->> 'state' = 'reviewing'),
      'graded', (select count(*) from jsonb_array_elements(v_items) x where x ->> 'state' = 'graded')
    ),
    'groups', jsonb_build_array(
      jsonb_build_object('key', 'open', 'items', coalesce((select jsonb_agg(x) from jsonb_array_elements(v_items) x where x ->> 'state' = 'open'), '[]'::jsonb)),
      jsonb_build_object('key', 'back', 'items', coalesce((select jsonb_agg(x) from jsonb_array_elements(v_items) x where x ->> 'state' = 'back'), '[]'::jsonb)),
      jsonb_build_object('key', 'reviewing', 'items', coalesce((select jsonb_agg(x) from jsonb_array_elements(v_items) x where x ->> 'state' = 'reviewing'), '[]'::jsonb))
    ),
    'detail', (
      select jsonb_build_object(
        'id', t.id, 'week', t.week, 'axisName', coalesce(a.name, ''), 'title', t.title,
        'dueDays', coalesce(private.days_until(t.due_at), 0), 'brief', t.brief,
        'versions', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', s.id, 'version', s.version, 'state', s.state, 'savedAt', s.saved_at, 'submittedAt', s.submitted_at,
            'score', s.score, 'note', s.note, 'missing', s.missing
          ) order by s.version desc)
          from public.submissions s where s.task_id = t.id and s.student_id = v_me
        ), '[]'::jsonb)
      )
      from public.tasks t left join public.axes a on a.id = t.axis_id
      where t.id = v_detail
    )
  );
end;
$$;

-- POST /me/tasks/{taskId}/submissions
-- A draft becomes the version in review; otherwise a new version is added.
-- 404 when the task is not in the student's cohort, 409 when a version is already in review.
create function public.me_submit_version(p_task_id uuid, p_summary text, p_file_id uuid default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_draft public.submissions%rowtype;
  v_id uuid;
begin
  if not exists (
    select 1 from public.tasks t join public.enrollments e on e.cohort_id = t.cohort_id
    where t.id = p_task_id and e.student_id = v_me
  ) then
    perform private.fail(404, 'task_not_found', 'المهمة دي مش موجودة.');
  end if;
  if coalesce(trim(p_summary), '') = '' then
    perform private.fail(422, 'summary_missing', 'اكتب سطر يوصف النسخة دي.');
  end if;
  if p_file_id is not null and not exists (
    select 1 from public.uploads u where u.id = p_file_id and u.owner_id = v_me and u.status = 'stored'
  ) then
    perform private.fail(422, 'unknown_upload', 'الملف ده مش موجود.');
  end if;
  if exists (select 1 from public.submissions s where s.task_id = p_task_id and s.student_id = v_me and s.state = 'reviewing') then
    perform private.fail(409, 'version_in_review', 'فيه نسخة لسه بتتراجع. استنى الرد عليها.');
  end if;

  select s.* into v_draft from public.submissions s
  where s.task_id = p_task_id and s.student_id = v_me and s.state = 'draft'
  order by s.version desc limit 1;

  begin
    if v_draft.id is not null then
      update public.submissions
      set state = 'reviewing', summary = trim(p_summary), file_id = coalesce(p_file_id, file_id), saved_at = now(), submitted_at = now()
      where id = v_draft.id
      returning id into v_id;
    else
      insert into public.submissions (task_id, student_id, version, state, summary, file_id, submitted_at)
      values (
        p_task_id, v_me,
        coalesce((select max(s.version) from public.submissions s where s.task_id = p_task_id and s.student_id = v_me), 0) + 1,
        'reviewing', trim(p_summary), p_file_id, now()
      )
      returning id into v_id;
    end if;
  exception when unique_violation then
    -- Two submits at once: the partial unique index keeps one in review.
    perform private.fail(409, 'version_in_review', 'فيه نسخة لسه بتتراجع. استنى الرد عليها.');
  end;

  return private.submission_json(v_id);
end;
$$;

-- GET /me/sessions
create function public.me_sessions()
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
        'title', s.title, 'agenda', to_jsonb(s.agenda), 'prepTask', t.title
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

-- GET /me/submissions
create function public.me_submissions()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
begin
  return jsonb_build_object(
    'counts', (
      select jsonb_build_object(
        'all', count(*),
        'reviewing', count(*) filter (where s.state = 'reviewing'),
        'returned', count(*) filter (where s.state = 'returned'),
        'graded', count(*) filter (where s.state = 'graded')
      )
      from public.submissions s where s.student_id = v_me
    ),
    'groups', coalesce((
      select jsonb_agg(g.obj order by g.last_at desc nulls last)
      from (
        select
          max(coalesce(s.submitted_at, s.saved_at)) as last_at,
          jsonb_build_object(
            'taskId', t.id, 'taskTitle', t.title, 'dueAt', t.due_at,
            'rows', jsonb_agg(jsonb_build_object(
              'id', s.id, 'version', s.version, 'state', s.state, 'summary', s.summary,
              'at', coalesce(s.submitted_at, s.saved_at), 'score', s.score,
              'hasNotes', s.state in ('returned', 'graded')
            ) order by coalesce(s.submitted_at, s.saved_at) desc)
          ) as obj
        from public.submissions s join public.tasks t on t.id = s.task_id
        where s.student_id = v_me
        group by t.id, t.title, t.due_at
      ) g
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------- in-portal diagnostic

-- The view for GET /me/assessment and POST /me/assessment/answers. Security
-- definer because option points must stay hidden from the student; every
-- query below is scoped to the caller's own attempt.
create function private.assessment_view(p_student uuid)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_attempt public.diag_attempts%rowtype;
  v_count int;
  v_answered int;
  v_budget int;
  v_question public.diag_questions%rowtype;
  v_index int;
  v_finished boolean;
  v_cohort uuid;
  v_first_week int;
begin
  insert into public.diag_attempts (student_id) values (p_student) on conflict (student_id) do nothing;
  select a.* into v_attempt from public.diag_attempts a where a.student_id = p_student;

  select count(*), coalesce(sum(q.seconds), 0) into v_count, v_budget from public.diag_questions q;
  select count(*) into v_answered from public.diag_answers d where d.attempt_id = v_attempt.id;
  v_finished := v_count > 0 and v_answered >= v_count;

  if v_finished and v_attempt.finished_at is null then
    update public.diag_attempts
    set finished_at = now(),
        score = (
          select round(100.0 * coalesce(sum(o.points), 0) / nullif(2 * v_count, 0))
          from public.diag_answers d join public.diag_options o on o.id = d.option_id
          where d.attempt_id = v_attempt.id
        )
    where id = v_attempt.id
    returning * into v_attempt;
  end if;

  if v_finished then
    select q.* into v_question from public.diag_questions q order by q.position desc limit 1;
  else
    select q.* into v_question from public.diag_questions q
    where not exists (select 1 from public.diag_answers d where d.attempt_id = v_attempt.id and d.question_id = q.id)
    order by q.position limit 1;
  end if;
  select count(*) into v_index from public.diag_questions q where q.position <= v_question.position;

  select e.cohort_id into v_cohort from public.enrollments e where e.student_id = p_student;
  select min(t.week) into v_first_week from public.tasks t where t.cohort_id = v_cohort;

  return jsonb_build_object(
    'score', case when v_finished then coalesce(v_attempt.score, 0) else 0 end,
    'outOf', 100,
    'firstWeek', jsonb_build_object(
      'tasks', (select count(*) from public.tasks t where t.cohort_id = v_cohort and t.week = v_first_week),
      'dueAt', coalesce(
        (select min(t.due_at) from public.tasks t where t.cohort_id = v_cohort and t.due_at > now()),
        (select max(t.due_at) from public.tasks t where t.cohort_id = v_cohort),
        now()
      )
    ),
    'question', jsonb_build_object(
      'index', coalesce(v_index, 0),
      'count', v_count,
      'axis', coalesce((select ax.name from public.diag_axes ax where ax.id = v_question.axis_id), ''),
      'text', coalesce(v_question.text, ''),
      'options', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', o.id, 'text', o.text,
          'selected', exists (select 1 from public.diag_answers d where d.attempt_id = v_attempt.id and d.option_id = o.id)
        ) order by o.position)
        from public.diag_options o where o.question_id = v_question.id
      ), '[]'::jsonb),
      'secondsLeft', case when v_finished then 0
        else greatest(0, v_budget - extract(epoch from now() - v_attempt.started_at)::int) end,
      'progressPct', case when v_count = 0 then 0 else round(100.0 * coalesce(v_index, 0) / v_count) end
    ),
    'axes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'name', x.name, 'score', x.score,
        'note', case when x.score >= 75 then x.note_high when x.score >= 50 then x.note_mid else x.note_low end,
        'band', case when x.score >= 75 then 'high' when x.score >= 50 then 'mid' else 'low' end
      ) order by x.position)
      from (
        select ax.id, ax.name, ax.position, ax.note_low, ax.note_mid, ax.note_high,
          coalesce(round(100.0 * sum(o.points) / nullif(2 * count(d.question_id), 0)), 0)::int as score
        from public.diag_axes ax
        left join public.diag_questions q on q.axis_id = ax.id
        left join public.diag_answers d on d.question_id = q.id and d.attempt_id = v_attempt.id
        left join public.diag_options o on o.id = d.option_id
        group by ax.id
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

-- GET /me/assessment
create function public.me_assessment()
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  return private.assessment_view(private.require_role('student'));
end;
$$;

-- POST /me/assessment/answers
-- 422 for an unknown question or option, 409 once the assessment is finished.
create function public.me_assessment_answers(p_answers jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_attempt public.diag_attempts%rowtype;
  v_answer jsonb;
begin
  insert into public.diag_attempts (student_id) values (v_me) on conflict (student_id) do nothing;
  select a.* into v_attempt from public.diag_attempts a where a.student_id = v_me;
  if v_attempt.finished_at is not null then
    perform private.fail(409, 'assessment_submitted', 'التقييم ده اتسلّم خلاص.');
  end if;

  for v_answer in select * from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) loop
    if not exists (
      select 1 from public.diag_options o
      where o.id::text = v_answer ->> 'optionId' and o.question_id::text = v_answer ->> 'questionId'
    ) then
      perform private.fail(422, 'unknown_answer', 'السؤال أو الاختيار ده مش موجود.');
    end if;
    insert into public.diag_answers (attempt_id, question_id, option_id)
    values (v_attempt.id, (v_answer ->> 'questionId')::uuid, (v_answer ->> 'optionId')::uuid)
    on conflict (attempt_id, question_id) do update set option_id = excluded.option_id, answered_at = now();
  end loop;

  return private.assessment_view(v_me);
end;
$$;

-- New functions start with no execute grant (default privileges in helpers_and_rls).
grant execute on function public.me_shell(), public.me_dashboard(), public.me_tasks(), public.me_sessions(),
  public.me_submissions(), public.me_assessment(), public.me_assessment_answers(jsonb),
  public.me_submit_version(uuid, text, uuid) to authenticated;
grant execute on all functions in schema private to authenticated;
