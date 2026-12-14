-- Exports submissions a trainer graded by hand, for scripts/grading-eval.mjs.
-- Not a migration. Run it in the Supabase SQL editor (it reads private.grading_context,
-- so it needs the editor's owner role), copy the single JSON value it returns into
-- evals/grading/human-graded.json, and run `npm run eval:grading`.
--
-- Left out on purpose:
--   * the demo cohort and any cohort whose name has "تجريبي": its grades were written
--     by supabase/demo/demo_accounts.sql, not by a person;
--   * submissions with no body text: this export carries only the text, not attached files,
--     so the eval would grade them without what the student sent;
--   * task criteria not linked to a track criterion (the harness compares by criterion key).
-- The export holds student work. Keep the JSON file out of git unless every student agreed.
with graded as (
  select s.id, s.graded_at, s.graded_by
  from public.submissions s
  join public.tasks t on t.id = s.task_id
  join public.cohorts c on c.id = t.cohort_id
  where s.state = 'graded'
    and s.graded_by is not null
    and c.name not like '%تجريبي%'
    and char_length(btrim(coalesce(s.body, ''))) > 0
),
cases as (
  select g.id,
         jsonb_build_object(
           'id', g.id,
           'source', 'trainer',
           'gradedBy', (select p.full_name from public.profiles p where p.id = g.graded_by),
           'gradedAt', g.graded_at,
           'context', private.grading_context(g.id) #- '{submission,state}',
           'human', (
             select jsonb_object_agg(trc.key, rs.score)
             from public.rubric_scores rs
             join public.rubric_criteria rc on rc.id = rs.criterion_id
             join public.track_rubric_criteria trc on trc.id = rc.track_criterion_id
             where rs.submission_id = g.id
           )
         ) as row
  from graded g
)
select jsonb_build_object(
  'exportedAt', now(),
  'note', 'Trainer-graded submissions, demo cohorts excluded.',
  'cases', coalesce(jsonb_agg(row order by id) filter (where row->'human' is not null), '[]'::jsonb)
) as human_graded
from cases;
