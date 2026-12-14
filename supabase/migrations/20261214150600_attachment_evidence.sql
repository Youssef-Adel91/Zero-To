-- Grading pipeline: the model now reads the student's attached file.
--
-- A PDF or an image goes to the model as is; Word, Excel, PowerPoint and text
-- files go as text pulled out on the server. This migration only records the
-- result, so the trainer can see it:
--   - grading_runs.attachment: what was attached and how it was read (kind,
--     size, pages, why it was not read). Never the file or its text.
--   - grading_run_criteria.evidence_source: where a quote was found.
--       'text'       in what the student typed (checked word for word)
--       'file_text'  in the text pulled out of their file (checked word for word)
--       'file'       in a PDF or image the model read; code can't check it,
--                    so the grading screen marks it for the trainer to check.
-- Older runs keep null in both. Nothing is fetched or exposed here: the server
-- reads the file under the caller's own row-level security, as before.

alter table public.grading_runs add column attachment jsonb
  check (attachment is null or jsonb_typeof(attachment) = 'object');

alter table public.grading_run_criteria add column evidence_source text
  check (evidence_source in ('text', 'file_text', 'file')),
  add constraint grading_run_criteria_source_needs_score
  check (evidence_source is null or status = 'scored');

-- Same as before, plus the two new fields. An attachment record keeps only
-- its known keys, so no file text can slip into the log through it.
create or replace function private.insert_grading_run(p_sub uuid, p_surface text, p_run jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_status text := p_run ->> 'status';
  v_item jsonb;
  v_att jsonb := case when jsonb_typeof(p_run -> 'attachment') = 'object' then p_run -> 'attachment' end;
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

  if v_att is not null then
    v_att := jsonb_strip_nulls(jsonb_build_object(
      'name', left(v_att ->> 'name', 200),
      'mimeType', left(v_att ->> 'mimeType', 120),
      'sizeBytes', case when jsonb_typeof(v_att -> 'sizeBytes') = 'number' then (v_att ->> 'sizeBytes')::numeric::bigint end,
      'kind', case when v_att ->> 'kind' in ('document', 'image', 'text', 'unreadable') then v_att ->> 'kind' end,
      'pages', case when jsonb_typeof(v_att -> 'pages') = 'number' then (v_att ->> 'pages')::numeric::int end,
      'textChars', case when jsonb_typeof(v_att -> 'textChars') = 'number' then (v_att ->> 'textChars')::numeric::int end,
      'truncated', case when jsonb_typeof(v_att -> 'truncated') = 'boolean' then (v_att ->> 'truncated')::boolean end,
      'note', left(v_att ->> 'note', 200)
    ));
  end if;

  insert into public.grading_runs (submission_id, surface, requested_by, track_id, status, error, model, requested_model,
    prompt_version, rubric, passage_ids, reference_id, request, raw_response, latency_ms, input_tokens, output_tokens,
    cost_usd, weighted_total, max_total, score_10, coverage, attachment)
  select p_sub, p_surface, auth.uid(), c.track_id, v_status, left(p_run ->> 'error', 2000),
    left(p_run ->> 'model', 100), left(p_run ->> 'requestedModel', 100), left(p_run ->> 'promptVersion', 60),
    coalesce(p_run -> 'rubric', '[]'::jsonb), coalesce(p_run -> 'passageIds', '[]'::jsonb), p_run ->> 'referenceId',
    p_run -> 'request', p_run -> 'rawResponse',
    (p_run ->> 'latencyMs')::numeric::int, (p_run ->> 'inputTokens')::numeric::int, (p_run ->> 'outputTokens')::numeric::int,
    (p_run ->> 'costUsd')::numeric, (p_run ->> 'weightedTotal')::numeric, (p_run ->> 'maxTotal')::numeric,
    (p_run ->> 'score10')::numeric, (p_run ->> 'coverage')::numeric, v_att
  from public.submissions s join public.tasks t on t.id = s.task_id join public.cohorts c on c.id = t.cohort_id
  where s.id = p_sub
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_run -> 'criteria', '[]'::jsonb)) loop
    insert into public.grading_run_criteria (run_id, track_criterion_id, key, label, status, score, max_score, weight,
      passed, evidence, reason, evidence_source)
    values (v_id,
      (select trc.id from public.track_rubric_criteria trc where trc.id::text = v_item ->> 'trackCriterionId'),
      v_item ->> 'key', coalesce(v_item ->> 'label', v_item ->> 'key'), v_item ->> 'status',
      (v_item ->> 'score')::numeric, (v_item ->> 'maxScore')::numeric::int, (v_item ->> 'weight')::numeric,
      (v_item ->> 'passed')::boolean, left(v_item ->> 'evidence', 2000), left(coalesce(v_item ->> 'reason', ''), 500),
      v_item ->> 'evidenceSource');
  end loop;
  return v_id;
exception
  when invalid_text_representation or numeric_value_out_of_range or check_violation or not_null_violation then
    perform private.fail(422, 'invalid_run', 'بيانات التشغيل مش مظبوطة: ' || sqlerrm);
    return null;
end;
$$;

-- The grading screen's draft, now with how the file was read and where each quote came from.
create or replace function private.latest_grading_draft(p_sub uuid)
returns jsonb
language sql
stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'runId', r.id, 'status', r.status, 'error', r.error, 'createdAt', r.created_at,
    'model', r.model, 'promptVersion', r.prompt_version,
    'score10', r.score_10, 'weightedTotal', r.weighted_total, 'maxTotal', r.max_total, 'coverage', r.coverage,
    'attachment', r.attachment,
    'criteria', coalesce((
      select jsonb_agg(jsonb_build_object(
        'taskCriterionId', (select rc.id from public.rubric_criteria rc
                            where rc.task_id = s.task_id and rc.track_criterion_id = gc.track_criterion_id limit 1),
        'key', gc.key, 'label', gc.label, 'status', gc.status, 'score', gc.score, 'maxScore', gc.max_score,
        'weight', gc.weight, 'passed', gc.passed, 'evidence', gc.evidence, 'evidenceSource', gc.evidence_source,
        'reason', gc.reason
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

-- The coach prompt that reads the student's own file is coach-v2. Only the
-- version check changes; the coach still gets no reference answer, material
-- or anyone else's grades.
create or replace function public.me_save_feedback_run(p_conversation uuid, p_run jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_conv public.ai_conversations%rowtype;
  v_sub uuid := private.feedback_submission(v_me);
  v_run uuid;
  v_status text;
  v_text text;
begin
  select c.* into v_conv from public.ai_conversations c
  where c.id = p_conversation and c.owner_id = v_me and c.surface = 'student'
  for update;
  if v_conv.id is null then
    perform private.fail(404, 'unknown_conversation', 'المحادثة دي مش موجودة.');
  end if;
  if v_sub is null then
    perform private.fail(404, 'no_draft', 'اكتب مسودتك في المهمة الأول، وبعدين اطلب المراجعة.');
  end if;
  if private.feedback_runs_today(v_me) >= private.feedback_daily_limit() then
    perform private.fail(429, 'feedback_limit', 'وصلت لحد المراجعات النهارده. جرّب بكرة أو اسأل المرشد.');
  end if;
  -- The run must be about the version the context was built from.
  if (p_run ->> 'submissionId') is distinct from v_sub::text then
    perform private.fail(409, 'stale_draft', 'المسودة اتغيرت. اطلب المراجعة تاني.');
  end if;
  -- A student run comes from the coach prompt (coach-v2 reads the student's
  -- own file; coach-v1 is kept so an older server still works) and never
  -- carries a reference answer or material.
  if p_run ->> 'referenceId' is not null
     or coalesce(p_run ->> 'promptVersion', '') not in ('coach-v1', 'coach-v2')
     or jsonb_array_length(coalesce(p_run -> 'passageIds', '[]'::jsonb)) > 0 then
    perform private.fail(422, 'invalid_run', 'بيانات التشغيل مش مظبوطة.');
  end if;

  v_run := private.insert_grading_run(v_sub, 'student_feedback', p_run);
  select g.status into v_status from public.grading_runs g where g.id = v_run;

  -- The message is built here from the stored rows, not from text the caller sends.
  if v_status = 'ok' then
    select 'راجعت آخر نسخة من مسودتك على معايير التقييم. ده مش تقييم نهائي، المرشد هو اللي بيقيّم.'
      || E'\n\n' || string_agg(
        case
          when r.status = 'insufficient_evidence' then '• ' || r.label || ': مش لاقي دليل عليه في مسودتك. ' || r.reason
          when r.passed then '• ' || r.label || ': كويس. ' || r.reason
          else '• ' || r.label || ': محتاج شغل. ' || r.reason
        end, E'\n' order by r.position)
    into v_text
    from (
      select c.label, c.status, c.passed, c.reason,
             coalesce((select t.position from public.track_rubric_criteria t where t.id = c.track_criterion_id), 999) as position
      from public.grading_run_criteria c where c.run_id = v_run
    ) r;
  else
    v_text := 'ما قدرتش أراجع مسودتك المرة دي. جرّب تاني بعد شوية، أو اسأل المرشد.';
  end if;

  insert into public.ai_messages (conversation_id, sender, text) values (v_conv.id, 'me', 'راجع مسودتي على معايير التقييم');
  insert into public.ai_trace_steps (conversation_id, kind, name, ms, cost_usd)
  values (v_conv.id, 'tool', 'read_draft', 60, 0),
         (v_conv.id, 'model', 'grade_feedback',
          greatest(coalesce((p_run ->> 'latencyMs')::numeric::int, 0), 0),
          least(coalesce((p_run ->> 'costUsd')::numeric, 0), 9999));
  insert into public.ai_messages (conversation_id, sender, text) values (v_conv.id, 'assistant', left(v_text, 4000));
  -- Feedback runs have their own daily limit, so they do not close the question chat.

  return private.ai_assistant_view(v_conv.id);
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.grading_context(uuid), private.coach_context(uuid),
  private.insert_grading_run(uuid, text, jsonb), private.mark_draft_sent() from authenticated;
