// Builds BatchWise-Final-Presentation.pptx (dark, professional theme matching the team's title slide) from the real
// app screenshots in ./assets. Run: NODE_PATH=<pptxgenjs, react-icons, react, react-dom, sharp> PPTX_SKILL=<pptx skill dir> node build.js
// then: python3 animate.py ../BatchWise-Final-Presentation.pptx
const path = require('path');
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa6');
const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');

const A = (f) => path.join(__dirname, 'assets', f);
const OUT = path.join(__dirname, '..', 'BatchWise-Final-Presentation.pptx');

// ---------------------------------------------------------------- project facts (from the team's title slide)
const TEAM = [
  ['Saniya Soudagar', '2JI24CS115'], ['Samnaan Sanadi', '2JI24CS109'],
  ['Namrata Kurdekar', '2JI24CS068'], ['Satish Kamati', '2JI24CS120'],
];
const DIV = 'B';
const GUIDE = ['Prof. Sahana Patil', 'Assistant Professor, Department of Computer Science & Engineering'];
const COORD = ['Prof. Rashmi R. Ingalagi', 'Assistant Professor, Department of Computer Science & Engineering'];
const TAGLINE = 'A college question-and-answer platform that connects juniors with the right seniors';
const MOTTO = 'Ask once. Help every batch.';

// Light royal-blue and gold theme (the team's title slide). gold = text gold, goldFill = fills.
const X = { bg: 'F4F8FE', ink: '0F1B3D', soft: '2E3A63', muted: '5A6690', gold: 'A87400', goldFill: 'F2B705', lilac: '1546C8', blue: '1546C8', indigo: '0B2A7A', card: 'FFFFFF', line: 'E0A100', green: '1D7A4F', navy: '0B2A7A', rule: 'C9D6F2' };
const THEME = {
  name: 'Batch Wise',
  headFontFace: 'Calibri',
  bodyFontFace: 'Calibri',
  colors: { dk1: '0F1B3D', lt1: 'FFFFFF', dk2: '0B2A7A', lt2: 'F4F8FE', accent1: '1546C8', accent2: 'F2B705', accent3: '0B2A7A', accent4: '1D7A4F', accent5: '5A6690', accent6: 'D9901A', hlink: '1546C8', folHlink: '0B2A7A' },
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pres.title = 'Batch Wise – Mini Project Presentation';
pres.author = TEAM.map((t) => t[0]).join(', ');
pres.company = 'Jain College of Engineering, Belagavi';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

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
const footer = [
  { image: { x: 0.6, y: 6.93, w: 0.3, h: 0.3, path: A('college-logo.png') } },
  { text: { text: 'Jain College of Engineering, Belagavi  ·  Department of CSE', options: { x: 1.0, y: 6.92, w: 6, h: 0.32, fontSize: 10, color: X.muted, fontFace: 'Calibri', margin: 0, valign: 'middle' } } },
  { text: { text: 'Batch Wise  ·  Mini Project', options: { x: 8.5, y: 6.92, w: 3.6, h: 0.32, fontSize: 10, color: X.muted, fontFace: 'Calibri', margin: 0, align: 'right', valign: 'middle' } } },
];
const footerDark = footer.map((o) => (o.text ? { text: { ...o.text, options: { ...o.text.options, color: 'C9D6F2' } } } : o));
pres.defineSlideMaster({
  title: 'BW Content', background: { path: A('bg-main.jpg') },
  objects: [
    { placeholder: { options: { name: 'kicker', type: 'body', x: 0.6, y: 0.36, w: 9, h: 0.3, fontSize: 12, bold: true, color: X.blue, fontFace: 'Calibri', charSpacing: 6, margin: 0 }, text: 'KICKER' } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.66, w: 12.1, h: 0.72, fontSize: 30, bold: true, color: X.navy, fontFace: 'Calibri', valign: 'middle', align: 'left', margin: 0 }, text: 'Title' } },
    { rect: { x: 0.6, y: 1.43, w: 0.9, h: 0.05, fill: { color: X.goldFill } } },
    ...footer,
  ],
  slideNumber: { x: 12.25, y: 6.92, w: 0.5, h: 0.32, fontSize: 10, color: X.navy, bold: true, align: 'right' },
});
pres.defineSlideMaster({ title: 'BW Cover', background: { path: A('bg-cover.jpg') }, objects: [] });
pres.defineSlideMaster({
  title: 'BW Section', background: { path: A('bg-section.jpg') },
  objects: [
    { placeholder: { options: { name: 'kicker', type: 'body', x: 0.9, y: 2.45, w: 7, h: 0.35, fontSize: 14, bold: true, color: 'F2C14E', fontFace: 'Calibri', charSpacing: 8, margin: 0 }, text: 'PART' } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.9, y: 2.85, w: 7.6, h: 1.2, fontSize: 46, bold: true, color: 'FFFFFF', fontFace: 'Calibri', align: 'left', margin: 0 }, text: 'Section' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 0.9, y: 4.1, w: 5.9, h: 0.9, fontSize: 19, color: 'D7E2FF', fontFace: 'Calibri', margin: 0 }, text: 'Subtitle' } },
    ...footerDark,
  ],
});

// ---------------------------------------------------------------- helpers
// Objects named aNN_<kind> get an entrance animation in NN order (animate.py); unnamed objects that follow come with them.
let seq = 0;
const an = (kind = 'fade') => `a${String(++seq).padStart(2, '0')}_${kind}`;
const ALL = [];
function newSlide(master, section) { seq = 0; const sl = pres.addSlide({ masterName: master, sectionTitle: section }); ALL.push(sl); return sl; }
let PHONE_RATIO = 0.496, BROWSER_RATIO = 1.4925;
function phone(s, file, x, y, h, kind = 'up') {
  s.addImage({ path: A(`phone-${file}.png`), x, y, h, w: h * PHONE_RATIO, objectName: an(kind), altText: `Batch Wise app screen: ${file.replace(/^\d+[a-z]?-/, '').replace(/-/g, ' ')}` });
}
function browser(s, file, x, y, w, kind = 'up') {
  s.addImage({ path: A(`browser-${file}.png`), x, y, w, h: w / BROWSER_RATIO, objectName: an(kind), altText: `Batch Wise on desktop: ${file.replace(/^\d+-/, '').replace(/-/g, ' ')}` });
}
function txt(s, text, o) { s.addText(text, { isTextBox: true, fontFace: 'Calibri', margin: 0, valign: 'top', ...o }); }
// Card styles: 'outline' = black card with a white outline (as on the title slide); 'glass' = translucent;
// 'gold' and 'indigo' = filled accents.
function card(s, x, y, w, h, style = 'outline', name) {
  const st = {
    outline: { fill: { color: X.card }, line: { color: X.line, width: 1.25 }, shadow: { type: 'outer', blur: 8, offset: 2, angle: 90, color: '0B2A7A', opacity: 0.16 } },
    glass: { fill: { color: 'EAF1FD' }, line: { color: X.rule, width: 0.75 } },
    gold: { fill: { color: X.goldFill }, line: { color: 'E0A100', width: 1 }, shadow: { type: 'outer', blur: 8, offset: 2, angle: 90, color: '7A5600', opacity: 0.2 } },
    indigo: { fill: { color: X.indigo }, line: { color: X.indigo, width: 0 }, shadow: { type: 'outer', blur: 8, offset: 2, angle: 90, color: '0B2A7A', opacity: 0.25 } },
  }[style];
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, ...st, objectName: name || an('fade') });
}
async function iconCircle(s, x, y, d, ic, bg, fg, name) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg, width: 0 }, objectName: name || an('fade') });
  s.addImage({ data: await icon(ic, fg), x: x + d * 0.26, y: y + d * 0.26, w: d * 0.48, h: d * 0.48, objectName: 'ic_' + Math.random().toString(36).slice(2, 7), altText: '' });
}
const label = (t, o = {}) => ({ text: t, options: { bold: true, fontSize: 10.5, color: X.gold, charSpacing: 4, breakLine: true, ...o } });
const head = (t, o = {}) => ({ text: t, options: { bold: true, fontSize: 17, color: X.ink, breakLine: true, ...o } });
const body = (t, o = {}) => ({ text: t, options: { fontSize: 14, color: X.soft, ...o } });
const bullets = (items, o = {}) => items.map((t, i) => {
  const parts = Array.isArray(t) ? t : [t];
  return parts.map((p, j) => ({ text: typeof p === 'string' ? p : p.t, options: { bullet: j === 0 ? { indent: 16 } : false, bold: typeof p !== 'string' && p.b, color: typeof p !== 'string' && p.c ? p.c : (o.color || X.soft), breakLine: j === parts.length - 1 && i < items.length - 1, paraSpaceAfter: o.space ?? 7 } }));
}).flat();
// A feature row: icon in a circle, a bold heading and one line of detail.
async function feature(s, x, y, w, ic, h1, d, iconBg = X.indigo) {
  await iconCircle(s, x, y, 0.56, ic, iconBg, 'FFFFFF', an('fade'));
  txt(s, [head(h1, { fontSize: 16 }), body(d, { fontSize: 13.5 })], { x: x + 0.78, y: y - 0.05, w: w - 0.78, h: 1.05, objectName: 'ft_' + seq });
}

(async () => {
  const pm = await sharp(A('phone-04-home.png')).metadata(); PHONE_RATIO = pm.width / pm.height;
  const bm = await sharp(A('browser-22-desktop-question.png')).metadata(); BROWSER_RATIO = bm.width / bm.height;
  const lm = await sharp(A('logo-on-white.png')).metadata();
  const LOGO_RATIO = lm.width / lm.height;

  // ============================================================ 1. Title (as designed by the team)
  pres.addSection({ title: 'Introduction' });
  let s = newSlide('BW Cover', 'Introduction');
  const LK = await sharp(A('logo-lockup.png')).metadata(); const LK_RATIO = LK.width / LK.height;
  const rule = (x, y, w, color = X.navy, h = 0.02) => s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color }, line: { color, width: 0 }, objectName: 'r' + Math.random().toString(36).slice(2, 7) });
  const pill = (x, y, w, h, fill, line) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: h / 2, fill: { color: fill }, line: { color: line || fill, width: line ? 1.5 : 0 }, shadow: { type: 'outer', blur: 6, offset: 2, angle: 90, color: '0B2A7A', opacity: 0.25 }, objectName: an('zoom') });
  // Header: college logo | divider | trust, college, approvals; department in a navy pill
  const F = 'Calibri';
  s.addImage({ path: A('college-logo.png'), x: 0.82, y: 0.3, w: 1.36, h: 1.36, objectName: an('zoom') });
  txt(s, 'Estd. 2010', { x: 0.7, y: 1.7, w: 1.6, h: 0.28, fontSize: 13, bold: true, color: X.ink, fontFace: F, align: 'center', objectName: 'estd' });
  rule(2.41, 0.38, 0.025, X.navy, 1.2);
  rule(2.79, 0.355, 1.24); rule(9.17, 0.355, 1.28);
  txt(s, 'Sri Bhagawan Mahaveer Jain Educational & Cultural Trust’s', { x: 4.05, y: 0.2, w: 5.1, h: 0.32, fontSize: 14, color: X.ink, fontFace: F, align: 'center', objectName: an('fade') });
  txt(s, 'JAIN COLLEGE OF ENGINEERING, BELAGAVI', { x: 2.55, y: 0.56, w: 8.6, h: 0.56, fontSize: 31, bold: true, color: X.ink, fontFace: F, align: 'center', valign: 'middle', objectName: 'cn' });
  txt(s, 'APPROVED BY AICTE, NEW DELHI; RECOGNIZED BY GOVERNMENT OF KARNATAKA & AFFILIATED TO VTU, BELAGAVI', { x: 2.5, y: 1.1, w: 8.7, h: 0.24, fontSize: 11, color: X.ink, fontFace: F, align: 'center', objectName: 'ap' });
  txt(s, '(ACCREDITED BY NBA, DEPARTMENT OF CIVIL, CSE, ECE AND EEE)', { x: 2.5, y: 1.32, w: 8.7, h: 0.24, fontSize: 11, color: X.ink, fontFace: F, align: 'center', objectName: 'ac' });
  rule(1.9, 1.845, 1.0); rule(10.45, 1.845, 1.15);
  pill(3.0, 1.66, 7.34, 0.38, X.navy);
  txt(s, 'DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING', { x: 3.0, y: 1.66, w: 7.34, h: 0.38, fontSize: 15.5, bold: true, color: 'FFFFFF', fontFace: F, align: 'center', valign: 'middle', charSpacing: 2, objectName: 'dp' });

  // Left column: title pill, app logo card, tagline, motto pill
  rule(0.16, 2.565, 1.12, 'E0A100', 0.03); rule(5.36, 2.565, 0.9, 'E0A100', 0.03);
  pill(1.36, 2.37, 3.9, 0.42, X.navy, 'E0A100');
  txt(s, 'MINI PROJECT PRESENTATION', { x: 1.36, y: 2.37, w: 3.9, h: 0.42, fontSize: 17, bold: true, color: 'FFFFFF', fontFace: F, align: 'center', valign: 'middle', charSpacing: 2, objectName: 'mp' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 2.97, w: 5.9, h: 1.32, rectRadius: 0.22, fill: { color: 'FFFFFF' }, line: { color: 'DCE4F5', width: 1 }, shadow: { type: 'outer', blur: 12, offset: 3, angle: 90, color: '0B2A7A', opacity: 0.22 }, objectName: an('zoom') });
  const lkH = 1.04;
  s.addImage({ path: A('logo-lockup.png'), x: 0.4 + (5.9 - lkH * LK_RATIO) / 2, y: 2.97 + (1.32 - lkH) / 2, w: lkH * LK_RATIO, h: lkH, objectName: 'logo', altText: 'Batch Wise logo' });
  txt(s, TAGLINE, { x: 0.4, y: 4.42, w: 5.9, h: 0.76, fontSize: 21, color: X.ink, fontFace: F, align: 'center', valign: 'middle', objectName: an('up') });
  pill(1.0, 5.24, 4.86, 0.46, X.navy);
  txt(s, [{ text: '–  Ask once. ', options: { color: 'FFFFFF' } }, { text: 'Help every batch.', options: { color: 'F2C14E' } }, { text: '  –', options: { color: 'FFFFFF' } }], { x: 1.0, y: 5.24, w: 4.86, h: 0.46, fontSize: 21, bold: true, italic: true, fontFace: F, align: 'center', valign: 'middle', objectName: 'motto' });
  // Gold slashes in the bottom-right corner.
  for (let i = 0; i < 3; i++) s.addShape(pres.shapes.PARALLELOGRAM, { x: 12.2 + i * 0.3, y: 7.1, w: 0.2, h: 0.28, rectRadius: 0, adjustValue: 0.6, fill: { color: X.goldFill }, line: { color: X.goldFill, width: 0 }, objectName: 'sl' + i });

  // Right column: team, guide and co-ordinator cards
  rule(6.86, 2.48, 1.31); rule(11.7, 2.48, 1.3);
  pill(8.29, 2.26, 3.29, 0.45, X.navy);
  s.addImage({ data: await icon('FaUsers', 'FFFFFF'), x: 8.55, y: 2.33, w: 0.42, h: 0.31, sizing: { type: 'contain', w: 0.42, h: 0.31 }, objectName: 'pti', altText: '' });
  txt(s, 'PROJECT TEAM', { x: 9.12, y: 2.26, w: 2.4, h: 0.45, fontSize: 20, bold: true, color: 'FFFFFF', fontFace: F, align: 'left', valign: 'middle', charSpacing: 1, objectName: 'pt' });
  const userW = await icon('FaUser', 'FFFFFF');
  const cardBox = (x, y, w, h) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.13, fill: { color: 'FFFFFF' }, line: { color: 'DCE4F5', width: 1 }, shadow: { type: 'outer', blur: 9, offset: 2, angle: 90, color: '0B2A7A', opacity: 0.2 }, objectName: an('up') });
  const member = (x, y, w, h, tag, name, line) => {
    cardBox(x, y, w, h);
    s.addShape(pres.shapes.OVAL, { x: x + 0.16, y: y + h / 2 - 0.29, w: 0.58, h: 0.58, fill: { color: X.navy }, line: { color: X.navy, width: 0 }, objectName: 'av' + seq });
    s.addImage({ data: userW, x: x + 0.31, y: y + h / 2 - 0.14, w: 0.28, h: 0.28, objectName: 'ui' + seq, altText: '' });
    rule(x + 0.88, y + 0.15, 0.03, X.goldFill, h - 0.3);
    txt(s, [{ text: tag, options: { fontSize: 12, bold: true, color: X.blue, breakLine: true } }, { text: name, options: { fontSize: 17, color: X.ink, breakLine: true } }, { text: line, options: { fontSize: 12, color: X.ink } }], { x: x + 1.02, y: y + 0.06, w: w - 1.08, h: h - 0.12, fontFace: F, valign: 'middle', objectName: 'pn' + seq });
  };
  const staff = (x, y, w, h, tag, name, line) => {
    cardBox(x, y, w, h);
    const g = (shape, x1, w1, color, flipV) => s.addShape(shape, { x: x1, y: y + 0.03, w: w1, h: h - 0.06, flipV, fill: { color }, line: { color, width: 0 }, objectName: 'sb' + Math.random().toString(36).slice(2, 7) });
    g(pres.shapes.RECTANGLE, x + 0.03, 1.07, X.goldFill); g(pres.shapes.RIGHT_TRIANGLE, x + 1.1, 0.3, X.goldFill, true);
    g(pres.shapes.RECTANGLE, x + 0.03, 0.92, X.navy); g(pres.shapes.RIGHT_TRIANGLE, x + 0.95, 0.3, X.navy, true);
    s.addImage({ data: userW, x: x + 0.3, y: y + h / 2 - 0.2, w: 0.4, h: 0.4, objectName: 'si' + seq, altText: '' });
    txt(s, [{ text: tag, options: { fontSize: 12.5, bold: true, color: X.blue, breakLine: true } }, { text: name, options: { fontSize: 19, color: X.ink, breakLine: true } }, { text: line, options: { fontSize: 12, color: X.ink } }], { x: x + 1.5, y: y + 0.05, w: w - 1.6, h: h - 0.1, fontFace: F, valign: 'middle', objectName: 'sn' + seq });
  };
  for (let i = 0; i < 4; i++) member([6.82, 10.13][i % 2], [2.85, 3.92][Math.floor(i / 2)], 3.08, 0.94, `MEMBER 0${i + 1}`, TEAM[i][0], `USN: ${TEAM[i][1]}  |  Div.: ${DIV}`);
  staff(6.82, 5.0, 6.39, 0.88, 'PROJECT GUIDE', GUIDE[0], GUIDE[1]);
  staff(6.82, 6.0, 6.39, 0.88, 'PROJECT CO-ORDINATOR', COORD[0], COORD[1]);

  // ============================================================ 2. Contents
  s = newSlide('BW Content', 'Introduction');
  s.addText('CONTENTS', { placeholder: 'kicker' });
  s.addText('What we will cover', { placeholder: 'title' });
  const toc = [['Introduction', 'Background and problem statement'], ['Existing vs proposed system', 'Why current channels fail'], ['Objectives', 'What Batch Wise sets out to do'], ['System requirements', 'Hardware and software'], ['System design', 'Architecture, database, routing algorithm'], ['Implementation', 'Modules, with real app screens'], ['Security and testing', 'How we kept it safe and correct'], ['Results and conclusion', 'Outcomes and future enhancements']];
  for (let i = 0; i < toc.length; i++) {
    const col = Math.floor(i / 4), row = i % 4;
    const x = 0.6 + col * 6.15, y = 1.65 + row * 1.25;
    card(s, x, y, 5.95, 1.05, 'glass', an(col ? 'left' : 'right'));
    txt(s, String(i + 1).padStart(2, '0'), { x: x + 0.3, y, w: 0.9, h: 1.05, fontSize: 28, bold: true, color: X.blue, fontFace: 'Calibri', valign: 'middle', objectName: 'tn' + i });
    txt(s, [head(toc[i][0], { fontSize: 18 }), body(toc[i][1], { fontSize: 13.5 })], { x: x + 1.25, y: y + 0.18, w: 4.5, h: 0.8, objectName: 'tt' + i });
  }

  // ============================================================ 3. Introduction
  s = newSlide('BW Content', 'Introduction');
  s.addText('INTRODUCTION', { placeholder: 'kicker' });
  s.addText('Seniors are the best guides a junior has', { placeholder: 'title' });
  txt(s, [{ text: 'Every batch at an engineering college faces the same subjects, the same exams and the same internship hunt as the batch before it. The seniors who just went through all of it are the best source of practical guidance, yet juniors rarely reach them.', options: { breakLine: true, paraSpaceAfter: 12 } }, { text: 'Batch Wise is a web platform (installable on phones) where juniors ask questions, the app sends each question to the seniors best placed to answer it, and every helpful answer stays searchable for the next batch.', options: {} }], { x: 0.6, y: 1.7, w: 6.3, h: 2.6, fontSize: 17, color: X.soft, objectName: an('fade') });
  const facts = [['VTU', 'syllabus and subjects built in (2022 scheme)'], ['6', 'CSE, AI&ML, Civil, Mech, ECE and EEE branches'], ['2', 'purposes: academic and career guidance']];
  for (let i = 0; i < 3; i++) {
    const x = 0.6 + i * 2.15;
    card(s, x, 4.55, 2.0, 1.95, 'outline', an('up'));
    txt(s, facts[i][0], { x, y: 4.65, w: 2.0, h: 0.85, fontSize: 36, bold: true, color: X.blue, fontFace: 'Calibri', align: 'center', valign: 'middle', objectName: 'fv' + i });
    txt(s, facts[i][1], { x: x + 0.15, y: 5.5, w: 1.7, h: 0.9, fontSize: 12.5, color: X.soft, align: 'center', objectName: 'fl' + i });
  }
  phone(s, '04-home', 7.55, 1.3, 5.5);
  phone(s, '06-question-os', 10.2, 1.3, 5.5);

  // ============================================================ 4. Problem statement
  s = newSlide('BW Content', 'Introduction');
  s.addText('PROBLEM STATEMENT', { placeholder: 'kicker' });
  s.addText('Every student has questions. But who has the answers?', { placeholder: 'title' });
  const qs = [['FaBookOpen', 'How do I understand this difficult subject?'], ['FaCalendarCheck', 'How should I prepare for my upcoming exams?'], ['FaUserGraduate', 'Where can I find someone who can explain my doubts?'], ['FaCompass', 'Which career path should I choose?'], ['FaBriefcase', 'How do I get an internship?']];
  for (let i = 0; i < qs.length; i++) {
    const y = 1.65 + i * 0.98;
    card(s, 0.6, y, 6.4, 0.82, 'outline', an('right'));
    await iconCircle(s, 0.78, y + 0.14, 0.54, qs[i][0], X.indigo, 'FFFFFF', 'qi' + i);
    txt(s, qs[i][1], { x: 1.5, y, w: 5.4, h: 0.82, fontSize: 17, color: X.ink, fontFace: 'Calibri', valign: 'middle', objectName: 'qt' + i });
  }
  card(s, 7.35, 1.65, 5.4, 4.73, 'glass', an('fade'));
  txt(s, [label('THE PROBLEM'), { text: 'Juniors need guidance in academics and careers, but:', options: { fontSize: 17, bold: true, color: X.ink, breakLine: true, paraSpaceAfter: 10 } }], { x: 7.65, y: 1.9, w: 4.9, h: 1.0, objectName: 'pr' });
  txt(s, bullets(['They hesitate to approach seniors directly', 'They don’t know which senior knows which subject', 'Answers in WhatsApp groups are lost within days', 'Internet answers don’t match the VTU syllabus or our college', 'Seniors who help get no recognition'], { space: 10 }), { x: 7.65, y: 2.95, w: 4.9, h: 3.2, fontSize: 16, objectName: an('fade') });

  // ============================================================ 5. Existing vs proposed
  s = newSlide('BW Content', 'Introduction');
  s.addText('EXISTING SYSTEM VS PROPOSED SYSTEM', { placeholder: 'kicker' });
  s.addText('Guidance is available. Asking for it isn’t easy', { placeholder: 'title' });
  card(s, 0.6, 1.65, 5.95, 4.75, 'outline', an('right'));
  card(s, 6.8, 1.65, 5.95, 4.75, 'glass', an('left'));
  txt(s, [label('EXISTING SYSTEM'), head('WhatsApp groups, personal contacts, the internet', { fontFamily: 'Calibri', fontSize: 18 })], { x: 0.95, y: 1.9, w: 5.3, h: 0.9, objectName: 'e1' });
  txt(s, [label('PROPOSED SYSTEM', { color: X.lilac }), head('Batch Wise', { fontSize: 18 })], { x: 7.15, y: 1.9, w: 5.3, h: 0.9, objectName: 'e2' });
  txt(s, bullets(['Juniors hesitate to approach seniors', 'No way to know who knows which subject', 'Answers lost in chats every semester', 'Career advice depends on who you know', 'No recognition for seniors who help', 'No moderation or protection for juniors'], { space: 9 }), { x: 0.95, y: 2.95, w: 5.4, h: 3.3, fontSize: 16, objectName: an('fade') });
  txt(s, bullets(['Ask in seconds, even anonymously', 'Questions routed by subject knowledge', 'Every answer searchable for the next batch', 'Internships and opportunities in one place', 'Points, leaderboard and Top Mentor badge', 'Moderation, reports and anti-ragging alerts'], { color: X.ink, space: 9 }), { x: 7.15, y: 2.95, w: 5.4, h: 3.3, fontSize: 16, objectName: an('fade') });

  // ============================================================ 6. Objectives
  s = newSlide('BW Content', 'Introduction');
  s.addText('OBJECTIVES', { placeholder: 'kicker' });
  s.addText('What Batch Wise sets out to do', { placeholder: 'title' });
  const obj = [['FaComments', 'Make asking easy', 'Let juniors ask academic and career questions quickly, with an anonymous option.'], ['FaRoute', 'Reach the right senior', 'Route each question automatically to seniors who know the subject.'], ['FaBoxArchive', 'Keep knowledge', 'Build a searchable archive of answers that serves every future batch.'], ['FaBriefcase', 'Open career doors', 'Share internships, referrals, hackathon teams and placement guidance.'], ['FaTrophy', 'Reward helpers', 'Recognise seniors with points, leaderboards and badges, fairly.'], ['FaShieldHalved', 'Keep it safe', 'Verified students only, moderation, and protection against ragging and misuse.']];
  for (let i = 0; i < obj.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.6 + col * 4.1, y = 1.65 + row * 2.45;
    card(s, x, y, 3.9, 2.25, 'outline', an('up'));
    await iconCircle(s, x + 0.3, y + 0.3, 0.62, obj[i][0], i % 2 ? X.goldFill : X.indigo, 'FFFFFF', 'oi' + i);
    txt(s, String(i + 1).padStart(2, '0'), { x: x + 2.9, y: y + 0.25, w: 0.75, h: 0.5, fontSize: 22, bold: true, color: 'C5CEE8', fontFace: 'Calibri', align: 'right', objectName: 'on' + i });
    txt(s, [head(obj[i][1]), body(obj[i][2], { fontSize: 13.5 })], { x: x + 0.3, y: y + 1.07, w: 3.35, h: 1.1, objectName: 'ot' + i });
  }

  // ============================================================ 7. Solution: two purposes
  pres.addSection({ title: 'Proposed system' });
  s = newSlide('BW Content', 'Proposed system');
  s.addText('PROPOSED SYSTEM', { placeholder: 'kicker' });
  s.addText('One platform. Two powerful purposes', { placeholder: 'title' });
  phone(s, '05b-ask-filled', 0.55, 1.3, 5.5);
  phone(s, '09-opportunities', 3.3, 1.3, 5.5);
  card(s, 6.35, 1.65, 3.1, 4.75, 'indigo', an('up'));
  card(s, 9.65, 1.65, 3.1, 4.75, 'outline', an('up'));
  await iconCircle(s, 6.6, 1.9, 0.6, 'FaGraduationCap', 'FFFFFF', X.indigo, 'pa');
  await iconCircle(s, 9.9, 1.9, 0.6, 'FaRocket', X.goldFill, 'FFFFFF', 'pc');
  txt(s, [head('Academic Guidance', { fontSize: 19, fontFace: 'Calibri', color: 'FFFFFF' }), body('Learn better. Clear doubts. Prepare smarter.', { fontSize: 13, color: 'D7DCF7' })], { x: 6.6, y: 2.65, w: 2.7, h: 1.05, objectName: 'ah' });
  txt(s, [head('Career Guidance', { fontSize: 19, fontFace: 'Calibri', color: X.gold }), body('Explore opportunities. Develop skills. Build your future.', { fontSize: 13 })], { x: 9.9, y: 2.65, w: 2.7, h: 1.05, objectName: 'ch' });
  txt(s, bullets(['Subject-related doubts', 'Difficult concepts', 'Exam preparation', 'Previous question discussions', 'Technical subject guidance'], { color: 'FFFFFF' }), { x: 6.6, y: 3.85, w: 2.75, h: 2.45, fontSize: 14, objectName: an('fade') });
  txt(s, bullets(['Internships and preparation', 'Technical skills', 'Placement preparation', 'Career path suggestions', 'Industry-related guidance'], { color: X.ink }), { x: 9.9, y: 3.85, w: 2.75, h: 2.45, fontSize: 14, objectName: an('fade') });

  // ============================================================ 8. How it works
  s = newSlide('BW Content', 'Proposed system');
  s.addText('HOW IT WORKS', { placeholder: 'kicker' });
  s.addText('From question to answer in four steps', { placeholder: 'title' });
  const steps = [['05b-ask-filled', 'Junior asks', 'Tags subject and semester'], ['17b-senior-notifications-os', 'Right seniors notified', 'Routed by subject knowledge'], ['06b-answer-scrolled', 'Seniors answer', 'Asker accepts the best one'], ['15-search', 'Saved for next batch', 'Searchable by subject']];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.12;
    phone(s, steps[i][0], x + 0.45, 1.35, 4.35);
    s.addShape(pres.shapes.OVAL, { x: x + 0.2, y: 5.85, w: 0.5, h: 0.5, fill: { color: i === 3 ? X.goldFill : X.indigo }, line: { width: 0, color: X.indigo }, objectName: an('zoom') });
    txt(s, String(i + 1), { x: x + 0.2, y: 5.85, w: 0.5, h: 0.5, fontSize: 17, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', objectName: 'sn' + i });
    txt(s, [head(steps[i][1], { fontSize: 15.5 }), body(steps[i][2], { fontSize: 13 })], { x: x + 0.82, y: 5.8, w: 2.25, h: 0.85, objectName: 'st' + i });
    if (i < 3) s.addShape(pres.shapes.CHEVRON, { x: x + 2.95, y: 3.35, w: 0.24, h: 0.36, fill: { color: X.goldFill }, line: { width: 0, color: X.goldFill }, objectName: 'cv' + i });
  }

  // ============================================================ 9. Requirements
  s = newSlide('BW Content', 'Proposed system');
  s.addText('SYSTEM REQUIREMENTS', { placeholder: 'kicker' });
  s.addText('Hardware and software requirements', { placeholder: 'title' });
  const reqTable = (x, w, title, ic, rows) => {
    const hdr = [{ text: title, options: { bold: true, color: 'FFFFFF', fill: { color: X.navy }, fontSize: 15, colspan: 2 } }];
    s.addTable([hdr, ...rows.map(([a, b]) => [{ text: a, options: { bold: true, color: X.ink } }, { text: b, options: { color: X.soft } }])],
      { x, y: 1.65, w, colW: [w * 0.36, w * 0.64], fontSize: 13.5, fontFace: 'Calibri', fill: { color: X.card }, border: { type: 'solid', pt: 0.75, color: X.rule }, rowH: 0.5, valign: 'middle', margin: [3, 10, 3, 10], objectName: an('up') });
  };
  reqTable(0.6, 5.9, 'Hardware', 'FaMicrochip', [['End user', 'Any smartphone or PC with a modern browser'], ['Developer PC', 'Intel i5 / Ryzen 5, 8 GB RAM, 20 GB free disk'], ['Database', 'Supabase cloud (Mumbai region), PostgreSQL 17'], ['Web hosting', 'Vercel (serverless)'], ['Network', 'Internet connection (HTTPS)']]);
  reqTable(6.85, 5.9, 'Software', 'FaCode', [['Language', 'TypeScript 5.9, SQL (PL/pgSQL)'], ['Frontend', 'Next.js 15, React 19, Tailwind CSS v4'], ['Backend', 'Supabase: Postgres, Auth, Realtime, Storage'], ['Runtime', 'Node.js 20.18+, Deno (Edge Functions)'], ['Tools', 'VS Code, Git, GitHub, Docker, Supabase CLI'], ['Testing', 'Vitest, pgTAP, ESLint, GitHub Actions']]);

  // ============================================================ 10. Section: design
  pres.addSection({ title: 'System design' });
  s = newSlide('BW Section', 'System design');
  s.addText('PART 2', { placeholder: 'kicker' });
  s.addText('System design', { placeholder: 'title' });
  s.addText('Architecture, technology stack, database and the routing algorithm', { placeholder: 'body' });
  browser(s, '22-desktop-question', 7.95, 1.2, 4.9);
  phone(s, '06b-answer-scrolled', 7.15, 2.75, 3.95);

  // ============================================================ 11. Architecture
  s = newSlide('BW Content', 'System design');
  s.addText('SYSTEM ARCHITECTURE', { placeholder: 'kicker' });
  s.addText('A modern, serverless three-tier architecture', { placeholder: 'title' });
  const box = async (x, y, w, h, style, ic, title, sub, lines) => {
    card(s, x, y, w, h, style, an('up'));
    s.addImage({ data: await icon(ic, style === 'indigo' ? 'F2C14E' : X.blue), x: x + 0.3, y: y + 0.3, w: 0.46, h: 0.46, objectName: 'bi' + seq, altText: '' });
    txt(s, [head(title, { fontSize: 17, fontFace: 'Calibri', color: style === 'indigo' ? 'FFFFFF' : X.ink }), body(sub, { fontSize: 12, color: style === 'indigo' ? 'D7DCF7' : X.muted })], { x: x + 0.9, y: y + 0.22, w: w - 1.1, h: 0.75, objectName: 'bt' + seq });
    txt(s, bullets(lines, { color: style === 'indigo' ? 'FFFFFF' : X.soft, space: 6 }), { x: x + 0.3, y: y + 1.12, w: w - 0.5, h: h - 1.25, fontSize: 13.5, objectName: 'bl' + seq });
  };
  await box(0.6, 1.65, 3.65, 4.5, 'outline', 'FaMobileScreen', 'Presentation tier', 'Web app (PWA) on Vercel', ['Next.js 15 App Router', 'React 19 + TypeScript', 'Tailwind CSS v4', 'Server-side rendering', 'Middleware session check', 'Installable on phones']);
  await box(4.85, 1.65, 3.65, 4.5, 'indigo', 'FaDatabase', 'Application & data tier', 'Supabase (Mumbai)', ['PostgreSQL + Row Level Security', 'Auth (roster-verified)', 'Realtime notifications', 'Storage (avatars)', 'pgvector, pg_cron', 'Edge Functions: auth, ai']);
  await box(9.1, 1.65, 3.65, 4.5, 'outline', 'FaPlug', 'External services', 'Called from Edge Functions', ['Gemini / Claude / OpenRouter (AI drafts)', 'gte-small embeddings', 'Gmail SMTP or Resend (codes)', 'Cloudflare Turnstile (CAPTCHA)']);
  for (const x of [4.31, 8.56]) s.addShape(pres.shapes.LEFT_RIGHT_ARROW, { x, y: 3.7, w: 0.5, h: 0.36, fill: { color: X.goldFill }, line: { width: 0, color: X.goldFill }, objectName: 'ar' + x });
  txt(s, 'Business rules live in the database (triggers, RPCs, RLS), so every client gets the same guarantees.', { x: 0.6, y: 6.32, w: 12.1, h: 0.4, fontSize: 14, italic: true, color: X.muted, fontFace: 'Calibri', objectName: an('fade') });

  // ============================================================ 12. Tech stack
  s = newSlide('BW Content', 'System design');
  s.addText('TECHNOLOGY STACK', { placeholder: 'kicker' });
  s.addText('What we built it with, and why', { placeholder: 'title' });
  const th = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: X.navy }, fontSize: 14 } });
  const tr = (a, b, c) => [{ text: a, options: { bold: true, color: X.ink } }, { text: b, options: { color: X.ink } }, { text: c, options: { color: X.muted } }];
  s.addTable([
    [th('Layer'), th('Technology'), th('Why we chose it')],
    tr('Frontend', 'Next.js 15, React 19, TypeScript, Tailwind CSS v4', 'Fast server rendering on budget phones; type safety'),
    tr('Database', 'PostgreSQL 17 on Supabase, 9 SQL migrations', 'Relational data, triggers and RPCs for rules'),
    tr('Security', 'Row Level Security, column grants, definer functions', 'Every query is checked inside the database'),
    tr('Auth', 'Supabase Auth + roster / OTP Edge Function', 'Only verified students of the college'),
    tr('Search and AI', 'pgvector + gte-small; Gemini, Claude or OpenRouter', 'Duplicate detection, semantic search, AI drafts'),
    tr('Realtime and jobs', 'Supabase Realtime, pg_cron', 'Live notifications; 48-hour re-routing'),
    tr('Quality', 'Vitest, pgTAP, ESLint, Prettier, GitHub Actions', 'Automated checks on every push'),
  ], { x: 0.6, y: 1.65, w: 12.15, colW: [2.1, 5.2, 4.85], fontSize: 13.5, fontFace: 'Calibri', fill: { color: X.card }, border: { type: 'solid', pt: 0.75, color: X.rule }, rowH: 0.56, valign: 'middle', margin: [3, 10, 3, 10], objectName: an('up') });

  // ============================================================ 13. Database
  s = newSlide('BW Content', 'System design');
  s.addText('DATABASE DESIGN', { placeholder: 'kicker' });
  s.addText('19 tables in four groups', { placeholder: 'title' });
  const groups = [['Identity', X.indigo, ['colleges', 'departments', 'roster', 'profiles', 'subjects', 'profile_subjects']], ['Questions & answers', '5468D4', ['questions', 'answers', 'answer_votes', 'answer_outdated_flags', 'question_routes']], ['Engagement', 'D9901A', ['point_events', 'opportunities', 'connections', 'notifications']], ['Safety', '1D7A4F', ['reports', 'audit_log', 'private.otp_codes', 'private.rate_limits']]];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.08;
    card(s, x, 1.65, 2.9, 3.4, 'outline', an('up'));
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.2, y: 1.85, w: 2.5, h: 0.5, rectRadius: 0.08, fill: { color: groups[i][1] }, line: { width: 0, color: groups[i][1] }, objectName: 'gh' + i });
    txt(s, groups[i][0], { x: x + 0.2, y: 1.85, w: 2.5, h: 0.5, fontSize: 15, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', objectName: 'gt' + i });
    txt(s, groups[i][2].map((t, j, a) => ({ text: t, options: { breakLine: j < a.length - 1, paraSpaceAfter: 6 } })), { x: x + 0.22, y: 2.55, w: 2.6, h: 2.4, fontSize: 12.5, color: X.ink, fontFace: 'Courier New', objectName: 'gl' + i });
  }
  card(s, 0.6, 5.25, 12.15, 1.4, 'glass', an('fade'));
  txt(s, [{ text: 'Logic in the database.  ', options: { bold: true, color: X.gold } }, { text: 'Triggers validate posts, block contact details and route questions. RPCs handle accept, vote, verify, moderate, the leaderboard and “For you”. Anonymous authors are hidden by column grants: clients can read only public_author_id. Questions store a 384-dimension vector embedding for semantic search.', options: { color: X.soft } }], { x: 0.9, y: 5.38, w: 11.6, h: 1.15, fontSize: 14.5, valign: 'middle', objectName: 'dbl' });

  // ============================================================ 14. Routing algorithm
  s = newSlide('BW Content', 'System design');
  s.addText('ROUTING ALGORITHM', { placeholder: 'kicker' });
  s.addText('The right question reaches the right senior', { placeholder: 'title' });
  const flow = ['Question posted', 'Find seniors (older batch, same college)', 'Score each senior', 'Notify the top 5', 'Re-route after 48 h if unanswered'];
  for (let i = 0; i < flow.length; i++) {
    const y = 1.65 + i * 0.98;
    card(s, 0.6, y, 3.75, 0.78, i === 2 ? 'gold' : 'outline', an('right'));
    txt(s, flow[i], { x: 0.8, y, w: 3.4, h: 0.78, fontSize: 14.5, bold: true, color: i === 2 ? '1B1100' : X.ink, valign: 'middle', objectName: 'fl' + i });
    if (i < 4) s.addShape(pres.shapes.DOWN_ARROW, { x: 2.33, y: y + 0.8, w: 0.3, h: 0.17, fill: { color: X.lilac }, line: { width: 0, color: X.lilac }, objectName: 'da' + i });
  }
  card(s, 4.65, 1.65, 4.75, 3.25, 'glass', an('fade'));
  txt(s, [label('SCORE FOR EACH SENIOR'), { text: ' ', options: { fontSize: 6, breakLine: true } }], { x: 4.95, y: 1.85, w: 4.3, h: 0.4, objectName: 'sh' });
  txt(s, bullets([[{ t: '+3   ', b: true, c: X.gold }, 'marked “can help” in the subject'], [{ t: '+2   ', b: true, c: X.gold }, 'lists the subject on their profile'], [{ t: '+1.5 × ln(1 + accepted)   ', b: true, c: X.gold }, 'in that subject'], [{ t: '+0.5   ', b: true, c: X.gold }, 'active in the last 14 days'], [{ t: '−1   ', b: true, c: X.gold }, 'per open question waiting on them']], { color: X.ink, space: 8 }), { x: 4.95, y: 2.3, w: 4.3, h: 2.5, fontSize: 14, objectName: an('fade') });
  card(s, 4.65, 5.1, 4.75, 1.55, 'outline', an('up'));
  txt(s, [label('LIVE RESULT IN OUR DEMO'), body('“Can someone explain the OS scheduling algorithms?” → Priya (5.54), the OS professor (5.54) and Sneha (3.50) were notified.', { fontSize: 13.5, color: X.ink })], { x: 4.95, y: 5.22, w: 4.25, h: 1.35, objectName: 'lr' });
  phone(s, '17b-senior-notifications-os', 9.75, 1.3, 5.5);

  // ============================================================ 15. Section: implementation
  pres.addSection({ title: 'Implementation' });
  s = newSlide('BW Section', 'Implementation');
  s.addText('PART 3', { placeholder: 'kicker' });
  s.addText('Implementation', { placeholder: 'title' });
  s.addText('The modules of Batch Wise, shown with real screens from the working app', { placeholder: 'body' });
  phone(s, '04-home', 7.45, 0.95, 5.65);
  phone(s, '16b-senior-for-you-os', 10.15, 0.95, 5.65);

  // ============================================================ 16. Ask module
  s = newSlide('BW Content', 'Implementation');
  s.addText('MODULE 1  ·  ASK A QUESTION', { placeholder: 'kicker' });
  s.addText('Ask a doubt in seconds', { placeholder: 'title' });
  phone(s, '05b-ask-filled', 0.55, 1.3, 5.5);
  phone(s, '05c-question-posted', 3.3, 1.3, 5.5);
  await feature(s, 6.6, 1.75, 6.15, 'FaTags', 'Subject and semester tags', 'Your branch’s VTU subjects plus college-wide topics like Placements and Internships.');
  await feature(s, 6.6, 2.95, 6.15, 'FaUserSecret', 'Ask anonymously', 'Other students never see your name; only moderators can, to act on ragging reports.', X.goldFill);
  await feature(s, 6.6, 4.15, 6.15, 'FaClone', 'Duplicate check while typing', 'Similar answered questions appear live, using AI embeddings (gte-small + pgvector).');
  await feature(s, 6.6, 5.35, 6.15, 'FaMarkdown', 'Rich, safe details', 'Markdown for code and lists. Phone numbers and UPI IDs are blocked automatically.',X.goldFill);

  // ============================================================ 17. Answers module
  s = newSlide('BW Content', 'Implementation');
  s.addText('MODULE 2  ·  ANSWERS', { placeholder: 'kicker' });
  s.addText('Seniors answer. The best answer rises', { placeholder: 'title' });
  await feature(s, 0.6, 1.75, 6.0, 'FaCircleCheck', 'Accepted by the asker', 'The junior marks the answer that helped. The senior earns +10 points.');
  await feature(s, 0.6, 2.95, 6.0, 'FaCertificate', 'Faculty verified', 'Faculty can verify an answer (+5), shown with a badge.',X.goldFill);
  await feature(s, 0.6, 4.15, 6.0, 'FaThumbsUp', 'Upvotes and “outdated” flags', 'Upvotes (+1) surface good answers; flags catch syllabus changes.');
  await feature(s, 0.6, 5.35, 6.0, 'FaWandMagicSparkles', 'Draft with AI', 'An AI first draft that learns from earlier accepted answers (10 a day).',X.goldFill);
  phone(s, '06b-answer-scrolled', 7.2, 1.3, 5.5);
  phone(s, '18b-composer-crop', 9.95, 1.3, 5.5);

  // ============================================================ 18. Career
  s = newSlide('BW Content', 'Implementation');
  s.addText('MODULE 3  ·  CAREER GUIDANCE', { placeholder: 'kicker' });
  s.addText('Internships, placements and opportunities', { placeholder: 'title' });
  phone(s, '07-question-web', 0.55, 1.3, 5.5);
  phone(s, '09-opportunities', 3.3, 1.3, 5.5);
  card(s, 6.6, 1.65, 6.15, 2.2, 'outline', an('fade'));
  txt(s, [label('CAREER QUESTIONS'), head('Answered by people one step ahead', { fontFace: 'Calibri' }), body('College-wide topics (Internships, Placements, Higher Studies, Electives) route to final-year students and alumni who have been through it.')], { x: 6.9, y: 1.85, w: 5.6, h: 1.9, objectName: 'cq' });
  card(s, 6.6, 4.05, 6.15, 2.6, 'glass', an('fade'));
  txt(s, [label('OPPORTUNITIES BOARD')], { x: 6.9, y: 4.25, w: 5.6, h: 0.3, objectName: 'ob' });
  const types = ['Internship referrals', 'Hackathon teams', 'Club recruitment', 'Project help', 'Event volunteers'];
  for (let i = 0; i < types.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.9 + col * 1.92, y: 4.7 + row * 0.6, w: 1.8, h: 0.46, rectRadius: 0.08, fill: { color: X.indigo }, line: { width: 0, color: X.indigo }, objectName: an('zoom') });
    txt(s, types[i], { x: 6.9 + col * 1.92, y: 4.7 + row * 0.6, w: 1.8, h: 0.46, fontSize: 12.5, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', objectName: 'ty' + i });
  }
  txt(s, 'Deadlines, apply links and branch filters; posts expire after 45 days.', { x: 6.9, y: 5.95, w: 5.6, h: 0.5, fontSize: 13.5, color: X.soft, objectName: an('fade') });

  // ============================================================ 19. Points
  s = newSlide('BW Content', 'Implementation');
  s.addText('MODULE 4  ·  POINTS AND LEADERBOARD', { placeholder: 'kicker' });
  s.addText('Seniors are recognised for helping', { placeholder: 'title' });
  phone(s, '10-leaderboard', 0.55, 1.3, 5.5);
  phone(s, '13-profile-senior', 3.3, 1.3, 5.5);
  const pts = [['+10', 'Answer accepted'], ['+5', 'Faculty verified'], ['+1', 'Upvote']];
  for (let i = 0; i < 3; i++) {
    const x = 6.6 + i * 2.1;
    card(s, x, 1.65, 1.95, 1.7, i === 0 ? 'gold' : 'outline', an('up'));
    txt(s, pts[i][0], { x, y: 1.72, w: 1.95, h: 0.9, fontSize: 40, bold: true, fontFace: 'Calibri', align: 'center', valign: 'middle', color: i === 0 ? '1B1100' : X.gold, objectName: 'pv' + i });
    txt(s, pts[i][1], { x, y: 2.65, w: 1.95, h: 0.5, fontSize: 13.5, align: 'center', color: i === 0 ? '1B1100' : X.soft, objectName: 'pl' + i });
  }
  txt(s, 'Semester, all-time and department leaderboards; the top 3 each semester earn the Top Mentor badge.', { x: 6.6, y: 3.55, w: 6.15, h: 0.7, fontSize: 14.5, color: X.ink, objectName: an('fade') });
  card(s, 6.6, 4.35, 6.15, 2.3, 'glass', an('fade'));
  txt(s, [label('FAIR BY DESIGN')], { x: 6.9, y: 4.52, w: 5.6, h: 0.3, objectName: 'fr' });
  txt(s, bullets(['No points between batchmates; accounts must be 3 days old', 'Daily caps: 5 accepted answers, 20 upvote points per senior', 'Reciprocal point trading is flagged to moderators', 'Un-accept, un-vote or delete reverses the points'], { space: 6 }), { x: 6.9, y: 4.9, w: 5.65, h: 1.7, fontSize: 13.5, objectName: an('fade') });

  // ============================================================ 20. Community
  s = newSlide('BW Content', 'Implementation');
  s.addText('MODULE 5  ·  COMMUNITY', { placeholder: 'kicker' });
  s.addText('Connect, stay notified, find answers fast', { placeholder: 'title' });
  const com = [['11-network', 'Network', 'Request, accept or ignore connections with seniors'], ['12-notifications', 'Realtime notifications', 'Answers, routed questions and requests, live'], ['15-search', 'Hybrid search', 'Keyword + meaning, with subject and status filters'], ['19-profile-junior', 'Profiles', 'Branch and semester from the USN; subjects and points']];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.12;
    phone(s, com[i][0], x + 0.45, 1.35, 4.35);
    txt(s, [head(com[i][1], { fontSize: 15.5 }), body(com[i][2], { fontSize: 13 })], { x: x + 0.2, y: 5.8, w: 2.85, h: 0.9, objectName: an('fade') });
  }

  // ============================================================ 21. Safety
  s = newSlide('BW Content', 'Implementation');
  s.addText('MODULE 6  ·  SAFETY AND MODERATION', { placeholder: 'kicker' });
  s.addText('A safe space for juniors', { placeholder: 'title' });
  phone(s, '20-moderation', 0.55, 1.3, 5.5);
  const safe = [['FaPhoneSlash', 'Contact details blocked', 'Triggers reject phone numbers, UPI IDs and emails in posts.'], ['FaFlag', 'Report and auto-hide', 'Six report reasons; content hides at 3 reporters.'], ['FaTriangleExclamation', 'Anti-ragging first', 'Ragging reports alert moderators immediately.'], ['FaGauge', 'Rate limits', '10 questions, 50 answers, 5 opportunities a day.'], ['FaScroll', 'Audit log', 'Every moderator action is recorded.'], ['FaUserLock', 'Verified students only', 'Accounts come from the college roster.']];
  for (let i = 0; i < safe.length; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 3.6 + col * 4.6, y = 1.65 + row * 1.68;
    card(s, x, y, 4.45, 1.5, 'outline', an('fade'));
    s.addImage({ data: await icon(safe[i][0], X.blue), x: x + 0.28, y: y + 0.3, w: 0.44, h: 0.44, objectName: 'si' + i, altText: '' });
    txt(s, [head(safe[i][1], { fontSize: 15.5 }), body(safe[i][2], { fontSize: 13 })], { x: x + 0.95, y: y + 0.2, w: 3.35, h: 1.15, objectName: 'sx' + i });
  }

  // ============================================================ 22. Onboarding + admin
  s = newSlide('BW Content', 'Implementation');
  s.addText('MODULE 7  ·  ONBOARDING AND ADMINISTRATION', { placeholder: 'kicker' });
  s.addText('Only real students of the college can join', { placeholder: 'title' });
  phone(s, '02-login', 0.55, 1.3, 5.5);
  const ob = [['Admin imports the roster', 'CSV of USN + registered email'], ['Student enters their USN', '2JI24CS109 → batch 2024, branch CS'], ['Code sent to the registered email', 'Hashed, single use, 10-minute expiry'], ['Student sets their own password', 'Never the college portal password']];
  for (let i = 0; i < ob.length; i++) {
    const y = 1.7 + i * 1.22;
    s.addShape(pres.shapes.OVAL, { x: 3.55, y, w: 0.56, h: 0.56, fill: { color: i === 3 ? X.goldFill : X.indigo }, line: { width: 0, color: X.indigo }, objectName: an('zoom') });
    txt(s, String(i + 1), { x: 3.55, y, w: 0.56, h: 0.56, fontSize: 18, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', objectName: 'obn' + i });
    if (i < 3) s.addShape(pres.shapes.LINE, { x: 3.83, y: y + 0.6, w: 0, h: 0.58, line: { color: X.rule, width: 2 }, objectName: 'obl' + i });
    txt(s, [head(ob[i][0], { fontSize: 15.5 }), body(ob[i][1], { fontSize: 13 })], { x: 4.3, y: y - 0.04, w: 3.2, h: 0.95, objectName: 'obt' + i });
  }
  browser(s, '24-admin-desktop', 7.55, 1.6, 5.2);
  txt(s, [label('ADMIN CONSOLE'), body('Live KPIs (activation, weekly active users, answered within 24 h, accepted-answer rate), roster import, subjects, roles and audit log.', { fontSize: 13 })], { x: 7.75, y: 5.3, w: 4.9, h: 1.3, objectName: an('fade') });

  // ============================================================ 23. Section: security & testing
  pres.addSection({ title: 'Security and testing' });
  s = newSlide('BW Content', 'Security and testing');
  s.addText('SECURITY', { placeholder: 'kicker' });
  s.addText('Security model', { placeholder: 'title' });
  const sec = [['FaIdCard', 'Roster-verified identity', 'USN + one-time code to the college-registered email; OTPs SHA-256 hashed with a pepper.'], ['FaLock', 'Row Level Security', 'Every table scoped to the viewer’s college; API roles start with no privileges.'], ['FaMask', 'True anonymity', 'The author column is not granted to API roles; only moderators see it in reports.'], ['FaCoins', 'Tamper-proof points', 'Append-only ledger written only by definer functions in a private schema.'], ['FaGlobe', 'Hardened web', 'Strict CSP, HSTS, frame-ancestors none, sanitised Markdown, server-verified sessions.'], ['FaStopwatch', 'Rate limiting', 'Per IP and roll number on auth; per user on posting; CAPTCHA on sending codes.']];
  for (let i = 0; i < sec.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.6 + col * 4.1, y = 1.65 + row * 2.5;
    card(s, x, y, 3.9, 2.3, 'outline', an('up'));
    await iconCircle(s, x + 0.3, y + 0.3, 0.62, sec[i][0], row ? X.goldFill : X.indigo, 'FFFFFF', 'sc' + i);
    txt(s, [head(sec[i][1]), body(sec[i][2], { fontSize: 13 })], { x: x + 0.3, y: y + 1.05, w: 3.35, h: 1.2, objectName: 'sy' + i });
  }

  // ============================================================ 24. Testing
  s = newSlide('BW Content', 'Security and testing');
  s.addText('TESTING', { placeholder: 'kicker' });
  s.addText('Tested at every layer', { placeholder: 'title' });
  const stats = [['41', 'database assertions (pgTAP)', 'RLS, anonymity, points, anti-gaming, moderation'], ['22', 'unit tests (Vitest), all passing', 'USN parsing, CSV import, formatting, subjects'], ['3', 'CI jobs on every push', 'Web, Edge Functions, Database']];
  for (let i = 0; i < 3; i++) {
    const y = 1.65 + i * 1.6;
    card(s, 0.6, y, 4.9, 1.42, 'outline', an('right'));
    txt(s, stats[i][0], { x: 0.8, y, w: 1.3, h: 1.42, fontSize: 44, bold: true, fontFace: 'Calibri', color: X.blue, valign: 'middle', objectName: 'sv' + i });
    txt(s, [head(stats[i][1], { fontSize: 15.5 }), body(stats[i][2], { fontSize: 13 })], { x: 2.1, y: y + 0.25, w: 3.3, h: 1.0, objectName: 'sd' + i });
  }
  const tc = (id, m, c, e) => [{ text: id, options: { color: X.gold, bold: true } }, { text: m, options: { color: X.ink } }, { text: c, options: { color: X.soft } }, { text: e, options: { color: X.soft } }, { text: 'Pass', options: { color: X.green, bold: true } }];
  const tth = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: X.navy } } });
  s.addTable([
    [tth('ID'), tth('Module'), tth('Test case'), tth('Expected result'), tth('Result')],
    tc('TC1', 'Login', 'Valid email and password', 'Home feed opens'),
    tc('TC2', 'Ask', 'Post an OS question', 'Question saved, seniors notified'),
    tc('TC3', 'Routing', 'Senior who knows OS', 'Appears in their “For you”'),
    tc('TC4', 'Answer', 'Senior posts an answer', 'Asker gets a notification'),
    tc('TC5', 'Safety', 'Post with a phone number', 'Rejected with a message'),
    tc('TC6', 'Anonymity', 'Read an anonymous question', 'Author hidden from students'),
  ], { x: 5.8, y: 1.65, w: 6.95, colW: [0.6, 1.05, 2.1, 2.45, 0.75], fontSize: 12, fontFace: 'Calibri', fill: { color: X.card }, border: { type: 'solid', pt: 0.75, color: X.rule }, rowH: 0.62, valign: 'middle', margin: [2, 6, 2, 6], objectName: an('up') });

  // ============================================================ 25. Results
  pres.addSection({ title: 'Conclusion' });
  s = newSlide('BW Content', 'Conclusion');
  s.addText('RESULTS', { placeholder: 'kicker' });
  s.addText('Works on every screen: phone, tablet and desktop', { placeholder: 'title' });
  browser(s, '23-desktop-leaderboard', 0.55, 1.55, 7.0);
  phone(s, '16b-senior-for-you-os', 8.0, 1.3, 5.5);
  phone(s, '06b-answer-scrolled', 10.4, 1.3, 5.5);
  txt(s, 'A working, deployed-ready platform: roster-verified sign-in, asking, automatic routing, answers, points, opportunities, notifications, moderation and an admin console.', { x: 0.6, y: 6.3, w: 7.0, h: 0.5, fontSize: 12.5, color: X.soft, objectName: an('fade') });

  // ============================================================ 26. Conclusion & future
  s = newSlide('BW Content', 'Conclusion');
  s.addText('CONCLUSION AND FUTURE ENHANCEMENTS', { placeholder: 'kicker' });
  s.addText('What Batch Wise changes, and what comes next', { placeholder: 'title' });
  const imp = [['From doubts', 'to clarity'], ['From confusion', 'to confidence'], ['From questions', 'to opportunities']];
  for (let i = 0; i < 3; i++) {
    const y = 1.65 + i * 1.62;
    card(s, 0.6, y, 5.95, 1.42, i === 1 ? 'gold' : 'outline', an('right'));
    txt(s, [{ text: imp[i][0] + ' ', options: { color: i === 1 ? '1B1100' : X.ink } }, { text: imp[i][1], options: { color: i === 1 ? X.navy : X.gold, italic: true } }], { x: 0.95, y, w: 5.4, h: 1.42, fontSize: 26, bold: true, fontFace: 'Calibri', valign: 'middle', objectName: 'im' + i });
  }
  txt(s, [label('FUTURE ENHANCEMENTS')], { x: 7.0, y: 1.7, w: 5.7, h: 0.3, objectName: an('fade') });
  const road = [['FaBell', 'Web push notifications and weekly email digest'], ['FaGoogle', 'Google Workspace sign-in and MFA for moderators'], ['FaRobot', 'AI moderation and subject wiki summaries'], ['FaAward', 'Top Mentor certificates (PDF)'], ['FaMobileScreenButton', 'Native Android app'], ['FaBuildingColumns', 'Rollout to more colleges (already multi-tenant)']];
  for (let i = 0; i < road.length; i++) {
    const y = 2.2 + i * 0.73;
    await iconCircle(s, 7.0, y, 0.5, road[i][0], X.indigo, 'FFFFFF', an('fade'));
    txt(s, road[i][1], { x: 7.7, y, w: 5.05, h: 0.5, fontSize: 15, color: X.ink, valign: 'middle', objectName: 'rd' + i });
  }

  // ============================================================ 27. Thank you
  s = newSlide('BW Cover', 'Conclusion');
  { const LK = await sharp(A('logo-lockup.png')).metadata(); const r = LK.width / LK.height;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 3.7, y: 0.85, w: 5.93, h: 1.35, rectRadius: 0.2, fill: { color: 'FFFFFF' }, line: { color: 'E0A100', width: 2.5 }, shadow: { type: 'outer', blur: 10, offset: 3, angle: 90, color: '0B2A7A', opacity: 0.25 }, objectName: an('zoom') });
    s.addImage({ path: A('logo-lockup.png'), x: 3.7 + (5.93 - 1.05 * r) / 2, y: 0.85 + 0.15, w: 1.05 * r, h: 1.05, objectName: 'logo2', altText: 'Batch Wise logo' }); }
  txt(s, [{ text: 'Connect. ', options: { color: X.ink } }, { text: 'Ask. ', options: { color: X.gold } }, { text: 'Learn. ', options: { color: X.ink } }, { text: 'Grow.', options: { color: X.gold } }], { x: 0.6, y: 2.55, w: 12.1, h: 1.0, fontSize: 52, bold: true, fontFace: 'Calibri', align: 'center', valign: 'middle', objectName: an('up') });
  txt(s, MOTTO, { x: 0.6, y: 3.55, w: 12.1, h: 0.6, fontSize: 24, italic: true, color: X.gold, fontFace: 'Calibri', align: 'center', objectName: an('up') });
  card(s, 4.92, 4.5, 3.5, 0.8, 'outline', an('zoom'));
  txt(s, 'Thank you  ·  Questions?', { x: 4.92, y: 4.5, w: 3.5, h: 0.8, fontSize: 20, color: X.ink, fontFace: 'Calibri', align: 'center', valign: 'middle', objectName: 'ty' });
  txt(s, TEAM.map((t) => t[0]).join('   ·   '), { x: 0.6, y: 5.6, w: 12.1, h: 0.4, fontSize: 15, color: X.soft, align: 'center', objectName: an('fade') });
  txt(s, `Guide: ${GUIDE[0]}   ·   Co-ordinator: ${COORD[0]}`, { x: 0.6, y: 6.0, w: 12.1, h: 0.35, fontSize: 13, color: X.muted, align: 'center', objectName: 'gd' });
  s.addImage({ path: A('college-logo.png'), x: 6.39, y: 6.5, w: 0.55, h: 0.55, objectName: 'cl' });

  // ---------------------------------------------------------------- speaker notes
  const NOTES = [
    'Introduce the team, the guide and the co-ordinator. Batch Wise: a college question-and-answer platform that connects juniors with the right seniors. Ask once, help every batch.',
    'The presentation follows the usual flow: introduction, existing and proposed system, objectives, requirements, design, implementation, security and testing, results and conclusion.',
    'Seniors who just finished the same subjects and internship hunt are the best guides. Batch Wise makes them easy to reach, and keeps every answer for the next batch.',
    'These are the questions every junior has. The guidance exists in our own college, but there is no organised, safe way to reach it.',
    'Today juniors rely on WhatsApp groups, personal contacts and the internet. Batch Wise replaces that with routed questions, a permanent archive, opportunities, recognition and moderation.',
    'Six objectives: easy asking, reaching the right senior, keeping knowledge, opening career doors, rewarding helpers, and safety.',
    'Academic guidance covers doubts, concepts, exams and previous papers. Career guidance covers internships, skills, placements and career paths.',
    'The full loop: ask, routed to the right seniors, answered and accepted, saved for the next batch.',
    'Users need only a browser. The system runs on Supabase and Vercel; development used TypeScript, Next.js and Supabase tooling.',
    'Now the system design.',
    'Three tiers: the Next.js web app, Supabase as the application and data tier, and external services called from Edge Functions.',
    'Each technology and the reason we chose it.',
    'Nineteen tables in four groups (two in a private schema). Rules are enforced in the database with triggers and RPCs.',
    'When a question is posted, a trigger scores every senior from an older batch and notifies the top five. A scheduled job re-routes unanswered questions after 48 hours.',
    'Now the modules, with real screens from the working app.',
    'Asking: subject tags, anonymity, live duplicate suggestions and automatic blocking of contact details.',
    'Answering: acceptance, faculty verification, upvotes, outdated flags and AI drafts.',
    'Career guidance: career questions routed to final-year students and alumni, and an opportunities board.',
    'Points reward helping, with anti-gaming rules enforced in the database.',
    'Connections, realtime notifications, hybrid search and profiles.',
    'Safety features protect juniors: blocked contact details, reports, anti-ragging alerts, rate limits and an audit log.',
    'Only students on the college roster can join; admins manage the roster, subjects and roles from the console.',
    'Six layers of security, from identity to the web layer.',
    'Database rules are covered by 41 pgTAP assertions, web helpers by 22 unit tests, and CI runs on every push. The table lists functional test cases from our testing.',
    'The app is responsive and works on phones and desktops.',
    'Batch Wise turns doubts into clarity, confusion into confidence and questions into opportunities. Future work: push notifications, Google sign-in, AI moderation, certificates, an Android app and more colleges.',
    'Thank you. We are happy to take questions and to demo the app live.',
  ];
  ALL.forEach((sl, i) => { if (NOTES[i]) sl.addNotes(NOTES[i]); });

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT, ALL.length, 'slides');
})();
