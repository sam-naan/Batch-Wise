-- Batch Wise: service-role-only functions used by the auth Edge Functions, realtime and storage.

-- ---------------------------------------------------------------------------
-- Service functions (EXECUTE granted to service_role only)
-- ---------------------------------------------------------------------------
-- Fixed-window counter. Returns true while the bucket is under p_max hits.
create function public.svc_rate_limit(p_bucket text, p_max int, p_window_seconds int) returns boolean
language sql security definer set search_path = '' as $$
  insert into private.rate_limits as rl (bucket, hits, expires_at)
  values (p_bucket, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (bucket) do update
    set hits = case when rl.expires_at < now() then 1 else rl.hits + 1 end,
        expires_at = case when rl.expires_at < now() then excluded.expires_at else rl.expires_at end
  returning hits <= p_max
$$;

create function public.svc_roster_lookup(p_college_slug text, p_roll_no text) returns table (
  roster_id bigint, college_id bigint, college_name text, college_email text, full_name text,
  status text, activated_at timestamptz, user_id uuid, auth_email text)
language sql stable security definer set search_path = '' as $$
  select r.id, c.id, c.name, r.college_email, r.full_name, r.status, r.activated_at, p.id, u.email::text
  from public.roster r
  join public.colleges c on c.id = r.college_id
  left join public.profiles p on p.roster_id = r.id
  left join auth.users u on u.id = p.id
  where c.slug = lower(btrim(p_college_slug)) and r.roll_no = upper(btrim(p_roll_no))
$$;

create function public.svc_otp_store(p_roster_id bigint, p_purpose text, p_code_hash text) returns void
language sql security definer set search_path = '' as $$
  insert into private.otp_codes (roster_id, code_hash, purpose, attempts, expires_at)
  values (p_roster_id, p_code_hash, p_purpose, 0, now() + interval '10 minutes')
  on conflict (roster_id) do update
    set code_hash = excluded.code_hash, purpose = excluded.purpose, attempts = 0,
        expires_at = excluded.expires_at, created_at = now()
$$;

-- Returns 'ok' (and consumes the code), 'invalid', 'expired' or 'locked' (5 wrong attempts).
create function public.svc_otp_verify(p_roster_id bigint, p_purpose text, p_code_hash text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_otp private.otp_codes;
begin
  select * into v_otp from private.otp_codes where roster_id = p_roster_id for update;
  if not found or v_otp.purpose <> p_purpose then
    return 'invalid';
  end if;
  if v_otp.expires_at < now() then
    delete from private.otp_codes where roster_id = p_roster_id;
    return 'expired';
  end if;
  if v_otp.attempts >= 5 then
    return 'locked';
  end if;
  if v_otp.code_hash = p_code_hash then
    delete from private.otp_codes where roster_id = p_roster_id;
    return 'ok';
  end if;
  update private.otp_codes set attempts = attempts + 1 where roster_id = p_roster_id;
  return case when v_otp.attempts + 1 >= 5 then 'locked' else 'invalid' end;
end $$;

create function public.svc_create_profile(p_user_id uuid, p_roster_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r public.roster;
begin
  select * into v_r from public.roster where id = p_roster_id for update;
  if not found then
    raise exception 'Roster entry not found.';
  end if;
  if v_r.activated_at is not null then
    raise exception 'Already activated.';
  end if;
  insert into public.profiles (id, college_id, roster_id, roll_no, display_name, department_id, join_year, role)
  values (p_user_id, v_r.college_id, v_r.id, v_r.roll_no, left(v_r.full_name, 60), v_r.department_id, v_r.join_year,
          case when v_r.status = 'alumni' then 'alumni'::public.app_role else 'student'::public.app_role end);
  update public.roster set activated_at = now() where id = v_r.id;
  insert into public.audit_log (college_id, actor_id, action, target)
  values (v_r.college_id, p_user_id, 'account_activated', 'roster:' || v_r.id);
end $$;

create function public.svc_audit(p_college_id bigint, p_actor uuid, p_action text, p_target text, p_meta jsonb)
returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log (college_id, actor_id, action, target, meta)
  values (p_college_id, p_actor, p_action, p_target, coalesce(p_meta, '{}'))
$$;

revoke execute on function public.svc_rate_limit(text, int, int), public.svc_roster_lookup(text, text),
  public.svc_otp_store(bigint, text, text), public.svc_otp_verify(bigint, text, text),
  public.svc_create_profile(uuid, bigint), public.svc_audit(bigint, uuid, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.svc_rate_limit(text, int, int), public.svc_roster_lookup(text, text),
  public.svc_otp_store(bigint, text, text), public.svc_otp_verify(bigint, text, text),
  public.svc_create_profile(uuid, bigint), public.svc_audit(bigint, uuid, text, text, jsonb)
  to service_role;

-- ---------------------------------------------------------------------------
-- Realtime: in-app notifications (RLS limits each user to their own rows)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.notifications;

-- ---------------------------------------------------------------------------
-- Storage: avatars (public read via URL, owner writes into their own folder, 2 MB images)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy avatars_select_own on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
