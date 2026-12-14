-- Zero To LMS: the student's submissions list returns the coach's note.
--
-- The list only said whether notes existed, so an accepted submission's note
-- was shown nowhere. Edits the live definition in place and fails if the line
-- it expects isn't there.

do $migration$
declare
  v_old text := pg_get_functiondef('public.me_submissions()'::regprocedure);
  v_new text := replace(v_old,
    $$'hasNotes', s.state in ('returned', 'graded')$$,
    $$'hasNotes', s.note is not null, 'note', s.note$$);
begin
  if v_new = v_old then
    raise exception 'me_submissions: expected line not found';
  end if;
  execute v_new;
end
$migration$;
