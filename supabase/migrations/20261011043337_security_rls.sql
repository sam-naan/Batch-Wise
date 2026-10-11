-- Batch Wise: helper functions, Row Level Security and column-level grants.
-- Identity comes from public.profiles (written only by the activation Edge Function and
-- admin RPCs), never from user-editable JWT metadata.

-- ---------------------------------------------------------------------------
-- Helpers (private schema is not exposed through the Data API)
-- SECURITY DEFINER so they can read profiles without recursing into its RLS.
-- ---------------------------------------------------------------------------
create function private.my_college() returns bigint
language sql stable security definer set search_path = '' as $$
  select p.college_id from public.profiles p where p.id = (select auth.uid())
$$;

create function private.my_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = (select auth.uid())
$$;

create function private.is_mod() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select p.role in ('moderator','dept_admin','college_admin','super_admin')
    from public.profiles p where p.id = (select auth.uid())), false)
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select p.role in ('dept_admin','college_admin','super_admin')
    from public.profiles p where p.id = (select auth.uid())), false)
$$;

-- Academic half-year used for semester leaderboards: Jul-Dec = ODD, Jan-Jun = EVEN (IST).
create function private.semester_key(p_ts timestamptz default now()) returns text
language sql stable set search_path = '' as $$
  select to_char(p_ts at time zone 'Asia/Kolkata', 'YYYY') ||
         case when extract(month from p_ts at time zone 'Asia/Kolkata') >= 7 then '-ODD' else '-EVEN' end
$$;

create function private.ist_day_start() returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated, service_role;
grant execute on function private.my_college(), private.my_role(), private.is_mod(),
  private.is_admin(), private.semester_key(timestamptz), private.ist_day_start()
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table public.colleges enable row level security;
alter table public.departments enable row level security;
alter table public.roster enable row level security;
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.profile_subjects enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.answer_votes enable row level security;
alter table public.answer_outdated_flags enable row level security;
alter table public.question_routes enable row level security;
alter table public.point_events enable row level security;
alter table public.opportunities enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;
alter table private.otp_codes enable row level security;
alter table private.rate_limits enable row level security;

-- Start from zero privileges for API roles, then grant exactly what each table needs.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all tables in schema private from anon, authenticated;

-- ---------------------------------------------------------------------------
-- colleges: public directory info
-- ---------------------------------------------------------------------------
grant select (id, name, slug, email_domain) on public.colleges to anon;
grant select on public.colleges to authenticated;
grant update (name, email_domain, roll_pattern, settings) on public.colleges to authenticated;

create policy colleges_read on public.colleges for select to anon, authenticated using (true);
create policy colleges_admin_update on public.colleges for update to authenticated
  using (id = (select private.my_college()) and (select private.my_role()) in ('college_admin','super_admin'))
  with check (id = (select private.my_college()));

-- ---------------------------------------------------------------------------
-- departments & subjects: readable within college, managed by admins
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.departments to authenticated;
create policy departments_read on public.departments for select to authenticated
  using (college_id = (select private.my_college()));
create policy departments_admin_insert on public.departments for insert to authenticated
  with check (college_id = (select private.my_college()) and (select private.is_admin()));
create policy departments_admin_update on public.departments for update to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()))
  with check (college_id = (select private.my_college()));
create policy departments_admin_delete on public.departments for delete to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()));

grant select, insert, update, delete on public.subjects to authenticated;
create policy subjects_read on public.subjects for select to authenticated
  using (college_id = (select private.my_college()));
create policy subjects_admin_insert on public.subjects for insert to authenticated
  with check (college_id = (select private.my_college()) and (select private.is_admin()));
create policy subjects_admin_update on public.subjects for update to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()))
  with check (college_id = (select private.my_college()));
create policy subjects_admin_delete on public.subjects for delete to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- roster: admins of the same college only
-- ---------------------------------------------------------------------------
grant select, update, delete on public.roster to authenticated;
create policy roster_admin_read on public.roster for select to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()));
create policy roster_admin_update on public.roster for update to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()))
  with check (college_id = (select private.my_college()));
create policy roster_admin_delete on public.roster for delete to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()) and activated_at is null);

-- ---------------------------------------------------------------------------
-- profiles: same college; roll_no column is never granted (public_roll_no is opt-in)
-- ---------------------------------------------------------------------------
grant select (id, college_id, display_name, department_id, join_year, role, bio, avatar_path,
  show_roll_no, public_roll_no, restricted_until, last_active_at, created_at, updated_at)
  on public.profiles to authenticated;
grant update (display_name, bio, avatar_path, show_roll_no) on public.profiles to authenticated;

create policy profiles_read on public.profiles for select to authenticated
  using (college_id = (select private.my_college()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- profile_subjects: readable in college, each user manages their own
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.profile_subjects to authenticated;
create policy profile_subjects_read on public.profile_subjects for select to authenticated
  using (exists (select 1 from public.subjects s
                 where s.id = subject_id and s.college_id = (select private.my_college())));
create policy profile_subjects_insert_own on public.profile_subjects for insert to authenticated
  with check (profile_id = (select auth.uid()) and exists (
    select 1 from public.subjects s where s.id = subject_id and s.college_id = (select private.my_college())));
create policy profile_subjects_update_own on public.profile_subjects for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create policy profile_subjects_delete_own on public.profile_subjects for delete to authenticated
  using (profile_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- questions: author_id is NOT readable by API roles (anonymous asking).
-- Use public_author_id (null when anonymous) and is_my_question().
-- ---------------------------------------------------------------------------
grant select (id, college_id, is_anonymous, public_author_id, title, body, subject_id, semester, status,
  accepted_answer_id, answer_count, view_count, is_hidden, search, created_at, updated_at, deleted_at)
  on public.questions to authenticated;
grant insert (college_id, is_anonymous, title, body, subject_id, semester) on public.questions to authenticated;
grant update (title, body, subject_id, semester) on public.questions to authenticated;

create policy questions_read on public.questions for select to authenticated
  using (college_id = (select private.my_college()) and deleted_at is null
         and (not is_hidden or author_id = (select auth.uid()) or (select private.is_mod())));
create policy questions_insert_own on public.questions for insert to authenticated
  with check (author_id = (select auth.uid()) and college_id = (select private.my_college()));
create policy questions_update_own on public.questions for update to authenticated
  using (author_id = (select auth.uid()) and deleted_at is null)
  with check (author_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- answers
-- ---------------------------------------------------------------------------
grant select on public.answers to authenticated;
grant insert (question_id, body, ai_assisted) on public.answers to authenticated;
grant update (body) on public.answers to authenticated;

create policy answers_read on public.answers for select to authenticated
  using (college_id = (select private.my_college()) and deleted_at is null
         and (not is_hidden or author_id = (select auth.uid()) or (select private.is_mod()))
         and exists (select 1 from public.questions q where q.id = question_id));
create policy answers_insert_own on public.answers for insert to authenticated
  with check (author_id = (select auth.uid()) and college_id = (select private.my_college()));
create policy answers_update_own on public.answers for update to authenticated
  using (author_id = (select auth.uid()) and deleted_at is null)
  with check (author_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- votes, outdated flags, routes, points: read own rows; writes only via RPCs
-- ---------------------------------------------------------------------------
grant select on public.answer_votes, public.answer_outdated_flags, public.question_routes, public.point_events
  to authenticated;
create policy answer_votes_read_own on public.answer_votes for select to authenticated
  using (voter_id = (select auth.uid()));
create policy outdated_flags_read_own on public.answer_outdated_flags for select to authenticated
  using (user_id = (select auth.uid()));
create policy question_routes_read_own on public.question_routes for select to authenticated
  using (mentor_id = (select auth.uid()));
create policy point_events_read_own on public.point_events for select to authenticated
  using (profile_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- opportunities
-- ---------------------------------------------------------------------------
grant select on public.opportunities to authenticated;
grant insert (college_id, type, title, body, apply_url, deadline, department_id) on public.opportunities to authenticated;
grant update (type, title, body, apply_url, deadline, department_id) on public.opportunities to authenticated;
grant delete on public.opportunities to authenticated;

create policy opportunities_read on public.opportunities for select to authenticated
  using (college_id = (select private.my_college())
         and ((not is_hidden and expires_at > now()) or author_id = (select auth.uid()) or (select private.is_mod())));
create policy opportunities_insert_own on public.opportunities for insert to authenticated
  with check (author_id = (select auth.uid()) and college_id = (select private.my_college()));
create policy opportunities_update_own on public.opportunities for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy opportunities_delete on public.opportunities for delete to authenticated
  using (author_id = (select auth.uid())
         or (college_id = (select private.my_college()) and (select private.is_mod())));

-- ---------------------------------------------------------------------------
-- reports: insert via report_content RPC; reporters see their own, mods see college
-- ---------------------------------------------------------------------------
grant select on public.reports to authenticated;
create policy reports_read on public.reports for select to authenticated
  using (reporter_id = (select auth.uid())
         or (college_id = (select private.my_college()) and (select private.is_mod())));

-- ---------------------------------------------------------------------------
-- notifications: own only; may mark read and delete
-- ---------------------------------------------------------------------------
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy notifications_read_own on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_delete_own on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- audit_log: admins of the college
-- ---------------------------------------------------------------------------
grant select on public.audit_log to authenticated;
create policy audit_log_admin_read on public.audit_log for select to authenticated
  using (college_id = (select private.my_college()) and (select private.is_admin()));

-- Sequences are only used by identity columns of tables API roles can insert into.
revoke all on all sequences in schema public from anon;
