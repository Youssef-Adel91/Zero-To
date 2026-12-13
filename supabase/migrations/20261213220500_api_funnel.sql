-- Zero To LMS: the public assessment funnel (/assess/*), no sign-in.
-- The Next server keeps a random visitor token in an httpOnly cookie and
-- passes it as p_visitor; only its sha256 is stored. Every function is
-- security definer and touches the caller's own session only.
-- The reading and the questions are rule-based for now; no AI model runs.

create function private.assess_session(p_visitor text)
returns public.assess_sessions
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_session public.assess_sessions%rowtype;
begin
  select s.* into v_session from public.assess_sessions s
  where s.visitor_hash = private.visitor_hash(p_visitor)
  order by s.created_at desc limit 1;
  if v_session.id is null then
    perform private.fail(404, 'no_session', 'ابدأ التقييم من الأول.');
  end if;
  return v_session;
end;
$$;

-- The current question of a session: the first one not answered yet, or the
-- last one once all are answered.
create function private.assess_question_view(p_session uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_session public.assess_sessions%rowtype;
  v_count int;
  v_answered int;
  v_question public.assess_question_bank%rowtype;
  v_story_line text;
  v_file text;
begin
  select s.* into v_session from public.assess_sessions s where s.id = p_session;
  select count(*) into v_count from public.assess_question_bank;
  select count(*) into v_answered from public.assess_answers a where a.session_id = p_session;

  select q.* into v_question from public.assess_question_bank q
  where not exists (select 1 from public.assess_answers a where a.session_id = p_session and a.question_id = q.id)
  order by q.position limit 1;
  if v_question.id is null then
    select q.* into v_question from public.assess_question_bank q order by q.position desc limit 1;
  end if;

  select left(trim(l), 70) into v_story_line
  from unnest(string_to_array(v_session.story, E'\n')) l where trim(l) <> '' limit 1;
  select f.name into v_file from public.assess_session_files f where f.session_id = p_session order by f.position limit 1;

  return jsonb_build_object(
    'id', v_question.id,
    'index', least(v_answered + 1, v_count),
    'count', v_count,
    'axis', v_question.axis,
    'text', v_question.text,
    'why', replace(replace(v_question.why, '{story}', '«' || coalesce(v_story_line, '') || '»'),
                   '{file}', coalesce('«' || v_file || '»', 'كلامك')),
    'remaining', greatest(v_count - v_answered - 1, 0)
  );
end;
$$;

-- POST /assess/sessions
create function public.assess_start(p_visitor text, p_story text, p_files jsonb default '[]'::jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_hash text := private.visitor_hash(p_visitor);
  v_lines int;
  v_session uuid;
  v_file jsonb;
  v_upload public.uploads%rowtype;
  v_position int := 0;
begin
  select count(*) into v_lines from unnest(string_to_array(coalesce(p_story, ''), E'\n')) l where trim(l) <> '';
  if v_lines < 3 then
    perform private.fail(422, 'story_too_short', 'اكتب ٣ سطور على الأقل عشان نقدر نبني عليها أسئلة.');
  end if;
  if jsonb_array_length(coalesce(p_files, '[]'::jsonb)) > 6 then
    perform private.fail(422, 'too_many_files', 'أقصى عدد ملفات ٦.');
  end if;
  if (select count(*) from public.assess_sessions s where s.visitor_hash = v_hash and s.created_at > now() - interval '1 day') >= 20 then
    perform private.fail(429, 'too_many_sessions', 'جرّبت كتير النهارده. ارجع بكرة.');
  end if;

  insert into public.assess_sessions (visitor_hash, story) values (v_hash, trim(p_story)) returning id into v_session;

  for v_file in select * from jsonb_array_elements(coalesce(p_files, '[]'::jsonb)) loop
    v_position := v_position + 1;
    if v_file ? 'id' then
      select u.* into v_upload from public.uploads u
      where u.id::text = v_file ->> 'id' and u.visitor_hash = v_hash and u.status = 'stored';
      if v_upload.id is null then
        perform private.fail(422, 'unknown_upload', 'الملف ده مش موجود.');
      end if;
      insert into public.assess_session_files (session_id, upload_id, position, name, size_kb, mime_type)
      values (v_session, v_upload.id, v_position, v_upload.name, v_upload.size_kb, v_upload.mime_type);
    else
      if coalesce(v_file ->> 'name', '') = '' or coalesce((v_file ->> 'sizeKb')::int, 0) <= 0 then
        perform private.fail(422, 'unknown_upload', 'الملف ده مش موجود.');
      end if;
      insert into public.assess_session_files (session_id, position, name, size_kb)
      values (v_session, v_position, left(v_file ->> 'name', 200), least((v_file ->> 'sizeKb')::int, 10240));
    end if;
  end loop;

  return jsonb_build_object('id', v_session);
end;
$$;

-- GET /assess/analysis
-- Files fill one after the other, 1.5 s each, from the moment the session
-- started. Findings come from simple checks on the story and the file list.
create function public.assess_analysis(p_visitor text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_session public.assess_sessions%rowtype := private.assess_session(p_visitor);
  v_elapsed numeric := extract(epoch from now() - v_session.created_at) * 1000;
  v_files jsonb;
  v_findings jsonb := '[]'::jsonb;
  v_has_files boolean;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', 'file_' || f.position,
      'name', f.name,
      'meta', x.kind || ' · ' || case when f.size_kb >= 1024 then to_char(f.size_kb / 1024.0, 'FM990.0') || ' ميجا' else f.size_kb || ' كيلو' end,
      'reading', x.reading,
      'pct', x.pct,
      'state', case when x.pct >= 100 then 'done' else 'reading' end
    ) order by f.position), '[]'::jsonb), count(*) > 0
  into v_files, v_has_files
  from public.assess_session_files f
  cross join lateral (select lower(substring(f.name from '\.([^.]+)$')) as ext) e
  cross join lateral (
    select
      case when e.ext = 'pdf' then 'PDF' when e.ext in ('xlsx', 'xls', 'csv') then 'XLS'
           when e.ext in ('png', 'jpg', 'jpeg', 'webp') then 'IMG' else 'DOC' end as kind,
      case when e.ext = 'pdf' then 'بيقرأ: العرض، الشريحة المستهدفة، الأسعار'
           when e.ext in ('xlsx', 'xls', 'csv') then 'بيقرأ: البنود والأرقام'
           when e.ext in ('png', 'jpg', 'jpeg', 'webp') then 'بيقرأ: النص والأرقام في الصورة'
           else 'بيقرأ: العناوين والأرقام' end as reading,
      greatest(0, least(100, round((v_elapsed - (f.position - 1) * 1500) / 1500 * 100)))::int as pct
  ) x
  where f.session_id = v_session.id;

  if not v_has_files then
    v_findings := v_findings || jsonb_build_object('id', 'fnd_story_only', 'title', 'القراءة مبنية على كلامك بس',
      'body', 'مفيش ملفات مرفقة، فالأسئلة هتبقى عن اللي كتبته.');
  end if;
  if v_session.story !~ '[0-9٠-٩]' then
    v_findings := v_findings || jsonb_build_object('id', 'fnd_numbers', 'title', 'مفيش أرقام في كلامك',
      'body', 'كتبت عن الشركة من غير عدد عملاء أو إيراد أو سعر.');
  end if;
  if v_session.story !~* '(سعر|أسعار|جنيه|اشتراك|price|\$)' then
    v_findings := v_findings || jsonb_build_object('id', 'fnd_price', 'title', 'السعر مش واضح',
      'body', 'مفيش في كلامك العميل بيدفع كام ولا إزاي.');
  end if;
  if v_session.story !~* '(عميل|عملاء|زبون|زباين|customer|client)' then
    v_findings := v_findings || jsonb_build_object('id', 'fnd_segment', 'title', 'العميل الأساسي مش محدد',
      'body', 'كلامك بيوصف المنتج أكتر من اللي بيشتريه.');
  end if;
  if jsonb_array_length(v_findings) < 3 then
    v_findings := v_findings || jsonb_build_object('id', 'fnd_sales', 'title', 'طريقة البيع محتاجة توضيح',
      'body', 'مش باين من الكلام مين بيبيع وإيه الخطوة بعد أول مكالمة.');
  end if;

  return jsonb_build_object(
    'files', v_files,
    'findings', (select jsonb_agg(f) from (select f from jsonb_array_elements(v_findings) f limit 3) x),
    'questionsCount', (select count(*) from public.assess_question_bank),
    'reading', exists (select 1 from jsonb_array_elements(v_files) f where f ->> 'state' = 'reading')
  );
end;
$$;

-- GET /assess/questions
create function public.assess_question(p_visitor text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  return private.assess_question_view((private.assess_session(p_visitor)).id);
end;
$$;

-- POST /assess/answers: 422 unless the id is the current question.
create function public.assess_answer(p_visitor text, p_question_id text, p_text text, p_unsure boolean default false)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_session public.assess_sessions%rowtype := private.assess_session(p_visitor);
  v_current jsonb := private.assess_question_view(v_session.id);
  v_finished boolean;
begin
  if p_question_id is distinct from v_current ->> 'id'
     or exists (select 1 from public.assess_answers a where a.session_id = v_session.id and a.question_id = p_question_id) then
    perform private.fail(422, 'unknown_question', 'السؤال ده مش موجود.');
  end if;

  insert into public.assess_answers (session_id, question_id, text, unsure)
  values (v_session.id, p_question_id, left(coalesce(p_text, ''), 4000), coalesce(p_unsure, false));

  v_finished := (select count(*) from public.assess_answers a where a.session_id = v_session.id)
             >= (select count(*) from public.assess_question_bank);
  if v_finished then
    update public.assess_sessions set finished_at = coalesce(finished_at, now()) where id = v_session.id;
  end if;

  return jsonb_build_object('question', private.assess_question_view(v_session.id), 'finished', v_finished);
end;
$$;

-- DELETE /assess/answers/last
create function public.assess_back(p_visitor text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_session public.assess_sessions%rowtype := private.assess_session(p_visitor);
begin
  delete from public.assess_answers a
  where a.session_id = v_session.id
    and a.question_id = (
      select x.question_id from public.assess_answers x where x.session_id = v_session.id
      order by x.answered_at desc limit 1
    );
  update public.assess_sessions set finished_at = null where id = v_session.id;
  return private.assess_question_view(v_session.id);
end;
$$;

-- GET /assess/result
-- Score: 30 plus up to 65 for the share of confident answers. 60 and above books a call.
-- Gaps: the three weakest answers, quoting the founder's own words.
create function public.assess_result(p_visitor text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_session public.assess_sessions%rowtype := private.assess_session(p_visitor);
  v_count int;
  v_confident int;
  v_score int;
  v_story_line text;
begin
  select count(*) into v_count from public.assess_question_bank;
  select count(*) into v_confident from public.assess_answers a
  where a.session_id = v_session.id and not a.unsure and length(trim(a.text)) > 0;
  v_score := round(30 + (v_confident::numeric / greatest(v_count, 1)) * 65);
  select left(trim(l), 140) into v_story_line
  from unnest(string_to_array(v_session.story, E'\n')) l where trim(l) <> '' limit 1;

  return jsonb_build_object(
    'score', v_score,
    'outOf', 100,
    'band', case when v_score >= 60 then 'above' else 'below' end,
    'gaps', coalesce((
      select jsonb_agg(g.obj order by g.rank)
      from (
        select row_number() over (
            order by (a.unsure or length(trim(coalesce(a.text, ''))) = 0) desc, length(trim(coalesce(a.text, ''))), q.position
          ) as rank,
          jsonb_build_object(
            'id', 'gap_' || q.id,
            'title', q.gap_title,
            'body', q.gap_body,
            'quote', '«' || case when a.unsure or length(trim(coalesce(a.text, ''))) = 0
                              then coalesce(v_story_line, '') else left(trim(a.text), 140) end || '»',
            'source', case when a.unsure or length(trim(coalesce(a.text, ''))) = 0
                           then 'من كلامك' else 'من إجابتك على سؤال ' || q.position end
          ) as obj
        from public.assess_question_bank q
        left join public.assess_answers a on a.session_id = v_session.id and a.question_id = q.id
      ) g
      where g.rank <= 3
    ), '[]'::jsonb)
  );
end;
$$;

-- GET /assess/booking?dayId=d_YYYY-MM-DD
create function private.assess_booking_view(p_session uuid, p_day_id text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_booked record;
  v_days date[];
  v_day date;
begin
  select sl.id, sl.starts_at, sl.place, (sl.starts_at at time zone 'Africa/Cairo')::date as day into v_booked
  from public.assess_bookings b join public.interview_slots sl on sl.id = b.slot_id
  where b.session_id = p_session;

  select array_agg(d order by d) into v_days from (
    select distinct (sl.starts_at at time zone 'Africa/Cairo')::date d
    from public.interview_slots sl where sl.starts_at > now() + interval '2 hours'
    order by 1 limit 5
  ) x;
  v_days := coalesce(v_days, '{}');

  if p_day_id ~ '^d_\d{4}-\d{2}-\d{2}$' and substring(p_day_id from 3)::date = any (v_days) then
    v_day := substring(p_day_id from 3)::date;
  elsif v_booked.day = any (v_days) then
    v_day := v_booked.day;
  else
    v_day := v_days[1];
  end if;

  return jsonb_build_object(
    'monthLabel', coalesce(private.ar_month(v_day) || ' ' || extract(year from v_day), ''),
    'timezone', 'بتوقيت القاهرة',
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', 'd_' || to_char(d, 'YYYY-MM-DD'), 'label', private.ar_weekday(d), 'day', extract(day from d)::text,
        'selected', d = v_day
      ) order by d)
      from unnest(v_days) d
    ), '[]'::jsonb),
    'slots', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', sl.id, 'time', private.ar_clock(sl.starts_at),
        'state', case when b.session_id = p_session then 'selected' when b.id is not null then 'taken' else 'free' end
      ) order by sl.starts_at)
      from public.interview_slots sl
      left join public.assess_bookings b on b.slot_id = sl.id
      where (sl.starts_at at time zone 'Africa/Cairo')::date = v_day and sl.starts_at > now() + interval '2 hours'
    ), '[]'::jsonb),
    'summary', jsonb_build_object(
      'day', coalesce(private.ar_weekday(v_day) || ' ' || extract(day from v_day) || ' ' || private.ar_month(v_day), ''),
      'time', '30 دقيقة',
      'place', 'أونلاين · رابط في الميل',
      'price', 'مجانية',
      'note', 'بتقدر تأجّل أو تلغي قبلها بـ ٢٤ ساعة.'
    ),
    'booked', case when v_booked.id is null then null else jsonb_build_object(
      'day', private.ar_weekday(v_booked.day) || ' ' || extract(day from v_booked.day) || ' ' || private.ar_month(v_booked.day),
      'time', private.ar_clock(v_booked.starts_at),
      'place', v_booked.place
    ) end
  );
end;
$$;

create function public.assess_booking(p_visitor text, p_day_id text default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  return private.assess_booking_view((private.assess_session(p_visitor)).id, p_day_id);
end;
$$;

-- POST /assess/booking: 422 unknown_slot, 409 slot_taken. Booking again moves the slot.
create function public.assess_book(p_visitor text, p_slot_id text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_session public.assess_sessions%rowtype := private.assess_session(p_visitor);
  v_slot public.interview_slots%rowtype;
begin
  if p_slot_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select sl.* into v_slot from public.interview_slots sl
    where sl.id = p_slot_id::uuid and sl.starts_at > now() + interval '2 hours';
  end if;
  if v_slot.id is null then
    perform private.fail(422, 'unknown_slot', 'الميعاد ده مش موجود.');
  end if;

  begin
    insert into public.assess_bookings (session_id, slot_id) values (v_session.id, v_slot.id)
    on conflict (session_id) do update set slot_id = excluded.slot_id, booked_at = now();
  exception when unique_violation then
    perform private.fail(409, 'slot_taken', 'الميعاد ده اتحجز من شوية. اختار ميعاد تاني.');
  end;

  return private.assess_booking_view(v_session.id, 'd_' || to_char(v_slot.starts_at at time zone 'Africa/Cairo', 'YYYY-MM-DD'));
end;
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
grant execute on all functions in schema private to authenticated;

revoke execute on function public.assess_start(text, text, jsonb), public.assess_analysis(text), public.assess_question(text),
  public.assess_answer(text, text, text, boolean), public.assess_back(text), public.assess_result(text),
  public.assess_booking(text, text), public.assess_book(text, text) from public;
grant execute on function public.assess_start(text, text, jsonb), public.assess_analysis(text), public.assess_question(text),
  public.assess_answer(text, text, text, boolean), public.assess_back(text), public.assess_result(text),
  public.assess_booking(text, text), public.assess_book(text, text) to anon, authenticated;
