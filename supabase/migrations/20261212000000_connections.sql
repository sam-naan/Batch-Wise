-- Batch Wise: LinkedIn-style connections between students of the same college.
-- A request is `pending` until the other person accepts it. Writes only go through the RPCs below
-- (SECURITY DEFINER in the unexposed `private` schema, thin SECURITY INVOKER wrappers in `public`).

create table public.connections (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);
-- One row per pair, whichever side asked first.
create unique index connections_pair_idx
  on public.connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index connections_requester_idx on public.connections (requester_id, status);
create index connections_addressee_idx on public.connections (addressee_id, status);

alter table public.connections enable row level security;
grant select on public.connections to authenticated;
create policy connections_read_own on public.connections for select to authenticated
  using (requester_id = (select auth.uid()) or addressee_id = (select auth.uid()));

-- State of the connection between me and another profile: none | pending_out | pending_in | connected.
create function private.get_connection_state(p_profile uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles; v_c public.connections;
begin
  v_me := private.require_member();
  select * into v_c from public.connections
  where least(requester_id, addressee_id) = least(v_me.id, p_profile)
    and greatest(requester_id, addressee_id) = greatest(v_me.id, p_profile);
  if not found then return 'none'; end if;
  if v_c.status = 'accepted' then return 'connected'; end if;
  return case when v_c.requester_id = v_me.id then 'pending_out' else 'pending_in' end;
end $$;

-- request | accept | decline | remove (remove also cancels a request I sent). Returns the new state.
create function private.manage_connection(p_profile uuid, p_action text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_other public.profiles; v_c public.connections; v_pending int;
begin
  v_me := private.require_member();
  if p_profile = v_me.id then
    raise exception 'You cannot connect with yourself.' using errcode = 'P0001';
  end if;
  select * into v_other from public.profiles where id = p_profile and college_id = v_me.college_id;
  if not found then
    raise exception 'That profile was not found.' using errcode = 'P0001';
  end if;
  select * into v_c from public.connections
  where least(requester_id, addressee_id) = least(v_me.id, p_profile)
    and greatest(requester_id, addressee_id) = greatest(v_me.id, p_profile);

  if p_action = 'request' then
    if found then
      if v_c.status = 'accepted' then return 'connected'; end if;
      if v_c.requester_id = v_me.id then return 'pending_out'; end if;
      -- They already asked me: asking back means yes.
      update public.connections set status = 'accepted', responded_at = now() where id = v_c.id;
      perform private.notify(p_profile, 'connection_accepted',
        jsonb_build_object('profile_id', v_me.id, 'name', v_me.display_name));
      return 'connected';
    end if;
    select count(*) into v_pending from public.connections where requester_id = v_me.id and status = 'pending';
    if v_pending >= 50 then
      raise exception 'You have 50 requests waiting. Wait for replies before sending more.' using errcode = 'P0001';
    end if;
    insert into public.connections (requester_id, addressee_id) values (v_me.id, p_profile);
    perform private.notify(p_profile, 'connection_request',
      jsonb_build_object('profile_id', v_me.id, 'name', v_me.display_name));
    return 'pending_out';
  elsif p_action = 'accept' then
    if not found or v_c.status <> 'pending' or v_c.addressee_id <> v_me.id then
      raise exception 'There is no request to accept.' using errcode = 'P0001';
    end if;
    update public.connections set status = 'accepted', responded_at = now() where id = v_c.id;
    perform private.notify(p_profile, 'connection_accepted',
      jsonb_build_object('profile_id', v_me.id, 'name', v_me.display_name));
    return 'connected';
  elsif p_action in ('decline', 'remove') then
    if found then delete from public.connections where id = v_c.id; end if;
    return 'none';
  end if;
  raise exception 'Unknown action.' using errcode = 'P0001';
end $$;

-- Everyone I am connected to, plus requests in either direction.
create function private.list_connections() returns table (
  profile_id uuid, display_name text, join_year smallint, role public.app_role, avatar_path text,
  department_name text, relation text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  v_me := private.require_member();
  return query
  select p.id, p.display_name, p.join_year, p.role, p.avatar_path, d.name,
         case when c.status = 'accepted' then 'connected'
              when c.requester_id = v_me.id then 'outgoing' else 'incoming' end,
         c.created_at
  from public.connections c
  join public.profiles p on p.id = case when c.requester_id = v_me.id then c.addressee_id else c.requester_id end
  left join public.departments d on d.id = p.department_id
  where (c.requester_id = v_me.id or c.addressee_id = v_me.id) and p.college_id = v_me.college_id
  order by c.created_at desc;
end $$;

-- How many people a profile in my college is connected to.
create function private.connection_count(p_profile uuid) returns int
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  v_me := private.require_member();
  return (select count(*)::int from public.connections c
          join public.profiles p on p.id = p_profile and p.college_id = v_me.college_id
          where c.status = 'accepted' and (c.requester_id = p_profile or c.addressee_id = p_profile));
end $$;

revoke all on function private.get_connection_state(uuid), private.manage_connection(uuid, text),
  private.list_connections(), private.connection_count(uuid) from public;
grant execute on function private.get_connection_state(uuid), private.manage_connection(uuid, text),
  private.list_connections(), private.connection_count(uuid) to authenticated;

create function public.get_connection_state(p_profile uuid) returns text
language sql stable security invoker set search_path = '' as $$ select private.get_connection_state(p_profile) $$;
create function public.manage_connection(p_profile uuid, p_action text) returns text
language sql security invoker set search_path = '' as $$ select private.manage_connection(p_profile, p_action) $$;
create function public.list_connections() returns table (
  profile_id uuid, display_name text, join_year smallint, role public.app_role, avatar_path text,
  department_name text, relation text, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$ select * from private.list_connections() $$;
create function public.connection_count(p_profile uuid) returns int
language sql stable security invoker set search_path = '' as $$ select private.connection_count(p_profile) $$;

revoke execute on function public.get_connection_state(uuid), public.manage_connection(uuid, text),
  public.list_connections(), public.connection_count(uuid) from public, anon;
grant execute on function public.get_connection_state(uuid), public.manage_connection(uuid, text),
  public.list_connections(), public.connection_count(uuid) to authenticated;
