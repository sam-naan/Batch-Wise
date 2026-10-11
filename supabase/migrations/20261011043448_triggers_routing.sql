-- Batch Wise: integrity triggers, safety checks, notifications and question routing.

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create function private.notify(p_user uuid, p_type text, p_payload jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, payload) values (p_user, p_type, coalesce(p_payload, '{}'));
$$;

-- Blocks phone numbers, UPI IDs and (optionally) email addresses in user content.
-- Juniors' safety: contact happens only if the junior chooses to share it privately.
create function private.assert_no_contact_info(p_text text, p_allow_email boolean default false) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if p_text is null or p_text = '' then
    return;
  end if;
  if p_text ~ '(^|[^0-9])(\+?91[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5}([^0-9]|$)' then
    raise exception 'Please remove the phone number. For safety, contact details are not allowed in posts.'
      using errcode = 'P0001', hint = 'contact_info';
  end if;
  if p_text ~* '(^|[^a-z0-9._-])[a-z0-9._-]{2,64}@(ok[a-z]+|ybl|ibl|axl|paytm|upi|apl|yapl|pt[a-z]+|ikwik|fbl|wa[a-z]+|icici|hdfcbank|sbi|axisbank|kotak|barodampay|aubank|idfcbank|rbl|freecharge|abfspay|naviaxis|superyes|yesbank|airtel|jio|postbank|dbs|indus|federal|axisb|kbl|cnrb|unionbank|pnb|boi|mahb|ubi|idbi|iob|uco|psb)([^a-z0-9.]|$)' then
    raise exception 'Please remove the UPI ID. Never share payment details here.'
      using errcode = 'P0001', hint = 'contact_info';
  end if;
  if not p_allow_email and p_text ~* '[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}' then
    raise exception 'Please remove the email address. For safety, contact details are not allowed in posts.'
      using errcode = 'P0001', hint = 'contact_info';
  end if;
end $$;

create function private.assert_can_post(p_profile uuid) returns public.profiles
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.profiles;
begin
  select * into v_me from public.profiles where id = p_profile;
  if not found then
    raise exception 'Your account is not set up yet.' using errcode = '42501';
  end if;
  if v_me.restricted_until is not null and v_me.restricted_until > now() then
    raise exception 'Your account is restricted until %. Contact a moderator if you think this is a mistake.',
      to_char(v_me.restricted_until at time zone 'Asia/Kolkata', 'DD Mon YYYY HH24:MI')
      using errcode = '42501';
  end if;
  return v_me;
end $$;

-- ---------------------------------------------------------------------------
-- Questions
-- ---------------------------------------------------------------------------
create function private.questions_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_subject public.subjects;
begin
  v_me := private.assert_can_post(new.author_id);
  if new.is_anonymous and v_me.role = 'alumni' then
    raise exception 'Alumni cannot ask anonymously.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.questions
      where author_id = new.author_id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'You can post up to 10 questions a day. Try searching for an existing answer.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;
  if new.subject_id is not null then
    select * into v_subject from public.subjects where id = new.subject_id and college_id = new.college_id;
    if not found then
      raise exception 'Unknown subject.' using errcode = '23503';
    end if;
    new.semester := coalesce(new.semester, v_subject.semester);
  end if;
  new.title := btrim(new.title);
  new.body := nullif(btrim(new.body), '');
  perform private.assert_no_contact_info(new.title);
  perform private.assert_no_contact_info(new.body);
  update public.profiles set last_active_at = now() where id = new.author_id;
  return new;
end $$;

create function private.questions_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.title, coalesce(new.body, ''), coalesce(new.subject_id, 0), coalesce(new.semester, 0))
     is distinct from (old.title, coalesce(old.body, ''), coalesce(old.subject_id, 0), coalesce(old.semester, 0)) then
    if old.created_at < now() - interval '24 hours' then
      raise exception 'Questions can be edited for 24 hours after posting.' using errcode = 'P0001';
    end if;
    new.title := btrim(new.title);
    new.body := nullif(btrim(new.body), '');
    perform private.assert_no_contact_info(new.title);
    perform private.assert_no_contact_info(new.body);
    if new.title is distinct from old.title or new.body is distinct from old.body then
      new.embedding := null; -- re-embedded by the client after edit
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger questions_before_insert before insert on public.questions
  for each row execute function private.questions_before_insert();
create trigger questions_before_update before update on public.questions
  for each row execute function private.questions_before_update();

-- ---------------------------------------------------------------------------
-- Routing: pick the seniors best placed to answer
-- score = 3*can_help + 2*took + 1.5*ln(1+accepted in subject) + 0.5*active_14d - 1*open unanswered routes
-- ---------------------------------------------------------------------------
create function private.route_question(p_question_id bigint, p_limit int default 5) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_q public.questions;
  v_asker public.profiles;
  v_count int := 0;
  v_pass int;
begin
  select * into v_q from public.questions where id = p_question_id and deleted_at is null and not is_hidden;
  if not found or v_q.status <> 'open' then
    return 0;
  end if;
  select * into v_asker from public.profiles where id = v_q.author_id;

  for v_pass in 1..2 loop
    with candidates as (
      select p.id,
        (  3.0 * (exists (select 1 from public.profile_subjects ps
                          where ps.profile_id = p.id and ps.subject_id = v_q.subject_id and ps.can_help))::int
         + 2.0 * (exists (select 1 from public.profile_subjects ps
                          where ps.profile_id = p.id and ps.subject_id = v_q.subject_id))::int
         + 1.5 * ln(1 + (select count(*) from public.answers a join public.questions q2 on q2.id = a.question_id
                         where a.author_id = p.id and a.is_accepted and a.deleted_at is null
                           and (v_q.subject_id is null or q2.subject_id = v_q.subject_id)))
         + 0.5 * (p.last_active_at > now() - interval '14 days')::int
         - 1.0 * (select count(*) from public.question_routes r
                  join public.questions q3 on q3.id = r.question_id
                  where r.mentor_id = p.id and q3.status = 'open' and q3.deleted_at is null
                    and not exists (select 1 from public.answers a2
                                    where a2.question_id = r.question_id and a2.author_id = p.id))
        )::real as score
      from public.profiles p
      where p.college_id = v_q.college_id
        and p.id <> v_q.author_id
        and p.join_year < v_asker.join_year
        and (p.restricted_until is null or p.restricted_until < now())
        and not exists (select 1 from public.question_routes r where r.question_id = v_q.id and r.mentor_id = p.id)
    ),
    picked as (
      select c.id, c.score from candidates c
      where case when v_pass = 1 and v_q.subject_id is not null then c.score >= 2.0 else c.score > 0 end
      order by c.score desc, random()
      limit p_limit
    ),
    ins as (
      insert into public.question_routes (question_id, mentor_id, score, notified_at)
      select v_q.id, picked.id, picked.score, now() from picked
      returning mentor_id
    )
    insert into public.notifications (user_id, type, payload)
    select ins.mentor_id, 'routed_question',
           jsonb_build_object('question_id', v_q.id, 'title', v_q.title, 'subject_id', v_q.subject_id)
    from ins;
    get diagnostics v_count = row_count;
    exit when v_count > 0 or v_q.subject_id is null;
  end loop;
  return v_count;
end $$;

create function private.questions_after_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.route_question(new.id);
  return null;
end $$;

create trigger questions_after_insert after insert on public.questions
  for each row execute function private.questions_after_insert();

-- Questions without answers after 48 h go to the next 5 seniors (called by pg_cron).
create function private.reroute_stale_questions() returns int
language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_total int := 0;
begin
  for v_id in
    select q.id from public.questions q
    where q.status = 'open' and q.answer_count = 0 and q.deleted_at is null and not q.is_hidden
      and q.created_at < now() - interval '48 hours'
      and q.created_at > now() - interval '30 days'
      and coalesce((select max(r.created_at) from public.question_routes r where r.question_id = q.id), q.created_at)
          < now() - interval '48 hours'
      and (select count(*) from public.question_routes r where r.question_id = q.id) < 15
  loop
    v_total := v_total + private.route_question(v_id);
  end loop;
  return v_total;
end $$;

-- ---------------------------------------------------------------------------
-- Answers
-- ---------------------------------------------------------------------------
create function private.answers_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_q public.questions;
begin
  perform private.assert_can_post(new.author_id);
  select * into v_q from public.questions where id = new.question_id and deleted_at is null;
  if not found or (v_q.is_hidden and not private.is_mod()) then
    raise exception 'This question is no longer available.' using errcode = 'P0001';
  end if;
  if v_q.status = 'closed' then
    raise exception 'This question is closed for new answers.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.answers
      where author_id = new.author_id and created_at > now() - interval '24 hours') >= 50 then
    raise exception 'You can post up to 50 answers a day.' using errcode = 'P0001', hint = 'rate_limited';
  end if;
  new.college_id := v_q.college_id;
  new.body := btrim(new.body);
  perform private.assert_no_contact_info(new.body);
  return new;
end $$;

create function private.answers_after_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_q public.questions;
begin
  update public.questions set answer_count = answer_count + 1 where id = new.question_id
    returning * into v_q;
  update public.profiles set last_active_at = now() where id = new.author_id;
  if v_q.author_id <> new.author_id then
    perform private.notify(v_q.author_id, 'new_answer',
      jsonb_build_object('question_id', v_q.id, 'answer_id', new.id, 'title', v_q.title));
  end if;
  return null;
end $$;

create function private.answers_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.body is distinct from old.body then
    new.body := btrim(new.body);
    perform private.assert_no_contact_info(new.body);
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger answers_before_insert before insert on public.answers
  for each row execute function private.answers_before_insert();
create trigger answers_after_insert after insert on public.answers
  for each row execute function private.answers_after_insert();
create trigger answers_before_update before update on public.answers
  for each row execute function private.answers_before_update();

-- ---------------------------------------------------------------------------
-- Opportunities and profiles
-- ---------------------------------------------------------------------------
create function private.opportunities_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.assert_can_post(new.author_id);
    if (select count(*) from public.opportunities
        where author_id = new.author_id and created_at > now() - interval '24 hours') >= 5 then
      raise exception 'You can post up to 5 opportunities a day.' using errcode = 'P0001', hint = 'rate_limited';
    end if;
    if new.deadline is not null then
      new.expires_at := least(new.expires_at, (new.deadline + 1)::timestamptz);
    end if;
  end if;
  if new.department_id is not null and not exists (
    select 1 from public.departments d where d.id = new.department_id and d.college_id = new.college_id) then
    raise exception 'Unknown department.' using errcode = '23503';
  end if;
  new.title := btrim(new.title);
  -- Opportunities may include a recruiter email, but never phone numbers or UPI IDs.
  perform private.assert_no_contact_info(new.title, true);
  perform private.assert_no_contact_info(new.body, true);
  return new;
end $$;

create trigger opportunities_before_write before insert or update on public.opportunities
  for each row execute function private.opportunities_before_write();

create function private.profiles_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.bio is distinct from old.bio then
    new.bio := nullif(btrim(new.bio), '');
    perform private.assert_no_contact_info(new.bio);
  end if;
  if new.display_name is distinct from old.display_name then
    new.display_name := btrim(new.display_name);
    perform private.assert_no_contact_info(new.display_name);
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_before_update before update on public.profiles
  for each row execute function private.profiles_before_update();

revoke all on all functions in schema private from public;
grant execute on function private.my_college(), private.my_role(), private.is_mod(),
  private.is_admin(), private.semester_key(timestamptz), private.ist_day_start()
  to authenticated, service_role;
-- Invoker-rights update triggers run as the API user and need the content check.
grant execute on function private.assert_no_contact_info(text, boolean) to authenticated, service_role;
