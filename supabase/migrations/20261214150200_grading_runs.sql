-- Grading pipeline 3/4: every grading run is logged, and the latest one is a
-- draft on the trainer's grading screen.
--
-- The server calls the model, checks the output, and computes the weighted
-- total and the 0-10 score in TypeScript; it then saves the run here with
-- the model, prompt version, latency, tokens, cost and raw response. A run
-- never writes a grade: submissions.score and rubric_scores change only
-- through trainer_save_rubric and trainer_grade, when the trainer sends.

create table public.grading_runs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions (id) on delete cascade,
  surface text not null check (surface in ('trainer_draft', 'student_feedback', 'eval')),
  requested_by uuid references public.profiles (id) on delete set null,
  track_id uuid references public.tracks (id) on delete set null,
  status text not null check (status in ('ok', 'invalid_output', 'refused', 'error')),
  error text,
  model text,
  requested_model text,
  prompt_version text not null,
  rubric jsonb not null default '[]'::jsonb,
  passage_ids jsonb not null default '[]'::jsonb,
  reference_id text,
  request jsonb,
  raw_response jsonb,
  latency_ms int check (latency_ms >= 0),
  input_tokens int check (input_tokens >= 0),
  output_tokens int check (output_tokens >= 0),
  cost_usd numeric(10,6) check (cost_usd >= 0),
  weighted_total numeric(8,3),
  max_total numeric(8,3),
  score_10 numeric(4,2) check (score_10 between 0 and 10),
  coverage numeric(4,3) check (coverage between 0 and 1),
  created_at timestamptz not null default now()
);
create index on public.grading_runs (submission_id, created_at desc);
create index on public.grading_runs (requested_by, created_at desc);

create table public.grading_run_criteria (
  run_id uuid not null references public.grading_runs (id) on delete cascade,
  track_criterion_id uuid references public.track_rubric_criteria (id) on delete set null,
  key text not null,
  label text not null,
  status text not null check (status in ('scored', 'insufficient_evidence')),
  score numeric(4,1),
  max_score int not null check (max_score between 1 and 10),
  weight numeric(6,2) not null,
  passed boolean,
  evidence text,
  reason text not null default '',
  primary key (run_id, key),
  check ((status = 'scored') = (score is not null)),
  check (score is null or score between 0 and max_score)
);

alter table public.grading_runs enable row level security;
alter table public.grading_run_criteria enable row level security;
grant select on public.grading_runs, public.grading_run_criteria to authenticated;

-- The log (raw responses, prompts, cost) is for admins. Trainers see the
-- draft through trainer_grade_view, students their feedback through the coach.
create policy "grading_runs: admin" on public.grading_runs
  for select to authenticated using ((select private.is_admin()));
create policy "grading_run_criteria: admin" on public.grading_run_criteria
  for select to authenticated using ((select private.is_admin()));

-- Saves one run. The caller has already checked access to the submission.
create function private.insert_grading_run(p_sub uuid, p_surface text, p_run jsonb)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_status text := p_run ->> 'status';
  v_item jsonb;
begin
  if jsonb_typeof(p_run) <> 'object' or v_status is null
     or v_status not in ('ok', 'invalid_output', 'refused', 'error')
     or coalesce(btrim(p_run ->> 'promptVersion'), '') = '' then
    perform private.fail(422, 'invalid_run', 'بيانات التشغيل ناقصة.');
  end if;
  if jsonb_typeof(coalesce(p_run -> 'criteria', '[]'::jsonb)) <> 'array' then
    perform private.fail(422, 'invalid_run', 'نتيجة المعايير مش قايمة.');
  end if;
  if v_status = 'ok' and jsonb_array_length(coalesce(p_run -> 'criteria', '[]'::jsonb)) = 0 then
    perform private.fail(422, 'invalid_run', 'تشغيل ناجح من غير معايير.');
  end if;

  insert into public.grading_runs (submission_id, surface, requested_by, track_id, status, error, model, requested_model,
    prompt_version, rubric, passage_ids, reference_id, request, raw_response, latency_ms, input_tokens, output_tokens,
    cost_usd, weighted_total, max_total, score_10, coverage)
  select p_sub, p_surface, auth.uid(), c.track_id, v_status, left(p_run ->> 'error', 2000),
    left(p_run ->> 'model', 100), left(p_run ->> 'requestedModel', 100), left(p_run ->> 'promptVersion', 60),
    coalesce(p_run -> 'rubric', '[]'::jsonb), coalesce(p_run -> 'passageIds', '[]'::jsonb), p_run ->> 'referenceId',
    p_run -> 'request', p_run -> 'rawResponse',
    (p_run ->> 'latencyMs')::numeric::int, (p_run ->> 'inputTokens')::numeric::int, (p_run ->> 'outputTokens')::numeric::int,
    (p_run ->> 'costUsd')::numeric, (p_run ->> 'weightedTotal')::numeric, (p_run ->> 'maxTotal')::numeric,
    (p_run ->> 'score10')::numeric, (p_run ->> 'coverage')::numeric
  from public.submissions s join public.tasks t on t.id = s.task_id join public.cohorts c on c.id = t.cohort_id
  where s.id = p_sub
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_run -> 'criteria', '[]'::jsonb)) loop
    insert into public.grading_run_criteria (run_id, track_criterion_id, key, label, status, score, max_score, weight,
      passed, evidence, reason)
    values (v_id,
      (select trc.id from public.track_rubric_criteria trc where trc.id::text = v_item ->> 'trackCriterionId'),
      v_item ->> 'key', coalesce(v_item ->> 'label', v_item ->> 'key'), v_item ->> 'status',
      (v_item ->> 'score')::numeric, (v_item ->> 'maxScore')::numeric::int, (v_item ->> 'weight')::numeric,
      (v_item ->> 'passed')::boolean, left(v_item ->> 'evidence', 2000), left(coalesce(v_item ->> 'reason', ''), 500));
  end loop;
  return v_id;
exception
  when invalid_text_representation or numeric_value_out_of_range or check_violation or not_null_violation then
    perform private.fail(422, 'invalid_run', 'بيانات التشغيل مش مظبوطة: ' || sqlerrm);
    return null;
end;
$$;

-- POST /trainer/submissions/{id}/grading-runs
create function public.trainer_save_grading_run(p_id uuid, p_run jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.require_role('trainer');
  perform private.require_trained_submission(p_id);
  return jsonb_build_object('runId', private.insert_grading_run(p_id, 'trainer_draft', p_run));
end;
$$;

-- The latest trainer draft for a submission, row by row against the task's
-- own criteria. Null when there is none or the caller doesn't train it.
create function private.latest_grading_draft(p_sub uuid)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'runId', r.id, 'status', r.status, 'error', r.error, 'createdAt', r.created_at,
    'model', r.model, 'promptVersion', r.prompt_version,
    'score10', r.score_10, 'weightedTotal', r.weighted_total, 'maxTotal', r.max_total, 'coverage', r.coverage,
    'criteria', coalesce((
      select jsonb_agg(jsonb_build_object(
        'taskCriterionId', (select rc.id from public.rubric_criteria rc
                            where rc.task_id = s.task_id and rc.track_criterion_id = gc.track_criterion_id limit 1),
        'key', gc.key, 'label', gc.label, 'status', gc.status, 'score', gc.score, 'maxScore', gc.max_score,
        'weight', gc.weight, 'passed', gc.passed, 'evidence', gc.evidence, 'reason', gc.reason
      ) order by gc.weight desc, gc.key)
      from public.grading_run_criteria gc where gc.run_id = r.id
    ), '[]'::jsonb)
  )
  from public.submissions s
  join public.tasks t on t.id = s.task_id
  join public.cohort_trainers ct on ct.cohort_id = t.cohort_id and ct.trainer_id = auth.uid()
  join lateral (
    select * from public.grading_runs g
    where g.submission_id = s.id and g.surface = 'trainer_draft'
    order by g.created_at desc limit 1
  ) r on true
  where s.id = p_sub
$$;

-- Same screen as before, plus each row's track criterion and weight, and the
-- latest AI draft for the trainer to accept, change or ignore.
create or replace function public.trainer_grade_view(p_id uuid)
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
      'state', v_sub.state,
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
        select jsonb_agg(jsonb_build_object('id', rc.id, 'name', rc.name, 'hint', rc.hint, 'score', rs.score,
          'maxScore', rc.max_score, 'trackCriterionId', rc.track_criterion_id,
          'weight', (select trc.weight from public.track_rubric_criteria trc where trc.id = rc.track_criterion_id and trc.active))
          order by rc.position)
        from public.rubric_criteria rc
        left join public.rubric_scores rs on rs.criterion_id = rc.id and rs.submission_id = v_sub.id
        where rc.task_id = v_sub.task_id
      ), '[]'::jsonb),
      'maxPerAxis', 10,
      'totalSoFar', coalesce((
        select sum(rs.score) from public.rubric_scores rs where rs.submission_id = v_sub.id
      ), 0),
      'maxTotal', coalesce((select sum(rc.max_score) from public.rubric_criteria rc where rc.task_id = v_sub.task_id), 0),
      'aiDraft', private.latest_grading_draft(v_sub.id)
    )
    from public.tasks t, public.profiles p
    where t.id = v_sub.task_id and p.id = v_sub.student_id
  );
end;
$$;

-- GET /admin/grading-runs: the log, newest first.
create function public.admin_grading_runs(p_limit int default 50)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_role('admin');
  return jsonb_build_object(
    'runs', coalesce((
      select jsonb_agg(x.j order by x.created_at desc) from (
        select g.created_at, jsonb_build_object(
          'id', g.id, 'createdAt', g.created_at, 'surface', g.surface, 'status', g.status, 'error', g.error,
          'model', g.model, 'promptVersion', g.prompt_version, 'latencyMs', g.latency_ms,
          'inputTokens', g.input_tokens, 'outputTokens', g.output_tokens, 'costUsd', g.cost_usd,
          'score10', g.score_10, 'coverage', g.coverage, 'taskTitle', t.title, 'studentName', p.full_name
        ) as j
        from public.grading_runs g
        join public.submissions s on s.id = g.submission_id
        join public.tasks t on t.id = s.task_id
        join public.profiles p on p.id = s.student_id
        order by g.created_at desc
        limit least(greatest(coalesce(p_limit, 50), 1), 200)
      ) x
    ), '[]'::jsonb),
    'totals', (
      select jsonb_build_object('runs', count(*), 'costUsd', coalesce(sum(cost_usd), 0),
        'failed', count(*) filter (where status <> 'ok'))
      from public.grading_runs where created_at > now() - interval '30 days'
    )
  );
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.grading_context(uuid), private.insert_grading_run(uuid, text, jsonb) from authenticated;

revoke execute on function public.trainer_save_grading_run(uuid, jsonb), public.admin_grading_runs(int) from public, anon;
grant execute on function public.trainer_save_grading_run(uuid, jsonb), public.admin_grading_runs(int) to authenticated;
