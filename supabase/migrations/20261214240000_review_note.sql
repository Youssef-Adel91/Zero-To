-- Zero To LMS: the dashboard's last-review card gets the coach's note.
--
-- It showed the first line of the student's own summary as a quote from the
-- review. quote and points stay in the answer for the code still deployed.

do $migration$
declare
  v_old text := pg_get_functiondef('public.me_dashboard()'::regprocedure);
  v_new text := replace(v_old,
    $$'points', coalesce(array_length(r.points, 1), 0),$$,
    $$'points', coalesce(array_length(r.points, 1), 0), 'note', sub.note,$$);
begin
  if v_new = v_old then
    raise exception 'me_dashboard: expected line not found';
  end if;
  execute v_new;
end
$migration$;
