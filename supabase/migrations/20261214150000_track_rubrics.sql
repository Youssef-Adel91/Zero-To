-- Grading pipeline 1/4: the rubric of each track, kept as data an admin edits.
--
-- track_rubric_criteria holds what a grader needs for one criterion: its
-- label, weight, the evidence a submission must show, and its pass rules.
-- Nothing about a track's subject lives in code or in a prompt; it lives here.
-- A task's own criteria (rubric_criteria, what the trainer types scores into)
-- point at the track criterion they follow, so the AI draft and the trainer's
-- form line up row by row.

create table public.track_rubric_criteria (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks (id) on delete cascade,
  key text not null check (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  position int not null default 0,
  label text not null check (char_length(btrim(label)) between 2 and 80),
  weight numeric(6,2) not null check (weight > 0 and weight <= 100),
  max_score int not null default 10 check (max_score between 1 and 10),
  required_evidence text not null default '' check (char_length(required_evidence) <= 1000),
  -- {"pass_at": number, "rules": [text, ...]}: pass_at is checked in code
  -- against the criterion's score; rules are read by the grader as written.
  pass_rules jsonb not null default '{"pass_at": 6, "rules": []}'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  unique (track_id, key)
);
create index on public.track_rubric_criteria (track_id, position);

create function private.valid_pass_rules(p_rules jsonb, p_max int)
returns boolean
language sql immutable
set search_path = ''
as $$
  select jsonb_typeof(p_rules) = 'object'
    and jsonb_typeof(p_rules -> 'pass_at') = 'number'
    and (p_rules ->> 'pass_at')::numeric between 0 and p_max
    and jsonb_typeof(coalesce(p_rules -> 'rules', '[]'::jsonb)) = 'array'
    and jsonb_array_length(coalesce(p_rules -> 'rules', '[]'::jsonb)) <= 8
    and not exists (
      select 1 from jsonb_array_elements(coalesce(p_rules -> 'rules', '[]'::jsonb)) r
      where jsonb_typeof(r) <> 'string' or char_length(r #>> '{}') not between 1 and 300
    )
$$;

alter table public.track_rubric_criteria
  add constraint track_rubric_criteria_pass_rules_valid check (private.valid_pass_rules(pass_rules, max_score));

alter table public.rubric_criteria
  add column track_criterion_id uuid references public.track_rubric_criteria (id) on delete set null;
create index on public.rubric_criteria (track_criterion_id);

-- A task criterion added without a link (a copied cohort, a new task) is
-- linked to the track criterion with the same label, when there is one.
create function private.link_task_criterion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.track_criterion_id is null then
    select trc.id into new.track_criterion_id
    from public.tasks t
    join public.cohorts c on c.id = t.cohort_id
    join public.track_rubric_criteria trc on trc.track_id = c.track_id and trc.label = new.name
    where t.id = new.task_id;
  end if;
  return new;
end;
$$;

create trigger rubric_criteria_link_track
  before insert on public.rubric_criteria
  for each row execute function private.link_task_criterion();

-- ---------------------------------------------------------------- seed

-- Every track starts with the criteria its tasks already use, equal weights,
-- and the task hint as the evidence to look for. Admins edit from there.
insert into public.track_rubric_criteria (track_id, key, position, label, weight, max_score, required_evidence)
select x.track_id, 'criterion_' || x.n, x.n, x.name, 25, x.max_score, x.hint
from (
  select c.track_id, rc.name, max(rc.max_score) as max_score, min(rc.hint) as hint,
    row_number() over (partition by c.track_id order by min(rc.position), rc.name)::int as n
  from public.rubric_criteria rc
  join public.tasks t on t.id = rc.task_id
  join public.cohorts c on c.id = t.cohort_id
  where c.track_id is not null
  group by c.track_id, rc.name
) x
on conflict (track_id, key) do nothing;

-- The demo track gets a full rubric, written as data like any admin would.
with demo as (select id from public.tracks where name = 'مسار المنتج (تجريبي)'),
spec(label, key, weight, evidence, pass_at, rules) as (values
  ('الوضوح', 'clarity', 25::numeric,
   'جمل كاملة يفهمها حد من بره الشركة من أول قراية: مين العميل، وإيه المشكلة، وإيه اللي اتعمل.',
   6::numeric, '["لو النص كله عناوين أو نقاط من غير جمل كاملة، المعيار ما يعدّيش.", "مصطلح داخلي من غير شرح يقلل الدرجة."]'::jsonb),
  ('الأرقام', 'numbers', 30,
   'رقم حقيقي واحد على الأقل له مصدر أو تاريخ: عدد عملاء، سعر، نسبة، مدة، أو تكلفة.',
   6, '["كلمة زي «كتير» أو «معظم» مكان الرقم ما تتحسبش دليل.", "رقم من غير ما يكون واضح بيعدّ إيه يتحسب نص دليل."]'::jsonb),
  ('التحديد', 'specificity', 25,
   'شريحة عميل واحدة موصوفة بصفات تتعرف بيها (نوعه، حجمه، مكانه)، مش «كل الناس» أو «الشركات».',
   6, '["لو النص بيكلم أكتر من شريحة من غير ما يختار واحدة، المعيار ما يعدّيش."]'::jsonb),
  ('الخطوة الجاية', 'next_step', 20,
   'خطوة واحدة جاية لها صاحب أو ميعاد أو رقم يتقاس بيه إنها حصلت.',
   5, '["جملة زي «هنكمّل الشغل» من غير خطوة محددة ما تتحسبش."]'::jsonb)
)
update public.track_rubric_criteria trc
set key = s.key, weight = s.weight, required_evidence = s.evidence,
    pass_rules = jsonb_build_object('pass_at', s.pass_at, 'rules', s.rules),
    updated_at = now()
from spec s, demo
where trc.track_id = demo.id and trc.label = s.label;

update public.rubric_criteria rc
set track_criterion_id = trc.id
from public.tasks t
join public.cohorts c on c.id = t.cohort_id
join public.track_rubric_criteria trc on trc.track_id = c.track_id
where rc.task_id = t.id and trc.label = rc.name and rc.track_criterion_id is null;

-- ---------------------------------------------------------------- access

alter table public.track_rubric_criteria enable row level security;
grant select on public.track_rubric_criteria to authenticated;

create policy "track_rubric_criteria: admin, trainers of the track" on public.track_rubric_criteria
  for select to authenticated using (
    (select private.is_admin())
    or exists (
      select 1 from public.cohorts c
      join public.cohort_trainers ct on ct.cohort_id = c.id
      where c.track_id = track_rubric_criteria.track_id and ct.trainer_id = (select auth.uid())
    )
  );

create function private.rubric_criterion_json(p_row public.track_rubric_criteria)
returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_row.id, 'key', p_row.key, 'position', p_row.position, 'label', p_row.label,
    'weight', p_row.weight, 'maxScore', p_row.max_score, 'requiredEvidence', p_row.required_evidence,
    'passAt', (p_row.pass_rules ->> 'pass_at')::numeric,
    'rules', coalesce(p_row.pass_rules -> 'rules', '[]'::jsonb),
    'active', p_row.active, 'updatedAt', p_row.updated_at
  )
$$;

-- GET /admin/rubrics
create function public.admin_rubrics()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_role('admin');
  return jsonb_build_object('tracks', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', tr.id,
      'name', tr.name,
      'weightTotal', coalesce((select sum(x.weight) from public.track_rubric_criteria x where x.track_id = tr.id and x.active), 0),
      'criteria', coalesce((
        select jsonb_agg(private.rubric_criterion_json(x) order by x.position, x.label)
        from public.track_rubric_criteria x where x.track_id = tr.id
      ), '[]'::jsonb)
    ) order by tr.name)
    from public.tracks tr
  ), '[]'::jsonb));
end;
$$;

-- PUT /admin/rubrics/{id} (p_id null adds a criterion to p_track).
-- A label or max change is carried to the task criteria that follow this
-- one; a new criterion is added to every task of the track. Criteria are
-- switched off, never deleted, so past grading runs keep their meaning.
create function public.admin_save_rubric_criterion(
  p_track uuid, p_id uuid, p_key text, p_label text, p_weight numeric, p_max_score int,
  p_required_evidence text, p_pass_at numeric, p_rules jsonb, p_active boolean
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_role('admin');
  v_row public.track_rubric_criteria%rowtype;
  v_label text := btrim(coalesce(p_label, ''));
  v_key text := lower(btrim(coalesce(p_key, '')));
  v_evidence text := btrim(coalesce(p_required_evidence, ''));
  v_rules jsonb := coalesce(p_rules, '[]'::jsonb);
  v_pass jsonb;
begin
  if p_id is not null then
    select * into v_row from public.track_rubric_criteria where id = p_id for update;
    if v_row.id is null then
      perform private.fail(404, 'criterion_not_found', 'المعيار ده مش موجود.');
    end if;
    v_key := v_row.key;
  elsif not exists (select 1 from public.tracks where id = p_track) then
    perform private.fail(404, 'track_not_found', 'المسار ده مش موجود.');
  end if;

  if v_key !~ '^[a-z][a-z0-9_]{1,39}$' then
    perform private.fail(422, 'invalid_key', 'المفتاح لازم يكون حروف إنجليزي صغيرة وأرقام و _ ويبدأ بحرف.');
  end if;
  if char_length(v_label) not between 2 and 80 then
    perform private.fail(422, 'invalid_label', 'اسم المعيار لازم يكون من حرفين لـ 80 حرف.');
  end if;
  if p_weight is null or p_weight <= 0 or p_weight > 100 then
    perform private.fail(422, 'invalid_weight', 'الوزن لازم يكون أكبر من 0 ولحد 100.');
  end if;
  if p_max_score is null or p_max_score not between 1 and 10 then
    perform private.fail(422, 'invalid_max', 'أعلى درجة لازم تكون من 1 لـ 10.');
  end if;
  if char_length(v_evidence) > 1000 then
    perform private.fail(422, 'invalid_evidence', 'وصف الدليل المطلوب طويل أوي (أقصى حد 1000 حرف).');
  end if;
  if jsonb_typeof(v_rules) <> 'array' then
    perform private.fail(422, 'invalid_rules', 'قواعد النجاح لازم تكون قايمة.');
  end if;
  select coalesce(jsonb_agg(to_jsonb(btrim(r #>> '{}'))), '[]'::jsonb) into v_rules
  from jsonb_array_elements(v_rules) r where jsonb_typeof(r) = 'string' and btrim(r #>> '{}') <> '';
  v_pass := jsonb_build_object('pass_at', p_pass_at, 'rules', v_rules);
  if p_pass_at is null or not private.valid_pass_rules(v_pass, p_max_score) then
    perform private.fail(422, 'invalid_rules', 'حد النجاح لازم يكون بين 0 وأعلى درجة، ولحد 8 قواعد كل واحدة أقل من 300 حرف.');
  end if;

  if p_id is null then
    if exists (select 1 from public.track_rubric_criteria where track_id = p_track and (key = v_key or label = v_label)) then
      perform private.fail(409, 'criterion_taken', 'فيه معيار في المسار ده بنفس المفتاح أو الاسم.');
    end if;
    insert into public.track_rubric_criteria (track_id, key, position, label, weight, max_score, required_evidence,
      pass_rules, active, updated_by)
    values (p_track, v_key,
      coalesce((select max(position) + 1 from public.track_rubric_criteria where track_id = p_track), 1),
      v_label, p_weight, p_max_score, v_evidence, v_pass, coalesce(p_active, true), v_me)
    returning * into v_row;

    insert into public.rubric_criteria (task_id, position, name, hint, max_score, track_criterion_id)
    select t.id, coalesce((select max(rc.position) + 1 from public.rubric_criteria rc where rc.task_id = t.id), 1),
      v_label, '', p_max_score, v_row.id
    from public.tasks t join public.cohorts c on c.id = t.cohort_id
    where c.track_id = p_track
      and exists (select 1 from public.rubric_criteria rc where rc.task_id = t.id)
      and not exists (select 1 from public.rubric_criteria rc where rc.task_id = t.id and rc.name = v_label);
  else
    if v_label <> v_row.label and exists (
      select 1 from public.track_rubric_criteria where track_id = v_row.track_id and label = v_label and id <> v_row.id
    ) then
      perform private.fail(409, 'criterion_taken', 'فيه معيار في المسار ده بنفس الاسم.');
    end if;
    update public.track_rubric_criteria
    set label = v_label, weight = p_weight, max_score = p_max_score, required_evidence = v_evidence,
        pass_rules = v_pass, active = coalesce(p_active, active), updated_at = now(), updated_by = v_me
    where id = v_row.id
    returning * into v_row;

    update public.rubric_criteria set name = v_label, max_score = p_max_score
    where track_criterion_id = v_row.id and (name <> v_label or max_score <> p_max_score);
  end if;

  return private.rubric_criterion_json(v_row);
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;

revoke execute on function public.admin_rubrics(),
  public.admin_save_rubric_criterion(uuid, uuid, text, text, numeric, int, text, numeric, jsonb, boolean) from public, anon;
grant execute on function public.admin_rubrics(),
  public.admin_save_rubric_criterion(uuid, uuid, text, text, numeric, int, text, numeric, jsonb, boolean) to authenticated;
