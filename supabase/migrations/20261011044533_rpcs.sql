-- Batch Wise: RPCs.
-- Privileged logic lives in SECURITY DEFINER functions in the unexposed `private` schema, each with
-- explicit auth.uid()/college checks. `public` exposes thin SECURITY INVOKER wrappers to the API.

-- ---------------------------------------------------------------------------
-- Points ledger helpers
-- ---------------------------------------------------------------------------
create function private.net_points(p_answer bigint, p_actor uuid, p_kind text) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(points), 0)::int from public.point_events
  where answer_id = p_answer and actor_id is not distinct from p_actor
    and (kind = p_kind or (kind = 'reversal' and source_kind = p_kind))
$$;

-- Appends a negative row that cancels whatever p_actor awarded on p_answer for p_kind.
create function private.reverse_points(p_answer bigint, p_actor uuid, p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_net int; v_a public.answers;
begin
  v_net := private.net_points(p_answer, p_actor, p_kind);
  if v_net = 0 then
    return;
  end if;
  select * into v_a from public.answers where id = p_answer;
  insert into public.point_events (college_id, profile_id, kind, points, answer_id, actor_id, source_kind, semester_key)
  values (v_a.college_id, v_a.author_id, 'reversal', -v_net, p_answer, p_actor, p_kind, private.semester_key());
end $$;

create function private.notify_mods(p_college bigint, p_type text, p_payload jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, payload)
  select p.id, p_type, p_payload from public.profiles p
  where p.college_id = p_college and p.role in ('moderator','dept_admin','college_admin','super_admin');
$$;

create function private.require_member() returns public.profiles
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Please sign in.' using errcode = '42501';
  end if;
  select * into v_me from public.profiles where id = auth.uid();
  if not found then
    raise exception 'Your account is not set up yet.' using errcode = '42501';
  end if;
  return v_me;
end $$;

-- ---------------------------------------------------------------------------
-- Profile
-- ---------------------------------------------------------------------------
create function private.get_my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'roll_no', p.roll_no, 'display_name', p.display_name, 'join_year', p.join_year,
    'role', p.role, 'bio', p.bio, 'avatar_path', p.avatar_path, 'show_roll_no', p.show_roll_no,
    'restricted_until', p.restricted_until, 'created_at', p.created_at,
    'department', case when d.id is null then null else jsonb_build_object('id', d.id, 'code', d.code, 'name', d.name) end,
    'college', jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug))
  from public.profiles p
  join public.colleges c on c.id = p.college_id
  left join public.departments d on d.id = p.department_id
  where p.id = auth.uid()
$$;

create function private.is_my_question(p_question_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.questions where id = p_question_id and author_id = auth.uid())
$$;

create function private.get_profile_stats(p_profile uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles; v_p public.profiles; v_result jsonb;
begin
  v_me := private.require_member();
  select * into v_p from public.profiles where id = p_profile and college_id = v_me.college_id;
  if not found then
    return null;
  end if;
  select jsonb_build_object(
    'points_all_time', coalesce((select sum(points) from public.point_events where profile_id = p_profile), 0),
    'points_semester', coalesce((select sum(points) from public.point_events
                                 where profile_id = p_profile and semester_key = private.semester_key()), 0),
    'accepted_count', (select count(*) from public.answers
                       where author_id = p_profile and is_accepted and deleted_at is null),
    'answer_count', (select count(*) from public.answers where author_id = p_profile and deleted_at is null),
    'question_count', (select count(*) from public.questions
                       where author_id = p_profile and deleted_at is null
                         and (not is_anonymous or p_profile = v_me.id)),
    'semester_key', private.semester_key())
  into v_result;
  return v_result;
end $$;

-- ---------------------------------------------------------------------------
-- Accept answer: +10 with anti-gaming (batchmate, account age, daily cap, reciprocity)
-- Calling it on the already-accepted answer un-accepts it and reverses the points.
-- ---------------------------------------------------------------------------
create function private.accept_answer(p_answer_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me public.profiles; v_author public.profiles;
  v_a public.answers; v_q public.questions;
  v_points int := 10; v_reason text; v_mutual int;
begin
  v_me := private.require_member();
  select * into v_a from public.answers where id = p_answer_id and deleted_at is null and college_id = v_me.college_id;
  if not found then
    raise exception 'Answer not found.' using errcode = 'P0002';
  end if;
  select * into v_q from public.questions where id = v_a.question_id and deleted_at is null for update;
  if not found then
    raise exception 'Question not found.' using errcode = 'P0002';
  end if;
  if v_q.author_id <> v_me.id then
    raise exception 'Only the person who asked can accept an answer.' using errcode = '42501';
  end if;
  if v_a.author_id = v_me.id then
    raise exception 'You cannot accept your own answer.' using errcode = 'P0001';
  end if;
  perform private.assert_can_post(v_me.id);

  if v_a.is_accepted then
    perform private.reverse_points(v_a.id, v_me.id, 'accepted');
    update public.answers set is_accepted = false where id = v_a.id;
    update public.questions set accepted_answer_id = null, status = 'open' where id = v_q.id;
    return jsonb_build_object('accepted', false, 'points', 0);
  end if;

  if v_q.accepted_answer_id is not null then
    perform private.reverse_points(v_q.accepted_answer_id, v_me.id, 'accepted');
    update public.answers set is_accepted = false where id = v_q.accepted_answer_id;
  end if;

  select * into v_author from public.profiles where id = v_a.author_id;
  if v_author.join_year = v_me.join_year then
    v_points := 0; v_reason := 'batchmate';
  elsif v_me.created_at > now() - interval '3 days' then
    v_points := 0; v_reason := 'new_account';
  elsif (select count(*) from public.point_events
         where profile_id = v_author.id and kind = 'accepted' and points > 0
           and created_at >= private.ist_day_start()) >= 5 then
    v_points := 0; v_reason := 'daily_cap';
  else
    select count(*) into v_mutual from public.point_events pe
    where pe.kind in ('accepted','upvote') and pe.points > 0 and pe.created_at > now() - interval '30 days'
      and ((pe.actor_id = v_me.id and pe.profile_id = v_author.id)
        or (pe.actor_id = v_author.id and pe.profile_id = v_me.id));
    if v_mutual > 3
       and exists (select 1 from public.point_events where actor_id = v_author.id and profile_id = v_me.id
                   and points > 0 and created_at > now() - interval '30 days')
       and exists (select 1 from public.point_events where actor_id = v_me.id and profile_id = v_author.id
                   and points > 0 and created_at > now() - interval '30 days') then
      v_points := 0; v_reason := 'reciprocity';
      insert into public.audit_log (college_id, actor_id, action, target, meta)
      values (v_q.college_id, v_me.id, 'reciprocity_flag', 'profile:' || v_author.id,
              jsonb_build_object('answer_id', v_a.id, 'mutual_awards', v_mutual));
      perform private.notify_mods(v_q.college_id, 'reciprocity_flag',
        jsonb_build_object('question_id', v_q.id, 'answer_id', v_a.id));
    end if;
  end if;

  update public.answers set is_accepted = true where id = v_a.id;
  update public.questions set accepted_answer_id = v_a.id, status = 'solved' where id = v_q.id;
  insert into public.point_events (college_id, profile_id, kind, points, answer_id, actor_id, semester_key)
  values (v_q.college_id, v_author.id, 'accepted', v_points, v_a.id, v_me.id, private.semester_key());
  perform private.notify(v_author.id, 'accepted',
    jsonb_build_object('question_id', v_q.id, 'answer_id', v_a.id, 'title', v_q.title, 'points', v_points));
  return jsonb_build_object('accepted', true, 'points', v_points, 'reason', v_reason);
end $$;

-- ---------------------------------------------------------------------------
-- Upvote toggle: +1, max 20 upvote points per receiver per day, no batchmate/new-account points
-- ---------------------------------------------------------------------------
create function private.vote_answer(p_answer_id bigint, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me public.profiles; v_author public.profiles; v_a public.answers;
  v_rows int; v_points int := 1;
begin
  v_me := private.require_member();
  select * into v_a from public.answers
  where id = p_answer_id and deleted_at is null and college_id = v_me.college_id;
  if not found then
    raise exception 'Answer not found.' using errcode = 'P0002';
  end if;
  if v_a.author_id = v_me.id then
    raise exception 'You cannot upvote your own answer.' using errcode = 'P0001';
  end if;
  perform private.assert_can_post(v_me.id);

  if p_on then
    insert into public.answer_votes (answer_id, voter_id) values (v_a.id, v_me.id) on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      update public.answers set upvotes = upvotes + 1 where id = v_a.id;
      select * into v_author from public.profiles where id = v_a.author_id;
      if v_author.join_year = v_me.join_year or v_me.created_at > now() - interval '3 days' then
        v_points := 0;
      elsif (select coalesce(sum(points), 0) from public.point_events
             where profile_id = v_author.id and kind = 'upvote' and created_at >= private.ist_day_start()) >= 20 then
        v_points := 0;
      end if;
      if v_points > 0 and private.net_points(v_a.id, v_me.id, 'upvote') = 0 then
        insert into public.point_events (college_id, profile_id, kind, points, answer_id, actor_id, semester_key)
        values (v_a.college_id, v_author.id, 'upvote', v_points, v_a.id, v_me.id, private.semester_key());
      end if;
    end if;
  else
    delete from public.answer_votes where answer_id = v_a.id and voter_id = v_me.id;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      update public.answers set upvotes = greatest(upvotes - 1, 0) where id = v_a.id;
      perform private.reverse_points(v_a.id, v_me.id, 'upvote');
    end if;
  end if;
  return jsonb_build_object('voted', p_on, 'upvotes', (select upvotes from public.answers where id = v_a.id));
end $$;

create function private.flag_outdated(p_answer_id bigint, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_a public.answers; v_rows int;
begin
  v_me := private.require_member();
  select * into v_a from public.answers
  where id = p_answer_id and deleted_at is null and college_id = v_me.college_id;
  if not found then
    raise exception 'Answer not found.' using errcode = 'P0002';
  end if;
  if p_on then
    insert into public.answer_outdated_flags (answer_id, user_id) values (v_a.id, v_me.id) on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      update public.answers set outdated_count = outdated_count + 1 where id = v_a.id;
    end if;
  else
    delete from public.answer_outdated_flags where answer_id = v_a.id and user_id = v_me.id;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      update public.answers set outdated_count = greatest(outdated_count - 1, 0) where id = v_a.id;
    end if;
  end if;
  return jsonb_build_object('flagged', p_on,
    'outdated_count', (select outdated_count from public.answers where id = v_a.id));
end $$;

create function private.faculty_verify(p_answer_id bigint, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_a public.answers;
begin
  v_me := private.require_member();
  if v_me.role not in ('faculty','college_admin','super_admin') then
    raise exception 'Only faculty can verify answers.' using errcode = '42501';
  end if;
  select * into v_a from public.answers
  where id = p_answer_id and deleted_at is null and college_id = v_me.college_id;
  if not found then
    raise exception 'Answer not found.' using errcode = 'P0002';
  end if;
  update public.answers set is_faculty_verified = p_on where id = v_a.id;
  if p_on and v_a.author_id <> v_me.id and private.net_points(v_a.id, v_me.id, 'faculty_verified') = 0 then
    insert into public.point_events (college_id, profile_id, kind, points, answer_id, actor_id, semester_key)
    values (v_a.college_id, v_a.author_id, 'faculty_verified', 5, v_a.id, v_me.id, private.semester_key());
    perform private.notify(v_a.author_id, 'faculty_verified',
      jsonb_build_object('question_id', v_a.question_id, 'answer_id', v_a.id, 'points', 5));
  elsif not p_on then
    perform private.reverse_points(v_a.id, v_me.id, 'faculty_verified');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Soft deletes (own content, or moderators)
-- ---------------------------------------------------------------------------
create function private.delete_question(p_question_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_q public.questions;
begin
  v_me := private.require_member();
  select * into v_q from public.questions
  where id = p_question_id and deleted_at is null and college_id = v_me.college_id;
  if not found then
    raise exception 'Question not found.' using errcode = 'P0002';
  end if;
  if v_q.author_id <> v_me.id and not private.is_mod() then
    raise exception 'You can only delete your own questions.' using errcode = '42501';
  end if;
  update public.questions set deleted_at = now() where id = v_q.id;
  if v_q.author_id <> v_me.id then
    insert into public.audit_log (college_id, actor_id, action, target)
    values (v_q.college_id, v_me.id, 'delete_question', 'question:' || v_q.id);
  end if;
end $$;

create function private.delete_answer(p_answer_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_a public.answers; r record;
begin
  v_me := private.require_member();
  select * into v_a from public.answers
  where id = p_answer_id and deleted_at is null and college_id = v_me.college_id;
  if not found then
    raise exception 'Answer not found.' using errcode = 'P0002';
  end if;
  if v_a.author_id <> v_me.id and not private.is_mod() then
    raise exception 'You can only delete your own answers.' using errcode = '42501';
  end if;
  -- Reverse every award on this answer; the ledger stays append-only.
  for r in
    select distinct pe.actor_id, coalesce(pe.source_kind, pe.kind) as k from public.point_events pe
    where pe.answer_id = v_a.id and pe.kind <> 'admin_adjust'
  loop
    perform private.reverse_points(v_a.id, r.actor_id, r.k);
  end loop;
  update public.answers set deleted_at = now(), is_accepted = false where id = v_a.id;
  update public.questions
     set answer_count = greatest(answer_count - 1, 0),
         accepted_answer_id = case when accepted_answer_id = v_a.id then null else accepted_answer_id end,
         status = case when accepted_answer_id = v_a.id then 'open'::public.question_status else status end
   where id = v_a.question_id;
  if v_a.author_id <> v_me.id then
    insert into public.audit_log (college_id, actor_id, action, target)
    values (v_a.college_id, v_me.id, 'delete_answer', 'answer:' || v_a.id);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Reports and moderation
-- ---------------------------------------------------------------------------
create function private.target_owner(p_target_type text, p_target_id text, p_college bigint) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_owner uuid;
begin
  if p_target_type = 'question' then
    select author_id into v_owner from public.questions where id = p_target_id::bigint and college_id = p_college;
  elsif p_target_type = 'answer' then
    select author_id into v_owner from public.answers where id = p_target_id::bigint and college_id = p_college;
  elsif p_target_type = 'opportunity' then
    select author_id into v_owner from public.opportunities where id = p_target_id::bigint and college_id = p_college;
  elsif p_target_type = 'profile' then
    select id into v_owner from public.profiles where id = p_target_id::uuid and college_id = p_college;
  end if;
  return v_owner;
exception when invalid_text_representation then
  return null;
end $$;

create function private.set_hidden(p_target_type text, p_target_id text, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_target_type = 'question' then
    update public.questions set is_hidden = p_hidden where id = p_target_id::bigint;
  elsif p_target_type = 'answer' then
    update public.answers set is_hidden = p_hidden where id = p_target_id::bigint;
  elsif p_target_type = 'opportunity' then
    update public.opportunities set is_hidden = p_hidden where id = p_target_id::bigint;
  end if;
end $$;

create function private.report_content(p_target_type text, p_target_id text, p_reason text, p_details text)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_id bigint; v_open int;
begin
  v_me := private.require_member();
  if private.target_owner(p_target_type, p_target_id, v_me.college_id) is null then
    raise exception 'Content not found.' using errcode = 'P0002';
  end if;
  begin
    insert into public.reports (college_id, reporter_id, target_type, target_id, reason, details)
    values (v_me.college_id, v_me.id, p_target_type, p_target_id, p_reason, nullif(btrim(p_details), ''))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'You have already reported this. Moderators will review it.' using errcode = 'P0001';
  end;

  select count(distinct reporter_id) into v_open from public.reports
  where target_type = p_target_type and target_id = p_target_id and status = 'open';
  if v_open >= 3 then
    perform private.set_hidden(p_target_type, p_target_id, true);
  end if;

  if p_reason = 'ragging_harassment' then
    perform private.notify_mods(v_me.college_id, 'urgent_report',
      jsonb_build_object('report_id', v_id, 'target_type', p_target_type, 'target_id', p_target_id));
  end if;
  return v_id;
end $$;

create function private.moderate(p_target_type text, p_target_id text, p_action text, p_note text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me public.profiles; v_owner uuid; v_owner_profile public.profiles;
  v_status public.report_status; r record;
begin
  v_me := private.require_member();
  if not private.is_mod() then
    raise exception 'Moderators only.' using errcode = '42501';
  end if;
  if p_action not in ('hide','restore','dismiss','warn','restrict_7','restrict_30','unrestrict') then
    raise exception 'Unknown action.' using errcode = '22023';
  end if;
  v_owner := private.target_owner(p_target_type, p_target_id, v_me.college_id);
  if v_owner is null then
    raise exception 'Content not found.' using errcode = 'P0002';
  end if;
  select * into v_owner_profile from public.profiles where id = v_owner;

  if p_action in ('restrict_7','restrict_30','unrestrict') then
    if v_owner = v_me.id then
      raise exception 'You cannot restrict yourself.' using errcode = 'P0001';
    end if;
    if v_owner_profile.role in ('moderator','dept_admin','college_admin','super_admin')
       and v_me.role not in ('college_admin','super_admin') then
      raise exception 'Only a college admin can restrict a moderator or admin.' using errcode = '42501';
    end if;
    update public.profiles set restricted_until = case p_action
      when 'restrict_7' then now() + interval '7 days'
      when 'restrict_30' then now() + interval '30 days'
      else null end
    where id = v_owner;
    perform private.notify(v_owner, 'account_restricted',
      jsonb_build_object('action', p_action, 'note', p_note));
  end if;

  if p_action = 'hide' then
    perform private.set_hidden(p_target_type, p_target_id, true);
  elsif p_action in ('restore','dismiss') then
    perform private.set_hidden(p_target_type, p_target_id, false);
  elsif p_action = 'warn' then
    perform private.notify(v_owner, 'warning',
      jsonb_build_object('target_type', p_target_type, 'target_id', p_target_id, 'note', p_note));
  end if;

  v_status := case when p_action in ('dismiss','restore') then 'dismissed' else 'actioned' end;
  for r in
    update public.reports set status = v_status, reviewed_by = v_me.id, reviewed_at = now()
    where college_id = v_me.college_id and target_type = p_target_type and target_id = p_target_id and status = 'open'
    returning reporter_id
  loop
    perform private.notify(r.reporter_id, 'report_update', jsonb_build_object('status', v_status));
  end loop;

  insert into public.audit_log (college_id, actor_id, action, target, meta)
  values (v_me.college_id, v_me.id, 'moderate:' || p_action, p_target_type || ':' || p_target_id,
          jsonb_build_object('note', p_note, 'owner', v_owner));
end $$;

create function private.get_report_queue() returns table (
  target_type text, target_id text, report_count bigint, reasons text[], details text[],
  urgent boolean, first_reported_at timestamptz, content_title text, content_body text,
  question_id bigint, is_hidden boolean, author_id uuid, author_name text, author_roll_no text,
  author_join_year smallint, author_restricted_until timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  v_me := private.require_member();
  if not private.is_mod() then
    raise exception 'Moderators only.' using errcode = '42501';
  end if;
  return query
  with r as (
    select rp.target_type, rp.target_id, count(*) as n,
           array_agg(distinct rp.reason) as reasons,
           array_remove(array_agg(rp.details), null) as details,
           bool_or(rp.reason = 'ragging_harassment') as urgent,
           min(rp.created_at) as first_at
    from public.reports rp
    where rp.college_id = v_me.college_id and rp.status = 'open'
    group by rp.target_type, rp.target_id
  )
  select r.target_type, r.target_id, r.n, r.reasons, r.details, r.urgent, r.first_at,
         c.title, c.body, c.question_id, c.hidden, p.id, p.display_name, p.roll_no, p.join_year, p.restricted_until
  from r
  left join lateral (
    select q.title, q.body, q.id as question_id, q.is_hidden as hidden, q.author_id as owner
      from public.questions q
     where r.target_type = 'question' and q.id = (case when r.target_type = 'question' then r.target_id::bigint end)
    union all
    select null, a.body, a.question_id, a.is_hidden, a.author_id
      from public.answers a
     where r.target_type = 'answer' and a.id = (case when r.target_type = 'answer' then r.target_id::bigint end)
    union all
    select o.title, o.body, null, o.is_hidden, o.author_id
      from public.opportunities o
     where r.target_type = 'opportunity' and o.id = (case when r.target_type = 'opportunity' then r.target_id::bigint end)
    union all
    select pr.display_name, pr.bio, null, false, pr.id
      from public.profiles pr
     where r.target_type = 'profile' and pr.id::text = r.target_id
  ) c on true
  left join public.profiles p on p.id = c.owner
  order by r.urgent desc, r.first_at;
end $$;

-- ---------------------------------------------------------------------------
-- Feeds, search and leaderboard
-- ---------------------------------------------------------------------------
create function private.get_for_you(p_limit int, p_offset int) returns table (
  id bigint, title text, subject_id bigint, semester smallint, status public.question_status,
  answer_count int, is_anonymous boolean, created_at timestamptz, routed boolean, score real)
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  v_me := private.require_member();
  return query
  select q.id, q.title, q.subject_id, q.semester, q.status, q.answer_count, q.is_anonymous, q.created_at,
         (r.question_id is not null) as routed, coalesce(r.score, 0)::real as score
  from public.questions q
  join public.profiles ap on ap.id = q.author_id
  left join public.question_routes r on r.question_id = q.id and r.mentor_id = v_me.id
  where q.college_id = v_me.college_id and q.deleted_at is null and not q.is_hidden
    and q.status = 'open' and q.author_id <> v_me.id
    and q.created_at > now() - interval '60 days'
    and not exists (select 1 from public.answers a
                    where a.question_id = q.id and a.author_id = v_me.id and a.deleted_at is null)
    and (r.question_id is not null
         or (ap.join_year > v_me.join_year and q.subject_id in (
               select ps.subject_id from public.profile_subjects ps where ps.profile_id = v_me.id and ps.can_help)))
  order by (r.question_id is not null) desc, q.answer_count asc, q.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
end $$;

create function private.get_leaderboard(p_scope text, p_department_id bigint, p_join_year int, p_limit int)
returns table (
  rank bigint, profile_id uuid, display_name text, join_year smallint, role public.app_role,
  department_code text, avatar_path text, points bigint, accepted_count bigint, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  v_me := private.require_member();
  return query
  with totals as (
    select pe.profile_id as pid,
           sum(pe.points)::bigint as pts,
           (count(*) filter (where pe.kind = 'accepted')
            - count(*) filter (where pe.kind = 'reversal' and pe.source_kind = 'accepted'))::bigint as acc
    from public.point_events pe
    where pe.college_id = v_me.college_id
      and (p_scope = 'all' or pe.semester_key = private.semester_key())
    group by pe.profile_id
  ),
  ranked as (
    select rank() over (order by t.pts desc, t.acc desc) as rnk, t.pid, p.display_name as dn, p.join_year as jy,
           p.role as rl, d.code as dc, p.avatar_path as av, t.pts, t.acc
    from totals t
    join public.profiles p on p.id = t.pid
    left join public.departments d on d.id = p.department_id
    where (t.pts > 0 or t.acc > 0)
      and (p_department_id is null or p.department_id = p_department_id)
      and (p_join_year is null or p.join_year = p_join_year)
  )
  select ranked.rnk, ranked.pid, ranked.dn, ranked.jy, ranked.rl, ranked.dc, ranked.av, ranked.pts, ranked.acc,
         ranked.pid = v_me.id
  from ranked
  where ranked.rnk <= least(greatest(p_limit, 1), 100) or ranked.pid = v_me.id
  order by ranked.rnk, ranked.dn;
end $$;

-- Full-text + trigram search. SECURITY INVOKER: RLS on questions applies.
create function public.search_questions(
  p_q text default null, p_subject_id bigint default null, p_semester int default null,
  p_status text default null, p_year int default null, p_limit int default 20, p_offset int default 0)
returns table (
  id bigint, title text, excerpt text, subject_id bigint, semester smallint, status public.question_status,
  answer_count int, is_anonymous boolean, public_author_id uuid, created_at timestamptz, rank real)
language sql stable security invoker set search_path = '' as $$
  with params as (
    select nullif(btrim(p_q), '') as q,
           case when nullif(btrim(p_q), '') is null then null
                else websearch_to_tsquery('simple', btrim(p_q)) end as tsq
  )
  select q.id, q.title, left(q.body, 220), q.subject_id, q.semester, q.status, q.answer_count,
         q.is_anonymous, q.public_author_id, q.created_at,
         (case when params.q is null then 0
               else ts_rank(q.search, params.tsq) + extensions.similarity(q.title, params.q) end)::real
  from public.questions q, params
  where (params.q is null or q.search @@ params.tsq or q.title operator(extensions.%) params.q
         or q.title ilike '%' || params.q || '%')
    and (p_subject_id is null or q.subject_id = p_subject_id)
    and (p_semester is null or q.semester = p_semester)
    and (p_year is null or extract(year from q.created_at) = p_year)
    and (p_status is null
         or (p_status = 'unanswered' and q.status = 'open' and q.answer_count = 0)
         or (p_status = 'open' and q.status = 'open')
         or (p_status = 'solved' and q.status = 'solved'))
  order by 11 desc, q.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;

-- match_questions runs with the caller's rights and needs the embedding column.
grant select (embedding) on public.questions to authenticated;

-- Hybrid duplicate detection: 0.7 * cosine similarity + 0.3 * full-text rank. SECURITY INVOKER.
create function public.match_questions(
  query_embedding extensions.vector(384), query_text text default null,
  match_count int default 5, exclude_id bigint default null)
returns table (id bigint, title text, similarity real, answer_count int, status public.question_status)
language sql stable security invoker set search_path = '' as $$
  with nearest as (
    select q.id, q.title, q.answer_count, q.status, q.search,
           (1 - (q.embedding operator(extensions.<=>) query_embedding))::real as cos
    from public.questions q
    where q.embedding is not null and (exclude_id is null or q.id <> exclude_id)
    order by q.embedding operator(extensions.<=>) query_embedding
    limit 30
  )
  select n.id, n.title,
         (0.7 * n.cos + 0.3 * least(1, coalesce(case when nullif(btrim(query_text), '') is null then 0
              else ts_rank(n.search, websearch_to_tsquery('simple', query_text)) end, 0)))::real as similarity,
         n.answer_count, n.status
  from nearest n
  where n.cos > 0.55
  order by (n.answer_count > 0) desc, 3 desc
  limit least(greatest(match_count, 1), 10)
$$;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
create function private.import_roster(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me public.profiles; v_row jsonb; v_idx int := 0;
  v_roll text; v_name text; v_email text; v_dept bigint; v_year int; v_status text;
  v_inserted int := 0; v_updated int := 0; v_errors jsonb := '[]'; v_was_insert boolean;
begin
  v_me := private.require_member();
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 5000 then
    raise exception 'Send up to 5000 rows at a time.' using errcode = '22023';
  end if;

  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_idx := v_idx + 1;
    v_roll := upper(btrim(v_row ->> 'roll_no'));
    v_name := btrim(v_row ->> 'full_name');
    v_email := lower(nullif(btrim(v_row ->> 'college_email'), ''));
    v_status := coalesce(nullif(lower(btrim(v_row ->> 'status')), ''), 'active');
    v_year := case when (v_row ->> 'join_year') ~ '^\s*\d{4}\s*$' then (v_row ->> 'join_year')::int end;
    select d.id into v_dept from public.departments d
     where d.college_id = v_me.college_id and upper(d.code) = upper(btrim(v_row ->> 'dept_code'));

    if v_roll is null or char_length(v_roll) < 3 then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'Missing roll number');
    elsif v_name is null or v_name = '' then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Missing name');
    elsif v_year is null or v_year < 2000 or v_year > 2100 then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Invalid join year');
    elsif v_dept is null then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Unknown department code');
    elsif v_status not in ('active','alumni','left') then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Status must be active, alumni or left');
    elsif v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'roll_no', v_roll, 'error', 'Invalid email');
    else
      insert into public.roster (college_id, roll_no, full_name, college_email, department_id, join_year, status)
      values (v_me.college_id, v_roll, left(v_name, 120), v_email, v_dept, v_year, v_status)
      on conflict (college_id, roll_no) do update
        set full_name = excluded.full_name, college_email = excluded.college_email,
            department_id = excluded.department_id, join_year = excluded.join_year, status = excluded.status
      returning (xmax = 0) into v_was_insert;
      if v_was_insert then v_inserted := v_inserted + 1; else v_updated := v_updated + 1; end if;
    end if;
  end loop;

  -- Keep activated profiles in sync with the roster.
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

create function private.set_user_role(p_profile uuid, p_role public.app_role) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_target public.profiles;
begin
  v_me := private.require_member();
  select * into v_target from public.profiles where id = p_profile and college_id = v_me.college_id;
  if not found then
    raise exception 'Profile not found.' using errcode = 'P0002';
  end if;
  if p_profile = v_me.id then
    raise exception 'You cannot change your own role.' using errcode = 'P0001';
  end if;
  if p_role = 'super_admin' or v_target.role = 'super_admin' then
    raise exception 'Super admin roles are managed by the Batch Wise team.' using errcode = '42501';
  end if;
  if v_me.role = 'dept_admin' then
    if v_target.department_id is distinct from v_me.department_id
       or p_role not in ('student','moderator','faculty','alumni')
       or v_target.role in ('dept_admin','college_admin') then
      raise exception 'Department admins can only manage students, moderators and faculty in their department.'
        using errcode = '42501';
    end if;
  elsif v_me.role not in ('college_admin','super_admin') then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  update public.profiles set role = p_role where id = p_profile;
  insert into public.audit_log (college_id, actor_id, action, target, meta)
  values (v_me.college_id, v_me.id, 'set_role', 'profile:' || p_profile,
          jsonb_build_object('from', v_target.role, 'to', p_role));
end $$;

create function private.get_admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles; v_c bigint; v_result jsonb;
begin
  v_me := private.require_member();
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  v_c := v_me.college_id;
  select jsonb_build_object(
    'roster_total', (select count(*) from public.roster where college_id = v_c),
    'activated', (select count(*) from public.profiles where college_id = v_c),
    'weekly_active', (select count(*) from public.profiles
                      where college_id = v_c and last_active_at > now() - interval '7 days'),
    'questions_total', (select count(*) from public.questions where college_id = v_c and deleted_at is null),
    'questions_7d', (select count(*) from public.questions
                     where college_id = v_c and deleted_at is null and created_at > now() - interval '7 days'),
    'answers_7d', (select count(*) from public.answers
                   where college_id = v_c and deleted_at is null and created_at > now() - interval '7 days'),
    'answered_within_24h_pct', (
      select round(100.0 * count(*) filter (where exists (
               select 1 from public.answers a where a.question_id = q.id and a.deleted_at is null
                 and a.created_at <= q.created_at + interval '24 hours')) / nullif(count(*), 0), 1)
      from public.questions q
      where q.college_id = v_c and q.deleted_at is null and q.created_at > now() - interval '30 days'
        and q.created_at < now() - interval '24 hours'),
    'accepted_pct', (
      select round(100.0 * count(*) filter (where status = 'solved') / nullif(count(*), 0), 1)
      from public.questions where college_id = v_c and deleted_at is null and answer_count > 0),
    'seniors_answering', (select count(distinct author_id) from public.answers
                          where college_id = v_c and deleted_at is null and created_at > now() - interval '30 days'),
    'open_reports', (select count(*) from public.reports where college_id = v_c and status = 'open'),
    'urgent_reports_over_4h', (select count(*) from public.reports
                               where college_id = v_c and status = 'open' and reason = 'ragging_harassment'
                                 and created_at < now() - interval '4 hours'))
  into v_result;
  return v_result;
end $$;

-- ---------------------------------------------------------------------------
-- Grants on private implementations, then public SECURITY INVOKER wrappers
-- ---------------------------------------------------------------------------
revoke all on all functions in schema private from public;
grant execute on function
  private.my_college(), private.my_role(), private.is_mod(), private.is_admin(),
  private.semester_key(timestamptz), private.ist_day_start(),
  private.assert_no_contact_info(text, boolean),
  private.get_my_profile(), private.is_my_question(bigint), private.get_profile_stats(uuid),
  private.accept_answer(bigint), private.vote_answer(bigint, boolean), private.flag_outdated(bigint, boolean),
  private.faculty_verify(bigint, boolean), private.delete_question(bigint), private.delete_answer(bigint),
  private.report_content(text, text, text, text), private.moderate(text, text, text, text),
  private.get_report_queue(), private.get_for_you(int, int), private.get_leaderboard(text, bigint, int, int),
  private.import_roster(jsonb), private.set_user_role(uuid, public.app_role), private.get_admin_stats()
  to authenticated;

create function public.get_my_profile() returns jsonb
language sql stable security invoker set search_path = '' as $$ select private.get_my_profile() $$;
create function public.is_my_question(p_question_id bigint) returns boolean
language sql stable security invoker set search_path = '' as $$ select private.is_my_question(p_question_id) $$;
create function public.get_profile_stats(p_profile uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$ select private.get_profile_stats(p_profile) $$;
create function public.accept_answer(p_answer_id bigint) returns jsonb
language sql security invoker set search_path = '' as $$ select private.accept_answer(p_answer_id) $$;
create function public.vote_answer(p_answer_id bigint, p_on boolean) returns jsonb
language sql security invoker set search_path = '' as $$ select private.vote_answer(p_answer_id, p_on) $$;
create function public.flag_outdated(p_answer_id bigint, p_on boolean) returns jsonb
language sql security invoker set search_path = '' as $$ select private.flag_outdated(p_answer_id, p_on) $$;
create function public.faculty_verify(p_answer_id bigint, p_on boolean) returns void
language sql security invoker set search_path = '' as $$ select private.faculty_verify(p_answer_id, p_on) $$;
create function public.delete_question(p_question_id bigint) returns void
language sql security invoker set search_path = '' as $$ select private.delete_question(p_question_id) $$;
create function public.delete_answer(p_answer_id bigint) returns void
language sql security invoker set search_path = '' as $$ select private.delete_answer(p_answer_id) $$;
create function public.report_content(p_target_type text, p_target_id text, p_reason text, p_details text default null)
returns bigint
language sql security invoker set search_path = '' as $$
  select private.report_content(p_target_type, p_target_id, p_reason, p_details) $$;
create function public.moderate(p_target_type text, p_target_id text, p_action text, p_note text default null)
returns void
language sql security invoker set search_path = '' as $$
  select private.moderate(p_target_type, p_target_id, p_action, p_note) $$;
create function public.get_report_queue() returns table (
  target_type text, target_id text, report_count bigint, reasons text[], details text[],
  urgent boolean, first_reported_at timestamptz, content_title text, content_body text,
  question_id bigint, is_hidden boolean, author_id uuid, author_name text, author_roll_no text,
  author_join_year smallint, author_restricted_until timestamptz)
language sql stable security invoker set search_path = '' as $$ select * from private.get_report_queue() $$;
create function public.get_for_you(p_limit int default 20, p_offset int default 0) returns table (
  id bigint, title text, subject_id bigint, semester smallint, status public.question_status,
  answer_count int, is_anonymous boolean, created_at timestamptz, routed boolean, score real)
language sql stable security invoker set search_path = '' as $$ select * from private.get_for_you(p_limit, p_offset) $$;
create function public.get_leaderboard(p_scope text default 'semester', p_department_id bigint default null,
  p_join_year int default null, p_limit int default 20)
returns table (
  rank bigint, profile_id uuid, display_name text, join_year smallint, role public.app_role,
  department_code text, avatar_path text, points bigint, accepted_count bigint, is_me boolean)
language sql stable security invoker set search_path = '' as $$
  select * from private.get_leaderboard(p_scope, p_department_id, p_join_year, p_limit) $$;
create function public.import_roster(p_rows jsonb) returns jsonb
language sql security invoker set search_path = '' as $$ select private.import_roster(p_rows) $$;
create function public.set_user_role(p_profile uuid, p_role public.app_role) returns void
language sql security invoker set search_path = '' as $$ select private.set_user_role(p_profile, p_role) $$;
create function public.get_admin_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$ select private.get_admin_stats() $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.get_my_profile(), public.is_my_question(bigint), public.get_profile_stats(uuid),
  public.accept_answer(bigint), public.vote_answer(bigint, boolean), public.flag_outdated(bigint, boolean),
  public.faculty_verify(bigint, boolean), public.delete_question(bigint), public.delete_answer(bigint),
  public.report_content(text, text, text, text), public.moderate(text, text, text, text),
  public.get_report_queue(), public.get_for_you(int, int), public.get_leaderboard(text, bigint, int, int),
  public.search_questions(text, bigint, int, text, int, int, int),
  public.match_questions(extensions.vector, text, int, bigint),
  public.import_roster(jsonb), public.set_user_role(uuid, public.app_role), public.get_admin_stats()
  to authenticated;
