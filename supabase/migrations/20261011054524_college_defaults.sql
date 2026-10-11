-- Default college_id to the caller's college so clients never have to send it.
-- RLS WITH CHECK still requires it to match, and answers take it from the question (trigger).
alter table public.questions alter column college_id set default private.my_college();
alter table public.answers alter column college_id set default private.my_college();
alter table public.opportunities alter column college_id set default private.my_college();
