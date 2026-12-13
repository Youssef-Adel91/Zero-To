-- The diagnostic's current question now carries its id, so the answer form can
-- send it back with the chosen option.
create or replace function private.assessment_view(p_student uuid)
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
      'id', v_question.id,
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

