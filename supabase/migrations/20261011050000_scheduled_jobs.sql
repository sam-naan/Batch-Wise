-- Batch Wise: scheduled jobs (pg_cron). Idempotent, so it can be re-run safely.

create extension if not exists pg_cron with schema pg_catalog;
-- pg_net lets SQL call Edge Functions (used for smoke tests and future webhooks).
create extension if not exists pg_net with schema extensions;

create or replace function private.cleanup_expired() returns void
language sql security definer set search_path = '' as $$
  delete from private.otp_codes where expires_at < now() - interval '1 day';
  delete from private.rate_limits where expires_at < now();
  delete from public.notifications where read_at is not null and created_at < now() - interval '90 days';
$$;

-- Graduated students become alumni from the roster status (nightly).
create or replace function private.sync_alumni() returns void
language sql security definer set search_path = '' as $$
  update public.profiles p set role = 'alumni'
  from public.roster r
  where r.id = p.roster_id and r.status = 'alumni' and p.role = 'student';
$$;

revoke all on function private.cleanup_expired(), private.sync_alumni() from public;

-- cron.schedule upserts by job name.
select cron.schedule('batchwise-reroute-stale', '17 * * * *', 'select private.reroute_stale_questions()');
select cron.schedule('batchwise-cleanup', '23 21 * * *', 'select private.cleanup_expired()');      -- 02:53 IST
select cron.schedule('batchwise-alumni-sync', '41 20 * * *', 'select private.sync_alumni()');      -- 02:11 IST
