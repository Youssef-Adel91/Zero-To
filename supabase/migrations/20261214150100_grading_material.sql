-- Grading pipeline 2/4: what a grader may read besides the submission.
--
-- track_material: short passages that teach the track (one idea each), so
-- retrieval can hand the grader only the few that bear on a task.
-- track_reference_answers: what a good answer to a task looks like, keyed by
-- the task's week and position in the track, so every cohort copied from the
-- same track shares it.
-- grading_context(): everything one grading run needs, in one read.

create table public.track_material (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks (id) on delete cascade,
  week int check (week > 0),
  position int not null default 0,
  title text not null check (char_length(btrim(title)) between 2 and 120),
  body text not null check (char_length(btrim(body)) between 10 and 4000),
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index on public.track_material (track_id, week);

create table public.track_reference_answers (
  track_id uuid not null references public.tracks (id) on delete cascade,
  week int not null check (week > 0),
  task_position int not null default 1,
  body text not null check (char_length(btrim(body)) between 10 and 6000),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  primary key (track_id, week, task_position)
);

alter table public.track_material enable row level security;
alter table public.track_reference_answers enable row level security;
-- Reference answers would hand students the answer; only the server-side
-- functions below and admins read them.
grant select on public.track_material to authenticated;
grant select on public.track_reference_answers to authenticated;

create policy "track_material: admin, trainers of the track" on public.track_material
  for select to authenticated using (
    (select private.is_admin())
    or exists (
      select 1 from public.cohorts c join public.cohort_trainers ct on ct.cohort_id = c.id
      where c.track_id = track_material.track_id and ct.trainer_id = (select auth.uid())
    )
  );
create policy "track_reference_answers: admin, trainers of the track" on public.track_reference_answers
  for select to authenticated using (
    (select private.is_admin())
    or exists (
      select 1 from public.cohorts c join public.cohort_trainers ct on ct.cohort_id = c.id
      where c.track_id = track_reference_answers.track_id and ct.trainer_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------- demo seed

with demo as (select id from public.tracks where name = 'مسار المنتج (تجريبي)')
insert into public.track_material (track_id, week, position, title, body)
select demo.id, m.week, m.position, m.title, m.body
from demo, (values
  (1, 1, 'مادة تجريبية: وصف الشركة',
   'وصف الشركة الكويس بيقول في أول سطرين مين العميل، وإيه المشكلة اللي بيحلها المنتج، والمنتج بيعمل إيه. القارئ لازم يفهمه من غير ما يعرف الشركة. رقم واحد حقيقي (عدد عملاء، إيراد، مدة) أقوى من فقرة وصف.'),
  (2, 1, 'مادة تجريبية: شريحة العميل',
   'الشريحة الواحدة بتتوصف بصفات تقدر تلاقي بيها ناس حقيقيين: نوع الشغل، الحجم، المكان، وإزاي بيشتروا النهارده. «الشركات الصغيرة» مش شريحة؛ «عيادات أسنان في القاهرة فيها من 2 لـ 5 دكاترة» شريحة.'),
  (3, 1, 'مادة تجريبية: جملة المشكلة',
   'جملة المشكلة فيها مين بيعاني، وبيخسر إيه، وكام: وقت أو فلوس أو عملاء. الرقم لازم يكون له مصدر: مقابلة، فاتورة، أو تجربة اتعملت.'),
  (4, 1, 'مادة تجريبية: مقابلات العملاء',
   'ملخص المقابلات بيذكر كام مقابلة اتعملت، ومع مين، وإيه أكتر جملة اتكررت بكلام العميل نفسه، وإيه اللي اتغير في فهمك بعدها.'),
  (6, 1, 'مادة تجريبية: عرض القيمة',
   'عرض القيمة في سطرين: للعميل ده، اللي عنده المشكلة دي، منتجنا بيعمل كذا، بالنتيجة دي، على عكس البديل اللي بيستخدمه النهارده.'),
  (7, 1, 'مادة تجريبية: التسعير',
   'أول خطة سعر بتتبني على قيمة متقاسة عند العميل، مش على التكلفة بس. اذكر السعر، والوحدة اللي بتتحاسب عليها، وليه الرقم ده.'),
  (10, 1, 'مادة تجريبية: قمع البيع',
   'قمع البيع بالأرقام: كام واحد شاف، كام اتكلم، كام جرّب، كام دفع، في فترة محددة. نسبة التحويل بين كل مرحلة والتانية بتوريك فين أكبر خسارة.'),
  (null, 1, 'مادة تجريبية: الخطوة الجاية',
   'أي تسليم بيخلص بخطوة واحدة جاية: هتعمل إيه، إمتى، وإزاي هتعرف إنها حصلت. «هنكمّل الشغل» مش خطوة.')
) as m(week, position, title, body);

with demo as (select id from public.tracks where name = 'مسار المنتج (تجريبي)')
insert into public.track_reference_answers (track_id, week, task_position, body)
select demo.id, r.week, 1, r.body
from demo, (values
  (1, 'إجابة مرجعية تجريبية: «بنساعد عيادات الأسنان الصغيرة في القاهرة تقلل المواعيد اللي بتضيع. 30% من المواعيد عند العيادات اللي قابلناها بتتلغى من غير إشعار. منتجنا بيبعت تذكير واتساب ويملأ المكان الفاضي من قايمة انتظار. عندنا 4 عيادات بتجرّب من أكتوبر.» الخطوة الجاية: نوصل لـ 10 عيادات قبل آخر يناير.'),
  (2, 'إجابة مرجعية تجريبية: شريحة واحدة: عيادات أسنان في القاهرة فيها من 2 لـ 5 دكاترة وسكرتيرة واحدة بتمسك المواعيد على ورق أو إكسل. ليه دي: 6 من 8 عيادات قابلناها كده. الخطوة الجاية: قايمة بـ 40 عيادة بالشكل ده.'),
  (3, 'إجابة مرجعية تجريبية: «العيادة اللي فيها 3 دكاترة بتخسر حوالي 12 ميعاد في الأسبوع بسبب الإلغاء، يعني حوالي 6000 جنيه، حسب سجلات 3 عيادات لشهر نوفمبر.»'),
  (4, 'إجابة مرجعية تجريبية: 5 مقابلات مع مديري عيادات بين 2 و 9 ديسمبر. الجملة اللي اتكررت 4 مرات: «المشكلة مش في الحجز، في اللي ما بيجيش». اللي اتغير: هنبدأ بالتذكير مش بالحجز أونلاين.'),
  (5, 'إجابة مرجعية تجريبية: خريطة الحل بتربط كل ألم سمعناه في المقابلات بجزء من المنتج، وبتقول إيه اللي مش هنعمله دلوقتي وليه، وأول جزء هيتبني.'),
  (6, 'إجابة مرجعية تجريبية: «لعيادات الأسنان الصغيرة اللي بتخسر مواعيد كل أسبوع، بنقلل الإلغاء بتذكير واتساب وقايمة انتظار، فبتمتلي الكراسي من غير ما السكرتيرة تتصل بحد.»'),
  (7, 'إجابة مرجعية تجريبية: 900 جنيه في الشهر للعيادة لحد 3 دكاترة. السبب: لو رجّعنا ميعادين بس في الشهر يبقى غطّينا التمن. الخطوة الجاية: نعرض السعر على 3 عيادات الأسبوع الجاي.'),
  (8, 'إجابة مرجعية تجريبية: عرضنا 900 جنيه على 3 عيادات: 2 وافقوا على تجربة شهر مدفوع، وواحدة قالت غالي وطلبت 600. اللي اتعلمناه: السعر مقبول لما بنوريهم رقم المواعيد الضايعة عندهم.'),
  (9, 'إجابة مرجعية تجريبية: سكريبت قصير: مين إحنا في جملة، سؤالين عن المواعيد الضايعة عندهم، رقم من عيادة شبههم، وطلب واحد واضح في الآخر (تجربة أسبوعين).'),
  (10, 'إجابة مرجعية تجريبية: في نوفمبر: 60 عيادة اتبعتلها، 18 ردّت، 7 عملوا مكالمة، 4 جرّبوا، 2 دفعوا. أكبر خسارة بين الرسالة والرد (30%).'),
  (11, 'إجابة مرجعية تجريبية: صرفنا 3000 جنيه إعلانات و 10 ساعات مكالمات في نوفمبر وجبنا عميلين، يعني حوالي 1500 جنيه للعميل من غير وقتنا. العميل بيدفع 900 في الشهر، فبيرجّع التكلفة في شهرين.'),
  (12, 'إجابة مرجعية تجريبية: 3 أهداف للتلات شهور الجاية بأرقام: 15 عيادة دافعة، إلغاء أقل من 15% عند العملاء، وتكلفة عميل أقل من 1000 جنيه. لكل هدف صاحب وأول خطوة في يناير.')
) as r(week, body);

-- ---------------------------------------------------------------- context

-- Everything one grading run reads, for one submission version. Callers
-- check access first; this only assembles. Material is the whole active set
-- for the track: the server ranks it and sends the grader only the top few.
create function private.grading_context(p_sub uuid)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'submission', jsonb_build_object(
      'id', s.id, 'version', s.version, 'state', s.state,
      'summary', s.summary, 'body', coalesce(s.body, ''),
      'fileName', (select u.name from public.uploads u where u.id = s.file_id)
    ),
    'task', jsonb_build_object('id', t.id, 'title', t.title, 'brief', t.brief, 'week', t.week, 'position', t.position),
    'track', jsonb_build_object('id', tr.id, 'name', tr.name),
    'criteria', coalesce((
      select jsonb_agg(private.rubric_criterion_json(trc) || jsonb_build_object(
        'taskCriterionId', (select rc.id from public.rubric_criteria rc where rc.task_id = t.id and rc.track_criterion_id = trc.id limit 1)
      ) order by trc.position, trc.label)
      from public.track_rubric_criteria trc where trc.track_id = tr.id and trc.active
    ), '[]'::jsonb),
    'material', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'week', m.week, 'title', m.title, 'body', m.body) order by m.week nulls last, m.position)
      from public.track_material m where m.track_id = tr.id and m.active
    ), '[]'::jsonb),
    'reference', (
      select jsonb_build_object('id', tr.id::text || ':' || ra.week || ':' || ra.task_position, 'body', ra.body)
      from public.track_reference_answers ra
      where ra.track_id = tr.id and ra.week = t.week and ra.task_position = t.position
    )
  )
  from public.submissions s
  join public.tasks t on t.id = s.task_id
  join public.cohorts c on c.id = t.cohort_id
  join public.tracks tr on tr.id = c.track_id
  where s.id = p_sub
$$;

-- GET /trainer/submissions/{id}/grading-context
create function public.trainer_grading_context(p_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_ctx jsonb;
begin
  perform private.require_role('trainer');
  perform private.require_trained_submission(p_id);
  v_ctx := private.grading_context(p_id);
  if v_ctx is null then
    perform private.fail(409, 'no_track', 'الدفعة دي مش مربوطة بمسار، فمفيش معايير نصحح بيها.');
  end if;
  return v_ctx;
end;
$$;

-- ---------------------------------------------------------------- admin

-- GET /admin/material?track=
create function public.admin_material(p_track uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_role('admin');
  return jsonb_build_object(
    'material', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'week', m.week, 'title', m.title, 'body', m.body, 'active', m.active)
        order by m.week nulls last, m.position)
      from public.track_material m where m.track_id = p_track
    ), '[]'::jsonb),
    'references', coalesce((
      select jsonb_agg(jsonb_build_object('week', x.week, 'taskPosition', x.position, 'taskTitle', x.title, 'body', ra.body)
        order by x.week, x.position)
      from (
        select distinct on (t.week, t.position) t.week, t.position, t.title
        from public.tasks t join public.cohorts c on c.id = t.cohort_id
        where c.track_id = p_track
        order by t.week, t.position, c.starts_on desc
      ) x
      left join public.track_reference_answers ra
        on ra.track_id = p_track and ra.week = x.week and ra.task_position = x.position
    ), '[]'::jsonb)
  );
end;
$$;

-- PUT /admin/material/{id} (p_id null adds a passage)
create function public.admin_save_material(p_track uuid, p_id uuid, p_week int, p_title text, p_body text, p_active boolean)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('admin');
  v_title text := btrim(coalesce(p_title, ''));
  v_body text := btrim(coalesce(p_body, ''));
  v_id uuid;
begin
  if char_length(v_title) not between 2 and 120 then
    perform private.fail(422, 'invalid_title', 'العنوان لازم يكون من حرفين لـ 120 حرف.');
  end if;
  if char_length(v_body) not between 10 and 4000 then
    perform private.fail(422, 'invalid_body', 'النص لازم يكون من 10 لـ 4000 حرف.');
  end if;
  if p_week is not null and p_week < 1 then
    perform private.fail(422, 'invalid_week', 'رقم الأسبوع لازم يكون 1 أو أكتر.');
  end if;
  if p_id is null then
    if not exists (select 1 from public.tracks where id = p_track) then
      perform private.fail(404, 'track_not_found', 'المسار ده مش موجود.');
    end if;
    insert into public.track_material (track_id, week, position, title, body, active, updated_by)
    values (p_track, p_week, coalesce((select max(position) + 1 from public.track_material where track_id = p_track), 1),
      v_title, v_body, coalesce(p_active, true), v_me)
    returning id into v_id;
  else
    update public.track_material
    set week = p_week, title = v_title, body = v_body, active = coalesce(p_active, active), updated_at = now(), updated_by = v_me
    where id = p_id
    returning id into v_id;
    if v_id is null then
      perform private.fail(404, 'material_not_found', 'الجزء ده مش موجود.');
    end if;
  end if;
  return jsonb_build_object('id', v_id);
end;
$$;

-- PUT /admin/references/{track}/{week}/{position}; an empty body removes it.
create function public.admin_save_reference(p_track uuid, p_week int, p_task_position int, p_body text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('admin');
  v_body text := btrim(coalesce(p_body, ''));
begin
  if not exists (
    select 1 from public.tasks t join public.cohorts c on c.id = t.cohort_id
    where c.track_id = p_track and t.week = p_week and t.position = p_task_position
  ) then
    perform private.fail(404, 'task_not_found', 'مفيش مهمة في المسار ده بالأسبوع والترتيب دول.');
  end if;
  if v_body = '' then
    delete from public.track_reference_answers where track_id = p_track and week = p_week and task_position = p_task_position;
    return jsonb_build_object('removed', true);
  end if;
  if char_length(v_body) not between 10 and 6000 then
    perform private.fail(422, 'invalid_body', 'الإجابة المرجعية لازم تكون من 10 لـ 6000 حرف.');
  end if;
  insert into public.track_reference_answers (track_id, week, task_position, body, updated_by)
  values (p_track, p_week, p_task_position, v_body, v_me)
  on conflict (track_id, week, task_position) do update
    set body = excluded.body, updated_at = now(), updated_by = v_me;
  return jsonb_build_object('removed', false);
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;
-- The context carries reference answers: callers go through the checked
-- public functions only.
revoke execute on function private.grading_context(uuid) from authenticated;

revoke execute on function public.trainer_grading_context(uuid), public.admin_material(uuid),
  public.admin_save_material(uuid, uuid, int, text, text, boolean),
  public.admin_save_reference(uuid, int, int, text) from public, anon;
grant execute on function public.trainer_grading_context(uuid), public.admin_material(uuid),
  public.admin_save_material(uuid, uuid, int, text, text, boolean),
  public.admin_save_reference(uuid, int, int, text) to authenticated;
