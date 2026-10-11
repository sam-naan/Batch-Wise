-- Email + password login and USN-first activation.
-- Students activate with their USN, confirm the email on the roster, verify a code, then set a password.
-- The roster email is the login, so it must be unique within a college.

create unique index if not exists roster_college_email_unique
  on public.roster (college_id, lower(college_email)) where college_email is not null;

-- VTU USN: region digit + college code + 2-digit year + branch + 3-digit roll, e.g. 2JI24CS109.
create function private.usn_join_year(p_usn text) returns smallint
language sql immutable set search_path = '' as $$
  select case when p_usn ~ '^[0-9][A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}$' then (2000 + substr(p_usn, 4, 2)::int)::smallint end
$$;

create function private.usn_branch(p_usn text) returns text
language sql immutable set search_path = '' as $$
  select case when p_usn ~ '^[0-9][A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}$' then substr(p_usn, 6, 2) end
$$;

-- Password reset looks the account up by its email.
create function public.svc_roster_lookup_email(p_college_slug text, p_email text) returns table (
  roster_id bigint, college_id bigint, college_name text, college_email text, full_name text,
  status text, activated_at timestamptz, user_id uuid, auth_email text)
language sql stable security definer set search_path = '' as $$
  select r.id, c.id, c.name, r.college_email, r.full_name, r.status, r.activated_at, p.id, u.email::text
  from public.roster r
  join public.colleges c on c.id = r.college_id
  left join public.profiles p on p.roster_id = r.id
  left join auth.users u on u.id = p.id
  where c.slug = lower(btrim(p_college_slug)) and lower(r.college_email) = lower(btrim(p_email))
$$;

-- Same checks as svc_otp_verify but keeps the code, so the UI can confirm it before asking for a password.
-- Wrong guesses still count towards the 5-attempt lock.
create function public.svc_otp_check(p_roster_id bigint, p_purpose text, p_code_hash text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_otp private.otp_codes;
begin
  select * into v_otp from private.otp_codes where roster_id = p_roster_id for update;
  if not found or v_otp.purpose <> p_purpose then
    return 'invalid';
  end if;
  if v_otp.expires_at < now() then
    return 'expired';
  end if;
  if v_otp.attempts >= 5 then
    return 'locked';
  end if;
  if v_otp.code_hash = p_code_hash then
    return 'ok';
  end if;
  update private.otp_codes set attempts = attempts + 1 where roster_id = p_roster_id;
  return case when v_otp.attempts + 1 >= 5 then 'locked' else 'invalid' end;
end $$;

revoke execute on function public.svc_roster_lookup_email(text, text), public.svc_otp_check(bigint, text, text)
  from public, anon, authenticated;
grant execute on function public.svc_roster_lookup_email(text, text), public.svc_otp_check(bigint, text, text)
  to service_role;

-- Roster import: only USN and email are required. Year and branch come from the USN, the name defaults to the
-- USN (students set their display name after activating). Accepts usn/roll_no, email/college_email, name/full_name.
create or replace function private.import_roster(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me public.profiles; v_college public.colleges; v_row jsonb; v_idx int := 0;
  v_roll text; v_name text; v_email text; v_dept_code text; v_dept bigint; v_year int; v_status text;
  v_existing public.roster;
  v_inserted int := 0; v_updated int := 0; v_errors jsonb := '[]'; v_was_insert boolean;
begin
  v_me := private.require_member();
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 5000 then
    raise exception 'Send up to 5000 rows at a time.' using errcode = '22023';
  end if;
  select * into v_college from public.colleges where id = v_me.college_id;

  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_idx := v_idx + 1;
    v_roll := upper(regexp_replace(coalesce(v_row ->> 'roll_no', v_row ->> 'usn', ''), '\s', '', 'g'));
    v_email := lower(nullif(btrim(coalesce(v_row ->> 'college_email', v_row ->> 'email', '')), ''));
    v_name := nullif(btrim(coalesce(v_row ->> 'full_name', v_row ->> 'name', '')), '');
    v_status := coalesce(nullif(lower(btrim(v_row ->> 'status')), ''), 'active');
    v_year := case when btrim(coalesce(v_row ->> 'join_year', '')) ~ '^\d{4}$' then btrim(v_row ->> 'join_year')::int
                   else private.usn_join_year(v_roll) end;
    v_dept_code := upper(coalesce(nullif(btrim(v_row ->> 'dept_code'), ''), private.usn_branch(v_roll), ''));
    v_dept := null;
    select d.id into v_dept from public.departments d
     where d.college_id = v_me.college_id and upper(d.code) = v_dept_code;

    if v_roll = '' or char_length(v_roll) < 3 then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'Missing USN');
      continue;
    end if;
    if v_college.roll_pattern is not null and v_roll !~ v_college.roll_pattern then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll,
        'error', 'USN should look like 2JI24CS109');
      continue;
    end if;
    if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Missing or invalid email');
      continue;
    end if;
    if v_year is null or v_year < 2000 or v_year > 2100 then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Could not read the joining year');
      continue;
    end if;
    if v_dept is null then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll,
        'error', format('Unknown branch %s. Add it under Departments first.', coalesce(nullif(v_dept_code, ''), '?')));
      continue;
    end if;
    if v_status not in ('active','alumni','left') then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Status must be active, alumni or left');
      continue;
    end if;

    select * into v_existing from public.roster where college_id = v_me.college_id and roll_no = v_roll;
    if found and v_existing.activated_at is not null and lower(v_existing.college_email) <> v_email then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll,
        'error', 'Already activated with a different email; the login email cannot be changed here');
      continue;
    end if;

    begin
      insert into public.roster as ro (college_id, roll_no, full_name, college_email, department_id, join_year, status)
      values (v_me.college_id, v_roll, left(coalesce(v_name, v_roll), 120), v_email, v_dept, v_year, v_status)
      on conflict (college_id, roll_no) do update
        set full_name = coalesce(v_name, ro.full_name), college_email = excluded.college_email,
            department_id = excluded.department_id, join_year = excluded.join_year, status = excluded.status
      returning (xmax = 0) into v_was_insert;
      if v_was_insert then v_inserted := v_inserted + 1; else v_updated := v_updated + 1; end if;
    exception when unique_violation then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll,
        'error', 'This email is already used by another USN');
    end;
  end loop;

  update public.profiles p
     set department_id = r.department_id, join_year = r.join_year,
         role = case when r.status = 'alumni' and p.role = 'student' then 'alumni'::public.app_role else p.role end
    from public.roster r
   where r.id = p.roster_id and r.college_id = v_me.college_id
     and (p.department_id is distinct from r.department_id or p.join_year <> r.join_year
          or (r.status = 'alumni' and p.role = 'student'));

  insert into public.audit_log (college_id, actor_id, action, meta)
  values (v_me.college_id, v_me.id, 'roster_import',
          jsonb_build_object('inserted', v_inserted, 'updated', v_updated, 'errors', jsonb_array_length(v_errors)));
  return jsonb_build_object('inserted', v_inserted, 'updated', v_updated, 'errors', v_errors);
end $$;

-- Admins see the latest roster entries and whether each has activated.
create or replace function private.get_roster_page(p_search text, p_limit int) returns table (
  id bigint, roll_no text, college_email text, full_name text, department_code text, join_year smallint,
  status text, activated_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  v_me := private.require_member();
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  return query
  select r.id, r.roll_no, r.college_email, r.full_name, d.code, r.join_year, r.status, r.activated_at, r.created_at
  from public.roster r left join public.departments d on d.id = r.department_id
  where r.college_id = v_me.college_id
    and (nullif(btrim(p_search), '') is null
         or r.roll_no ilike '%' || btrim(p_search) || '%' or r.college_email ilike '%' || btrim(p_search) || '%')
  order by r.created_at desc, r.roll_no
  limit least(greatest(p_limit, 1), 200);
end $$;

grant execute on function private.get_roster_page(text, int), private.usn_join_year(text), private.usn_branch(text)
  to authenticated;

create function public.get_roster_page(p_search text default null, p_limit int default 50) returns table (
  id bigint, roll_no text, college_email text, full_name text, department_code text, join_year smallint,
  status text, activated_at timestamptz, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$ select * from private.get_roster_page(p_search, p_limit) $$;

revoke execute on function public.get_roster_page(text, int) from public, anon;
grant execute on function public.get_roster_page(text, int) to authenticated;
