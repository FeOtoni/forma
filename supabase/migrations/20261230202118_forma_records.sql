-- Only the authenticated server bridge can call these functions.
create table public.forma_profiles (
  owner_id text primary key check (length(owner_id) between 1 and 256),
  revision bigint not null check (revision > 0),
  settings jsonb not null check (jsonb_typeof(settings) = 'object'),
  updated_at timestamptz not null default now()
);
create table public.forma_days (
  owner_id text not null references public.forma_profiles(owner_id) on delete cascade,
  recorded_on date not null,
  entry jsonb not null check (jsonb_typeof(entry) = 'object'),
  primary key (owner_id, recorded_on)
);
alter table public.forma_profiles enable row level security;
alter table public.forma_days enable row level security;
revoke all on public.forma_profiles, public.forma_days from public, anon, authenticated, service_role;
grant select,insert,update on public.forma_profiles to service_role;
grant select,insert,update,delete on public.forma_days to service_role;

create function public.forma_read(p_owner text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce((
    select jsonb_build_object('rev',p.revision,'data',p.settings || jsonb_build_object(
      'logs',coalesce((select jsonb_agg(d.entry || jsonb_build_object('date',d.recorded_on) order by d.recorded_on)
        from public.forma_days d where d.owner_id=p.owner_id),'[]'::jsonb)))
    from public.forma_profiles p where p.owner_id=p_owner
  ),'{"rev":0,"data":null}'::jsonb);
$$;

create function public.forma_save(p_owner text, p_rev bigint, p_data jsonb, p_seed boolean default false)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare new_rev bigint;
begin
  if p_rev is null or p_rev<0 or p_seed is null or (p_seed and p_rev=0)
    or jsonb_typeof(p_data->'logs') is distinct from 'array' or p_data ? 'demo'
    or exists(select from jsonb_array_elements(p_data->'logs') x where (x->>'date') is null or (x->>'date') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') then
    raise exception 'Invalid journal' using errcode='22023';
  end if;
  if p_seed or p_rev=0 then
    insert into public.forma_profiles(owner_id,revision,settings)
    values (p_owner,case when p_seed then p_rev else 1 end,p_data-'logs')
    on conflict do nothing returning revision into new_rev;
  else
    update public.forma_profiles set revision=revision+1,settings=p_data-'logs',updated_at=now()
    where owner_id=p_owner and revision=p_rev returning revision into new_rev;
  end if;
  if new_rev is null then return '{"conflict":true}'::jsonb; end if;
  insert into public.forma_days as d (owner_id,recorded_on,entry)
    select p_owner,(x->>'date')::date,x-'date' from jsonb_array_elements(p_data->'logs') x
    on conflict(owner_id,recorded_on) do update set entry=excluded.entry where d.entry is distinct from excluded.entry;
  delete from public.forma_days d where d.owner_id=p_owner and not exists (
    select from jsonb_array_elements(p_data->'logs') x where (x->>'date')::date=d.recorded_on
  );
  return jsonb_build_object('rev',new_rev);
end;
$$;
revoke all on function public.forma_read(text),public.forma_save(text,bigint,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.forma_read(text),public.forma_save(text,bigint,jsonb,boolean) to service_role;
