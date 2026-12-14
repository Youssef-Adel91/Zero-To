-- Grading pipeline: did the trainer send the AI draft as it was, or edit it?
--
-- When a submission leaves review (graded or returned), the trainer's last
-- AI draft for it, the one the grading screen showed, is marked as sent, and
-- compared with what the trainer actually sent:
--   - every criterion's score against the draft's score for it, and
--   - the final 0-10 score against the draft's score_10.
-- A criterion the draft left as insufficient_evidence counts as edited once
-- the trainer gives it a score, since the draft had none. The trainer's note
-- is free text and is not compared.
--
-- If the share of drafts sent unchanged nears 100%, either the AI is very
-- good or nobody is reviewing; this number is how to tell the two apart.
-- Nothing here touches trainer_grade or trainer_save_rubric: a trigger on
-- submissions does the bookkeeping.

alter table public.grading_runs
  add column sent_at timestamptz,
  add column sent_state text check (sent_state in ('graded', 'returned')),
  add column sent_score numeric(4,1),
  add column edited_criteria int check (edited_criteria >= 0),
  add column sent_unchanged boolean;

create function private.mark_draft_sent()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_run public.grading_runs%rowtype;
  v_edited int;
begin
  select g.* into v_run from public.grading_runs g
  where g.submission_id = new.id and g.surface = 'trainer_draft'
  order by g.created_at desc limit 1;
  -- No draft, or the latest one failed: the trainer saw no draft to send.
  if v_run.id is null or v_run.status <> 'ok' or v_run.sent_at is not null then
    return new;
  end if;

  select count(*) into v_edited from (
    -- Draft criteria whose sent score differs, or that had no score.
    select 1
    from public.grading_run_criteria gc
    left join public.rubric_criteria rc
      on rc.task_id = new.task_id and rc.track_criterion_id = gc.track_criterion_id
    left join public.rubric_scores rs
      on rs.submission_id = new.id and rs.criterion_id = rc.id
    where gc.run_id = v_run.id
      and (gc.status <> 'scored' or rs.score is null or rs.score <> round(gc.score, 1))
    union all
    -- Task criteria the trainer scored that the draft never covered.
    select 1
    from public.rubric_scores rs
    join public.rubric_criteria rc on rc.id = rs.criterion_id
    where rs.submission_id = new.id
      and not exists (select 1 from public.grading_run_criteria gc
                      where gc.run_id = v_run.id and gc.track_criterion_id = rc.track_criterion_id)
  ) x;

  update public.grading_runs
  set sent_at = now(),
      sent_state = new.state::text,
      sent_score = new.score,
      edited_criteria = v_edited,
      sent_unchanged = v_edited = 0
        and new.score is not null and v_run.score_10 is not null
        and new.score = round(v_run.score_10, 1)
  where id = v_run.id;
  return new;
end;
$$;

create trigger submissions_mark_draft_sent
  after update of state on public.submissions
  for each row
  when (old.state = 'reviewing' and new.state in ('graded', 'returned'))
  execute function private.mark_draft_sent();

-- GET /admin/grading-runs: the log, plus how many sent drafts went unchanged.
create or replace function public.admin_grading_runs(p_limit int default 50)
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
          'score10', g.score_10, 'coverage', g.coverage, 'taskTitle', t.title, 'studentName', p.full_name,
          'sentAt', g.sent_at, 'sentScore', g.sent_score, 'editedCriteria', g.edited_criteria,
          'sentUnchanged', g.sent_unchanged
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
        'failed', count(*) filter (where status <> 'ok'),
        'draftsSent', count(*) filter (where sent_at is not null),
        'sentUnchanged', count(*) filter (where sent_unchanged))
      from public.grading_runs where created_at > now() - interval '30 days'
    )
  );
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.grading_context(uuid), private.coach_context(uuid),
  private.insert_grading_run(uuid, text, jsonb), private.mark_draft_sent() from authenticated;
