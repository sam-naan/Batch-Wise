-- Batch Wise: core schema
-- Conventions: bigint identity ids, uuid user ids (auth.users), timestamptz everywhere,
-- soft delete with deleted_at, every FK indexed, RLS on every table in public (see next migration).

create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

create type public.app_role as enum ('student','alumni','moderator','faculty','dept_admin','college_admin','super_admin');
create type public.question_status as enum ('open','solved','closed');
create type public.report_status as enum ('open','actioned','dismissed');
create type public.opp_type as enum ('internship_referral','hackathon_team','club_recruitment','project_help','event_volunteers','other');

-- ---------------------------------------------------------------------------
-- Colleges, departments, roster
-- ---------------------------------------------------------------------------
create table public.colleges (
  id bigint generated always as identity primary key,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  email_domain text,
  roll_pattern text,
  settings jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.departments (
  id bigint generated always as identity primary key,
  college_id bigint not null references public.colleges(id) on delete cascade,
  code text not null check (char_length(code) between 1 and 16),
  name text not null check (char_length(name) between 2 and 120),
  unique (college_id, code)
);

create table public.roster (
  id bigint generated always as identity primary key,
  college_id bigint not null references public.colleges(id) on delete cascade,
  roll_no text not null check (roll_no = upper(roll_no) and char_length(roll_no) between 3 and 32),
  full_name text not null check (char_length(full_name) between 1 and 120),
  college_email text check (college_email is null or college_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  department_id bigint references public.departments(id) on delete set null,
  join_year smallint not null check (join_year between 2000 and 2100),
  status text not null default 'active' check (status in ('active','alumni','left')),
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  unique (college_id, roll_no)
);
create index roster_department_id_idx on public.roster (department_id);
create index roster_college_email_idx on public.roster (lower(college_email));

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  college_id bigint not null references public.colleges(id),
  roster_id bigint unique references public.roster(id) on delete set null,
  roll_no text not null,
  display_name text not null check (char_length(display_name) between 1 and 60),
  department_id bigint references public.departments(id) on delete set null,
  join_year smallint not null,
  role public.app_role not null default 'student',
  bio text check (char_length(bio) <= 280),
  avatar_path text,
  show_roll_no boolean not null default false,
  -- roll number is only readable by others when the owner opts in
  public_roll_no text generated always as (case when show_roll_no then roll_no end) stored,
  restricted_until timestamptz,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_college_join_year_idx on public.profiles (college_id, join_year);
create index profiles_department_id_idx on public.profiles (department_id);

-- ---------------------------------------------------------------------------
-- Subjects
-- ---------------------------------------------------------------------------
create table public.subjects (
  id bigint generated always as identity primary key,
  college_id bigint not null references public.colleges(id) on delete cascade,
  department_id bigint references public.departments(id) on delete set null, -- null = college-wide topic
  code text,
  name text not null check (char_length(name) between 2 and 80),
  semester smallint check (semester between 1 and 10),
  kind text not null default 'course' check (kind in ('course','topic')),
  unique (college_id, name)
);
create index subjects_department_id_idx on public.subjects (department_id);

create table public.profile_subjects (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  subject_id bigint not null references public.subjects(id) on delete cascade,
  can_help boolean not null default true,
  primary key (profile_id, subject_id)
);
create index profile_subjects_subject_id_idx on public.profile_subjects (subject_id);

-- ---------------------------------------------------------------------------
-- Questions and answers
-- ---------------------------------------------------------------------------
create table public.questions (
  id bigint generated always as identity primary key,
  college_id bigint not null references public.colleges(id),
  author_id uuid not null default auth.uid() references public.profiles(id),
  is_anonymous boolean not null default false,
  -- What other students may see. author_id itself is never granted to API roles.
  public_author_id uuid generated always as (case when is_anonymous then null else author_id end) stored
    references public.profiles(id),
  title text not null check (char_length(title) between 10 and 160),
  body text check (char_length(body) <= 5000),
  subject_id bigint references public.subjects(id) on delete set null,
  semester smallint check (semester between 1 and 10),
  status public.question_status not null default 'open',
  accepted_answer_id bigint,
  answer_count int not null default 0,
  view_count int not null default 0,
  is_hidden boolean not null default false,
  embedding extensions.vector(384),
  search tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(body, '')), 'B')) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index questions_feed_idx on public.questions (college_id, created_at desc) where deleted_at is null;
create index questions_subject_id_idx on public.questions (subject_id);
create index questions_author_id_idx on public.questions (author_id);
create index questions_public_author_id_idx on public.questions (public_author_id);
create index questions_accepted_answer_id_idx on public.questions (accepted_answer_id);
create index questions_search_idx on public.questions using gin (search);
create index questions_title_trgm_idx on public.questions using gin (title extensions.gin_trgm_ops);
create index questions_embedding_idx on public.questions using hnsw (embedding extensions.vector_cosine_ops);

create table public.answers (
  id bigint generated always as identity primary key,
  question_id bigint not null references public.questions(id) on delete cascade,
  college_id bigint not null references public.colleges(id),
  author_id uuid not null default auth.uid() references public.profiles(id),
  body text not null check (char_length(body) between 5 and 8000),
  is_accepted boolean not null default false,
  is_faculty_verified boolean not null default false,
  ai_assisted boolean not null default false,
  upvotes int not null default 0,
  outdated_count int not null default 0,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index answers_question_id_idx on public.answers (question_id);
create index answers_author_id_idx on public.answers (author_id);
create index answers_college_id_idx on public.answers (college_id);
create unique index answers_one_accepted_per_question on public.answers (question_id) where is_accepted;
alter table public.questions add constraint questions_accepted_answer_fk
  foreign key (accepted_answer_id) references public.answers(id) on delete set null;

create table public.answer_votes (
  answer_id bigint not null references public.answers(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, voter_id)
);
create index answer_votes_voter_id_idx on public.answer_votes (voter_id);

create table public.answer_outdated_flags (
  answer_id bigint not null references public.answers(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, user_id)
);
create index answer_outdated_flags_user_id_idx on public.answer_outdated_flags (user_id);

create table public.question_routes (
  question_id bigint not null references public.questions(id) on delete cascade,
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  score real not null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (question_id, mentor_id)
);
create index question_routes_mentor_id_idx on public.question_routes (mentor_id);

-- ---------------------------------------------------------------------------
-- Points ledger (append only; never update counters directly)
-- ---------------------------------------------------------------------------
create table public.point_events (
  id bigint generated always as identity primary key,
  college_id bigint not null references public.colleges(id),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('accepted','upvote','faculty_verified','reversal','admin_adjust')),
  points int not null,
  answer_id bigint references public.answers(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  source_kind text check (source_kind in ('accepted','upvote','faculty_verified')), -- what a reversal reverses
  semester_key text not null,
  created_at timestamptz not null default now()
);
create index point_events_profile_id_idx on public.point_events (profile_id, created_at desc);
create index point_events_leaderboard_idx on public.point_events (college_id, semester_key, profile_id);
create index point_events_answer_actor_idx on public.point_events (answer_id, actor_id);
create index point_events_actor_id_idx on public.point_events (actor_id);

-- ---------------------------------------------------------------------------
-- Opportunities, reports, notifications, audit
-- ---------------------------------------------------------------------------
create table public.opportunities (
  id bigint generated always as identity primary key,
  college_id bigint not null references public.colleges(id),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  type public.opp_type not null,
  title text not null check (char_length(title) between 5 and 120),
  body text check (char_length(body) <= 3000),
  apply_url text check (apply_url is null or apply_url ~* '^https?://[^\s]+$'),
  deadline date,
  department_id bigint references public.departments(id) on delete set null,
  is_hidden boolean not null default false,
  expires_at timestamptz not null default now() + interval '45 days',
  created_at timestamptz not null default now()
);
create index opportunities_feed_idx on public.opportunities (college_id, created_at desc);
create index opportunities_author_id_idx on public.opportunities (author_id);
create index opportunities_department_id_idx on public.opportunities (department_id);

create table public.reports (
  id bigint generated always as identity primary key,
  college_id bigint not null references public.colleges(id),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('question','answer','opportunity','profile')),
  target_id text not null,
  reason text not null check (reason in ('ragging_harassment','personal_info','spam','wrong_info','abusive','other')),
  details text check (char_length(details) <= 1000),
  status public.report_status not null default 'open',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
create index reports_queue_idx on public.reports (college_id, status, created_at);
create index reports_target_idx on public.reports (target_type, target_id);
create index reports_reviewed_by_idx on public.reports (reviewed_by);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.audit_log (
  id bigint generated always as identity primary key,
  college_id bigint references public.colleges(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_college_idx on public.audit_log (college_id, created_at desc);
create index audit_log_actor_id_idx on public.audit_log (actor_id);

-- ---------------------------------------------------------------------------
-- Private tables (not exposed through the Data API)
-- ---------------------------------------------------------------------------
create table private.otp_codes (
  roster_id bigint primary key references public.roster(id) on delete cascade,
  code_hash text not null,
  purpose text not null check (purpose in ('activate','reset')),
  attempts smallint not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table private.rate_limits (
  bucket text primary key,
  hits int not null default 0,
  expires_at timestamptz not null
);
create index rate_limits_expires_idx on private.rate_limits (expires_at);
