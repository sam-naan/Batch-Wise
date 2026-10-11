# Batch Wise

A college question-and-answer platform: juniors ask (optionally anonymously), the right seniors are notified,
helpful answers earn points, and every answer stays searchable for the next batch.

- **Web app:** Next.js 15 (App Router, React 19, TypeScript, Tailwind CSS v4) in `apps/web`
- **Backend:** Supabase project `batch-wise` (ref `qmxnojqnpeqokafitkyd`, region `ap-south-1` Mumbai) — Postgres + RLS,
  Auth, Realtime, Storage, pgvector, pg_cron and two Edge Functions, all in `supabase/`

```
apps/web/                 Next.js app
  app/(auth)/             login (college ID + password), activate (OTP), reset
  app/(app)/              home feed, ask, q/[id], for-you, leaderboard, opportunities,
                          profile/[id], notifications, settings, moderation, admin
  components/             ui primitives (design tokens from the plan §12), qa, shell, admin…
  lib/                    supabase clients, session, formatting, CSV, generated DB types
supabase/
  migrations/             schema, RLS + column grants, triggers/routing, RPCs, service fns, jobs
  functions/auth          activate-start/complete, login, reset-start/complete (roster + OTP)
  functions/ai            embed-question (gte-small), similar (duplicate search), draft-answer (Claude)
  tests/database/         pgTAP suite (41 assertions: RLS, anonymity, points, anti-gaming, moderation)
  seed.sql                demo college, departments and subjects (no students)
```

## Supabase project

| | |
|---|---|
| URL | `https://qmxnojqnpeqokafitkyd.supabase.co` |
| Publishable key (safe for browsers) | `sb_publishable_dewvbHugpt_dRmT2YnBrwQ_Xy8sUvcw` |
| Dashboard | https://supabase.com/dashboard/project/qmxnojqnpeqokafitkyd |
| Seeded college slug | `demo` (Demo Institute of Technology) |

All migrations in `supabase/migrations` are applied to the hosted project except the `batchwise-cleanup` cron job
(see go-live step 3). Both Edge Functions are deployed. The security advisor reports no issues beyond the expected
"RLS enabled, no policy" notice on the two private tables that only definer functions touch.

## Demo accounts

The `demo` college has three ready-made accounts (password for all: `BatchWise@Demo2026`). The login page shows
one-tap buttons for them whenever `NEXT_PUBLIC_COLLEGE_SLUG=demo`, and never for any other college.

| Role | College ID | Name | Use it to |
|---|---|---|---|
| Junior (1st year) | `1DM25CS001` | Riya Sharma | ask questions (one anonymous), accept answers |
| Senior (4th year) | `1DM23CS042` | Arjun Nair | answer questions, see For you, earn points |
| College admin | `1DM23CS100` | Demo Admin | admin console, roster import, roles, moderation |

They come with a few sample questions and answers (`supabase/demo_accounts.sql`, also used by local
`supabase start`). Because the password is public, anyone can sign in as the demo admin and change the demo
college's data — fine for a showcase, never for a real college. Before launching for a real college, point the app
at that college's slug and delete the demo users (Authentication → Users, the three `@demo.edu.in` accounts).

## Go-live checklist (needs you)

1. **Edge Function secrets** — Dashboard → Edge Functions → Secrets:
   - `OTP_PEPPER` (required): a random string of 32+ characters, e.g. `openssl rand -hex 32`. Activation and reset
     return "not configured" until it is set.
   - `RESEND_API_KEY` and `EMAIL_FROM` (required for real users), e.g. `Batch Wise <no-reply@your-domain>` on a
     domain verified in Resend. For a dry run without email, set `DEV_OTP_LOG=true` and read codes from the `auth`
     function logs — remove it before launch.
   - `ANTHROPIC_API_KEY` (optional): enables "Draft with AI" (model `claude-opus-5-5`, low effort, server-side
     refusal fallback on, 10 drafts per user per day).
   - `TURNSTILE_SECRET` (optional, recommended): CAPTCHA on activation/reset and after 5 failed logins. Set
     `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in the web app too.
   - `ALLOWED_ORIGINS`: your web origin(s), comma-separated, e.g. `https://batchwise.app`.
2. **Auth settings** — Dashboard → Authentication:
   - Turn **off** "Allow new users to sign up". Accounts are created only by the `auth` function after roster + OTP
     checks. (An orphan sign-up could not read anything anyway, because every policy needs a profile.)
   - Set the Site URL to your web origin. Minimum password length 10.
   - On a paid plan, enable leaked-password protection and MFA for moderators.
3. **Cleanup job** — run `supabase/migrations/20261011060000_scheduled_jobs.sql` in the SQL editor (or
   `supabase db push`). The hourly re-routing and nightly alumni-sync jobs are already scheduled; the nightly cleanup
   of expired OTPs, rate-limit rows and old read notifications was not created because the Supabase connector holds
   statements containing `DELETE` for interactive approval.
4. **Your college** — rename the seeded college (or insert a new one and set `NEXT_PUBLIC_COLLEGE_SLUG`), and adjust
   departments/subjects in the admin console once you have an admin.
5. **First admin** — in the SQL editor add yourself to the roster, activate in the app, then promote yourself:
   ```sql
   insert into roster (college_id, roll_no, full_name, college_email, department_id, join_year)
   select c.id, 'YOURROLLNO', 'Your Name', 'you@college.edu.in', d.id, 2023
   from colleges c join departments d on d.college_id = c.id and d.code = 'CSE' where c.slug = 'demo';
   -- after activating:
   update profiles set role = 'college_admin' where roll_no = 'YOURROLLNO';
   ```
   From then on, upload the roster CSV and appoint moderators from **Admin**.
6. **Deploy the web app** — e.g. Vercel with root directory `apps/web` and env vars `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_COLLEGE_SLUG` (and the Turnstile site key).
7. **Before college-wide launch** — move the Supabase org to a paid plan (free projects pause after inactivity), and
   confirm the anti-ragging helpline number in `lib/constants.ts` against antiragging.in.

## Local development

```bash
cp apps/web/.env.example apps/web/.env.local   # fill in the publishable key
npm install
npm run dev            # http://localhost:3000
npm run typecheck && npm run lint && npm test && npm run build
```

Database and functions (needs Docker and the Supabase CLI):

```bash
supabase start              # local stack with migrations + seed
supabase test db            # pgTAP suite
supabase functions serve    # auth + ai on localhost
cd apps/web && npm run types   # regenerate lib/database.types.ts after a migration
```

CI (`.github/workflows/ci.yml`) runs web typecheck/lint/tests/build, Deno fmt/lint/check for the functions, and the
pgTAP suite against a local Supabase stack.

## Security model

- **Identity:** students log in with college ID + a Batch Wise password created after an OTP is sent to the college
  email on the roster. The college portal password is never asked for. OTPs are SHA-256 hashed with a pepper,
  single use, 10-minute expiry, 5 attempts; all auth endpoints are rate limited per IP and per roll number, and
  login errors are generic.
- **RLS everywhere**, scoped to the viewer's college through `private.my_college()` (read from `profiles`, never
  from user-editable JWT metadata). API roles start with no privileges; each table gets explicit grants.
- **Anonymous questions:** `questions.author_id` is not granted to API roles at all. Clients read
  `public_author_id` (null when anonymous) and `is_my_question()`. Only moderators see the author, in the report queue.
- **Roll numbers** are hidden unless the student opts in (`public_roll_no`).
- **Points** are an append-only ledger written only by `SECURITY DEFINER` functions in the unexposed `private`
  schema (public wrappers are `SECURITY INVOKER`). Anti-gaming: no batchmate points, 3-day account age, 5 accepted
  answers and 20 upvote points per receiver per day, reciprocity detection (flags moderators), reversals on
  un-accept, un-vote and delete.
- **Safety:** phone numbers, UPI IDs and email addresses are blocked in posts by database triggers; posting rate
  limits (10 questions, 50 answers, 5 opportunities per day); reports auto-hide content at 3 reporters;
  ragging reports notify moderators immediately; every moderator action is audit-logged.
- **Web:** strict security headers (CSP, HSTS, frame-ancestors none), sanitised Markdown with `nofollow ugc`
  links, server-verified sessions (`getClaims`) in middleware.

## Status against the plan

Built: roster-verified auth (activation, login with college ID, reset, sign out everywhere), profiles and subjects,
ask with live duplicate suggestions (pgvector + gte-small), answers with Markdown, upvotes, acceptance, outdated
flags, faculty verification, AI drafts, routing to seniors with 48-hour re-routing, For you feed, hybrid search with
filters, semester/all-time/department leaderboards, opportunities, reports and the moderator queue, in-app realtime
notifications, admin console (KPIs, roster CSV import, departments, subjects, roles, audit log), avatars, light/dark
themes, installable PWA manifest.

Deliberate changes from the plan: two Edge Functions (`auth`, `ai`) with an `action` field instead of eight; the
leaderboard aggregates the ledger live instead of a materialized view (fresh after every accept; add the view when
volume needs it); role and college come from `profiles` via cached helper functions instead of a custom access
token hook; question routing runs in a database trigger rather than an Edge Function.

Not built yet (plan v1/v2): web push and the weekly email digest, Google Workspace sign-in, MFA enrolment UI, LLM
moderation of posts (regex blocking is live), subject wiki summaries, Top Mentor certificate PDFs, self-serve data
export and account deletion, Playwright E2E and Lighthouse CI, native app.
