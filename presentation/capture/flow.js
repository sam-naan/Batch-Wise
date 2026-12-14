const { chromium } = require('playwright');
const fs = require('fs');
const { execFileSync } = require('child_process');
const OUT = '' + require('path').join(__dirname, '..', 'video', 'flow-png') + '/';
const B = 'http://localhost:3000';
const sql = (s) => execFileSync('psql', ['postgresql://postgres:postgres@127.0.0.1:54322/postgres', '-qtAc', s]).toString().trim();
const mobile = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
async function session(b, email) {
  const ctx = await b.newContext(mobile);
  const p = await ctx.newPage();
  await p.goto(B + '/login');
  await p.fill('input[type=email]', email);
  await p.fill('input[type=password]', 'DemoPass#2026');
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'));
  await p.waitForTimeout(5000);
  return p;
}
const n = {};
const snap = async (p, seq) => {
  n[seq] = (n[seq] || 0) + 1;
  fs.mkdirSync(OUT + seq, { recursive: true });
  await p.screenshot({ path: `${OUT}${seq}/${String(n[seq]).padStart(4, '0')}.png` });
};
const clean = (p) => p.evaluate(() => document.documentElement.removeAttribute('data-intro'));
async function ask(p, seq, title, body, subj) {
  await p.goto(B + '/ask');
  await clean(p);
  await p.waitForTimeout(1500);
  await snap(p, seq);
  await p.click('#title');
  for (let i = 1; i <= title.length; i += 2) {
    await p.fill('#title', title.slice(0, i));
    await snap(p, seq);
  }
  await p.fill('#title', title);
  await snap(p, seq);
  const ta = p.locator('textarea').first();
  await ta.click();
  for (let i = 1; i <= body.length; i += 6) {
    await ta.fill(body.slice(0, i));
    await snap(p, seq);
  }
  await ta.fill(body);
  const opt = await p.$$eval('#subject option', (os) => os.map((o) => [o.value, o.textContent]));
  await p.selectOption('#subject', opt.find((o) => o[1].startsWith(subj))[0]);
  await p.waitForTimeout(400);
  await snap(p, seq);
  for (let y = 0; y <= 420; y += 12) {
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await snap(p, seq);
  }
  await p.click('button[type=submit]');
  await p.waitForURL(/\/q\/\d+/);
  await p.waitForTimeout(2000);
  await clean(p);
  await p.waitForTimeout(300);
  await snap(p, seq);
  return +p.url().match(/\/q\/(\d+)/)[1];
}
(async () => {
  const b = await chromium.launch();
  const ids = JSON.parse(fs.readFileSync(__dirname + '/users.json'));
  const uid = (e) => ids.find((u) => u.email.startsWith(e)).id;
  const a = await session(b, 'aarav@demo.jce');
  const qos = await ask(a, 'ask-os', 'Can someone explain the OS scheduling algorithms? I am preparing for my exams.', 'Our Operating Systems exam is in two weeks. I get confused between the CPU scheduling algorithms and the numericals on them.', 'Operating Systems');
  const qweb = await ask(a, 'ask-web', 'What skills should I learn to get a Web Development internship?', 'I am in 2nd year CSE and want a web development internship next summer. Where should I start?', 'Internships');
  console.log('ids', qos, qweb, sql(`select string_agg(p.display_name||':'||round(r.score::numeric,2), ', ') from question_routes r join profiles p on p.id=r.mentor_id where question_id in (${qos},${qweb})`));
  const pr = await session(b, 'priya@demo.jce');
  for (const [path, seq] of [['/notifications', 'priya-notif'], ['/for-you', 'priya-foryou'], ['/q/' + qos, 'priya-compose']]) {
    await pr.goto(B + path);
    await clean(pr);
    await pr.waitForTimeout(1500);
    if (seq === 'priya-compose') { await pr.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pr.waitForTimeout(600); }
    await snap(pr, seq);
  }
  const ro = await session(b, 'rohan@demo.jce');
  await ro.goto(B + '/notifications');
  await clean(ro);
  await ro.waitForTimeout(1500);
  await snap(ro, 'rohan-notif');
  const ans = (q, who, body, mins, up) => sql(`insert into answers (question_id,author_id,body,created_at,upvotes) values (${q},'${uid(who)}',$a$${body}$a$,now()-interval '${mins} minutes',${up}) returning id`).split('\n')[0];
  const a1 = ans(qos, 'priya', 'Start with **FCFS, SJF, Priority Scheduling and Round Robin**. Understand their working with examples and practise numerical problems.\n\n1. **FCFS**: run in order of arrival. Simple, but short jobs wait behind long ones.\n2. **SJF**: shortest burst first. Lowest average waiting time; know preemptive (SRTF) too.\n3. **Priority**: highest priority first. Mention *starvation* and *aging*.\n4. **Round Robin**: fixed time quantum, best for time sharing.\n\nFor every numerical, draw the **Gantt chart** first, then compute waiting and turnaround time.'.replace(/\n/g, '\n'), 12, 14);
  ans(qos, 'sneha', "Adding to Priya's answer: make a table with *arrival, burst, completion, turnaround, waiting* for every problem. Examiners give marks for the table even if one value is off.", 6, 6);
  const a2 = ans(qweb, 'rohan', 'Start with **HTML, CSS and JavaScript**. Then learn **React**, build projects, and create a **GitHub portfolio**.\n\n- Month 1: HTML, CSS (Flexbox, Grid), responsive layouts\n- Month 2: JavaScript, DOM, fetch and APIs\n- Month 3: React, components, state, routing\n- Then: 2 or 3 real projects, deployed\n\nPut everything on GitHub with a clean README. Recruiters open your links before your resume.', 8, 21);
  ans(qweb, 'vikram', 'Also practise basic DSA alongside. Most web internship interviews still have one easy coding round.', 4, 9);
  sql(`update answers set is_faculty_verified=true where id=${a1}`);
  for (const aid of [a1, a2]) {
    sql(`update answers set is_accepted=true where id=${aid}`);
    sql(`update questions set accepted_answer_id=${aid}, status='solved' where id=(select question_id from answers where id=${aid})`);
    sql(`insert into point_events (college_id,profile_id,kind,points,answer_id,semester_key) select college_id,author_id,'accepted',10,id,private.semester_key() from answers where id=${aid}`);
  }
  await a.goto(B + '/notifications');
  await clean(a);
  await a.waitForTimeout(1500);
  await snap(a, 'aarav-notif');
  for (const [q, seq] of [[qos, 'aarav-answer-os'], [qweb, 'aarav-answer-web']]) {
    await a.goto(B + '/q/' + q);
    await clean(a);
    await a.waitForTimeout(1800);
    await snap(a, seq);
    for (let y = 0; y <= 520; y += 8) {
      await a.evaluate((y) => window.scrollTo(0, y), y);
      await a.waitForTimeout(20);
      await snap(a, seq);
    }
  }
  await b.close();
})();
