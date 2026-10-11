-- Batch Wise demo accounts for the `demo` college (also applied to the hosted project).
-- Password for all three: BatchWise@Demo2026. They sign in with their email (@example.com, a reserved domain
-- that never receives mail). They live in the separate `demo` college, so they never see real JCE data.
-- The login page lists them unless NEXT_PUBLIC_SHOW_DEMO_LOGINS=false.
do $$
declare
  v_college bigint := (select id from public.colleges where slug = 'demo');
  v_cse bigint := (select id from public.departments where college_id = v_college and code = 'CS');
  v_pw text := 'BatchWise@Demo2026';
  r record;
  v_roster bigint;
  v_riya uuid := 'd3000000-0000-4000-8000-000000000001';
  v_arjun uuid := 'd3000000-0000-4000-8000-000000000002';
  v_q1 bigint; v_q2 bigint; v_a1 bigint;
begin
  for r in
    select * from (values
      ('d3000000-0000-4000-8000-000000000001'::uuid, '2JI25CS001', 'Riya Sharma', 'riya.junior@example.com',  2025),
      ('d3000000-0000-4000-8000-000000000002'::uuid, '2JI23CS042', 'Arjun Nair',  'arjun.senior@example.com', 2023),
      ('d3000000-0000-4000-8000-000000000003'::uuid, '2JI23CS100', 'Demo Admin',  'admin@example.com',        2023)
    ) as t(id, roll, name, email, yr)
  loop
    insert into public.roster (college_id, roll_no, full_name, college_email, department_id, join_year)
    values (v_college, r.roll, r.name, r.email, v_cse, r.yr)
    on conflict (college_id, roll_no) do nothing;
    select id into v_roster from public.roster where college_id = v_college and roll_no = r.roll;

    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated', r.email,
      extensions.crypt(v_pw, extensions.gen_salt('bf')), now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'college_id', v_college, 'roster_id', v_roster),
      '{}'::jsonb, now() - interval '10 days', now(), '', '', '', '')
    on conflict (id) do nothing;

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), r.id, r.id::text,
      jsonb_build_object('sub', r.id::text, 'email', r.email, 'email_verified', true), 'email', now(), now(), now())
    on conflict do nothing;

    if not exists (select 1 from public.profiles where id = r.id) then
      perform public.svc_create_profile(r.id, v_roster);
    end if;
  end loop;

  -- Older accounts so demo acceptances earn points (3-day account-age rule).
  update public.profiles set created_at = now() - interval '10 days' where id::text like 'd3000000-%';
  update public.profiles set role = 'college_admin' where id = 'd3000000-0000-4000-8000-000000000003';
  update public.profiles set bio = 'Final-year CSE. Happy to help with DBMS, OS and placement prep.' where id = v_arjun;
  insert into public.profile_subjects (profile_id, subject_id, can_help)
  select v_arjun, s.id, true from public.subjects s
  where s.college_id = v_college
    and s.name in ('Database Management Systems', 'Operating Systems', 'Data Structures and Applications', 'Placements', 'Internships')
  on conflict do nothing;

  -- Sample Q&A (once).
  if exists (select 1 from public.questions where college_id = v_college) then
    return;
  end if;
  insert into public.questions (college_id, author_id, is_anonymous, title, body, subject_id)
  values (v_college, v_riya, true, 'How should I prepare for the DBMS lab internal?',
          'The internal is in two weeks. Is it mostly SQL queries or do they ask ER diagrams too?',
          (select id from public.subjects where college_id = v_college and name = 'Database Management Systems'))
  returning id into v_q1;
  insert into public.questions (college_id, author_id, is_anonymous, title, body, subject_id)
  values (v_college, v_riya, false, 'Which first-year clubs are worth joining for coding?',
          'There are so many recruitment posters. Which ones actually help with coding skills?',
          (select id from public.subjects where college_id = v_college and name = 'Clubs and Events'))
  returning id into v_q2;
  insert into public.questions (college_id, author_id, is_anonymous, title, subject_id)
  values (v_college, v_arjun, false, 'When do placement drives usually start for CSE?',
          (select id from public.subjects where college_id = v_college and name = 'Placements'));

  insert into public.answers (question_id, author_id, college_id, body)
  values (v_q1, v_arjun, v_college,
'Mostly SQL. In our batch it was:

- **4–5 queries** on a given schema (joins, `GROUP BY` with `HAVING`, one nested query)
- **1 ER diagram** to convert into tables
- A short viva on normalisation (1NF–3NF with an example)

Practise the last three lab manuals end to end and you will be fine.')
  returning id into v_a1;
  insert into public.answers (question_id, author_id, college_id, body)
  values (v_q2, v_arjun, v_college,
'Join the coding club for weekly contests and the open-source club if you like building projects. One or two clubs is enough in first year; keep time for basics like C and data structures.');

  -- The junior accepts the DBMS answer through the real RPC, so points and anti-gaming rules apply.
  perform set_config('request.jwt.claims', json_build_object('sub', v_riya, 'role', 'authenticated')::text, true);
  perform private.accept_answer(v_a1);
end $$;
