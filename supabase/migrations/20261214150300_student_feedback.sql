-- Student feedback from the grading pipeline (step 10).
-- The student assistant no longer answers "review my work" with a stand-in reply:
-- it runs the same lib/grading pipeline the trainer's AI draft uses, on the
-- student's own latest version of the current task, and posts the per-criterion
-- feedback into the conversation. No grade: the student sees which criteria have
-- evidence and what is missing, never a number. Every run is logged in
-- grading_runs with surface 'student_feedback'.
--
-- The reference answer is left out of the student's context on purpose, so the
-- feedback cannot hand them the model answer. The material and the rubric stay in.

-- How many feedback runs a student may start in 24 hours.
create function private.feedback_daily_limit()
returns int
language sql immutable
set search_path = ''
as $$ select 5 $$;

-- The student's latest version of their current task, if it has text.
create function private.feedback_submission(p_student uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select s.id
  from public.submissions s
  where s.student_id = p_student
    and s.task_id = private.current_task_id(p_student)
    and char_length(btrim(coalesce(s.body, '') || coalesce(s.summary, ''))) > 0
  order by s.version desc
  limit 1
$$;

create function private.feedback_runs_today(p_student uuid)
returns int
language sql stable security definer
set search_path = ''
as $$
  select count(*)::int from public.grading_runs g
  where g.requested_by = p_student and g.surface = 'student_feedback'
    and g.created_at > now() - interval '24 hours'
$$;

-- GET /me/assistant/feedback-context: what the grader reads for my latest version.
create function public.me_feedback_context()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_sub uuid := private.feedback_submission(v_me);
  v_ctx jsonb;
begin
  if v_sub is null then
    perform private.fail(404, 'no_draft', 'اكتب مسودتك في المهمة الأول، وبعدين اطلب المراجعة.');
  end if;
  if private.feedback_runs_today(v_me) >= private.feedback_daily_limit() then
    perform private.fail(429, 'feedback_limit', 'وصلت لحد المراجعات النهارده. جرّب بكرة أو اسأل المرشد.');
  end if;
  v_ctx := private.grading_context(v_sub);
  if v_ctx is null or v_ctx -> 'track' -> 'id' is null or v_ctx -> 'track' ->> 'id' is null then
    perform private.fail(409, 'no_track', 'المهمة دي مش مربوطة بمسار.');
  end if;
  -- No reference answer and no internal ids the student has no use for.
  return (v_ctx - 'reference') || jsonb_build_object('reference', null);
end;
$$;

-- POST /me/assistant/feedback: stores the run and posts the feedback as an assistant message.
create function public.me_save_feedback_run(p_conversation uuid, p_run jsonb)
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
  -- A student run never carries a reference answer.
  if p_run ->> 'referenceId' is not null then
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

-- The question chat's cost cap leaves out feedback runs, which have their own daily limit.
-- Same function as in 20261214060000_review_fixes.sql apart from that filter.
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

  select coalesce(sum(s.cost_usd), 0) into v_cost from public.ai_trace_steps s
  where s.conversation_id = v_conv.id and s.name <> 'grade_feedback';
  if v_cost + v_reply.cost_usd > v_conv.cap_usd then
    update public.ai_conversations set state = 'capped' where id = v_conv.id;
  end if;

  return private.ai_assistant_view(v_conv.id);
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.grading_context(uuid), private.insert_grading_run(uuid, text, jsonb) from authenticated;

revoke execute on function public.me_feedback_context(), public.me_save_feedback_run(uuid, jsonb) from public, anon;
grant execute on function public.me_feedback_context(), public.me_save_feedback_run(uuid, jsonb) to authenticated;
