-- Zero To LMS: the booking screen stops promising an email.
--
-- The app sends no email and collects no contact details from visitors, and
-- has no way to cancel a booking. Same function as in api_funnel with the two
-- summary strings changed, plus the slot place those rows carry.

alter table public.interview_slots alter column place set default 'أونلاين';
update public.interview_slots set place = 'أونلاين' where place = 'أونلاين · رابط في الميل';

create or replace function private.assess_booking_view(p_session uuid, p_day_id text)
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
      'place', 'أونلاين',
      'price', 'مجانية',
      'note', 'لو محتاج تغيّر الميعاد، كلّم فريق Zero To.'
    ),
    'booked', case when v_booked.id is null then null else jsonb_build_object(
      'day', private.ar_weekday(v_booked.day) || ' ' || extract(day from v_booked.day) || ' ' || private.ar_month(v_booked.day),
      'time', private.ar_clock(v_booked.starts_at),
      'place', v_booked.place
    ) end
  );
end;
$$;
