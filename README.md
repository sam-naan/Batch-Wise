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
                          profile/[id], network (connections), notifications, settings, moderation, admin
  components/             ui primitives (design tokens from the plan §12), qa, shell, admin…
  lib/                    supabase clients, session, formatting, CSV, generated DB types
supabase/
  migrations/             schema, RLS + column grants, triggers/routing, RPCs, service fns, jobs, connections
  functions/auth          activate-start/complete, login, reset-start/complete (roster + OTP)
  functions/ai            embed-question (gte-small), similar (duplicate search), draft-answer (Claude)
  tests/database/         pgTAP suite (41 assertions: RLS, anonymity, points, anti-gaming, moderation)
  seed.sql                Jain College of Engineering: VTU branches and subjects (no students)
  scripts/                one-off SQL (remove_demo_college.sql)
```

## Supabase project

| | |
|---|---|
| URL | `https://qmxnojqnpeqokafitkyd.supabase.co` |
| Publishable key (safe for browsers) | `sb_publishable_dewvbHugpt_dRmT2YnBrwQ_Xy8sUvcw` |
| Dashboard | https://supabase.com/dashboard/project/qmxnojqnpeqokafitkyd |
| College | `jce` (Jain College of Engineering) |

All migrations in `supabase/migrations` are applied to the hosted project except the `batchwise-cleanup` cron job
(see go-live step 3). Both Edge Functions are deployed. The security advisor reports no issues beyond the expected
"RLS enabled, no policy" notice on the two private tables that only definer functions touch.

## Connections, subjects and speed

- **Connect:** every profile has a Connect button (request, accept or ignore, withdraw, remove). Your network, invitations
  and people in your branch are on `/network`; requests also arrive as notifications. Data lives in `public.connections`
  (RLS: you can read only rows you are part of; all changes go through the `manage_connection` RPC).
- **Subjects by branch:** pickers and filters (Ask, Settings, search) show only your branch's subjects plus the
  college-wide ones. Admins see all. Profiles show your branch and current semester (derived from your batch year:
  odd semesters Jul-Dec, even Jan-Jun).
- **Speed:** the middleware keeps a short-lived `bw_vw` cookie (5 minutes) with your own profile so pages skip a
  database round trip for it. It is display data only; the admin and moderation pages always read the role fresh, and
  RLS never depends on it. Saving your profile and signing out clear it.
- **AI:** "Draft with AI" needs an Edge Function secret: `GEMINI_API_KEY` (free key from aistudio.google.com/apikey;
  model `gemini-2.5-flash`, override with `GEMINI_MODEL`) or `OPENROUTER_API_KEY` (free models via `openrouter/free`, override with `OPENROUTER_MODEL`) or `ANTHROPIC_API_KEY`; the first key found wins in that order.
  With no earlier answers to learn from it writes general guidance with gaps marked for the senior to fill in.

## Jain College of Engineering setup

The app is branded for **Jain College of Engineering, Belagavi** (slug `jce`; logo in `apps/web/public/college-logo.png`).

- **Sign in:** email + password (the email the college registered, e.g. `@gmail.com`).
- **Activate (first time):** USN (e.g. `2JI24CS109`) → the email on record for that USN → 6-digit code sent by
  Resend → create password + confirm. The USN gives the batch (`24` → 2024) and branch (`CS`, `CI`, `CV`, `ME`, `EC`, `EE`).
- **Admins add students** in Admin → Students, by CSV (`usn,email` is enough) or one at a time (USN + email).
  Students set their own password; nobody else ever sees it.
- **Subjects** follow the VTU 2022 scheme (e.g. `BCS403` Database Management Systems); edit them in Admin → Subjects.

## Go-live checklist (needs you)

1. **Edge Function secrets** — Dashboard → Edge Functions → Secrets:
   - **Email for activation and reset codes** (required; until one is set those screens say "Email delivery is not
     configured yet"). Either:
     - **Gmail (no domain needed, delivers to any @gmail.com):** `SMTP_USER` = the Gmail address that sends the
       codes, `SMTP_PASS` = a Google App Password for it (Google Account → Security → 2-Step Verification on →
       App passwords). Gmail allows about 500 emails a day. Sent over port 465, since Edge Functions block 25/587.
       Other SMTP servers work too with `SMTP_HOST` / `SMTP_PORT` (implicit TLS).
     - **Resend:** `RESEND_API_KEY`, plus `EMAIL_FROM` (e.g. `JCE Batch Wise <no-reply@your-domain>`) on a domain
       verified in Resend. Without a verified domain Resend only delivers to your own Resend account email.
     If both are set, Gmail/SMTP is used. Never put these keys in `.env.local` or anywhere in the repo.
   - `OTP_PEPPER` (optional): codes are hashed with the project's secret key unless you set your own pepper.
   - `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` (optional): enables "Draft with AI" (Gemini free tier, or Claude
     `claude-opus-5-5` at low effort; 10 drafts per user per day).
   - `TURNSTILE_SECRET` (optional, recommended): CAPTCHA on the send-code steps. Set
     `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in the web app too.
   - `ALLOWED_ORIGINS`: your web origin(s), comma-separated, e.g. `https://batchwise.vercel.app`.
2. **Auth settings** — Dashboard → Authentication:
   - Turn **off** "Allow new users to sign up". Accounts are created only by the `auth` function after roster + OTP
     checks. (An orphan sign-up could not read anything anyway, because every policy needs a profile.)
   - Set the Site URL to your web origin. Minimum password length 10.
   - On a paid plan, enable leaked-password protection and MFA for moderators.
3. **Cleanup job** — run `supabase/migrations/20261011120000_scheduled_jobs.sql` in the SQL editor (or
   `supabase db push`). The hourly re-routing and nightly alumni-sync jobs are already scheduled; the nightly cleanup
   of expired OTPs, rate-limit rows and old read notifications was not created because the Supabase connector holds
   statements containing `DELETE` for interactive approval.
4. **Your college** — Jain College of Engineering (`jce`) is seeded with VTU branches and subjects. Adjust them in
   the admin console once you have an admin.
5. **Admin** — the first college admin (USN `2JI24CS109`) is set up. Add more students from **Admin → Students**
   and appoint moderators or other admins under **Roles**.
6. **Deploy the web app** — e.g. Vercel with root directory `apps/web` and env vars `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_COLLEGE_SLUG=jce` (plus the Turnstile site key if used).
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

- **Identity:** students activate with their USN, prove they own the email the college registered (a code sent by
  Resend), set a Batch Wise password, then sign in with email + password. The college portal password is never
  asked for. OTPs are SHA-256 hashed with a pepper,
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


Off Campus code

8BHDGP
