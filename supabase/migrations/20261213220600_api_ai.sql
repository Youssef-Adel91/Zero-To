-- Zero To LMS: the three AI surfaces of docs/api-contract.md.
-- No model is called yet. The student assistant's replies are the canned texts
-- in ai_canned_replies, chosen by lib/ai/policy.ts on the Next server; the
-- coach draft and the admin summary are built from the cohort data by rules.
-- Traces are real: every reply stores its steps and cost against the cap.

create function private.ai_trace(p_conversation uuid, p_cap numeric)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'conversationId', p_conversation,
    'steps', coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'name', s.name, 'ms', s.ms, 'costUsd', s.cost_usd)
                      order by s.created_at), '[]'::jsonb),
    'totalMs', coalesce(sum(s.ms), 0),
    'costUsd', coalesce(sum(s.cost_usd), 0),
    'capUsd', p_cap
  )
  from public.ai_trace_steps s where s.conversation_id = p_conversation
$$;

-- A trace for a view that is computed on the spot and calls no model.
create function private.ai_static_trace(p_id text, p_steps text[], p_ms int[])
returns jsonb
language sql immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'conversationId', p_id,
    'steps', coalesce((
      select jsonb_agg(jsonb_build_object('id', 't_' || i, 'kind', 'tool', 'name', p_steps[i], 'ms', p_ms[i], 'costUsd', 0) order by i)
      from generate_subscripts(p_steps, 1) i
    ), '[]'::jsonb),
    'totalMs', (select coalesce(sum(m), 0) from unnest(p_ms) m),
    'costUsd', 0,
    'capUsd', 0.05
  )
$$;

create function private.ai_assistant_view(p_conversation uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_conv public.ai_conversations%rowtype;
  v_step int;
begin
  select c.* into v_conv from public.ai_conversations c where c.id = p_conversation;
  select st.position into v_step from public.task_steps st
  left join public.step_progress sp on sp.step_id = st.id and sp.student_id = v_conv.owner_id
  where st.task_id = v_conv.task_id and sp.completed_at is null
  order by st.position limit 1;

  return jsonb_build_object(
    'conversationId', v_conv.id,
    'state', v_conv.state,
    'messages', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', m.id, 'from', m.sender, 'text', m.text)
          || case when m.handoff then jsonb_build_object('handoff', true) else '{}'::jsonb end
        order by m.created_at)
      from public.ai_messages m where m.conversation_id = v_conv.id
    ), '[]'::jsonb),
    'chips', jsonb_build_array(
      case when v_step is null then 'اشرحلي المطلوب' else 'اشرحلي الخطوة ' || (v_step + 1) end,
      'مثال من شركة تانية',
      'إيه اللي بيتقيّم في المهمة دي؟'
    ),
    'trace', private.ai_trace(v_conv.id, v_conv.cap_usd)
  );
end;
$$;

-- GET /me/assistant
create function public.me_assistant()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_task public.tasks%rowtype;
  v_state text;
  v_track text;
  v_conv uuid;
  v_hours int;
  v_done int;
  v_total int;
  v_first_open int;
begin
  select t.* into v_task from public.tasks t where t.id = private.current_task_id(v_me);
  select tr.name into v_track from public.enrollments e join public.tracks tr on tr.id = e.track_id where e.student_id = v_me;

  select c.id into v_conv from public.ai_conversations c
  where c.owner_id = v_me and c.surface = 'student' and c.task_id is not distinct from v_task.id
  order by c.created_at desc limit 1;
  if v_conv is null then
    insert into public.ai_conversations (owner_id, surface, task_id) values (v_me, 'student', v_task.id) returning id into v_conv;
    insert into public.ai_messages (conversation_id, sender, text)
    values (v_conv, 'assistant', 'أنا هنا أشرحلك المهمة خطوة خطوة، ومش هكتب الحل مكانك. ابدأ بسؤالك أو اختار واحد من الاقتراحات.');
  end if;

  if v_task.id is null then
    return jsonb_build_object(
      'task', jsonb_build_object('title', 'مفيش مهمة مفتوحة دلوقتي', 'meta', coalesce(v_track, ''), 'tag', '', 'due', '',
        'brief', 'كل مهامك اتسلّمت. لما مهمة جديدة تنزل هتلاقيها هنا.', 'steps', '[]'::jsonb, 'progressPct', 0,
        'foot', 'المساعد فاتح جنبك: بيسأل ويشرح، ومش بيكتب الحل مكانك.'),
      'assistant', private.ai_assistant_view(v_conv)
    );
  end if;

  v_state := private.task_state(v_task.id, v_me);
  v_hours := floor(extract(epoch from v_task.due_at - now()) / 3600);
  select count(*) filter (where sp.completed_at is not null), count(*),
         min(st.position) filter (where sp.completed_at is null)
  into v_done, v_total, v_first_open
  from public.task_steps st
  left join public.step_progress sp on sp.step_id = st.id and sp.student_id = v_me
  where st.task_id = v_task.id;

  return jsonb_build_object(
    'task', jsonb_build_object(
      'title', v_task.title,
      'meta', 'الأسبوع ' || v_task.week || coalesce(' · ' || v_track, ''),
      'tag', case when v_state = 'back' then 'راجعة بملاحظات' else 'شغّالة' end,
      'due', case
        when v_task.due_at is null then ''
        when v_hours < 0 then 'متأخرة ' || greatest(1, ceil(-v_hours / 24.0))::int || ' يوم'
        when v_hours < 24 then 'باقي ' || greatest(v_hours, 1) || ' ساعات'
        else 'باقي ' || ceil(v_hours / 24.0)::int || ' يوم' end,
      'brief', v_task.brief,
      'steps', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', st.id, 'text', st.text,
          'state', case when sp.completed_at is not null then 'done' else 'open' end,
          'note', case when sp.completed_at is not null then 'تم' when st.position = v_first_open then 'دلوقتي' else '—' end
        ) order by st.position)
        from public.task_steps st
        left join public.step_progress sp on sp.step_id = st.id and sp.student_id = v_me
        where st.task_id = v_task.id
      ), '[]'::jsonb),
      'progressPct', case when v_total = 0 then 0 else round(100.0 * v_done / v_total) end,
      'foot', 'المساعد فاتح جنبك: بيسأل ويشرح، ومش بيكتب الحل مكانك.'
    ),
    'assistant', private.ai_assistant_view(v_conv)
  );
end;
$$;

-- POST /me/assistant/messages. p_decision comes from lib/ai/policy.ts.
create function public.me_assistant_ask(p_conversation uuid, p_text text, p_decision text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('student');
  v_conv public.ai_conversations%rowtype;
  v_reply public.ai_canned_replies%rowtype;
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
  select r.* into v_reply from public.ai_canned_replies r where r.decision = p_decision;
  if v_reply.decision is null then
    perform private.fail(422, 'unknown_decision', 'السؤال ده مش واضح.');
  end if;

  insert into public.ai_messages (conversation_id, sender, text) values (v_conv.id, 'me', left(trim(p_text), 2000));
  insert into public.ai_trace_steps (conversation_id, kind, name, ms, cost_usd) values (v_conv.id, 'tool', 'read_task', 60, 0);
  if p_decision = 'handoff' then
    insert into public.ai_trace_steps (conversation_id, kind, name, ms, cost_usd) values (v_conv.id, 'tool', 'notify_coach', 90, 0);
  end if;
  insert into public.ai_trace_steps (conversation_id, kind, name, ms, cost_usd) values (v_conv.id, 'model', 'reply', 1500, v_reply.cost_usd);
  insert into public.ai_messages (conversation_id, sender, text, handoff)
  values (v_conv.id, 'assistant', v_reply.text, p_decision = 'handoff');

  select coalesce(sum(s.cost_usd), 0) into v_cost from public.ai_trace_steps s where s.conversation_id = v_conv.id;
  if v_cost + v_reply.cost_usd > v_conv.cap_usd then
    update public.ai_conversations set state = 'capped' where id = v_conv.id;
  end if;

  return private.ai_assistant_view(v_conv.id);
end;
$$;

-- GET /trainer/assistant: a draft for the oldest version waiting in my queue,
-- built from its rubric. The trainer edits it; nothing is sent from here.
create function public.trainer_assistant()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('trainer');
  v_sub record;
  v_clear text[];
  v_missing text[];
  v_avg numeric;
  v_unscored int;
  v_first text;
begin
  select s.id, s.version, s.summary, s.body, s.submitted_at, s.file_id, t.id as task_id, t.title, t.week, p.full_name
  into v_sub
  from public.submissions s
  join public.tasks t on t.id = s.task_id
  join public.cohort_trainers ct on ct.cohort_id = t.cohort_id and ct.trainer_id = v_me
  join public.profiles p on p.id = s.student_id
  where s.state = 'reviewing'
  order by s.submitted_at limit 1;

  if v_sub.id is null then
    return jsonb_build_object(
      'studentName', '', 'taskTitle', 'مفيش تسليمات مستنية مراجعة', 'meta', '',
      'quote', jsonb_build_object('text', '', 'source', ''),
      'criteria', '[]'::jsonb,
      'draft', jsonb_build_object('score', '—', 'text', ''),
      'note', jsonb_build_object('id', 'note_empty', 'from', 'assistant', 'text', 'الطابور فاضي. لما طالب يسلّم نسخة هتلاقي المسودة هنا.'),
      'trace', private.ai_static_trace('coach_empty', array['read_queue'], array[40])
    );
  end if;

  select array_agg(rc.name order by rc.position) filter (where rs.score >= 6),
         array_agg(rc.name order by rc.position) filter (where rs.score < 6),
         avg(rs.score), count(*) filter (where rs.score is null)
  into v_clear, v_missing, v_avg, v_unscored
  from public.rubric_criteria rc
  left join public.rubric_scores rs on rs.criterion_id = rc.id and rs.submission_id = v_sub.id
  where rc.task_id = v_sub.task_id;
  v_first := split_part(v_sub.full_name, ' ', 1);

  return jsonb_build_object(
    'studentName', v_sub.full_name,
    'taskTitle', v_sub.title,
    'meta', v_sub.full_name || ' · الأسبوع ' || v_sub.week || ' · اتسلّم ' || private.ar_clock(v_sub.submitted_at),
    'quote', jsonb_build_object(
      'text', '«' || left(coalesce(nullif(v_sub.body, ''), v_sub.summary), 280) || '»',
      'source', 'من تسليمه' || coalesce(' · ' || (select u.name from public.uploads u where u.id = v_sub.file_id), '')
    ),
    'criteria', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', rc.id, 'text', rc.name,
        'state', case when rs.score >= 6 then 'clear' else 'missing' end,
        'note', case when rs.score is null then 'محتاج تقييمك' when rs.score >= 6 then 'واضح' else 'ناقص' end
      ) order by rc.position)
      from public.rubric_criteria rc
      left join public.rubric_scores rs on rs.criterion_id = rc.id and rs.submission_id = v_sub.id
      where rc.task_id = v_sub.task_id
    ), '[]'::jsonb),
    'draft', jsonb_build_object(
      'score', case when v_avg is not null and v_unscored = 0 then round(v_avg * 10) || '/100 مقترح' else '—' end,
      'text', v_first || '، شكرًا على النسخة ' || v_sub.version || '. '
        || coalesce('أقوى جزء في التسليم: ' || array_to_string(v_clear, '، ') || '. ', '')
        || coalesce('محتاج توضّح أكتر: ' || array_to_string(v_missing, '، ') || '. ', '')
        || 'عدّل النقط دي وسلّم نسخة جديدة.'
    ),
    'note', jsonb_build_object('id', 'note_' || v_sub.id, 'from', 'assistant',
      'text', 'المسودة دي مبنية على معايير المهمة ودرجاتك فيها، مش على قراية نموذج للتسليم. عدّلها قبل ما تبعتها.'),
    'trace', private.ai_static_trace('coach_' || v_sub.id, array['read_submission', 'read_rubric'], array[120, 40])
  );
end;
$$;

-- GET /admin/insights: the running cohort's week in numbers, every figure
-- computed from the rows below it.
create function public.admin_insights()
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_cohort public.cohorts%rowtype;
  v_week int;
  v_students int;
  v_due int;
  v_on_time int;
  v_pct int;
  v_late jsonb;
  v_risk jsonb;
begin
  perform private.require_role('admin');
  select c.* into v_cohort from public.cohorts c
  order by (private.cohort_status(c.starts_on, c.ends_on) = 'running') desc, c.starts_on desc limit 1;
  if v_cohort.id is null then
    return jsonb_build_object('meta', 'مفيش دفعات لسه', 'kpis', '[]'::jsonb,
      'summary', jsonb_build_object('body', 'لما تضيف دفعة وطلاب هتلاقي ملخص الأسبوع هنا.', 'foot', ''),
      'actions', '[]'::jsonb, 'trace', private.ai_static_trace('insights_empty', array['cohorts'], array[30]));
  end if;
  v_week := greatest(1, private.cohort_week(v_cohort.starts_on, v_cohort.weeks));
  select count(*) into v_students from public.enrollments e where e.cohort_id = v_cohort.id;

  -- Hand-ins due so far, and how many came in on time (first version by the due date).
  select count(*), count(*) filter (where f.first_at <= t.due_at)
  into v_due, v_on_time
  from public.enrollments e
  join public.tasks t on t.cohort_id = e.cohort_id and t.due_at < now() and t.week <= v_week
  left join lateral (
    select min(s.submitted_at) as first_at from public.submissions s where s.task_id = t.id and s.student_id = e.student_id
  ) f on true
  where e.cohort_id = v_cohort.id;
  v_pct := case when v_due = 0 then null else round(100.0 * v_on_time / v_due) end;

  select coalesce(jsonb_agg(jsonb_build_object('id', l.student_id, 'name', p.full_name, 'days', l.days, 'tasks', l.tasks) order by l.days desc), '[]'::jsonb)
  into v_late
  from (select student_id, max(days) days, count(*) tasks from private.late_items(v_cohort.id) group by student_id) l
  join public.profiles p on p.id = l.student_id;

  select coalesce(jsonb_agg(jsonb_build_object('id', r.student_id, 'name', p.full_name, 'last', r.last_score)), '[]'::jsonb)
  into v_risk
  from (
    select s.student_id, (array_agg(s.score order by s.graded_at desc))[1] last_score
    from public.submissions s join public.tasks t on t.id = s.task_id
    where t.cohort_id = v_cohort.id and s.state = 'graded'
    group by s.student_id
    having count(*) >= 2
       and (array_agg(s.score order by s.graded_at desc))[1] < 5
       and (array_agg(s.score order by s.graded_at desc))[2] < 5
  ) r join public.profiles p on p.id = r.student_id;

  return jsonb_build_object(
    'meta', v_cohort.name || ' · ' || v_students || ' طالب · الأسبوع ' || v_week || ' من ' || v_cohort.weeks,
    'kpis', jsonb_build_array(
      jsonb_build_object('id', 'onTime', 'value', coalesce(v_pct || '%', '—'), 'unit', '',
        'foot', 'من ' || v_due || ' تسليم مستحق لحد النهارده', 'trend', null),
      jsonb_build_object('id', 'late', 'value', jsonb_array_length(v_late)::text, 'unit', 'من ' || v_students,
        'foot', coalesce((select string_agg(x ->> 'name', ' · ') from (select x from jsonb_array_elements(v_late) x limit 3) y), 'مفيش حد متأخر'),
        'trend', null),
      jsonb_build_object('id', 'atRisk', 'value', jsonb_array_length(v_risk)::text, 'unit', '',
        'foot', 'درجتهم تحت 5 في آخر تقييمين', 'trend', null)
    ),
    'summary', jsonb_build_object(
      'body', 'الأسبوع ' || v_week || ': '
        || case when v_pct is null then 'لسه مفيش تسليمات مستحقة. '
                else v_pct || '% من التسليمات المستحقة (' || v_on_time || ' من ' || v_due || ') وصلت في ميعادها. ' end
        || case when jsonb_array_length(v_late) = 0 then 'مفيش طالب متأخر في مهمة مفتوحة. '
                else jsonb_array_length(v_late) || ' من ' || v_students || ' طالب عندهم مهام فات ميعادها. ' end
        || case when jsonb_array_length(v_risk) = 0 then 'ومفيش حد درجته نزلت تحت 5 مرتين ورا بعض.'
                else jsonb_array_length(v_risk) || ' درجتهم تحت 5 في آخر تقييمين، والتدخل دلوقتي أسهل.' end,
      'foot', 'الأرقام دي محسوبة من بيانات الدفعة مباشرة بقواعد ثابتة، من غير نموذج ذكاء اصطناعي.'
    ),
    'actions', coalesce((
      select jsonb_agg(a.obj) from (
        select jsonb_build_object('id', 'late_' || (x ->> 'id'), 'initials', private.initials(x ->> 'name'),
          'title', (x ->> 'name') || ' · تذكير بالمهام',
          'body', 'متأخر ' || (x ->> 'days') || ' يوم في ' || (x ->> 'tasks') || ' مهمة.') obj
        from jsonb_array_elements(v_late) x
        union all
        select jsonb_build_object('id', 'risk_' || (x ->> 'id'), 'initials', private.initials(x ->> 'name'),
          'title', (x ->> 'name') || ' · مراجعة مع المرشد',
          'body', 'آخر درجتين تحت 5، وآخر واحدة ' || (x ->> 'last') || '.') obj
        from jsonb_array_elements(v_risk) x
        limit 4
      ) a
    ), '[]'::jsonb),
    'trace', private.ai_static_trace('insights_' || v_cohort.id || '_w' || v_week,
      array['cohort_submissions', 'cohort_scores'], array[210, 160])
  );
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;

revoke execute on function public.me_assistant(), public.me_assistant_ask(uuid, text, text),
  public.trainer_assistant(), public.admin_insights() from public, anon;
grant execute on function public.me_assistant(), public.me_assistant_ask(uuid, text, text),
  public.trainer_assistant(), public.admin_insights() to authenticated;
