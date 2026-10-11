-- pgTAP: RLS, column privileges, anonymous asking, points/anti-gaming and moderation.
-- Run locally with `supabase test db`. Everything happens inside a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(41);

-- ---------------------------------------------------------------------------
-- Fixtures (as postgres)
-- ---------------------------------------------------------------------------
insert into public.colleges (name, slug) values ('Test College A', 'test-a'), ('Test College B', 'test-b');
insert into public.departments (college_id, code, name)
select id, 'CSE', 'Computer Science' from public.colleges where slug in ('test-a','test-b');
insert into public.subjects (college_id, department_id, name, semester)
select c.id, d.id, 'DBMS ' || c.slug, 5 from public.colleges c join public.departments d on d.college_id = c.id
where c.slug in ('test-a','test-b');

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'junior@test-a.edu', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'senior@test-a.edu', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'batchmate@test-a.edu', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000d', 'mod@test-a.edu', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000e', 'outsider@test-b.edu', 'authenticated', 'authenticated');

insert into public.profiles (id, college_id, roll_no, display_name, department_id, join_year, role, created_at)
select u.id, c.id, u.roll, u.name, d.id, u.yr, u.rl::public.app_role, now() - interval '10 days'
from (values
  ('00000000-0000-0000-0000-00000000000a'::uuid, 'test-a', 'TA25CS001', 'Junior', 2025, 'student'),
  ('00000000-0000-0000-0000-00000000000b'::uuid, 'test-a', 'TA23CS001', 'Senior', 2023, 'student'),
  ('00000000-0000-0000-0000-00000000000c'::uuid, 'test-a', 'TA23CS002', 'Batchmate', 2023, 'student'),
  ('00000000-0000-0000-0000-00000000000d'::uuid, 'test-a', 'TA22CS001', 'Moderator', 2022, 'moderator'),
  ('00000000-0000-0000-0000-00000000000e'::uuid, 'test-b', 'TB23CS001', 'Outsider', 2023, 'student')
) as u(id, slug, roll, name, yr, rl)
join public.colleges c on c.slug = u.slug
join public.departments d on d.college_id = c.id;

insert into public.profile_subjects (profile_id, subject_id, can_help)
select '00000000-0000-0000-0000-00000000000b', s.id, true
from public.subjects s join public.colleges c on c.id = s.college_id where c.slug = 'test-a';

create temp table ids (k text primary key, v text);
grant all on ids to authenticated;

-- ---------------------------------------------------------------------------
-- Junior asks anonymously
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select lives_ok($$
  with q as (
    insert into public.questions (college_id, is_anonymous, title, body, subject_id)
    select c.id, true, 'How do I prepare for the DBMS lab exam?', 'Any tips from seniors?', s.id
    from public.colleges c join public.subjects s on s.college_id = c.id where c.slug = 'test-a'
    returning id)
  insert into ids select 'q', id::text from q
$$, 'junior can ask an anonymous question');

select is(public.is_my_question((select v::bigint from ids where k = 'q')), true, 'asker sees is_my_question = true');

select throws_ok($$
  insert into public.questions (college_id, title) select id, 'Call me on 9876543210 please' from public.colleges where slug = 'test-a'
$$, 'P0001', null, 'phone numbers are blocked in questions');

select throws_ok($$
  insert into public.questions (college_id, title) select id, 'A question for another college' from public.colleges where slug = 'test-b'
$$, '42501', null, 'cannot post into another college');

select throws_ok($$ select roll_no from public.profiles $$, '42501', null, 'roll_no column is not readable');
select throws_ok($$ update public.profiles set role = 'college_admin' where id = auth.uid() $$, '42501', null,
  'cannot change own role');
select is((select count(*)::int from public.roster), 0, 'students cannot read the roster');
select throws_ok($$ insert into public.point_events (college_id, profile_id, kind, points, semester_key)
  select college_id, id, 'admin_adjust', 100, 'x' from public.profiles where id = auth.uid() $$, '42501', null,
  'cannot write points directly');

reset role;
select ok(exists (select 1 from public.question_routes r join ids on ids.k = 'q' and r.question_id = ids.v::bigint
                  where r.mentor_id = '00000000-0000-0000-0000-00000000000b'),
  'question routed to the senior who can help with the subject');
select ok(not exists (select 1 from public.question_routes r join ids on ids.k = 'q' and r.question_id = ids.v::bigint
                      where r.mentor_id = '00000000-0000-0000-0000-00000000000a'),
  'question is never routed to the asker');
select ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b'
                  and type = 'routed_question'), 'routed senior is notified');

-- ---------------------------------------------------------------------------
-- Senior sees the question without its author, answers it
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

select is((select public_author_id from public.questions where id = (select v::bigint from ids where k = 'q')), null,
  'anonymous question hides public_author_id');
select throws_ok($$ select author_id from public.questions $$, '42501', null, 'author_id column is not readable');
select is(public.is_my_question((select v::bigint from ids where k = 'q')), false, 'others see is_my_question = false');
select is((select count(*)::int from public.get_for_you(20, 0)), 1, 'routed question appears in For you');

select throws_ok($$ insert into public.answers (question_id, body)
  select v::bigint, 'Pay me at senior@ybl for notes' from ids where k = 'q' $$, 'P0001', null, 'UPI IDs are blocked');
select lives_ok($$
  with a as (
    insert into public.answers (question_id, body)
    select v::bigint, 'Practise the SQL joins from the last three lab manuals.' from ids where k = 'q'
    returning id)
  insert into ids select 'a', id::text from a
$$, 'senior can answer');
select throws_ok($$ update public.answers set is_accepted = true where id = (select v::bigint from ids where k = 'a') $$,
  '42501', null, 'cannot set is_accepted directly');
select throws_ok($$ select public.accept_answer((select v::bigint from ids where k = 'a')) $$, '42501', null,
  'only the asker can accept');
select throws_ok($$ select public.vote_answer((select v::bigint from ids where k = 'a'), true) $$, 'P0001', null,
  'cannot upvote own answer');

reset role;
select is((select answer_count from public.questions where id = (select v::bigint from ids where k = 'q')), 1,
  'answer_count maintained by trigger');
select ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000000a'
                  and type = 'new_answer'), 'asker notified of the new answer');

-- ---------------------------------------------------------------------------
-- Junior accepts and upvotes: points ledger
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select is((public.accept_answer((select v::bigint from ids where k = 'a')) ->> 'points')::int, 10,
  'accepting a senior''s answer awards 10 points');
select is((public.vote_answer((select v::bigint from ids where k = 'a'), true) ->> 'upvotes')::int, 1, 'upvote counted');
select is((select points from public.get_leaderboard('semester', null, null, 20)
           where profile_id = '00000000-0000-0000-0000-00000000000b'), 11::bigint, 'leaderboard shows 11 points');
select is((public.vote_answer((select v::bigint from ids where k = 'a'), false) ->> 'upvotes')::int, 0, 'upvote removed');
select is((public.accept_answer((select v::bigint from ids where k = 'a')) ->> 'accepted')::boolean, false,
  'accepting again un-accepts');

reset role;
select is((select sum(points)::int from public.point_events where profile_id = '00000000-0000-0000-0000-00000000000b'), 0,
  'reversals bring the ledger back to zero');
select is((select status::text from public.questions where id = (select v::bigint from ids where k = 'q')), 'open',
  'question re-opened after un-accept');

-- ---------------------------------------------------------------------------
-- Batchmate rule
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
with q as (
  insert into public.questions (college_id, title) select id, 'Which elective is better for placements?'
  from public.colleges where slug = 'test-a' returning id)
insert into ids select 'q2', id::text from q;

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
with a as (
  insert into public.answers (question_id, body) select v::bigint, 'Pick the ML elective if you like maths.'
  from ids where k = 'q2' returning id)
insert into ids select 'a2', id::text from a;

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is(public.accept_answer((select v::bigint from ids where k = 'a2')) ->> 'reason', 'batchmate',
  'batchmate acceptance gives 0 points');

-- ---------------------------------------------------------------------------
-- Other college sees nothing
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select is((select count(*)::int from public.questions), 0, 'other college cannot read questions');
select is((select count(*)::int from public.answers), 0, 'other college cannot read answers');
select is((select count(*)::int from public.profiles
           where college_id <> (public.get_my_profile() -> 'college' ->> 'id')::bigint), 0,
  'other college cannot read profiles');
select throws_ok($$ select public.vote_answer((select v::bigint from ids where k = 'a'), true) $$, 'P0002', null,
  'cannot vote across colleges');

-- ---------------------------------------------------------------------------
-- Reports and moderation
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select lives_ok($$ select public.report_content('answer', (select v from ids where k = 'a'), 'spam', null) $$,
  'student can report an answer');
select throws_ok($$ select public.report_content('answer', (select v from ids where k = 'a'), 'spam', null) $$,
  'P0001', null, 'duplicate report rejected');
select throws_ok($$ select * from public.get_report_queue() $$, '42501', null, 'students cannot open the mod queue');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}';
select is((select count(*)::int from public.get_report_queue()), 1, 'moderator sees the report');
select lives_ok($$ select public.moderate('answer', (select v from ids where k = 'a'), 'hide', 'test') $$,
  'moderator can hide content');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select count(*)::int from public.answers where id = (select v::bigint from ids where k = 'a')), 0,
  'hidden answer is invisible to students');

reset role;
set local role anon;
select throws_ok($$ select id from public.questions $$, '42501', null, 'anon cannot read questions');

select * from finish();
rollback;
