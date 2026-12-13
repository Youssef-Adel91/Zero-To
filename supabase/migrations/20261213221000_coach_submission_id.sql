-- The coach draft now names the submission it was built on, so the trainer
-- can send the edited draft straight from that screen, and carries the
-- suggested score as a number (0 to 10) when every criterion is scored.
create or replace function public.trainer_assistant()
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
      'submissionId', null,
      'draft', jsonb_build_object('score', '—', 'text', '', 'suggestedScore', null),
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
    'submissionId', v_sub.id,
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
      'suggestedScore', case when v_avg is not null and v_unscored = 0 then round(v_avg, 1) end,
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
