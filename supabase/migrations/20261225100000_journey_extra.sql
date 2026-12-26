-- Small participant-owned records behind the journey screens: the booked call,
-- the seat request, the build-with-us contract request, the monthly number and
-- the matching need/offer. Additive only. Reads go through RLS, writes through
-- the function below.

create table public.zt_extra (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('booking', 'seat', 'welcome', 'contract', 'number', 'match', 'membership')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

alter table public.zt_extra enable row level security;
revoke all on public.zt_extra from anon, authenticated;
grant select on public.zt_extra to authenticated;

create policy zt_extra_read on public.zt_extra for select to authenticated
  using (user_id = auth.uid() or private.my_role() in ('trainer', 'admin'));

create function public.zt_put_extra(p_kind text, p_data jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v_status text;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 8000 then
    perform private.fail(422, 'bad_data', 'البيانات أكبر من المسموح.');
  end if;
  select status into v_status from public.zt_applications where user_id = v_uid;
  if (p_kind = 'booking' and v_status is distinct from 'meeting')
     or (p_kind = 'seat' and v_status is distinct from 'enter')
     or (p_kind not in ('booking', 'seat') and v_status is distinct from 'enrolled') then
    perform private.fail(409, 'wrong_stage', 'الخطوة دي مش متاحة لحسابك دلوقتي.');
  end if;
  insert into public.zt_extra (user_id, kind, data) values (v_uid, p_kind, p_data)
  on conflict (user_id, kind) do update set data = excluded.data, updated_at = now();
end;
$$;

revoke execute on function public.zt_put_extra(text, jsonb) from public, anon;
grant execute on function public.zt_put_extra(text, jsonb) to authenticated;
