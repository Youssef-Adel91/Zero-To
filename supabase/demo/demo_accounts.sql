-- Demo accounts for «دفعة تجريبية». Not a migration: run it by hand, once, in the
-- Supabase SQL editor, after three people have signed up on the site.
--
-- 1. Sign up three accounts on the site (any emails you own).
-- 2. Put their emails in the three lines below.
-- 3. Run the whole file. It saves the data (there is no rollback). Running it
--    again is safe: it only fills what is missing. To try it first without
--    saving anything, set v_keep to false: it fills everything, then undoes it.
-- 4. The query at the end lists the three accounts with their roles and what
--    each one will see, so you can check nothing is empty.
--
-- It makes the first account an admin and the second a coach on the demo cohort,
-- enrolls the third as a student, and gives the student fake work to look at:
-- a graded task with rubric scores, a returned one, one waiting for review,
-- ticked steps, one paid and one overdue invoice, and a join link on the next
-- session. Every name, score and amount here is made up.

do $$
declare
  v_admin_email   text := 'admin@example.com';    -- ← change
  v_trainer_email text := 'coach@example.com';    -- ← change
  v_student_email text := 'student@example.com';  -- ← change
  v_keep          boolean := true;                -- false: try it, then undo everything

  v_admin uuid; v_trainer uuid; v_student uuid;
  v_cohort public.cohorts%rowtype;
  v_week int;
  v_task record;
  v_sub uuid;
begin
  select id into v_admin from auth.users where lower(email) = lower(v_admin_email);
  select id into v_trainer from auth.users where lower(email) = lower(v_trainer_email);
  select id into v_student from auth.users where lower(email) = lower(v_student_email);
  if v_admin is null or v_trainer is null or v_student is null then
    raise exception 'Sign up all three accounts first, then put their emails at the top of this file.';
  end if;

  select * into v_cohort from public.cohorts where name = 'دفعة تجريبية' order by created_at limit 1;
  if v_cohort.id is null then
    raise exception 'The demo cohort is missing. Apply the migrations first.';
  end if;
  v_week := greatest(1, least(v_cohort.weeks, (current_date - v_cohort.starts_on) / 7 + 1));

  -- Roles. A new sign-up may have been auto-enrolled; staff accounts are not students.
  update public.profiles set role = 'admin', title = coalesce(title, 'الإدارة') where id = v_admin;
  update public.profiles set role = 'trainer', title = coalesce(title, 'مرشد تجريبي') where id = v_trainer;
  update public.profiles set role = 'student' where id = v_student;
  delete from public.enrollments where student_id in (v_admin, v_trainer);

  insert into public.enrollments (student_id, cohort_id, track_id)
  values (v_student, v_cohort.id, v_cohort.track_id)
  on conflict (student_id) do nothing;
  insert into public.cohort_trainers (cohort_id, trainer_id) values (v_cohort.id, v_trainer)
  on conflict do nothing;
  update public.sessions set trainer_id = v_trainer where cohort_id = v_cohort.id and trainer_id is null;

  -- The next session gets a (fake) join link, so the student sees the Join button.
  update public.sessions set join_url = 'https://meet.example.com/zero-to-demo'
  where id = (select id from public.sessions where cohort_id = v_cohort.id and starts_at > now() - interval '2 hours'
              order by starts_at limit 1)
    and join_url is null;

  -- Work: week 1 graded, week 2 returned (if released), the current week waiting for review.
  for v_task in
    select t.id, t.week from public.tasks t
    where t.cohort_id = v_cohort.id and t.week <= v_week
    order by t.week, t.position
  loop
    continue when exists (select 1 from public.submissions s where s.task_id = v_task.id and s.student_id = v_student);

    if v_task.week = v_week then
      insert into public.submissions (task_id, student_id, version, state, summary, body, saved_at, submitted_at)
      values (v_task.id, v_student, 1, 'reviewing', 'نسخة تجريبية للمراجعة.',
              'ده نص تجريبي: مكتوب عشان المرشد يلاقي حاجة يقيّمها في الديمو.', now() - interval '1 day', now() - interval '1 day');
    elsif v_task.week = 1 then
      insert into public.submissions (task_id, student_id, version, state, summary, body, saved_at, submitted_at,
                                      score, note, graded_by, graded_at)
      values (v_task.id, v_student, 1, 'graded', 'نسخة تجريبية اتقيّمت.', 'نص تجريبي.',
              now() - interval '10 days', now() - interval '10 days', 7.5,
              'شغل كويس. الخطوة الجاية: حدد أرقام أوضح.', v_trainer, now() - interval '9 days')
      returning id into v_sub;
      insert into public.rubric_scores (submission_id, criterion_id, score)
      select v_sub, rc.id, case when rc.position % 2 = 0 then 8 else 7 end
      from public.rubric_criteria rc where rc.task_id = v_task.id
      on conflict do nothing;
    else
      insert into public.submissions (task_id, student_id, version, state, summary, body, saved_at, submitted_at,
                                      note, graded_by, graded_at)
      values (v_task.id, v_student, 1, 'returned', 'نسخة تجريبية رجعت للتعديل.', 'نص تجريبي.',
              now() - interval '4 days', now() - interval '4 days',
              'محتاجة جملة أوضح عن العميل. عدّل وابعت تاني.', v_trainer, now() - interval '3 days');
    end if;
  end loop;

  -- Ticks on the current task's steps: the first step done, a counted step halfway.
  insert into public.step_progress (student_id, step_id, done_count, completed_at)
  select v_student, st.id,
         case when st.progress_total is null then 1 else greatest(1, st.progress_total / 2) end,
         case when st.progress_total is null then now() end
  from public.task_steps st join public.tasks t on t.id = st.task_id
  where t.cohort_id = v_cohort.id and t.week = v_week and st.position = (
    select min(s2.position) from public.task_steps s2 where s2.task_id = st.task_id)
  on conflict do nothing;

  -- Invoices: one paid, one overdue. Fake numbers and amounts.
  insert into public.invoices (invoice_no, student_id, cohort_id, period, amount, currency, issued_at, due_at, paid_at)
  values
    ('DEMO-0001', v_student, v_cohort.id, 'الشهر الأول', 1500, v_cohort.currency,
     now() - interval '20 days', now() - interval '13 days', now() - interval '14 days'),
    ('DEMO-0002', v_student, v_cohort.id, 'الشهر التاني', 1500, v_cohort.currency,
     now() - interval '10 days', now() - interval '3 days', null)
  on conflict (invoice_no) do nothing;

  if not v_keep then
    raise exception 'Trial run finished and undone (v_keep is false). Set v_keep to true to save the demo data.';
  end if;
end;
$$;

-- What each demo account will see. Every count should be above zero.
select u.email, p.role,
  case p.role
    when 'student' then (select count(*) from public.submissions s where s.student_id = p.id)
    when 'trainer' then (select count(*) from public.cohort_trainers ct where ct.trainer_id = p.id)
    when 'admin'   then (select count(*) from public.invoices)
  end as items,
  case p.role
    when 'student' then 'submissions'
    when 'trainer' then 'cohorts coached'
    when 'admin'   then 'invoices'
  end as counted
from auth.users u join public.profiles p on p.id = u.id
where p.role in ('admin', 'trainer') or exists (select 1 from public.invoices i where i.student_id = p.id)
order by p.role;
