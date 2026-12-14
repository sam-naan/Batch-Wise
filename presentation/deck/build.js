// Builds BatchWise-Final-Presentation.pptx from the real app screenshots in ./assets.
// Run: NODE_PATH=<dir with pptxgenjs, react-icons, react, react-dom, sharp> node build.js
const path = require('path');
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa6');
const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');

const A = (f) => path.join(__dirname, 'assets', f);
const OUT = path.join(__dirname, '..', 'BatchWise-Final-Presentation.pptx');

const HEX = { navy: '161C4F', deep: '1C2560', indigo: '2B3A8C', sky: '5468D4', accent: 'D9901A', cap: 'F0B13E', ink: '1C2346', muted: '5D6488', bg: 'F5F6FA', line: 'DDE0EC', good: '1D7A4F', top: '7B8CE8', white: 'FFFFFF', indigoSoft: 'E7EAF8', accentSoft: 'FBEFD9', chromeMuted: 'A7B0E0' };
const THEME = {
  name: 'BatchWise',
  headFontFace: 'Arial',
  bodyFontFace: 'Calibri',
  colors: { dk1: HEX.ink, lt1: HEX.white, dk2: HEX.navy, lt2: HEX.bg, accent1: HEX.indigo, accent2: HEX.accent, accent3: HEX.sky, accent4: HEX.good, accent5: HEX.top, accent6: HEX.cap, hlink: HEX.indigo, folHlink: HEX.sky },
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pres.title = 'BatchWise – Final Presentation';
pres.author = 'BatchWise team';
pres.company = 'Jain College of Engineering, Belagavi';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, H = 7.5;

// ---------------------------------------------------------------- icons
const iconCache = {};
async function icon(name, color) {
  const key = name + color;
  if (!iconCache[key]) {
    const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: '#' + color, size: 256 }));
    iconCache[key] = 'image/png;base64,' + (await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64');
  }
  return iconCache[key];
}

// ---------------------------------------------------------------- layouts
const footerDark = [
  { image: { x: 0.6, y: 6.98, w: 0.26, h: 0.26, path: A('mark.png') } },
  { text: { text: 'BatchWise  ·  Final Project Presentation', options: { x: 0.92, y: 6.95, w: 5, h: 0.32, fontSize: 10, color: HEX.chromeMuted, fontFace: 'Calibri', margin: 0 } } },
];
const footerLight = [
  { image: { x: 0.6, y: 6.98, w: 0.26, h: 0.26, path: A('mark.png') } },
  { text: { text: 'BatchWise  ·  Final Project Presentation', options: { x: 0.92, y: 6.95, w: 5, h: 0.32, fontSize: 10, color: HEX.muted, fontFace: 'Calibri', margin: 0 } } },
];
const titlePh = (color) => ({ placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.42, w: 12.1, h: 0.85, fontSize: 32, bold: true, color, fontFace: 'Arial', valign: 'middle', align: 'left', margin: 0 }, text: 'Title' } });
const kickerPh = (color) => ({ placeholder: { options: { name: 'kicker', type: 'body', x: 0.6, y: 0.16, w: 8, h: 0.3, fontSize: 12, bold: true, color, fontFace: 'Calibri', charSpacing: 3, margin: 0 }, text: 'KICKER' } });
pres.defineSlideMaster({ title: 'BW Light', background: { color: HEX.bg }, objects: [titlePh(HEX.navy), kickerPh(HEX.accent), ...footerLight], slideNumber: { x: 12.2, y: 6.95, w: 0.55, h: 0.32, fontSize: 10, color: HEX.muted, align: 'right' } });
pres.defineSlideMaster({ title: 'BW Dark', background: { color: HEX.navy }, objects: [titlePh(HEX.white), kickerPh(HEX.cap), ...footerDark], slideNumber: { x: 12.2, y: 6.95, w: 0.55, h: 0.32, fontSize: 10, color: HEX.chromeMuted, align: 'right' } });
pres.defineSlideMaster({ title: 'BW Cover', background: { color: HEX.navy }, objects: [] });
pres.defineSlideMaster({ title: 'BW Section', background: { color: HEX.deep }, objects: [
  { placeholder: { options: { name: 'title', type: 'title', x: 0.9, y: 2.75, w: 9, h: 1.2, fontSize: 48, bold: true, color: HEX.white, fontFace: 'Arial', align: 'left', margin: 0 }, text: 'Section' } },
  { placeholder: { options: { name: 'body', type: 'body', x: 0.9, y: 3.95, w: 9, h: 0.8, fontSize: 20, color: HEX.chromeMuted, fontFace: 'Calibri', margin: 0 }, text: 'Subtitle' } },
  ...footerDark] });

// ---------------------------------------------------------------- helpers
// Objects whose name starts with "aNN_" get an entrance animation in that order (added after export by animate.py).
let seq = 0;
const an = (kind = 'fade') => `a${String(++seq).padStart(2, '0')}_${kind}`;
const ALL = [];
function newSlide(master, section) { seq = 0; const sl = pres.addSlide({ masterName: master, sectionTitle: section }); ALL.push(sl); return sl; }
const PHONE_RATIO = 0.4621; // framed phone width / height
function phone(s, file, x, y, h, kind = 'up') {
  s.addImage({ path: A(`phone-${file}.png`), x, y, h, w: h * PHONE_RATIO, objectName: an(kind), altText: `BatchWise app screen: ${file.replace(/^\d+[a-z]?-/, '').replace(/-/g, ' ')}` });
}
function txt(s, text, o) { s.addText(text, { isTextBox: true, fontFace: 'Calibri', margin: 0, valign: 'top', ...o }); }
function card(s, x, y, w, h, fill, opts = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.14, fill: { color: fill, transparency: opts.transparency || 0 }, line: { color: opts.line || fill, width: opts.line ? 1 : 0, transparency: opts.lineT || 0 }, shadow: opts.shadow ? { type: 'outer', color: '1C2346', opacity: 0.12, blur: 10, offset: 3, angle: 90 } : undefined, objectName: opts.name || an('fade') });
}
async function iconCircle(s, x, y, d, ic, bg, fg, name) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg, width: 0 }, objectName: name || an('fade') });
  s.addImage({ data: await icon(ic, fg), x: x + d * 0.25, y: y + d * 0.25, w: d * 0.5, h: d * 0.5, objectName: 'ic_' + seq, altText: '' });
}
const bullets = (items, o = {}) => items.map((t, i) => {
  const parts = Array.isArray(t) ? t : [t];
  return parts.map((p, j) => ({ text: typeof p === 'string' ? p : p.t, options: { bullet: j === 0 ? { indent: 16 } : false, bold: typeof p !== 'string' && p.b, color: typeof p !== 'string' && p.c ? p.c : o.color, breakLine: j === parts.length - 1 && i < items.length - 1, paraSpaceAfter: 6 } }));
}).flat();

(async () => {
  // ============================================================ 1. Cover
  pres.addSection({ title: 'Opening' });
  let s = newSlide('BW Cover', 'Opening');
  s.addImage({ path: A('mark.png'), x: 0.8, y: 1.15, w: 1.0, h: 1.0, objectName: an('zoom') });
  txt(s, [{ text: 'Batch', options: { color: HEX.white } }, { text: 'Wise', options: { color: HEX.cap } }], { x: 1.95, y: 1.15, w: 5.5, h: 1.0, fontSize: 60, bold: true, fontFace: 'Arial', valign: 'middle', objectName: an('fade') });
  txt(s, 'Ask the batches above you.', { x: 0.8, y: 2.55, w: 6.6, h: 0.7, fontSize: 30, bold: true, color: HEX.white, fontFace: 'Arial', objectName: an('up') });
  txt(s, 'A student-to-student guidance platform that connects juniors with the right seniors for academic doubts, exam preparation and career guidance.', { x: 0.8, y: 3.3, w: 6.3, h: 1.1, fontSize: 18, color: HEX.chromeMuted, objectName: an('up') });
  card(s, 0.8, 4.65, 2.75, 0.55, HEX.indigo, { name: an('fade') });
  txt(s, 'Academic guidance', { x: 0.8, y: 4.65, w: 2.75, h: 0.55, fontSize: 15, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'lbl1' });
  card(s, 3.7, 4.65, 2.55, 0.55, HEX.accent, { name: an('fade') });
  txt(s, 'Career guidance', { x: 3.7, y: 4.65, w: 2.55, h: 0.55, fontSize: 15, bold: true, color: '1B1100', align: 'center', valign: 'middle', objectName: 'lbl2' });
  s.addImage({ path: A('college-logo.png'), x: 0.8, y: 5.85, w: 0.62, h: 0.62, objectName: an('fade') });
  txt(s, [{ text: 'Final Project Presentation', options: { bold: true, color: HEX.white, breakLine: true } }, { text: 'Department of CSE  ·  Jain College of Engineering, Belagavi', options: { color: HEX.chromeMuted } }], { x: 1.55, y: 5.85, w: 5.8, h: 0.66, fontSize: 14, valign: 'middle', objectName: 'cov_foot' });
  phone(s, '01-welcome-step1', 7.55, 0.55, 6.2, 'up');
  phone(s, '04-home', 10.25, 1.0, 6.2, 'up');
  s.addNotes('Open with the story video, then this slide. BatchWise is a question-and-answer and guidance platform for our college: juniors ask, the right seniors are notified, helpful answers earn points, and every answer stays searchable for the next batch.');

  // ============================================================ 2. Problem
  pres.addSection({ title: 'Problem' });
  s = newSlide('BW Light', 'Problem');
  s.addText('THE PROBLEM', { placeholder: 'kicker' });
  s.addText('Every student has questions. Few know whom to ask', { placeholder: 'title' });
  const qs = [['FaBookOpen', 'How do I understand this difficult subject?'], ['FaCalendarCheck', 'How should I prepare for my upcoming exams?'], ['FaUserGraduate', 'Where can I find someone who can explain my doubts?'], ['FaCompass', 'Which career path should I choose?'], ['FaBriefcase', 'How do I get an internship?']];
  for (let i = 0; i < qs.length; i++) {
    const y = 1.55 + i * 0.98;
    card(s, 0.6, y, 6.6, 0.82, HEX.white, { shadow: true, name: an('right') });
    await iconCircle(s, 0.78, y + 0.14, 0.54, qs[i][0], HEX.indigoSoft, HEX.indigo, 'qi' + i);
    txt(s, qs[i][1], { x: 1.5, y: y, w: 5.55, h: 0.82, fontSize: 17, bold: true, color: HEX.ink, valign: 'middle', objectName: 'qt' + i });
  }
  txt(s, 'Where students look for answers today', { x: 7.75, y: 1.55, w: 5, h: 0.4, fontSize: 18, bold: true, color: HEX.navy, objectName: an('fade') });
  const today = [['FaWhatsapp', 'Class WhatsApp groups', 'Answers scroll away in a day and are never found by the next batch.'], ['FaPersonCircleQuestion', 'Approaching seniors directly', 'Juniors hesitate; seniors are busy and do not know who needs them.'], ['FaGoogle', 'Searching the internet', 'Generic answers, not our VTU syllabus, our faculty or our placements.']];
  for (let i = 0; i < today.length; i++) {
    const y = 2.15 + i * 1.5;
    await iconCircle(s, 7.75, y, 0.62, today[i][0], HEX.accentSoft, HEX.accent, an('fade'));
    txt(s, [{ text: today[i][1], options: { bold: true, color: HEX.ink, fontSize: 17, breakLine: true } }, { text: today[i][2], options: { color: HEX.muted, fontSize: 15 } }], { x: 8.6, y: y - 0.05, w: 4.1, h: 1.2, objectName: 'tt' + i });
  }
  s.addNotes('These are the questions every junior has. The guidance exists in our own college, with seniors who just went through the same subjects, exams and internship hunts, but there is no easy, organised way to reach them.');

  // ============================================================ 3. Gap
  s = newSlide('BW Dark', 'Problem');
  s.addText('THE GAP', { placeholder: 'kicker' });
  s.addText('Guidance is available. Asking for it isn’t easy', { placeholder: 'title' });
  card(s, 0.6, 1.55, 5.9, 4.6, 'FFFFFF', { transparency: 92, line: 'FFFFFF', lineT: 80, name: an('left') });
  card(s, 6.85, 1.55, 5.9, 4.6, HEX.accent, { transparency: 85, line: HEX.cap, lineT: 40, name: an('right') });
  txt(s, 'Without BatchWise', { x: 0.95, y: 1.8, w: 5.2, h: 0.5, fontSize: 22, bold: true, color: HEX.chromeMuted, fontFace: 'Arial', objectName: 'g1' });
  txt(s, 'With BatchWise', { x: 7.2, y: 1.8, w: 5.2, h: 0.5, fontSize: 22, bold: true, color: HEX.cap, fontFace: 'Arial', objectName: 'g2' });
  const wo = ['Juniors hesitate to approach seniors', 'Nobody knows which senior knows which subject', 'Answers lost in chat groups every semester', 'Career advice depends on who you happen to know', 'No recognition for seniors who help'];
  const wi = ['Ask in seconds, even anonymously', 'Questions routed to seniors who know the subject', 'Every answer stays searchable for the next batch', 'Internships, placements and opportunities in one place', 'Points, leaderboard and Top Mentor badges'];
  txt(s, bullets(wo, { color: 'E9ECFB' }), { x: 0.95, y: 2.55, w: 5.3, h: 3.4, fontSize: 20, objectName: an('fade') });
  txt(s, bullets(wi, { color: HEX.white }), { x: 7.2, y: 2.55, w: 5.3, h: 3.4, fontSize: 20, objectName: an('fade') });

  // ============================================================ 4. Introducing
  pres.addSection({ title: 'Solution' });
  s = newSlide('BW Light', 'Solution');
  s.addText('THE SOLUTION', { placeholder: 'kicker' });
  s.addText('Introducing BatchWise', { placeholder: 'title' });
  phone(s, '04-home', 0.75, 1.4, 5.45, 'up');
  txt(s, 'A student-to-student guidance platform that bridges the gap between juniors and seniors. One platform. Two powerful purposes.', { x: 3.6, y: 1.45, w: 9.1, h: 0.8, fontSize: 18, color: HEX.ink, objectName: an('fade') });
  card(s, 3.6, 2.45, 4.45, 4.15, HEX.indigo, { name: an('up') });
  card(s, 8.3, 2.45, 4.45, 4.15, HEX.white, { shadow: true, line: HEX.cap, name: an('up') });
  await iconCircle(s, 3.9, 2.7, 0.62, 'FaGraduationCap', HEX.white, HEX.indigo, 'ic_a');
  await iconCircle(s, 8.6, 2.7, 0.62, 'FaRocket', HEX.accent, HEX.white, 'ic_c');
  txt(s, [{ text: 'Academic Guidance', options: { bold: true, fontSize: 21, color: HEX.white, breakLine: true } }, { text: 'Learn better. Clear doubts. Prepare smarter.', options: { fontSize: 14, color: 'C9D0F5' } }], { x: 4.65, y: 2.65, w: 3.3, h: 0.95, fontFace: 'Arial', objectName: 'ah' });
  txt(s, [{ text: 'Career Guidance', options: { bold: true, fontSize: 21, color: HEX.navy, breakLine: true } }, { text: 'Explore opportunities. Develop skills. Build your future.', options: { fontSize: 14, color: HEX.muted } }], { x: 9.35, y: 2.65, w: 3.3, h: 0.95, fontFace: 'Arial', objectName: 'ch' });
  txt(s, bullets(['Subject-related doubts', 'Difficult concepts', 'Exam preparation', 'Previous question discussions', 'Technical subject guidance'], { color: HEX.white }), { x: 3.9, y: 3.85, w: 3.95, h: 2.6, fontSize: 16, objectName: an('fade') });
  txt(s, bullets(['Internship opportunities and preparation', 'Technical skills', 'Placement preparation', 'Career path suggestions', 'Industry-related guidance'], { color: HEX.ink }), { x: 8.6, y: 3.85, w: 3.95, h: 2.6, fontSize: 16, objectName: an('fade') });

  // ============================================================ 5. How it works
  s = newSlide('BW Light', 'Solution');
  s.addText('HOW IT WORKS', { placeholder: 'kicker' });
  s.addText('From question to answer in four steps', { placeholder: 'title' });
  const steps = [['05b-ask-filled', '1', 'Junior asks', 'Tags the subject; anonymous if they want'], ['17b-senior-notifications-os', '2', 'Right seniors notified', 'Routed by subject knowledge'], ['06b-answer-scrolled', '3', 'Seniors answer', 'Asker accepts the best answer'], ['15-search', '4', 'Saved for the next batch', 'Searchable by subject and keyword']];
  for (let i = 0; i < 4; i++) {
    const x = 0.75 + i * 3.1;
    phone(s, steps[i][0], x + 0.42, 1.38, 4.0, 'up');
    s.addShape(pres.shapes.OVAL, { x: x + 0.15, y: 5.5, w: 0.5, h: 0.5, fill: { color: i === 3 ? HEX.accent : HEX.indigo }, line: { width: 0, color: HEX.indigo }, objectName: an('zoom') });
    txt(s, steps[i][1], { x: x + 0.15, y: 5.5, w: 0.5, h: 0.5, fontSize: 18, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'n' + i });
    txt(s, [{ text: steps[i][2], options: { bold: true, fontSize: 16, color: HEX.navy, breakLine: true } }, { text: steps[i][3], options: { fontSize: 14, color: HEX.muted } }], { x: x + 0.78, y: 5.45, w: 2.25, h: 1.05, objectName: an('fade') });
    if (i < 3) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.82, y: 3.2, w: 0.36, h: 0.3, fill: { color: HEX.cap }, line: { width: 0, color: HEX.cap }, objectName: 'ar' + i });
  }

  // ============================================================ 6. Section: walkthrough
  pres.addSection({ title: 'Product walkthrough' });
  s = newSlide('BW Section', 'Product walkthrough');
  s.addText('Product walkthrough', { placeholder: 'title' });
  s.addText('Real screens from the working app, with demo students', { placeholder: 'body' });
  phone(s, '06-question-os', 10.0, 0.75, 6.0, 'up');

  // ============================================================ 7. Ask
  s = newSlide('BW Light', 'Product walkthrough');
  s.addText('ACADEMIC GUIDANCE  ·  ASK', { placeholder: 'kicker' });
  s.addText('Ask a doubt in seconds', { placeholder: 'title' });
  phone(s, '05b-ask-filled', 0.75, 1.4, 5.45, 'up');
  phone(s, '05c-question-posted', 3.6, 1.4, 5.45, 'up');
  const askF = [['FaTags', 'Subject and semester tags', 'Pickers show your branch’s VTU subjects plus college-wide topics (Placements, Internships, Electives…).'], ['FaUserSecret', 'Ask anonymously', 'Other students never see your name. Only moderators can, to act on ragging reports.'], ['FaClone', 'Duplicate check while you type', 'Similar earlier questions appear live, using AI embeddings (gte-small + pgvector).'], ['FaMarkdown', 'Rich details', 'Markdown for code, lists and formulas. Phone numbers and UPI IDs are blocked for safety.']];
  for (let i = 0; i < askF.length; i++) {
    const y = 1.5 + i * 1.3;
    await iconCircle(s, 6.75, y, 0.6, askF[i][0], HEX.indigoSoft, HEX.indigo, an('fade'));
    txt(s, [{ text: askF[i][1], options: { bold: true, fontSize: 17, color: HEX.ink, breakLine: true } }, { text: askF[i][2], options: { fontSize: 14, color: HEX.muted } }], { x: 7.55, y: y - 0.05, w: 5.2, h: 1.15, objectName: 'af' + i });
  }

  // ============================================================ 8. Routing
  s = newSlide('BW Dark', 'Product walkthrough');
  s.addText('SMART ROUTING', { placeholder: 'kicker' });
  s.addText('The right question reaches the right senior', { placeholder: 'title' });
  card(s, 0.6, 1.5, 6.6, 3.15, 'FFFFFF', { transparency: 90, line: 'FFFFFF', lineT: 75, name: an('fade') });
  txt(s, 'Routing score for every senior (older batch, same college)', { x: 0.9, y: 1.68, w: 6.1, h: 0.4, fontSize: 15, bold: true, color: HEX.cap, objectName: 'rs' });
  txt(s, bullets([[{ t: '+3  ', b: true, c: HEX.cap }, 'marked “can help” in the subject'], [{ t: '+2  ', b: true, c: HEX.cap }, 'lists the subject on their profile'], [{ t: '+1.5 × ln(1 + accepted answers)  ', b: true, c: HEX.cap }, 'in that subject'], [{ t: '+0.5  ', b: true, c: HEX.cap }, 'active in the last 14 days'], [{ t: '−1  ', b: true, c: HEX.cap }, 'per open question already waiting on them']], { color: HEX.white }), { x: 0.9, y: 2.15, w: 6.1, h: 2.4, fontSize: 16, objectName: an('fade') });
  card(s, 0.6, 4.85, 6.6, 1.75, HEX.accent, { transparency: 82, line: HEX.cap, lineT: 50, name: an('up') });
  txt(s, [{ text: 'Live example from the demo: ', options: { bold: true, color: HEX.cap } }, { text: '“Can someone explain the OS scheduling algorithms?” was routed to Priya (score 5.54), the OS professor (5.54) and Sneha (3.50). The top 5 are notified instantly; unanswered questions are re-routed after 48 hours.', options: { color: HEX.white } }], { x: 0.9, y: 5.0, w: 6.1, h: 1.5, fontSize: 15, objectName: 'ex' });
  phone(s, '17b-senior-notifications-os', 7.65, 1.45, 5.2, 'up');
  phone(s, '16b-senior-for-you-os', 10.3, 1.45, 5.2, 'up');
  txt(s, 'Senior’s notifications', { x: 7.65, y: 6.7, w: 2.4, h: 0.3, fontSize: 12, color: HEX.chromeMuted, align: 'center', objectName: 'c1' });
  txt(s, '“For you” feed', { x: 10.3, y: 6.7, w: 2.4, h: 0.3, fontSize: 12, color: HEX.chromeMuted, align: 'center', objectName: 'c2' });

  // ============================================================ 9. Answers
  s = newSlide('BW Light', 'Product walkthrough');
  s.addText('ACADEMIC GUIDANCE  ·  ANSWER', { placeholder: 'kicker' });
  s.addText('Seniors answer. The best answer rises', { placeholder: 'title' });
  const ansF = [['FaCircleCheck', 'Accepted by asker', 'The junior marks the answer that helped. Senior earns +10 points.'], ['FaCertificate', 'Faculty verified', 'Faculty can verify an answer (+5), shown with a badge.'], ['FaThumbsUp', 'Upvotes and “outdated” flags', 'Upvotes (+1) surface good answers; flags catch syllabus changes.'], ['FaWandMagicSparkles', 'Draft with AI', 'Seniors get an AI first draft that learns from earlier accepted answers (Gemini, Claude or OpenRouter, 10 a day).']];
  for (let i = 0; i < ansF.length; i++) {
    const y = 1.5 + i * 1.3;
    await iconCircle(s, 0.6, y, 0.6, ansF[i][0], i === 3 ? HEX.accentSoft : HEX.indigoSoft, i === 3 ? HEX.accent : HEX.indigo, an('fade'));
    txt(s, [{ text: ansF[i][1], options: { bold: true, fontSize: 17, color: HEX.ink, breakLine: true } }, { text: ansF[i][2], options: { fontSize: 14, color: HEX.muted } }], { x: 1.4, y: y - 0.05, w: 5.2, h: 1.15, objectName: 'nf' + i });
  }
  phone(s, '06b-answer-scrolled', 7.2, 1.4, 5.45, 'up');
  phone(s, '18b-composer-crop', 10.05, 1.4, 5.45, 'up');

  // ============================================================ 10. Career
  s = newSlide('BW Light', 'Product walkthrough');
  s.addText('CAREER GUIDANCE', { placeholder: 'kicker' });
  s.addText('Internships, placements and opportunities', { placeholder: 'title' });
  phone(s, '07-question-web', 0.75, 1.4, 5.45, 'up');
  phone(s, '09-opportunities', 3.6, 1.4, 5.45, 'up');
  card(s, 6.6, 1.5, 6.15, 2.35, HEX.white, { shadow: true, name: an('fade') });
  txt(s, [{ text: 'Career questions, answered by people one step ahead', options: { bold: true, fontSize: 17, color: HEX.navy, breakLine: true } }, { text: 'College-wide topics (Internships, Placements, Higher Studies, Electives) route to final-year students and alumni who have been through it.', options: { fontSize: 15, color: HEX.muted } }], { x: 6.9, y: 1.7, w: 5.6, h: 2.0, objectName: 'cq' });
  card(s, 6.6, 4.05, 6.15, 2.55, HEX.navy, { name: an('fade') });
  txt(s, 'Opportunities board', { x: 6.9, y: 4.22, w: 5.6, h: 0.4, fontSize: 17, bold: true, color: HEX.cap, objectName: 'ob' });
  const types = ['Internship referrals', 'Hackathon teams', 'Club recruitment', 'Project help', 'Event volunteers'];
  for (let i = 0; i < types.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    card(s, 6.9 + col * 1.92, 4.75 + row * 0.6, 1.8, 0.46, HEX.indigo, { name: an('zoom') });
    txt(s, types[i], { x: 6.9 + col * 1.92, y: 4.75 + row * 0.6, w: 1.8, h: 0.46, fontSize: 13, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'ty' + i });
  }
  txt(s, 'Deadlines, apply links, branch filters; posts expire after 45 days.', { x: 6.9, y: 6.0, w: 5.6, h: 0.45, fontSize: 14, color: HEX.chromeMuted, objectName: 'od' });

  // ============================================================ 11. Recognition
  s = newSlide('BW Light', 'Product walkthrough');
  s.addText('MOTIVATION', { placeholder: 'kicker' });
  s.addText('Seniors are recognised for helping', { placeholder: 'title' });
  phone(s, '10-leaderboard', 0.75, 1.4, 5.45, 'up');
  phone(s, '13-profile-senior', 3.6, 1.4, 5.45, 'up');
  const pts = [['+10', 'Answer accepted by the asker'], ['+5', 'Answer verified by faculty'], ['+1', 'Upvote from another student']];
  for (let i = 0; i < 3; i++) {
    const x = 6.6 + i * 2.1;
    card(s, x, 1.5, 1.95, 1.85, i === 0 ? HEX.accent : HEX.white, { shadow: true, name: an('up') });
    txt(s, pts[i][0], { x, y: 1.62, w: 1.95, h: 0.85, fontSize: 40, bold: true, fontFace: 'Arial', align: 'center', color: i === 0 ? '1B1100' : HEX.indigo, objectName: 'pv' + i });
    txt(s, pts[i][1], { x: x + 0.15, y: 2.5, w: 1.65, h: 0.75, fontSize: 13, align: 'center', color: i === 0 ? '1B1100' : HEX.muted, objectName: 'pl' + i });
  }
  txt(s, 'Semester, all-time and department leaderboards. The top 3 each semester earn the Top Mentor badge.', { x: 6.6, y: 3.55, w: 6.15, h: 0.7, fontSize: 15, color: HEX.ink, objectName: an('fade') });
  card(s, 6.6, 4.35, 6.15, 2.25, HEX.indigoSoft, { name: an('fade') });
  txt(s, [{ text: 'Fair by design (anti-gaming rules in the database)', options: { bold: true, color: HEX.navy, fontSize: 15, breakLine: true } }], { x: 6.85, y: 4.48, w: 5.7, h: 0.4, objectName: 'fr' });
  txt(s, bullets(['No points between batchmates; accounts must be 3 days old', 'Daily caps: 5 accepted answers, 20 upvote points per senior', 'Reciprocal point trading is flagged to moderators', 'Un-accept, un-vote or delete reverses the points'], { color: HEX.ink }), { x: 6.85, y: 4.9, w: 5.75, h: 1.65, fontSize: 14, objectName: an('fade') });

  // ============================================================ 12. Community
  s = newSlide('BW Light', 'Product walkthrough');
  s.addText('COMMUNITY', { placeholder: 'kicker' });
  s.addText('Connect, stay notified, find answers fast', { placeholder: 'title' });
  const com = [['11-network', 'Network', 'Connect with seniors: request, accept, ignore or withdraw. See people in your branch.'], ['12-notifications', 'Realtime notifications', 'New answers, accepted answers, routed questions and connection requests, live.'], ['15-search', 'Hybrid search', 'Keyword + meaning-based search with subject, status and semester filters.'], ['19-profile-junior', 'Profiles', 'Branch and semester from the USN, subjects you can help with, points and answers.']];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.1;
    phone(s, com[i][0], x + 0.42, 1.38, 3.85, 'up');
    txt(s, [{ text: com[i][1], options: { bold: true, fontSize: 16, color: HEX.navy, breakLine: true } }, { text: com[i][2], options: { fontSize: 13.5, color: HEX.muted } }], { x: x + 0.1, y: 5.35, w: 2.85, h: 1.35, objectName: an('fade') });
  }

  // ============================================================ 13. Safety
  s = newSlide('BW Dark', 'Product walkthrough');
  s.addText('SAFETY AND MODERATION', { placeholder: 'kicker' });
  s.addText('A safe space for juniors', { placeholder: 'title' });
  phone(s, '20-moderation', 0.75, 1.4, 5.45, 'up');
  const safe = [['FaShieldHalved', 'Contact details blocked', 'Database triggers reject phone numbers, UPI IDs and emails in posts.'], ['FaFlag', 'Report and auto-hide', 'Six report reasons; content hides itself at 3 reporters.'], ['FaTriangleExclamation', 'Anti-ragging first', 'Ragging reports alert moderators immediately; national helpline shown.'], ['FaGauge', 'Rate limits', '10 questions, 50 answers and 5 opportunities per day.'], ['FaScroll', 'Audit log', 'Every moderator action (warn, hide, restrict) is recorded.'], ['FaUserLock', 'Verified students only', 'Accounts come from the college roster; no open sign-up.']];
  for (let i = 0; i < safe.length; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 3.85 + col * 4.5, y = 1.5 + row * 1.72;
    card(s, x, y, 4.3, 1.55, 'FFFFFF', { transparency: 91, line: 'FFFFFF', lineT: 78, name: an('fade') });
    s.addImage({ data: await icon(safe[i][0], HEX.cap), x: x + 0.25, y: y + 0.25, w: 0.42, h: 0.42, objectName: 'si' + i, altText: '' });
    txt(s, [{ text: safe[i][1], options: { bold: true, fontSize: 16, color: HEX.white, breakLine: true } }, { text: safe[i][2], options: { fontSize: 13.5, color: 'C9D0F5' } }], { x: x + 0.85, y: y + 0.18, w: 3.3, h: 1.25, objectName: 'st' + i });
  }

  // ============================================================ 14. Onboarding
  s = newSlide('BW Light', 'Product walkthrough');
  s.addText('ONBOARDING', { placeholder: 'kicker' });
  s.addText('Only real students of the college can join', { placeholder: 'title' });
  phone(s, '01-welcome-step1', 0.75, 1.4, 5.45, 'up');
  phone(s, '02-login', 3.6, 1.4, 5.45, 'up');
  const ob = [['Admin imports the roster', 'CSV of USN + registered email, or one student at a time'], ['Student enters their USN', '2JI25CS014 gives batch 2025 and branch CS automatically'], ['6-digit code to the registered email', 'Hashed, single use, 10-minute expiry, 5 attempts'], ['Student sets their own password', 'Never the college portal password; then sign in with email']];
  for (let i = 0; i < ob.length; i++) {
    const y = 1.55 + i * 1.28;
    s.addShape(pres.shapes.OVAL, { x: 6.7, y, w: 0.62, h: 0.62, fill: { color: i === 3 ? HEX.accent : HEX.indigo }, line: { width: 0, color: HEX.indigo }, objectName: an('zoom') });
    txt(s, String(i + 1), { x: 6.7, y, w: 0.62, h: 0.62, fontSize: 20, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'on' + i });
    if (i < 3) s.addShape(pres.shapes.LINE, { x: 7.01, y: y + 0.66, w: 0, h: 0.58, line: { color: HEX.line, width: 2 }, objectName: 'ol' + i });
    txt(s, [{ text: ob[i][0], options: { bold: true, fontSize: 17, color: HEX.ink, breakLine: true } }, { text: ob[i][1], options: { fontSize: 14, color: HEX.muted } }], { x: 7.55, y: y - 0.04, w: 5.2, h: 1.0, objectName: an('fade') });
  }

  // ============================================================ 15. Admin
  s = newSlide('BW Light', 'Product walkthrough');
  s.addText('ADMIN CONSOLE', { placeholder: 'kicker' });
  s.addText('Run the platform for the whole college', { placeholder: 'title' });
  s.addImage({ path: A('browser-24-admin-desktop.png'), x: 0.6, y: 1.45, w: 7.6, h: 7.6 * 979 / 1500, objectName: an('up'), altText: 'Admin console on desktop' });
  phone(s, '24-admin', 8.55, 1.4, 5.45, 'up');
  txt(s, bullets(['Pilot KPIs', 'Roster CSV import', 'Departments and subjects', 'Roles and audit log'], { color: HEX.ink }), { x: 11.25, y: 1.6, w: 1.6, h: 3.6, fontSize: 14, objectName: an('fade') });
  txt(s, 'KPIs tracked live: activated students, weekly active users, questions and answers in the last 7 days, answered within 24 h, accepted-answer rate, seniors answering, open reports.', { x: 0.6, y: 6.5, w: 7.6, h: 0.45, fontSize: 13, color: HEX.muted, objectName: an('fade') });

  // ============================================================ 16. Section: under the hood
  pres.addSection({ title: 'Under the hood' });
  s = newSlide('BW Section', 'Under the hood');
  s.addText('Under the hood', { placeholder: 'title' });
  s.addText('Architecture, data model, security and quality', { placeholder: 'body' });
  s.addImage({ data: await icon('FaLayerGroup', HEX.cap), x: 10.3, y: 2.6, w: 2.0, h: 2.0, objectName: an('zoom'), altText: '' });

  // ============================================================ 17. Architecture
  s = newSlide('BW Light', 'Under the hood');
  s.addText('ARCHITECTURE', { placeholder: 'kicker' });
  s.addText('A modern, serverless architecture', { placeholder: 'title' });
  const box = async (x, y, w, h, fill, head, lines, ic, light) => {
    card(s, x, y, w, h, fill, { shadow: !light, line: light ? HEX.line : undefined, name: an('up') });
    s.addImage({ data: await icon(ic, light ? HEX.indigo : HEX.cap), x: x + 0.25, y: y + 0.25, w: 0.42, h: 0.42, objectName: 'bi' + seq, altText: '' });
    txt(s, head, { x: x + 0.8, y: y + 0.2, w: w - 1.0, h: 0.5, fontSize: 17, bold: true, color: light ? HEX.navy : HEX.white, valign: 'middle', objectName: 'bh' + seq });
    txt(s, bullets(lines, { color: light ? HEX.ink : 'E9ECFB' }), { x: x + 0.3, y: y + 0.85, w: w - 0.5, h: h - 1.0, fontSize: 14, objectName: 'bl' + seq });
  };
  await box(0.6, 1.55, 3.6, 4.6, HEX.white, 'Web app (PWA)', ['Next.js 15 App Router', 'React 19 + TypeScript', 'Tailwind CSS v4', 'Server components, middleware session check', 'Installable on phones', 'Hosted on Vercel'], 'FaMobileScreen', true);
  await box(4.85, 1.55, 4.3, 4.6, HEX.navy, 'Supabase backend (Mumbai)', ['Postgres with Row Level Security', 'Auth (email + password, roster-verified)', 'Realtime notifications', 'Storage for avatars', 'pgvector for semantic search', 'pg_cron: re-routing and cleanup jobs', 'Edge Functions: auth, ai (Deno)'], 'FaDatabase', false);
  await box(9.8, 1.55, 2.95, 4.6, HEX.white, 'External services', ['Gemini / Claude / OpenRouter for AI drafts', 'gte-small embeddings', 'Gmail SMTP or Resend for codes', 'Cloudflare Turnstile CAPTCHA'], 'FaPlug', true);
  s.addShape(pres.shapes.LEFT_RIGHT_ARROW, { x: 4.28, y: 3.8, w: 0.5, h: 0.36, fill: { color: HEX.cap }, line: { width: 0, color: HEX.cap }, objectName: 'arr1' });
  s.addShape(pres.shapes.LEFT_RIGHT_ARROW, { x: 9.23, y: 3.8, w: 0.5, h: 0.36, fill: { color: HEX.cap }, line: { width: 0, color: HEX.cap }, objectName: 'arr2' });
  txt(s, 'Business rules live in the database (triggers, RPCs, RLS), so every client gets the same guarantees.', { x: 0.6, y: 6.35, w: 12.1, h: 0.4, fontSize: 14, italic: true, color: HEX.muted, objectName: an('fade') });

  // ============================================================ 18. Tech stack table
  s = newSlide('BW Light', 'Under the hood');
  s.addText('TECHNOLOGY STACK', { placeholder: 'kicker' });
  s.addText('What we built it with, and why', { placeholder: 'title' });
  const hdr = (t) => ({ text: t, options: { bold: true, color: HEX.white, fill: { color: HEX.navy }, fontSize: 14 } });
  const row = (a, b, c) => [{ text: a, options: { bold: true, color: HEX.navy } }, { text: b }, { text: c, options: { color: HEX.muted } }];
  s.addTable([
    [hdr('Layer'), hdr('Technology'), hdr('Why')],
    row('Frontend', 'Next.js 15, React 19, TypeScript, Tailwind CSS v4', 'Fast server rendering on cheap phones; type safety'),
    row('UI', 'Custom design system, lucide icons, Markdown (sanitised)', 'One consistent look; safe rich text'),
    row('Database', 'PostgreSQL 17 (Supabase), 9 SQL migrations', 'Relational data, triggers and RPCs for rules'),
    row('Security', 'Row Level Security, column grants, SECURITY DEFINER functions', 'Every query is checked in the database'),
    row('Auth', 'Supabase Auth + custom roster/OTP Edge Function', 'Only verified students of the college'),
    row('Search & AI', 'pgvector + gte-small, Gemini / Claude / OpenRouter', 'Duplicate detection, semantic search, answer drafts'),
    row('Realtime & jobs', 'Supabase Realtime, pg_cron', 'Live notifications; 48-hour re-routing'),
    row('Quality', 'Vitest, pgTAP, ESLint, Prettier, GitHub Actions CI', 'Automated checks on every push'),
  ], { x: 0.6, y: 1.5, w: 12.1, colW: [2.0, 5.3, 4.8], fontSize: 13.5, fontFace: 'Calibri', color: HEX.ink, fill: { color: HEX.white }, border: { type: 'solid', pt: 0.75, color: HEX.line }, rowH: 0.52, valign: 'middle', margin: [3, 8, 3, 8], objectName: an('fade') });

  // ============================================================ 19. Database
  s = newSlide('BW Light', 'Under the hood');
  s.addText('DATA MODEL', { placeholder: 'kicker' });
  s.addText('Database design', { placeholder: 'title' });
  const groups = [['Identity', HEX.indigo, ['colleges', 'departments', 'roster', 'profiles', 'subjects', 'profile_subjects']], ['Questions & answers', HEX.sky, ['questions (+ vector embedding)', 'answers', 'answer_votes', 'answer_outdated_flags', 'question_routes']], ['Engagement', HEX.accent, ['point_events (append-only ledger)', 'opportunities', 'connections', 'notifications']], ['Safety', HEX.good, ['reports', 'audit_log', 'private.otp_codes', 'private.rate_limits']]];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.1;
    card(s, x, 1.5, 2.9, 3.6, HEX.white, { shadow: true, name: an('up') });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.2, y: 1.7, w: 2.5, h: 0.5, rectRadius: 0.1, fill: { color: groups[i][1] }, line: { width: 0, color: groups[i][1] }, objectName: 'gh' + i });
    txt(s, groups[i][0], { x: x + 0.2, y: 1.7, w: 2.5, h: 0.5, fontSize: 15, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'gt' + i });
    txt(s, groups[i][2].map((t, j, a) => ({ text: t, options: { breakLine: j < a.length - 1, paraSpaceAfter: 5 } })), { x: x + 0.2, y: 2.4, w: 2.62, h: 2.6, fontSize: 12.5, color: HEX.ink, fontFace: 'Courier New', objectName: 'gl' + i });
  }
  card(s, 0.6, 5.3, 12.1, 1.35, HEX.indigoSoft, { name: an('fade') });
  txt(s, [{ text: 'Logic in the database: ', options: { bold: true, color: HEX.navy } }, { text: 'triggers validate posts and route questions; RPCs handle accept, vote, verify, moderate, leaderboard and “For you”; anonymous authors are hidden by column grants (only public_author_id is readable).', options: { color: HEX.ink } }], { x: 0.85, y: 5.42, w: 11.6, h: 1.1, fontSize: 15, valign: 'middle', objectName: 'dbl' });

  // ============================================================ 20. Security
  s = newSlide('BW Dark', 'Under the hood');
  s.addText('SECURITY', { placeholder: 'kicker' });
  s.addText('Security model', { placeholder: 'title' });
  const sec = [['FaIdCard', 'Roster-verified identity', 'USN + code to the college-registered email. OTPs SHA-256 hashed with a pepper.'], ['FaLock', 'RLS everywhere', 'Every table scoped to the viewer’s college; API roles start with no privileges.'], ['FaMask', 'True anonymity', 'Author column is not granted to API roles; only moderators see it in reports.'], ['FaCoins', 'Tamper-proof points', 'Append-only ledger written only by definer functions in a private schema.'], ['FaGlobe', 'Hardened web', 'Strict CSP, HSTS, frame-ancestors none, sanitised Markdown, server-verified sessions.'], ['FaStopwatch', 'Rate limiting', 'Per IP and per roll number on auth; per user on posting; CAPTCHA on code sending.']];
  for (let i = 0; i < sec.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.6 + col * 4.1, y = 1.55 + row * 2.6;
    card(s, x, y, 3.9, 2.4, 'FFFFFF', { transparency: 91, line: 'FFFFFF', lineT: 78, name: an('up') });
    await iconCircle(s, x + 0.3, y + 0.3, 0.66, sec[i][0], HEX.accent, HEX.white, 'sc' + i);
    txt(s, [{ text: sec[i][1], options: { bold: true, fontSize: 17, color: HEX.white, breakLine: true } }, { text: sec[i][2], options: { fontSize: 14, color: 'C9D0F5' } }], { x: x + 0.3, y: y + 1.08, w: 3.35, h: 1.25, objectName: 'sx' + i });
  }

  // ============================================================ 21. Quality
  s = newSlide('BW Light', 'Under the hood');
  s.addText('QUALITY', { placeholder: 'kicker' });
  s.addText('Tested, automated and responsive', { placeholder: 'title' });
  const stats = [['41', 'pgTAP database assertions', 'RLS, anonymity, points, anti-gaming, moderation'], ['22', 'unit tests (Vitest)', 'USN parsing, CSV import, formatting, subjects'], ['3', 'CI jobs on every push', 'Web, Edge Functions, Database']];
  for (let i = 0; i < 3; i++) {
    const y = 1.5 + i * 1.65;
    card(s, 0.6, y, 4.9, 1.45, HEX.white, { shadow: true, name: an('right') });
    txt(s, stats[i][0], { x: 0.8, y, w: 1.4, h: 1.45, fontSize: 46, bold: true, fontFace: 'Arial', color: i === 0 ? HEX.accent : HEX.indigo, valign: 'middle', objectName: 'sv' + i });
    txt(s, [{ text: stats[i][1], options: { bold: true, fontSize: 16, color: HEX.ink, breakLine: true } }, { text: stats[i][2], options: { fontSize: 13.5, color: HEX.muted } }], { x: 2.25, y: y + 0.22, w: 3.1, h: 1.1, objectName: 'sd' + i });
  }
  s.addImage({ path: A('browser-22-desktop-question.png'), x: 5.9, y: 1.5, w: 6.85, h: 6.85 * 979 / 1500, objectName: an('up'), altText: 'BatchWise question page on desktop' });
  txt(s, 'CI: typecheck → lint → unit tests → build  |  deno fmt, lint, check  |  migrations + pgTAP on a local Supabase stack', { x: 5.9, y: 6.1, w: 6.85, h: 0.6, fontSize: 13, color: HEX.muted, objectName: an('fade') });

  // ============================================================ 22. Impact & future
  pres.addSection({ title: 'Closing' });
  s = newSlide('BW Light', 'Closing');
  s.addText('IMPACT AND ROADMAP', { placeholder: 'kicker' });
  s.addText('What BatchWise changes, and what comes next', { placeholder: 'title' });
  const imp = [['From doubts', 'to clarity'], ['From confusion', 'to confidence'], ['From questions', 'to opportunities']];
  for (let i = 0; i < 3; i++) {
    const y = 1.5 + i * 1.7;
    card(s, 0.6, y, 5.9, 1.5, i === 1 ? HEX.accent : HEX.navy, { name: an('right') });
    txt(s, [{ text: imp[i][0] + ' ', options: { color: i === 1 ? '1B1100' : HEX.white } }, { text: imp[i][1], options: { color: i === 1 ? HEX.white : HEX.cap } }], { x: 0.95, y, w: 5.4, h: 1.5, fontSize: 26, bold: true, fontFace: 'Arial', valign: 'middle', objectName: 'im' + i });
  }
  txt(s, 'Roadmap', { x: 7.0, y: 1.5, w: 5.7, h: 0.45, fontSize: 20, bold: true, color: HEX.navy, objectName: an('fade') });
  const road = [['FaBell', 'Web push and a weekly email digest'], ['FaGoogle', 'Google Workspace sign-in and MFA for moderators'], ['FaRobot', 'AI moderation of posts and subject wiki summaries'], ['FaAward', 'Top Mentor certificates (PDF)'], ['FaMobileScreenButton', 'Native Android app'], ['FaBuildingColumns', 'Multi-college rollout (built multi-tenant)']];
  for (let i = 0; i < road.length; i++) {
    const y = 2.1 + i * 0.75;
    await iconCircle(s, 7.0, y, 0.52, road[i][0], HEX.indigoSoft, HEX.indigo, an('fade'));
    txt(s, road[i][1], { x: 7.7, y, w: 5.0, h: 0.52, fontSize: 16, color: HEX.ink, valign: 'middle', objectName: 'rd' + i });
  }

  // ============================================================ 23. Closing
  s = newSlide('BW Cover', 'Closing');
  s.addImage({ path: A('mark.png'), x: 4.85, y: 0.95, w: 0.95, h: 0.95, objectName: an('zoom') });
  txt(s, [{ text: 'Batch', options: { color: HEX.white } }, { text: 'Wise', options: { color: HEX.cap } }], { x: 5.9, y: 0.95, w: 4.5, h: 0.95, fontSize: 44, bold: true, fontFace: 'Arial', valign: 'middle', objectName: an('fade') });
  txt(s, [{ text: 'Connect. ', options: { color: HEX.white } }, { text: 'Ask. ', options: { color: HEX.cap } }, { text: 'Learn. ', options: { color: HEX.white } }, { text: 'Grow.', options: { color: HEX.cap } }], { x: 0.6, y: 2.4, w: 12.1, h: 1.2, fontSize: 60, bold: true, fontFace: 'Arial', align: 'center', valign: 'middle', objectName: an('up') });
  txt(s, 'Because every question deserves the right guidance.', { x: 0.6, y: 3.7, w: 12.1, h: 0.7, fontSize: 24, color: HEX.chromeMuted, align: 'center', objectName: an('up') });
  card(s, 5.17, 4.85, 3.0, 0.75, HEX.accent, { name: an('zoom') });
  txt(s, 'Thank you  ·  Questions?', { x: 5.17, y: 4.85, w: 3.0, h: 0.75, fontSize: 18, bold: true, color: '1B1100', align: 'center', valign: 'middle', objectName: 'ty' });
  s.addImage({ path: A('college-logo.png'), x: 6.37, y: 5.95, w: 0.6, h: 0.6, objectName: an('fade') });
  txt(s, 'Jain College of Engineering, Belagavi', { x: 0.6, y: 6.62, w: 12.1, h: 0.4, fontSize: 13, color: HEX.chromeMuted, align: 'center', objectName: 'cl' });

  const NOTES = [null, null, 'Guidance already exists in our college: seniors who passed the same subjects and went through the same internship hunt. What is missing is an easy, safe way to reach them, and a place where their answers are kept.', 'BatchWise has two purposes. Academic guidance: doubts, concepts, exam preparation and previous papers. Career guidance: internships, skills, placements and career paths.', 'The whole loop in four steps. A junior asks and tags a subject. The app notifies the seniors who know that subject. A senior answers and the junior accepts the best answer. The answer stays searchable for every batch after.', 'Everything that follows is captured from the working app, running with demo students.', 'Asking is quick: pick the subject and semester, add details in Markdown, optionally stay anonymous. While you type, similar questions that were already answered show up, using AI embeddings.', 'Routing is done inside the database when a question is posted. Each senior from an older batch gets a score from their subjects, their accepted answers in that subject, recent activity and current load. The top five are notified; anything unanswered for 48 hours is routed again.', 'Answers support Markdown. The asker accepts the one that helped (+10 points), faculty can verify (+5), students upvote (+1) and can flag answers that are outdated. Seniors can start from an AI draft that learns from earlier accepted answers.', 'Career guidance has two parts: career questions routed to final-year students and alumni, and an opportunities board for referrals, hackathon teams, club recruitment, project help and volunteers.', 'Points reward helping. They are stored in an append-only ledger and can only be written by database functions, with anti-gaming rules: no batchmate points, daily caps, reciprocity detection and automatic reversals.', 'Students can connect with seniors, get realtime notifications, search by keyword and meaning, and see profiles with branch, semester and the subjects people can help with.', 'Safety for juniors comes first: contact details are blocked in posts, reports auto-hide content, ragging reports reach moderators immediately, posting is rate limited and every moderator action is logged.', 'Only students on the college roster can join. The admin imports USNs and registered emails; the student proves ownership of that email with a one-time code and sets their own password.', 'The admin console shows pilot KPIs and manages the roster, departments, subjects, roles and the audit log.', 'Now the technical side: architecture, data model, security and testing.', 'The web app is a Next.js 15 progressive web app on Vercel. Supabase provides Postgres with row level security, auth, realtime, storage, pgvector and scheduled jobs, plus two Edge Functions for auth and AI.', 'Each technology choice and why we made it.', 'Seventeen tables in four groups. Most rules live in the database as triggers and RPCs, so they cannot be bypassed by any client.', 'Security is layered: roster-verified identity, row level security on every table, true anonymity through column grants, a tamper-proof points ledger, a hardened web layer and rate limiting.', '41 pgTAP assertions test the database rules, 22 unit tests cover the web helpers, and GitHub Actions runs three CI jobs on every push. The same app works on phones and desktops.', 'BatchWise turns doubts into clarity, confusion into confidence and questions into opportunities. Next: push notifications, Google sign-in, AI moderation, certificates, an Android app and more colleges.', 'Thank you. We are happy to take questions, and to demo the app live.'];
  ALL.forEach((sl, i) => { if (NOTES[i]) sl.addNotes(NOTES[i]); });
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})();
