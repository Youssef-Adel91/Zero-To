-- Zero To LMS: fixes from the first run-through. Each edits the live function
-- in place and fails if the text it expects isn't there.
--
-- 1. me_dashboard: «current score» averaged ungraded axes as 0, so one 6.0
--    among six axes showed as 1.0. Average the graded axes only.
-- 2. me_tasks takes the task to show, so any released task can be opened.
-- 3. The coach is «المرشد», not «المرشدة».

do $migration$
declare
  v_old text;
  v_new text;
begin
  v_old := pg_get_functiondef('public.me_dashboard()'::regprocedure);
  v_new := replace(v_old, 'coalesce(avg(coalesce(ls.score, 0)), 0)', 'coalesce(avg(ls.score), 0)');
  if v_new = v_old then raise exception 'me_dashboard: expected line not found'; end if;
  execute v_new;

  v_old := pg_get_functiondef('public.me_tasks()'::regprocedure);
  v_new := replace(v_old, 'public.me_tasks()', 'public.me_tasks(p_task uuid DEFAULT NULL::uuid)');
  v_new := replace(v_new, 'v_detail := coalesce(v_current,',
    'v_detail := coalesce((select t.id from public.tasks t where t.id = p_task and t.cohort_id = v_cohort.id and t.week <= v_week), v_current,');
  if position('me_tasks(p_task' in v_new) = 0 or position('t.id = p_task' in v_new) = 0 then
    raise exception 'me_tasks: expected text not found';
  end if;
  drop function public.me_tasks();
  execute v_new;
  revoke execute on function public.me_tasks(uuid) from public, anon;
  grant execute on function public.me_tasks(uuid) to authenticated;

  v_old := pg_get_functiondef('public.me_assistant_ask(uuid,text,text)'::regprocedure);
  v_new := replace(v_old, 'المرشدة', 'المرشد');
  if v_new = v_old then raise exception 'me_assistant_ask: expected text not found'; end if;
  execute v_new;
end
$migration$;

update public.ai_canned_replies
set text = replace(replace(text, 'للمرشدة', 'للمرشد'), 'وهترد', 'وهيرد')
where text like '%مرشدة%';
