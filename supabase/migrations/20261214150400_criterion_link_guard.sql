-- Grading pipeline 5: a task criterion must be linked to its track criterion.
--
-- Migration 1 links a task criterion (rubric_criteria) to the track criterion
-- (track_rubric_criteria) with the same label. A task criterion whose name
-- matches none was saved with no link, and then dropped out of the AI draft
-- and the weighted score without anyone noticing. From here on it is refused
-- with a message that names it, so the admin fixes the name or adds the
-- criterion to the track first.
--
-- This is a safety net, not the fix: matching by name stays fragile. The
-- planned follow-up is to link by id everywhere (the cohort copy carries the
-- source row's track_criterion_id, the task editor picks the criterion), and
-- then retire the name match. See docs/backend.md, "Rubric grading".
--
-- Tracks with no rubric yet are left alone: there is nothing to link to, and a
-- grading run on such a track already fails loudly ("no active rubric criteria").

create or replace function private.link_task_criterion()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_track uuid;
begin
  select c.track_id into v_track
  from public.tasks t join public.cohorts c on c.id = t.cohort_id
  where t.id = new.task_id;

  if v_track is null or not exists (select 1 from public.track_rubric_criteria trc where trc.track_id = v_track) then
    return new;
  end if;

  if new.track_criterion_id is not null then
    if not exists (
      select 1 from public.track_rubric_criteria trc where trc.id = new.track_criterion_id and trc.track_id = v_track
    ) then
      perform private.fail(422, 'criterion_wrong_track', 'المعيار ده مربوط بمعيار من مسار تاني.');
    end if;
    return new;
  end if;

  select trc.id into new.track_criterion_id
  from public.track_rubric_criteria trc
  where trc.track_id = v_track and trc.label = new.name;

  if new.track_criterion_id is null then
    perform private.fail(422, 'criterion_unlinked',
      'معيار «' || coalesce(new.name, '') || '» مش موجود في معايير المسار. صحّح الاسم أو ضيفه لمعايير المسار الأول.');
  end if;
  return new;
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.grading_context(uuid), private.coach_context(uuid),
  private.insert_grading_run(uuid, text, jsonb) from authenticated;
