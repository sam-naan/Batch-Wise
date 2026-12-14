// Renders the report's diagrams (architecture, database, routing flow, use cases, activation sequence) to PNG.
// Run: NODE_PATH=$(npm root -g) node report/figures.js
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, 'figures');
const CSS = `*{box-sizing:border-box;margin:0}body{font-family:Carlito,Calibri,sans-serif;background:#fff;color:#141a3c}
.c{padding:28px;display:inline-block}.row{display:flex;gap:26px;align-items:stretch}.col{display:flex;flex-direction:column;gap:14px;align-items:center}
.box{border:2px solid #141a3c;border-radius:12px;padding:14px 18px;background:#f5f6fd}.t{font-family:Caladea,Cambria,serif;font-weight:700;font-size:22px;margin-bottom:4px}
.s{font-size:15px;color:#4a5280}.li{font-size:16px;line-height:1.5}.ind{background:#3346b8;color:#fff;border-color:#3346b8}.ind .s{color:#d7dcf7}
.gold{background:#f0b13e;border-color:#c98a17}.arrow{font-size:30px;color:#3346b8;align-self:center;font-weight:700}.mono{font-family:'Liberation Mono',monospace;font-size:14.5px;line-height:1.6}
.d{width:2px;height:22px;background:#3346b8;position:relative}.d:after{content:'';position:absolute;left:-6px;bottom:-4px;border:7px solid transparent;border-top:9px solid #3346b8}
.step{border:2px solid #141a3c;border-radius:10px;padding:10px 16px;font-size:17px;font-weight:700;background:#fff;text-align:center;width:420px}
.dia{transform:rotate(45deg);width:170px;height:170px;border:2px solid #141a3c;background:#fff5de;display:flex;align-items:center;justify-content:center;margin:26px 0}
.dia span{transform:rotate(-45deg);text-align:center;font-weight:700;font-size:15px;width:150px}`;
const figs = {
  'fig-architecture': `<div class="c"><div class="row">
   <div class="box" style="width:300px"><div class="t">Presentation tier</div><div class="s">Browser / installed PWA · hosted on Vercel</div><br><div class="li">• Next.js 15 App Router<br>• React 19, TypeScript<br>• Tailwind CSS v4<br>• Server components + server actions<br>• Middleware: session check (getClaims)<br>• Security headers (CSP, HSTS)</div></div>
   <div class="arrow">⇄<div class="s" style="font-size:12px;text-align:center">HTTPS<br>supabase-js</div></div>
   <div class="box ind" style="width:340px"><div class="t">Supabase (ap-south-1, Mumbai)</div><div class="s">Application and data tier</div><br><div class="li">• PostgreSQL 17: 19 tables, triggers, RPCs<br>• Row Level Security + column grants<br>• Auth (accounts created by the auth function)<br>• Realtime (notifications)<br>• Storage (avatars)<br>• pgvector (384-d), pg_cron jobs<br>• Edge Functions: <b>auth</b>, <b>ai</b> (Deno)</div></div>
   <div class="arrow">⇄</div>
   <div class="box" style="width:300px"><div class="t">External services</div><div class="s">Called only from Edge Functions</div><br><div class="li">• Gmail SMTP or Resend (activation codes)<br>• Gemini / OpenRouter / Claude (AI drafts)<br>• gte-small embeddings (Supabase AI)<br>• Cloudflare Turnstile (CAPTCHA)</div></div>
  </div></div>`,
  'fig-database': `<div class="c"><div class="row">${[
    ['Identity', '#3346b8', ['colleges', 'departments', 'roster', 'profiles', 'subjects', 'profile_subjects']],
    ['Questions &amp; answers', '#5468d4', ['questions', 'answers', 'answer_votes', 'answer_outdated_flags', 'question_routes']],
    ['Engagement', '#d9901a', ['point_events', 'opportunities', 'connections', 'notifications']],
    ['Safety (incl. private schema)', '#1d7a4f', ['reports', 'audit_log', 'private.otp_codes', 'private.rate_limits']],
  ].map(([t, c, l]) => `<div class="box" style="width:250px;background:#fff;padding:0;overflow:hidden"><div style="background:${c};color:#fff;font-weight:700;font-size:18px;padding:10px 14px">${t}</div><div class="mono" style="padding:12px 14px">${l.join('<br>')}</div></div>`).join('')}</div>
   <div class="li" style="margin-top:18px;max-width:1080px"><b>Key relationships:</b> colleges 1–N departments, roster, profiles, subjects · profiles 1–1 roster · profiles N–M subjects (profile_subjects, with <i>can_help</i>) · questions 1–N answers · answers 1–N answer_votes · questions N–M profiles through question_routes (routing score) · profiles 1–N point_events (ledger) · profiles N–M profiles through connections.</div></div>`,
  'fig-routing': `<div class="c"><div class="col">
   <div class="step" style="background:#141a3c;color:#fff">Junior posts a question (INSERT on questions)</div><div class="d"></div>
   <div class="step">Trigger questions_after_insert → private.route_question()</div><div class="d"></div>
   <div class="step">Candidates: same college, older batch (join_year &lt; asker), not restricted, not already routed</div><div class="d"></div>
   <div class="step gold">Score = 3·can_help + 2·lists subject + 1.5·ln(1+accepted) + 0.5·active(14 d) − 1·open routes</div><div class="d"></div>
   <div class="step">Pass 1: score ≥ 2 · Pass 2 (if nobody): score &gt; 0</div><div class="d"></div>
   <div class="step">Insert top 5 into question_routes + 'routed_question' notifications</div><div class="d"></div>
   <div class="step" style="background:#3346b8;color:#fff">Realtime pushes the notification to each senior's screen</div><div class="d"></div>
   <div class="step">pg_cron (hourly): no answer after 48 h → route to the next 5 seniors</div>
  </div></div>`,
  'fig-usecase': `<div class="c"><div class="row">${[
    ['Junior student', ['Activate account (USN + email code)', 'Ask a question (optionally anonymous)', 'Search the archive', 'Accept an answer, upvote', 'Browse opportunities', 'Connect with seniors', 'Report content']],
    ['Senior / alumni', ['See routed questions in “For you”', 'Answer (with AI draft)', 'Earn points, Top Mentor badge', 'Post opportunities', 'Flag outdated answers']],
    ['Faculty', ['Verify answers (+5)', 'Answer questions']],
    ['Moderator', ['Review report queue', 'Hide / restore content', 'Restrict users', 'See anonymous author in reports']],
    ['College admin', ['Import roster (CSV)', 'Manage departments, subjects', 'Assign roles', 'View KPIs and audit log']],
  ].map(([a, l], i) => `<div class="box ${i == 0 ? 'ind' : ''}" style="width:225px"><div class="t" style="font-size:19px">${a}</div><div class="li" style="font-size:15px">${l.map((x) => '• ' + x).join('<br>')}</div></div>`).join('')}</div></div>`,
  'fig-activation': `<div class="c"><div class="col">
   <div class="step">1. Admin imports the roster: USN + registered email (CSV)</div><div class="d"></div>
   <div class="step">2. Student enters USN → batch year and branch derived (2JI24CS109 → 2024, CS)</div><div class="d"></div>
   <div class="step">3. auth function checks roster, rate limits, CAPTCHA; sends a 6-digit code</div><div class="d"></div>
   <div class="step gold">4. Code stored SHA-256 hashed with a pepper · single use · 10 min · 5 attempts</div><div class="d"></div>
   <div class="step">5. Student enters code + new password (min. 10 characters)</div><div class="d"></div>
   <div class="step" style="background:#3346b8;color:#fff">6. Account + profile created; sign in with email and password</div>
  </div></div>`,
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 900 } });
  for (const [n, html] of Object.entries(figs)) {
    await p.setContent(`<style>${CSS}</style>${html}`);
    await p.waitForTimeout(150);
    await p.locator('.c').screenshot({ path: path.join(OUT, n + '.png') });
    console.log(n);
  }
  await b.close();
})();
