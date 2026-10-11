-- One-off: remove the `demo` college, its three demo users and their sample Q&A.
-- Run in Supabase Dashboard -> SQL Editor. Leaves Jain College of Engineering (`jce`) untouched.
do $$
declare v_demo bigint := (select id from public.colleges where slug = 'demo');
begin
  if v_demo is null then return; end if;
  delete from public.point_events where college_id = v_demo;
  delete from public.reports where college_id = v_demo;
  update public.questions set accepted_answer_id = null where college_id = v_demo;
  delete from public.answers where college_id = v_demo;
  delete from public.questions where college_id = v_demo;
  delete from public.opportunities where college_id = v_demo;
  delete from public.audit_log where college_id = v_demo;
  -- Demo users (profiles, subjects, notifications and identities cascade).
  delete from auth.users where id in (select id from public.profiles where college_id = v_demo);
  -- The college row cascades departments, roster and subjects.
  delete from public.colleges where id = v_demo;
end $$;

select string_agg(slug, ', ') as remaining_colleges, (select count(*) from auth.users) as users from public.colleges;
