// Builds BatchWise-Final-Phase-Report.docx (A4, VTU-style) from the real app screenshots and the diagrams in ./figures.
// Run: node report/build.js [pages.json]
// The contents, list of figures and list of tables are static: report/toc.sh renders the document once, reads the page
// of every heading from the PDF into pages.json, and builds again with those page numbers.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle,
  ShadingType, PageBreak, Header, Footer, PageNumber, NumberFormat, LevelFormat, HeadingLevel, TabStopType,
  VerticalAlign, PositionalTab, PositionalTabAlignment, PositionalTabRelativeTo, PositionalTabLeader, TableLayoutType,
} = require('docx');

const ROOT = path.join(__dirname, '..');
const DECK = (f) => path.join(ROOT, 'deck', 'assets', f);
const FIG = (f) => path.join(__dirname, 'figures', f);
const OUT = path.join(ROOT, 'BatchWise-Final-Phase-Report.docx');
const PAGES = process.argv[2] && fs.existsSync(process.argv[2]) ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : {};

// ---------------------------------------------------------------- project facts
const TITLE = 'Batch Wise';
const SUBTITLE = 'A College Question-and-Answer Platform that Connects Juniors with the Right Seniors';
const TEAM = [['Saniya Soudagar', '2JI24CS115'], ['Samnaan Sanadi', '2JI24CS109'], ['Namrata Kurdekar', '2JI24CS068'], ['Satish Kamati', '2JI24CS120']];
const GUIDE = 'Prof. Sahana Patil';
const COORD = 'Prof. Rashmi R. Ingalagi';
const ASST = 'Assistant Professor, Dept. of CSE';
const AY = '2026–27';
const COLLEGE = 'JAIN COLLEGE OF ENGINEERING, BELAGAVI';

// ---------------------------------------------------------------- typography (VTU style: Times New Roman 12, 1.5 spacing)
const FONT = 'Times New Roman';
const MONO = 'Courier New';
// Theme of the team's title slide: navy, royal blue and gold; headings in a sans face.
const NAVY = '0B2A7A', INDIGO = '1546C8', GOLD = 'E0A100', GREY = '555B70', HEAD = 'Calibri';
const TEXT_W = 8670; // A4 width 11906 - left 1800 - right 1436 (1.25" / 1")
const LINE = 360;

const r = (text, o = {}) => new TextRun({ text, font: FONT, size: 24, ...o });
const runs = (x, o) => (Array.isArray(x) ? x.map((t) => (typeof t === 'string' ? r(t, o) : t)) : typeof x === 'string' ? [r(x, o)] : [x]);
const P = (x, o = {}) => new Paragraph({ children: runs(x, o.run), alignment: o.align ?? AlignmentType.JUSTIFIED, spacing: { line: LINE, after: o.after ?? 120, before: o.before ?? 0 }, indent: o.indent, keepNext: o.keepNext, pageBreakBefore: o.pageBreakBefore });
const C = (x, o = {}) => P(x, { align: AlignmentType.CENTER, ...o });
const B = (t, o) => r(t, { bold: true, ...o });
const I = (t, o) => r(t, { italics: true, ...o });
const CODE = (t) => r(t, { font: MONO, size: 16 });
const blank = (n = 1) => Array.from({ length: n }, () => new Paragraph({ children: [r('')], spacing: { line: 240, after: 0 } }));
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

// Static contents: every heading, figure and table registers itself here.
const TOC = [], LOF = [], LOT = [];
let ch = 0, sec = 0, sub = 0, figN = 0, tabN = 0;

function chapter(title) {
  ch++; sec = 0; figN = 0; tabN = 0;
  TOC.push({ level: 0, key: `CHAPTER ${ch}`, label: `${ch}`, text: title.toUpperCase() });
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { before: 0, after: 60 }, children: [r(`CHAPTER ${ch}`, { bold: true, size: 26, color: INDIGO, font: HEAD, characterSpacing: 60 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360 }, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: GOLD, space: 8 } }, children: [r(title.toUpperCase(), { bold: true, size: 34, color: NAVY, font: HEAD })] }),
  ];
}
function H2(title) {
  sec++; sub = 0;
  const n = `${ch}.${sec}`;
  TOC.push({ level: 1, key: `${n} ${title}`, label: n, text: title });
  return new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 280, after: 140, line: LINE }, children: [r(`${n}  `, { bold: true, size: 28, color: INDIGO, font: HEAD }), r(title, { bold: true, size: 28, color: NAVY, font: HEAD })] });
}
function H3(title) {
  sub++;
  const n = `${ch}.${sec}.${sub}`;
  return new Paragraph({ heading: HeadingLevel.HEADING_3, keepNext: true, spacing: { before: 200, after: 100, line: LINE }, children: [r(`${n}  ${title}`, { bold: true, size: 24, color: NAVY, font: HEAD })] });
}
const bullet = (x, level = 0) => new Paragraph({ numbering: { reference: 'bullets', level }, alignment: AlignmentType.JUSTIFIED, spacing: { line: LINE, after: 60 }, children: runs(x) });
const numbered = (ref) => (x) => new Paragraph({ numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { line: LINE, after: 60 }, children: runs(x) });
const bullets = (items) => items.map((x) => bullet(x));

function imgSize(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: 'png', b };
  let i = 2;
  while (i < b.length) { // JPEG SOF
    const m = b.readUInt16BE(i); const len = b.readUInt16BE(i + 2);
    if (m >= 0xffc0 && m <= 0xffc3) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), type: 'jpg', b };
    i += 2 + len;
  }
  throw new Error('size ' + file);
}
// width in inches
function image(file, widthIn, alt) {
  const s = imgSize(file);
  const w = Math.round(widthIn * 96);
  return new ImageRun({ type: s.type, data: s.b, transformation: { width: w, height: Math.round((w * s.h) / s.w) }, altText: { title: alt, description: alt, name: alt } });
}
function figure(file, widthIn, caption) {
  figN++;
  const n = `${ch}.${figN}`;
  LOF.push({ key: `Figure ${n}:`, label: n, text: caption });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 80 }, children: [image(file, widthIn, caption)] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240, line: 276 }, children: [B(`Figure ${n}: `, { size: 22, color: INDIGO }), r(caption, { size: 22 })] }),
  ];
}
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NOB = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };
// Screenshots side by side, each with its own caption (one figure number per screenshot).
function screens(items, widthIn) {
  const colW = Math.floor(TEXT_W / items.length);
  const cells = items.map(([file, caption]) => {
    figN++;
    const n = `${ch}.${figN}`;
    LOF.push({ key: `Figure ${n}:`, label: n, text: caption });
    return new TableCell({
      width: { size: colW, type: WidthType.DXA }, borders: NOB, verticalAlign: VerticalAlign.BOTTOM,
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [image(file, widthIn, caption)] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120, line: 260 }, children: [B(`Figure ${n}: `, { size: 20, color: INDIGO }), r(caption, { size: 20 })] }),
      ],
    });
  });
  return [new Table({ width: { size: colW * items.length, type: WidthType.DXA }, columnWidths: items.map(() => colW), borders: NOB, alignment: AlignmentType.CENTER, rows: [new TableRow({ cantSplit: true, children: cells })] }), ...blank(1)];
}
const border = { style: BorderStyle.SINGLE, size: 4, color: 'B8C6E6' };
const BORD = { top: border, bottom: border, left: border, right: border };
function table(caption, headers, rows, widths, o = {}) {
  tabN++;
  const n = `${ch}.${tabN}`;
  LOT.push({ key: `Table ${n}:`, label: n, text: caption });
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (x, i, head, zebra) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA }, borders: BORD,
    shading: head ? { type: ShadingType.CLEAR, color: 'auto', fill: NAVY } : zebra ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5FD' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 }, verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({ spacing: { line: 264, after: 0 }, alignment: head || (o.center || []).includes(i) ? AlignmentType.CENTER : AlignmentType.LEFT, children: runs(x, { size: o.size ?? 22, bold: head || undefined, color: head ? 'FFFFFF' : undefined, font: head ? HEAD : (o.mono || []).includes(i) ? MONO : FONT, size: !head && (o.mono || []).includes(i) ? 18 : (o.size ?? 22) }) })],
  });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 200, after: 100 }, children: [B(`Table ${n}: `, { size: 22, color: INDIGO }), r(caption, { size: 22 })] }),
    new Table({
      width: { size: total, type: WidthType.DXA }, columnWidths: widths, alignment: AlignmentType.CENTER, layout: TableLayoutType.FIXED,
      rows: [new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, i, true)) }), ...rows.map((row, k) => new TableRow({ cantSplit: true, children: row.map((x, i) => cell(x, i, false, k % 2 === 1)) }))],
    }),
    ...blank(1),
  ];
}
function code(lines, caption) {
  const out = [];
  if (caption) out.push(new Paragraph({ keepNext: true, spacing: { before: 160, after: 80 }, children: [B(caption, { size: 22 })] }));
  lines.forEach((l, i) => out.push(new Paragraph({
    keepNext: i < lines.length - 1, spacing: { line: 240, after: 0 },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5FD' },
    border: { left: { style: BorderStyle.SINGLE, size: 18, color: GOLD, space: 6 } },
    indent: { left: 160 },
    children: [CODE(l.length ? l : ' ')],
  })));
  out.push(...blank(1));
  return out;
}
// A static contents line: text, dot leader, right-aligned page.
function tocLine(text, page, o = {}) {
  return new Paragraph({
    spacing: { line: 300, after: o.after ?? 40, before: o.before ?? 0 }, indent: { left: o.indent ?? 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W, leader: 'dot' }],
    children: [r(text, { bold: o.bold }), r('\t' + String(page ?? '00'), { bold: o.bold })],
  });
}
const pg = (key) => PAGES[key];

// ================================================================ FRONT MATTER
const L = AlignmentType.LEFT;
const goldRule = () => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: GOLD, space: 1 } }, indent: { left: 2600, right: 2600 }, children: [r('', { size: 4 })] });
// A full-width band of colour holding one line of text (like the pills of the title slide).
const band = (text, fill, color, o = {}) => new Table({
  width: { size: o.w ?? 6200, type: WidthType.DXA }, columnWidths: [o.w ?? 6200], alignment: AlignmentType.CENTER,
  borders: { top: { style: BorderStyle.SINGLE, size: 8, color: o.edge ?? fill }, bottom: { style: BorderStyle.SINGLE, size: 8, color: o.edge ?? fill }, left: { style: BorderStyle.SINGLE, size: 8, color: o.edge ?? fill }, right: { style: BorderStyle.SINGLE, size: 8, color: o.edge ?? fill }, insideHorizontal: NONE, insideVertical: NONE },
  rows: [new TableRow({ children: [new TableCell({ width: { size: o.w ?? 6200, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, color: 'auto', fill }, margins: { top: 70, bottom: 70 },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: Array.isArray(text) ? text : [r(text, { bold: true, color, size: o.size ?? 24, font: HEAD, characterSpacing: o.cs ?? 30 })] })] })] })],
});
const coverPage = [
  new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [1500, TEXT_W - 1500], borders: NOB,
    rows: [new TableRow({ children: [
      new TableCell({ width: { size: 1500, type: WidthType.DXA }, borders: { ...NOB, right: { style: BorderStyle.SINGLE, size: 12, color: NAVY } }, verticalAlign: VerticalAlign.CENTER, children: [
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [image(DECK('college-logo.png'), 0.95, 'Jain College of Engineering logo')] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [B('Estd. 2010', { size: 18, font: HEAD })] })] }),
      new TableCell({ width: { size: TEXT_W - 1500, type: WidthType.DXA }, borders: NOB, verticalAlign: VerticalAlign.CENTER, margins: { left: 160 }, children: [
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [r('Sri Bhagawan Mahaveer Jain Educational & Cultural Trust’s', { size: 20, font: HEAD })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [B(COLLEGE, { size: 29, color: NAVY, font: HEAD })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [r('Approved by AICTE, New Delhi; Recognized by Government of Karnataka & Affiliated to VTU, Belagavi', { size: 15, font: HEAD })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [r('(Accredited by NBA, Department of Civil, CSE, ECE and EEE)', { size: 15, font: HEAD })] })] }),
    ] })],
  }),
  new Paragraph({ spacing: { after: 120 }, children: [r('', { size: 8 })] }),
  band('DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING', NAVY, 'FFFFFF', { w: TEXT_W, size: 22 }),
  new Paragraph({ spacing: { after: 360 }, children: [r('', { size: 8 })] }),
  band('MINI PROJECT  ·  FINAL PHASE REPORT', NAVY, 'FFFFFF', { w: 5600, edge: GOLD, size: 24 }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 280, after: 120 }, children: [image(DECK('logo-lockup.png'), 3.6, 'Batch Wise logo')] }),
  C(r(SUBTITLE, { size: 28, color: NAVY, font: HEAD }), { after: 120 }),
  band([r('–  Ask once. ', { italics: true, bold: true, color: 'FFFFFF', size: 24, font: HEAD }), r('Help every batch.', { italics: true, bold: true, color: 'F2C14E', size: 24, font: HEAD }), r('  –', { italics: true, bold: true, color: 'FFFFFF', size: 24, font: HEAD })], NAVY, 'FFFFFF', { w: 5200 }),
  new Paragraph({ spacing: { after: 360 }, children: [r('', { size: 8 })] }),
  C(r('Submitted in partial fulfilment of the requirements for the award of the degree of', { size: 21 }), { after: 0 }),
  C([B('BACHELOR OF ENGINEERING', { size: 23, color: NAVY }), r(' in ', { size: 21 }), B('COMPUTER SCIENCE & ENGINEERING', { size: 23, color: NAVY })], { after: 0 }),
  C([r('of ', { size: 21 }), B('VISVESVARAYA TECHNOLOGICAL UNIVERSITY, BELAGAVI', { size: 23, color: NAVY })], { after: 320 }),
  band('PROJECT TEAM', NAVY, 'FFFFFF', { w: 3000, size: 22 }),
  new Paragraph({ spacing: { after: 80 }, children: [r('', { size: 8 })] }),
  new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [TEXT_W / 2, TEXT_W / 2], alignment: AlignmentType.CENTER,
    borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: { style: BorderStyle.SINGLE, size: 12, color: 'FFFFFF' }, insideVertical: { style: BorderStyle.SINGLE, size: 12, color: 'FFFFFF' } },
    rows: [[0, 1], [2, 3]].map((pair) => new TableRow({ children: pair.map((i) => new TableCell({
      width: { size: TEXT_W / 2, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5FD' },
      borders: { left: { style: BorderStyle.SINGLE, size: 24, color: GOLD }, top: NONE, bottom: NONE, right: NONE }, margins: { top: 60, bottom: 60, left: 180 },
      children: [
        new Paragraph({ spacing: { after: 0 }, children: [B(`MEMBER 0${i + 1}`, { size: 17, color: INDIGO, font: HEAD })] }),
        new Paragraph({ spacing: { after: 0 }, children: [B(TEAM[i][0], { size: 24, color: NAVY, font: HEAD })] }),
        new Paragraph({ spacing: { after: 0 }, children: [r(`USN: ${TEAM[i][1]}  |  Div.: B`, { size: 19, font: HEAD })] }),
      ],
    })) })),
  }),
  new Paragraph({ spacing: { after: 160 }, children: [r('', { size: 8 })] }),
  new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [TEXT_W / 2, TEXT_W / 2], borders: NOB,
    rows: [new TableRow({ children: [['PROJECT GUIDE', GUIDE], ['PROJECT CO-ORDINATOR', COORD]].map(([l, n]) => new TableCell({
      width: { size: TEXT_W / 2, type: WidthType.DXA }, borders: NOB,
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0, line: 276 }, children: [B(l, { size: 18, color: INDIGO, font: HEAD })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0, line: 276 }, children: [B(n, { size: 24, color: NAVY, font: HEAD })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0, line: 276 }, children: [r(ASST, { size: 19, font: HEAD })] }),
      ],
    })) })],
  }),
  new Paragraph({ spacing: { after: 360 }, children: [r('', { size: 8 })] }),
  band(`ACADEMIC YEAR ${AY}`, GOLD, NAVY, { w: 3600, size: 22 }),
];

const sigTable = (people) => new Table({
  width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: people.map(() => Math.floor(TEXT_W / people.length)), borders: NOB,
  rows: [new TableRow({ children: people.map(([name, role]) => new TableCell({
    width: { size: Math.floor(TEXT_W / people.length), type: WidthType.DXA }, borders: NOB,
    children: [
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [r('______________________', { size: 22 })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0, line: 276 }, children: [B(name || 'Signature', { size: 22 })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0, line: 276 }, children: [r(role, { size: 21 })] }),
    ],
  })) })],
});

const certificate = [
  C(r('Sri Bhagawan Mahaveer Jain Educational & Cultural Trust’s', { size: 22, font: HEAD }), { after: 0 }),
  C(B(COLLEGE, { size: 28, color: NAVY, font: HEAD }), { after: 0 }),
  C(B('DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING', { size: 22, color: INDIGO, font: HEAD }), { after: 120 }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [image(DECK('college-logo.png'), 1.0, 'Jain College of Engineering logo')] }),
  C(B('CERTIFICATE', { size: 34, color: NAVY, font: HEAD, characterSpacing: 40 }), { after: 60 }),
  goldRule(),
  P(['This is to certify that the mini project work entitled ', B(`“${TITLE}: ${SUBTITLE}”`), ' is a bonafide work carried out by']),
  new Table({
    width: { size: 6000, type: WidthType.DXA }, columnWidths: [3600, 2400], alignment: AlignmentType.CENTER, borders: NOB,
    rows: TEAM.map(([n, u]) => new TableRow({ children: [
      new TableCell({ width: { size: 3600, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ spacing: { after: 0, line: 320 }, children: [B(n)] })] }),
      new TableCell({ width: { size: 2400, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0, line: 320 }, children: [B(u)] })] }),
    ] })),
  }),
  P(['in partial fulfilment of the requirements for the award of the degree of ', B('Bachelor of Engineering in Computer Science & Engineering'), ' of the ', B('Visvesvaraya Technological University, Belagavi'), ` during the academic year ${AY}. It is certified that all corrections and suggestions indicated during internal assessment have been incorporated in the report. The mini project report has been approved as it satisfies the academic requirements in respect of the mini project work prescribed for the said degree.`], { before: 120 }),
  ...blank(3),
  sigTable([[GUIDE, 'Project Guide'], [COORD, 'Project Co-ordinator']]),
  ...blank(2),
  sigTable([['', 'Head of the Department'], ['', 'Principal']]),
  ...blank(1),
  C(B('External Viva', { size: 24 }), { after: 80, before: 120 }),
  new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [4335, 4335], borders: NOB,
    rows: [['Name of the Examiners', 'Signature with Date'], ['1. ____________________________', '____________________________'], ['2. ____________________________', '____________________________']].map((row, i) => new TableRow({ children: row.map((t, j) => new TableCell({ width: { size: 4335, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ alignment: j ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { after: 120, line: 300 }, children: [i ? r(t) : B(t)] })] })) })),
  }),
];

const declaration = [
  C(B('DECLARATION', { size: 32, color: NAVY, font: HEAD }), { after: 360, pageBreakBefore: true }),
  P(['We, the students of the Department of Computer Science & Engineering, Jain College of Engineering, Belagavi, hereby declare that the mini project work entitled ', B(`“${TITLE}: ${SUBTITLE}”`), ` has been carried out by us under the guidance of ${GUIDE}, ${ASST}, and submitted in partial fulfilment of the requirements for the award of the degree of Bachelor of Engineering in Computer Science & Engineering of the Visvesvaraya Technological University, Belagavi, during the academic year ${AY}.`]),
  P('We further declare that the work reported in this report has not been submitted, either in part or in full, for the award of any other degree or diploma in this or any other university or institution.'),
  ...blank(2),
  P([B('Place: '), r('Belagavi')], { align: L, after: 0 }),
  P([B('Date: '), r('________________')], { align: L, after: 360 }),
  new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [3800, 2300, 2570], borders: NOB,
    rows: [['Name', 'USN', 'Signature'], ...TEAM.map(([n, u]) => [n, u, '_______________'])].map((row, i) => new TableRow({ children: row.map((t, j) => new TableCell({ width: { size: [3800, 2300, 2570][j], type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ alignment: j === 2 ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { after: 160, line: 300 }, children: [i ? r(t) : B(t)] })] })) })),
  }),
];

const acknowledgement = [
  C(B('ACKNOWLEDGEMENT', { size: 32, color: NAVY, font: HEAD }), { after: 360 }),
  P('The satisfaction that accompanies the successful completion of any task would be incomplete without mentioning the people who made it possible, whose constant guidance and encouragement crowned our efforts with success.'),
  P('We express our sincere gratitude to the management of Sri Bhagawan Mahaveer Jain Educational & Cultural Trust and to the Principal, Jain College of Engineering, Belagavi, for providing us with the facilities and an excellent environment to carry out this project.'),
  P('We are grateful to the Head of the Department of Computer Science & Engineering for the encouragement and support extended to us throughout the course of this work.'),
  P(['We express our deep sense of gratitude to our project guide, ', B(GUIDE), `, ${ASST}, for her valuable guidance, constant supervision and constructive suggestions at every stage of the project.`]),
  P(['We sincerely thank our project co-ordinator, ', B(COORD), `, ${ASST}, for co-ordinating the mini project work and for her timely suggestions and support.`]),
  P('We also thank all the teaching and non-teaching staff of the Department of Computer Science & Engineering for their help, and the seniors and classmates who shared their experiences and gave us feedback while we designed Batch Wise.'),
  P('Finally, we thank our parents and friends for their constant encouragement and moral support.'),
  ...blank(1),
  ...TEAM.map(([n, u]) => new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0, line: 300 }, children: [B(n), r(`   ${u}`)] })),
];

const abstract = [
  C(B('ABSTRACT', { size: 32, color: NAVY, font: HEAD }), { after: 360, pageBreakBefore: true }),
  P('Students in engineering colleges regularly need guidance on difficult subjects, examination preparation, internships and career choices. The seniors of the same college, who have just completed the same VTU syllabus, are the best source of such guidance. In practice, however, juniors hesitate to approach seniors, do not know which senior is strong in which subject, and the answers they receive in chat groups are lost within days.'),
  P(['This project presents ', B('Batch Wise'), ', a web-based question-and-answer platform, installable on mobile phones as a Progressive Web App, built for Jain College of Engineering, Belagavi. A junior posts a question tagged with a subject and semester, optionally anonymously. A database trigger scores every senior of an older batch on subject knowledge, previously accepted answers, recent activity and current load, and notifies the five best matches in real time. Seniors answer, the asker accepts the most helpful answer, faculty may verify it, and every answer remains searchable by keyword and by meaning for future batches.']),
  P('Helpers earn points on a tamper-proof ledger with anti-gaming rules, semester leaderboards and a Top Mentor badge. The platform also provides an opportunities board for internship referrals and hackathon teams, connections between students, moderation with immediate anti-ragging alerts, and an administration console with roster import and usage indicators. Only students on the college roster can activate an account, using their USN and a one-time code sent to their registered email address.'),
  P('The front end is implemented with Next.js 15, React 19, TypeScript and Tailwind CSS, and the back end with Supabase: PostgreSQL 17 with Row Level Security, Auth, Realtime, Storage, the pgvector extension, scheduled jobs and Deno Edge Functions. Business rules are enforced inside the database so that every client receives the same guarantees. The implementation is verified by 22 unit tests and 41 database assertions, all of which pass, and by continuous integration on every change.'),
  P([B('Keywords: '), I('peer mentoring, question routing, question-and-answer platform, Row Level Security, Next.js, Supabase, PostgreSQL, pgvector')]),
];

// ================================================================ CHAPTERS
const body = [];
const push = (...x) => body.push(...x.flat());

// ---------------------------------------------------------------- 1 Introduction
push(chapter('Introduction'));
push(H2('Background'));
push(P('Every batch of students in an engineering college meets the same subjects, the same examinations and the same internship and placement process as the batch before it. The seniors who have just gone through all of this hold practical knowledge that no textbook provides: which topics matter for the semester-end examination, how a difficult concept is best understood, which projects strengthen an internship application, and which mistakes to avoid.'));
push(P('Yet this knowledge rarely reaches the juniors who need it. Juniors feel hesitant to message seniors they do not know, they cannot tell which senior is strong in which subject, and the help that does flow through informal chat groups disappears in a few days under newer messages. Each new batch therefore asks the same questions again, and seniors who help receive no recognition for doing so.'));
push(P(['Batch Wise addresses this gap. It is a college-specific question-and-answer platform in which a junior asks once, the system sends the question to the seniors best placed to answer it, and every helpful answer is preserved for the next batch. Its motto summarises the idea: ', I('“Ask once. Help every batch.”')]));
push(H2('Problem Statement'));
push(P('To design and implement a secure, college-specific platform that allows junior students to ask academic and career questions, automatically routes each question to the seniors most likely to answer it well, preserves the answers as a searchable archive, recognises seniors who help, and protects students from misuse such as ragging, harassment and the sharing of personal contact details.'));
push(H2('Objectives'));
push(...[
  [B('Make asking easy: '), r('allow juniors to ask academic and career questions in seconds, with an anonymous option.')],
  [B('Reach the right senior: '), r('route each question automatically to seniors who know the subject, using a transparent scoring algorithm.')],
  [B('Preserve knowledge: '), r('build a searchable archive of answers, by keyword and by meaning, that serves every future batch.')],
  [B('Open career doors: '), r('provide a place for internship referrals, hackathon teams, club recruitment and placement guidance.')],
  [B('Reward helpers fairly: '), r('recognise seniors with points, leaderboards and badges, with safeguards against gaming the system.')],
  [B('Keep it safe: '), r('admit only verified students of the college, moderate content, and alert moderators to ragging reports immediately.')],
].map(numbered('objectives')));
push(H2('Scope of the Project'));
push(P('Batch Wise is built for the students, faculty and administrators of Jain College of Engineering, Belagavi, and follows the VTU 2022 scheme of subjects for the Computer Science, Artificial Intelligence & Machine Learning, Civil, Mechanical, Electronics & Communication, and Electrical & Electronics branches. The system covers account activation from the college roster, asking and answering questions, question routing, search, points and leaderboards, opportunities, connections, notifications, moderation and administration.'));
push(P('The database is multi-tenant: every row belongs to a college and is isolated by security policies, so the same deployment can later serve other colleges. The application is a responsive web application that can be installed on a phone’s home screen; a native mobile application, web push notifications and single sign-on with Google Workspace are outside the present scope and are listed as future enhancements.'));
push(H2('Organisation of the Report'));
push(P('Chapter 2 reviews the existing ways in which students seek guidance and introduces the proposed system. Chapter 3 specifies the hardware, software, functional and non-functional requirements. Chapter 4 describes the system design, including the architecture, the database, the routing algorithm and the activation flow. Chapter 5 explains the implementation of each module with key code. Chapter 6 presents the testing carried out and its results. Chapter 7 shows snapshots of the working application, and Chapter 8 concludes the report with future enhancements.'));

// ---------------------------------------------------------------- 2 Literature survey
push(chapter('Literature Survey and Existing System'));
push(H2('Existing System'));
push(P('At present, students of the college look for guidance through the following channels:'));
push(...bullets([
  [B('Class and batch chat groups (WhatsApp, Telegram): '), r('fast and familiar, but messages are not organised by subject, are buried within days, and are not visible to the next batch. Juniors are rarely in the same groups as seniors.')],
  [B('Personal contacts: '), r('effective for the few juniors who already know a senior, and unavailable to everyone else. Guidance depends on who one happens to know.')],
  [B('Public question-and-answer websites and forums: '), r('sites such as Stack Overflow and Quora hold a large amount of general knowledge, but answers are not aligned with the VTU syllabus, the college’s examination pattern or local internship opportunities, and the people answering are strangers.')],
  [B('Learning management systems and college portals: '), r('used by faculty to share material and announcements; they are not designed for student-to-student questions and do not involve seniors.')],
]));
push(H2('Limitations of the Existing System'));
push(...bullets([
  'Juniors hesitate to approach seniors directly, especially in their first year.',
  'There is no way to know which senior is knowledgeable in which subject.',
  'Answers shared in chats are lost every semester; the same questions are asked again by each batch.',
  'Career guidance and internship referrals depend on personal networks.',
  'Seniors who help receive no recognition.',
  'There is no moderation, no protection of juniors’ identity and no safeguard against ragging or the misuse of phone numbers.',
]));
push(H2('Proposed System'));
push(P('Batch Wise replaces these scattered channels with one platform designed for the college. A junior asks a question with a subject and semester; the system identifies seniors from older batches who have marked the subject as one they can help with, who have earlier accepted answers in it and who are active, and notifies the best five. Answers are accepted by the asker, may be verified by faculty, and remain in a searchable archive. Seniors earn points that appear on semester leaderboards.'));
push(table('Comparison of the existing and the proposed system', ['Aspect', 'Existing system', 'Proposed system (Batch Wise)'], [
  ['Reaching a senior', 'Only through personal contacts', 'Automatic routing to the best-matched seniors'],
  ['Hesitation', 'Must reveal identity', 'Optional anonymous asking'],
  ['Knowledge retention', 'Lost in chat history', 'Searchable archive by subject, keyword and meaning'],
  ['Syllabus relevance', 'Generic internet answers', 'VTU 2022 scheme subjects, answered by seniors of the same college'],
  ['Career guidance', 'Depends on who one knows', 'Career topics routed to final-year students and alumni; opportunities board'],
  ['Recognition', 'None', 'Points, leaderboards, Top Mentor badge'],
  ['Safety', 'No moderation', 'Verified students only, reports, auto-hide, anti-ragging alerts, contact details blocked'],
], [2000, 2900, 3770]));
push(H2('Technologies Studied'));
push(P([B('Next.js and React. '), r('Next.js is a React framework that renders pages on the server, which keeps the application fast on budget phones and slow networks. Its App Router supports server components and server actions, so most data is fetched on the server and little JavaScript is sent to the browser.')]));
push(P([B('Supabase and PostgreSQL. '), r('Supabase provides a managed PostgreSQL database together with authentication, real-time change feeds, file storage and serverless Edge Functions. PostgreSQL’s Row Level Security (RLS) attaches access policies to each table, so every query, from any client, is checked inside the database itself.')]));
push(P([B('pgvector and text embeddings. '), r('The pgvector extension stores vectors in PostgreSQL and finds the nearest ones efficiently. By converting each question into a 384-dimensional embedding with the gte-small model, the system can find questions with a similar meaning even when they use different words, which is used for duplicate detection and search.')]));
push(P([B('Large language models. '), r('An optional “Draft with AI” feature uses a hosted language model (Google Gemini, a model through OpenRouter, or Anthropic Claude, whichever key is configured) to prepare a first draft of an answer that the senior edits before posting. Drafts are grounded in earlier accepted answers of the college where they exist.')]));

// ---------------------------------------------------------------- 3 Requirements
push(chapter('System Requirements Specification'));
push(H2('Hardware Requirements'));
push(table('Hardware requirements', ['Component', 'Requirement'], [
  ['End user device', 'Any smartphone, tablet or computer with a modern web browser'],
  ['Developer machine', 'Intel Core i5 or AMD Ryzen 5 processor, 8 GB RAM, 20 GB free disk space'],
  ['Database server', 'Supabase cloud, Mumbai region (ap-south-1), PostgreSQL 17'],
  ['Web hosting', 'Vercel serverless platform'],
  ['Network', 'Internet connection (all traffic over HTTPS)'],
], [3000, 5670]));
push(H2('Software Requirements'));
push(table('Software requirements', ['Category', 'Software'], [
  ['Operating system', 'Windows 10/11, macOS or Linux (development); any OS with a browser (users)'],
  ['Programming languages', 'TypeScript 5.9, SQL and PL/pgSQL'],
  ['Front-end framework', 'Next.js 15.5 (App Router), React 19.2, Tailwind CSS 4.3'],
  ['Back end', 'Supabase: PostgreSQL 17, Auth, Realtime, Storage, pgvector, pg_cron, Edge Functions (Deno)'],
  ['Libraries', 'supabase-js 2.117, @supabase/ssr 0.12'],
  ['Runtime', 'Node.js 20.18 or later'],
  ['Tools', 'Visual Studio Code, Git and GitHub, Docker, Supabase CLI'],
  ['Testing and quality', 'Vitest 3.2, pgTAP, ESLint, Prettier, GitHub Actions'],
], [3000, 5670]));
push(H2('Functional Requirements'));
push(...[
  [B('Account activation: '), r('a student on the college roster activates an account with the USN, a one-time code sent to the registered email address, and a new password.')],
  [B('Sign in and recovery: '), r('students sign in with email and password, reset a forgotten password with a code, and can sign out of all devices.')],
  [B('Ask a question: '), r('a student posts a question with a title, details in Markdown, a subject and a semester, optionally anonymously.')],
  [B('Duplicate suggestions: '), r('while typing, the system shows similar questions that have already been answered.')],
  [B('Routing: '), r('every new question is routed to up to five suitable seniors, who are notified immediately; unanswered questions are re-routed after 48 hours.')],
  [B('Answers: '), r('seniors answer, optionally with an AI draft; the asker accepts an answer; students upvote and flag outdated answers; faculty verify answers.')],
  [B('Search: '), r('students search all questions by keyword and by meaning, filtered by subject and status.')],
  [B('Points and leaderboards: '), r('helpers earn points that appear on semester, all-time and department leaderboards.')],
  [B('Opportunities: '), r('students post and browse internship referrals, hackathon teams, club recruitment, project help and event volunteering.')],
  [B('Connections and notifications: '), r('students connect with each other and receive real-time notifications.')],
  [B('Moderation: '), r('students report content; moderators review a queue, hide or restore content and restrict users.')],
  [B('Administration: '), r('college administrators import the roster, manage departments, subjects and roles, and view usage indicators and the audit log.')],
].map(numbered('fr')));
push(H2('Non-Functional Requirements'));
push(...bullets([
  [B('Security: '), r('only verified students can join; every table is protected by Row Level Security; anonymity is enforced by the database; passwords and codes are never stored in plain text.')],
  [B('Privacy: '), r('roll numbers are hidden unless the student chooses to show them; phone numbers, UPI IDs and email addresses are rejected in posts.')],
  [B('Performance: '), r('pages are rendered on the server and work on budget phones; the database is hosted in Mumbai, close to the users.')],
  [B('Usability: '), r('a mobile-first interface with light and dark themes that can be installed on the home screen.')],
  [B('Reliability and integrity: '), r('rules such as points, counters and routing run in database triggers and functions, so they cannot be bypassed by a modified client.')],
  [B('Scalability: '), r('a multi-tenant design in which each college’s data is isolated, on serverless infrastructure.')],
  [B('Maintainability: '), r('typed code, versioned database migrations, automated tests and continuous integration.')],
]));
push(H2('Users of the System'));
push(table('User roles and their permissions', ['Role', 'Permissions'], [
  ['Student', 'Ask, answer, accept, upvote, search, post opportunities, connect, report'],
  ['Alumni', 'As a student, after graduation (synced nightly from the roster)'],
  ['Faculty', 'Answer and verify answers'],
  ['Moderator', 'Review reports, hide and restore content, restrict users, see the author of reported anonymous posts'],
  ['Department / college administrator', 'Roster, departments, subjects, roles, usage indicators and audit log'],
], [3000, 5670]));

// ---------------------------------------------------------------- 4 Design
push(chapter('System Design'));
push(H2('System Architecture'));
push(P('Batch Wise follows a three-tier, serverless architecture, shown in Figure 4.1. The presentation tier is a Next.js web application hosted on Vercel. It talks to Supabase, which forms the application and data tier: the PostgreSQL database holds both the data and the business rules (triggers, remote procedure calls and security policies), while Supabase Auth, Realtime and Storage provide sign-in, live notifications and profile pictures. Two Edge Functions written in TypeScript for Deno handle the tasks that need secrets or external services: the auth function (activation and password reset) and the ai function (embeddings, similar-question search and AI drafts).'));
push(figure(FIG('fig-architecture.png'), 6.0, 'System architecture of Batch Wise'));
push(P('Placing the rules in the database is a deliberate design decision. Whether a request comes from the web application, a phone or a direct call to the API, it is checked by the same policies and triggers, so a modified client cannot award itself points, read an anonymous author or post into another college.'));
push(H2('Use Case Design'));
push(P('Figure 4.2 summarises the actors of the system and the main use cases available to each. The same person can hold more than one role; for example, every student is a junior to some batches and a senior to others.'));
push(figure(FIG('fig-usecase.png'), 6.0, 'Actors and use cases'));
push(H2('Database Design'));
push(P('The database consists of 19 tables in four groups (Figure 4.3): identity, questions and answers, engagement, and safety. Two of them, private.otp_codes and private.rate_limits, are in a private schema that is not exposed through the API and is used only by security-definer functions. Every public table carries a college_id and is protected by Row Level Security policies that compare it with the college of the signed-in user.'));
push(figure(FIG('fig-database.png'), 6.0, 'Database tables grouped by purpose'));
push(P('Tables 4.1 to 4.3 describe the most important tables.'));
push(table('The questions table (selected columns)', ['Column', 'Type', 'Description'], [
  ['id', 'bigint (identity)', 'Primary key'],
  ['author_id', 'uuid → profiles', 'Asker; not readable by API roles'],
  ['is_anonymous', 'boolean', 'Hide the asker from other students'],
  ['public_author_id', 'uuid (generated)', 'author_id, or null when anonymous'],
  ['title, body', 'text', 'Title 10–160 characters; Markdown body up to 5000'],
  ['subject_id, semester', 'bigint, smallint', 'VTU subject and semester (1–10)'],
  ['status', 'enum', 'open, solved or closed'],
  ['answer_count', 'int', 'Maintained by a trigger'],
  ['embedding', 'vector(384)', 'gte-small embedding for semantic search'],
  ['search', 'tsvector (generated)', 'Weighted full-text index of title and body'],
  ['is_hidden, deleted_at', 'boolean, timestamptz', 'Moderation and soft delete'],
], [2300, 2200, 4170], { mono: [0] }));
push(table('The answers table (selected columns)', ['Column', 'Type', 'Description'], [
  ['id', 'bigint (identity)', 'Primary key'],
  ['question_id', 'bigint → questions', 'The question answered'],
  ['author_id', 'uuid → profiles', 'The senior who answered'],
  ['body', 'text', 'Markdown, 5–8000 characters'],
  ['is_accepted', 'boolean', 'Set only through the accept_answer function'],
  ['is_faculty_verified', 'boolean', 'Set by faculty'],
  ['ai_assisted', 'boolean', 'Written with an AI draft'],
  ['upvotes, outdated_count', 'int', 'Maintained by triggers'],
], [2300, 2200, 4170], { mono: [0] }));
push(table('The profiles and point_events tables (selected columns)', ['Column', 'Type', 'Description'], [
  ['profiles.roll_no', 'text', 'USN; readable only through public_roll_no if the student opts in'],
  ['profiles.join_year', 'smallint', 'Batch year derived from the USN; decides who is senior'],
  ['profiles.role', 'enum', 'student, alumni, moderator, faculty, dept_admin, college_admin'],
  ['profiles.last_active_at', 'timestamptz', 'Used by the routing score'],
  ['point_events.kind', 'text', 'accepted, upvote, faculty_verified, reversal, admin_adjust'],
  ['point_events.points', 'int', 'Points awarded or reversed (append-only ledger)'],
  ['point_events.semester_key', 'text', 'Semester for leaderboards'],
], [3150, 1450, 4070], { mono: [0] }));
push(H2('Question Routing Algorithm'));
push(P('The central idea of Batch Wise is that a question should reach the seniors most likely to answer it well, without the junior having to know who they are. When a question is inserted, the trigger questions_after_insert calls the function private.route_question, which works as follows (Figure 4.4):'));
push(...[
  'Select the candidate seniors: members of the same college from an older batch (join_year less than the asker’s), excluding the asker, restricted users and seniors who were already notified about this question.',
  'Compute a score for each candidate, as defined below.',
  'In the first pass keep only candidates with a score of at least 2, so that only seniors with a real connection to the subject are chosen. If nobody qualifies, a second pass accepts any positive score.',
  'Take the five highest scores (ties broken at random), record them in question_routes and insert a routed_question notification for each.',
  'Supabase Realtime delivers each notification to the senior’s screen, and the question appears in the senior’s “For you” feed.',
  'Every hour, a pg_cron job re-routes questions that have been open without an answer for 48 hours to the next five seniors.',
].map(numbered('routing')));
push(P([B('Routing score. '), r('For a question in subject s and a senior p:')], { before: 120 }));
push(C(I('score(p) = 3·canHelp(p,s) + 2·lists(p,s) + 1.5·ln(1 + accepted(p,s)) + 0.5·active₁₄(p) − 1·open(p)'), { after: 120 }));
push(P('where canHelp is 1 if the senior marked the subject as one they can help with, lists is 1 if the subject is on the senior’s profile, accepted is the number of the senior’s accepted answers in that subject, active₁₄ is 1 if the senior was active in the last 14 days, and open is the number of routed questions still waiting for that senior’s answer. The logarithm rewards experience while preventing a single very active senior from receiving every question, and the load penalty spreads questions across seniors.'));
push(figure(FIG('fig-routing.png'), 3.1, 'Flow of the question routing algorithm'));
push(P([B('Example. '), r('In our demonstration data, the question “Can someone explain the OS scheduling algorithms? I am preparing for my exams.” was routed to a senior who can help with Operating Systems and listed it (score 5.54), to the Operating Systems faculty member (5.54), and to a senior who listed the subject but had not marked it as one they can help with (3.50). The junior who asked was never a candidate, and neither was any batchmate.')]));
push(H2('Account Activation Design'));
push(P('Only real students of the college can join, and the college portal password is never requested. The college administrator first imports the roster (USN and registered email address). Activation then follows the sequence of Figure 4.5. Because accounts are created only by the auth Edge Function after these checks, public sign-up is disabled.'));
push(figure(FIG('fig-activation.png'), 3.0, 'Account activation sequence'));
push(H2('Points and Anti-Gaming Design'));
push(P('Points are kept as an append-only ledger (point_events) that only security-definer functions can write. An accepted answer earns 10 points, an upvote 1 point and a faculty verification 5 points. Undoing an action (un-accepting, removing a vote or deleting the answer) writes a reversal, so totals always equal the sum of the ledger. The following rules keep the leaderboard fair:'));
push(...bullets([
  'No points are awarded between batchmates, and accounts must be at least three days old to award points.',
  'Daily caps per receiver: at most five accepted answers and 20 upvote points.',
  'Reciprocal patterns, in which two students repeatedly reward each other, are flagged to moderators.',
  'Leaderboards are computed per semester, for all time and per department; the top three each semester receive the Top Mentor badge.',
]));

// ---------------------------------------------------------------- 5 Implementation
push(chapter('Implementation'));
push(H2('Project Structure'));
push(P('The project is organised as a monorepo with the web application and the Supabase back end side by side:'));
push(code([
  'apps/web/                  Next.js application',
  '  app/(auth)/              login, activate (OTP), reset',
  '  app/(app)/               home feed, ask, q/[id], for-you, leaderboard,',
  '                           opportunities, profile/[id], network,',
  '                           notifications, settings, moderation, admin',
  '  components/              UI primitives, questions and answers, shell, admin',
  '  lib/                     Supabase clients, session, formatting, CSV',
  'supabase/',
  '  migrations/              schema, RLS and grants, triggers and routing,',
  '                           RPCs, service functions, jobs, connections',
  '  functions/auth           activation, login, password reset',
  '  functions/ai             embed-question, similar, draft-answer',
  '  tests/database/          pgTAP test suite',
  '  seed.sql                 college, VTU branches and subjects',
]));
push(H2('Database Migrations'));
push(P('The database is defined entirely by versioned SQL migrations, applied in order (Table 5.1). Any developer can recreate the complete back end locally with a single command, and the same files are applied to the hosted project.'));
push(table('Database migrations', ['Migration', 'Contents'], [
  ['core_schema', 'Types, the 19 tables, constraints and indexes'],
  ['security_rls', 'Row Level Security policies, column-level grants, helper functions'],
  ['triggers_routing', 'Content validation, counters, contact-detail blocking, question routing'],
  ['rpcs', 'Accept, vote, verify, report, moderate, leaderboard, For you, search'],
  ['service_realtime_storage', 'Service functions, Realtime publication, avatar storage policies'],
  ['college_defaults', 'Defaults for Jain College of Engineering'],
  ['email_login_usn_roster', 'Email sign-in and USN-based roster'],
  ['scheduled_jobs', 'pg_cron: hourly re-routing, nightly alumni sync and cleanup'],
  ['connections', 'Student connections and the manage_connection function'],
], [3000, 5670], { mono: [0] }));
push(H2('Front-End Modules'));
push(table('Pages of the web application', ['Route', 'Purpose'], [
  ['/login, /activate, /reset', 'Sign in, first-time activation with USN and code, password reset'],
  ['/ (home)', 'Question feed with search and filters'],
  ['/ask', 'Ask a question with subject, semester and anonymous option'],
  ['/q/[id]', 'Question, answers, accept, vote, verify, answer composer'],
  ['/for-you', 'Questions routed to the signed-in senior'],
  ['/leaderboard', 'Semester, all-time and department leaderboards'],
  ['/opportunities', 'Internships, hackathon teams and other opportunities'],
  ['/network', 'Connections, invitations and people in the branch'],
  ['/notifications', 'Real-time notifications'],
  ['/profile/[id], /settings', 'Profiles, subjects, theme, privacy'],
  ['/moderation', 'Report queue for moderators'],
  ['/admin', 'Roster import, departments, subjects, roles, indicators, audit log'],
], [3000, 5670], { mono: [0] }));
push(P('Pages are React server components that read data on the server with the user’s session, so only the data the user is allowed to see is ever sent to the browser. Interactive parts such as the answer composer, votes and the notification bell are client components. Middleware verifies the session on every request with getClaims and sets strict security headers, including a Content Security Policy.'));
push(H2('Key Implementation Details'));
push(H3('Question routing'));
push(P('The routing score of Section 4.4 is computed in a single SQL statement inside private.route_question. The core of the function is shown below.'));
push(code([
  'select p.id,',
  '  ( 3.0 * (exists (select 1 from public.profile_subjects ps',
  '            where ps.profile_id = p.id and ps.subject_id = v_q.subject_id',
  '              and ps.can_help))::int',
  '  + 2.0 * (exists (select 1 from public.profile_subjects ps',
  '            where ps.profile_id = p.id and ps.subject_id = v_q.subject_id))::int',
  '  + 1.5 * ln(1 + (select count(*) from public.answers a ... where a.is_accepted))',
  '  + 0.5 * (p.last_active_at > now() - interval \'14 days\')::int',
  '  - 1.0 * (select count(*) from public.question_routes r ... /* still open */)',
  '  )::real as score',
  'from public.profiles p',
  'where p.college_id = v_q.college_id',
  '  and p.id <> v_q.author_id',
  '  and p.join_year < v_asker.join_year            -- seniors only',
  '  and (p.restricted_until is null or p.restricted_until < now())',
], 'Listing 5.1: Scoring the candidate seniors (supabase/migrations, triggers_routing)'));
push(H3('Row Level Security'));
push(P('Every table has Row Level Security enabled. The policy below allows a signed-in user to read only the questions of their own college that are not deleted, and hidden questions only if they are the author or a moderator. The college is read from the profiles table through a cached helper function, never from editable token metadata.'));
push(code([
  'create policy questions_read on public.questions for select to authenticated',
  '  using (college_id = (select private.my_college()) and deleted_at is null',
  '         and (not is_hidden or author_id = (select auth.uid())',
  '              or (select private.is_mod())));',
  '',
  'create policy questions_insert_own on public.questions for insert to authenticated',
  '  with check (author_id = (select auth.uid())',
  '              and college_id = (select private.my_college()));',
], 'Listing 5.2: Row Level Security policies on questions'));
push(H3('Anonymous questions'));
push(P('Anonymity is enforced by column privileges rather than by the user interface. The API roles are not granted the author_id column at all; clients read public_author_id, a generated column that is null when the question is anonymous, and the function is_my_question tells the asker that a question is their own. Only moderators can see the author, and only in the report queue.'));
push(H3('Blocking contact details'));
push(P('To protect juniors, a trigger rejects posts that contain phone numbers, UPI payment IDs or email addresses. For example, the UPI check matches an identifier followed by a known UPI handle:'));
push(code([
  "if p_text ~* '(^|[^a-z0-9._-])[a-z0-9._-]{2,64}@(ok[a-z]+|ybl|ibl|axl|paytm|upi|...)'",
  'then',
  "  raise exception 'Please remove the UPI ID. For safety, payment details are",
  "                   not allowed in posts.';",
], 'Listing 5.3: Part of the contact-detail check (simplified)'));
push(H3('Search and duplicate detection'));
push(P('Each question has a weighted full-text index (title weighted above body) and a 384-dimensional embedding produced by the gte-small model in the ai Edge Function. Search combines both: keyword matches and the nearest questions by meaning (cosine distance in pgvector) are merged, then filtered by subject and status. The same embeddings power the live duplicate suggestions on the Ask page.'));
push(H3('Real-time notifications'));
push(P('Notifications are rows in the notifications table, inserted by triggers and functions (for example, when a question is routed or answered). The notifications table is part of the Supabase Realtime publication, and Row Level Security ensures each user receives only their own rows, so the notification bell updates instantly without polling.'));
push(H3('Edge Functions'));
push(P('The auth function implements activation and password reset: it validates the USN against the roster, enforces rate limits per IP address and per roll number, verifies the optional Cloudflare Turnstile CAPTCHA, sends the six-digit code by Gmail SMTP or Resend, stores only its SHA-256 hash with a pepper, and finally creates the account. The ai function computes embeddings, returns similar questions and prepares AI drafts, limited to ten drafts per user per day.'));

// ---------------------------------------------------------------- 6 Testing
push(chapter('Testing'));
push(H2('Testing Strategy'));
push(P('Batch Wise was tested at three levels: unit tests for the TypeScript helpers of the web application, database tests that exercise the security policies and business rules as real users, and functional testing of the complete application in the browser with demonstration data. All automated tests also run in continuous integration on every push.'));
push(H2('Unit Testing'));
push(P('Unit tests are written with Vitest for the library functions of the web application (Table 6.1). All 22 tests pass.'));
push(table('Unit tests (Vitest)', ['Test file', 'What is tested', 'Tests', 'Result'], [
  ['college.test.ts', 'Reading batch year, branch and roll number from a VTU USN; rejecting invalid USNs', '2', 'Pass'],
  ['csv.test.ts', 'Roster CSV parsing: quotes, CRLF, BOM, header mapping, short USN + email format, missing columns', '5', 'Pass'],
  ['format.test.ts', 'Year of study, ordinals, Indian time zone, relative times, semester labels, initials', '8', 'Pass'],
  ['subjects.test.ts', 'Subjects shown per branch, current semester, cached profile cookie', '7', 'Pass'],
  [B('Total'), '', B('22'), B('22 passed')],
], [2100, 4370, 900, 1300], { mono: [0], center: [2, 3] }));
push(H2('Database Testing'));
push(P('The database is tested with pgTAP, a unit-testing framework for PostgreSQL. The test suite creates two colleges and several users, then switches to each user’s role and identity to check what they can and cannot do. Everything runs inside a transaction that is rolled back. The suite contains 41 assertions, and all 41 pass (supabase test db: “Files=1, Tests=41, Result: PASS”). Table 6.2 groups them by area.'));
push(table('Database tests (pgTAP) by area', ['Area', 'Examples of assertions', 'Result'], [
  ['Asking and anonymity', 'Junior can ask anonymously; public_author_id hidden; author_id and roll_no columns not readable', 'Pass'],
  ['Safety', 'Phone numbers and UPI IDs blocked; cannot post into another college; cannot change own role', 'Pass'],
  ['Routing', 'Question routed to the senior who can help; never to the asker; senior notified; appears in For you', 'Pass'],
  ['Answers', 'Senior can answer; is_accepted cannot be set directly; only the asker accepts; no self-upvote', 'Pass'],
  ['Points', 'Accept awards 10; upvote counted; reversals bring the ledger to zero; batchmates earn 0', 'Pass'],
  ['College isolation', 'Another college cannot read questions, answers or profiles, or vote', 'Pass'],
  ['Moderation', 'Report accepted; duplicates rejected; only moderators open the queue; hidden content invisible', 'Pass'],
], [2200, 5470, 1000], { center: [2] }));
push(H2('Functional Test Cases'));
push(P('The complete application was run against a local Supabase stack with demonstration users (juniors, seniors, a faculty member and a moderator). Table 6.3 lists the functional test cases that were executed.'));
push(table('Functional test cases', ['ID', 'Test case', 'Input / action', 'Expected result', 'Result'], [
  ['TC01', 'Sign in', 'Valid email and password', 'Home feed opens', 'Pass'],
  ['TC02', 'Sign in', 'Wrong password', 'Generic error, no account details revealed', 'Pass'],
  ['TC03', 'Ask', 'Post an Operating Systems question', 'Question saved; confirmation shown', 'Pass'],
  ['TC04', 'Routing', 'Same question', 'Seniors who know OS are notified; asker and batchmates are not', 'Pass'],
  ['TC05', 'For you', 'Senior opens For you', 'The routed question is listed', 'Pass'],
  ['TC06', 'Answer', 'Senior posts an answer', 'Asker receives a real-time notification', 'Pass'],
  ['TC07', 'Accept', 'Asker accepts the answer', 'Question marked solved; senior gains 10 points', 'Pass'],
  ['TC08', 'Safety', 'Post containing a phone number', 'Rejected with an explanatory message', 'Pass'],
  ['TC09', 'Anonymity', 'Another student opens an anonymous question', 'Author not shown', 'Pass'],
  ['TC10', 'Search', 'Search “scheduling”', 'Matching questions listed', 'Pass'],
  ['TC11', 'Moderation', 'Moderator opens the queue', 'Reported content listed with actions', 'Pass'],
  ['TC12', 'Access', 'Student opens the admin page', 'Access denied', 'Pass'],
], [720, 1250, 2250, 3550, 900], { center: [0, 4], size: 21 }));
push(H2('Continuous Integration'));
push(P('A GitHub Actions workflow runs three jobs on every push: the web job (type checking, ESLint, unit tests and a production build), the Edge Functions job (Deno format, lint and type checks) and the database job (starts a local Supabase stack, applies all migrations and runs the pgTAP suite). A change is merged only when the checks are green.'));

// ---------------------------------------------------------------- 7 Results
push(chapter('Results and Snapshots'));
push(P('This chapter presents screenshots of the working application, captured from the running system with demonstration data. The application is designed mobile-first and also adapts to desktop screens.'));
push(H2('Onboarding and Home'));
push(screens([[DECK('phone-01-welcome-step1.png'), 'Welcome screen'], [DECK('phone-02-login.png'), 'Sign in'], [DECK('phone-04-home.png'), 'Home feed']], 1.85));
push(H2('Asking and Answering'));
push(screens([[DECK('phone-05b-ask-filled.png'), 'Ask a question'], [DECK('phone-05c-question-posted.png'), 'Question posted'], [DECK('phone-06b-answer-scrolled.png'), 'Accepted, faculty-verified answer']], 1.85));
push(screens([[DECK('phone-17b-senior-notifications-os.png'), 'Senior notified of a routed question'], [DECK('phone-16b-senior-for-you-os.png'), 'For you feed of a senior'], [DECK('phone-18b-composer-crop.png'), 'Answer composer with AI draft']], 1.85));
push(H2('Career and Community'));
push(screens([[DECK('phone-07-question-web.png'), 'Career question answered'], [DECK('phone-09-opportunities.png'), 'Opportunities board'], [DECK('phone-11-network.png'), 'Network and connections']], 1.85));
push(screens([[DECK('phone-10-leaderboard.png'), 'Leaderboard'], [DECK('phone-13-profile-senior.png'), 'Senior profile with points'], [DECK('phone-15-search.png'), 'Search']], 1.85));
push(H2('Safety and Administration'));
push(screens([[DECK('phone-12-notifications.png'), 'Notifications'], [DECK('phone-20-moderation.png'), 'Moderation queue'], [DECK('phone-14-settings.png'), 'Settings']], 1.85));
push(figure(DECK('browser-24-admin-desktop.png'), 5.8, 'Admin console on a desktop browser'));
push(H2('Desktop Views'));
push(figure(DECK('browser-22-desktop-question.png'), 5.8, 'Question page on a desktop browser'));
push(figure(DECK('browser-23-desktop-leaderboard.png'), 5.8, 'Leaderboard on a desktop browser'));
push(H2('Summary of Results'));
push(P('All the planned modules were implemented and work end to end: roster-verified activation and sign-in, asking with live duplicate suggestions, automatic routing to seniors with re-routing after 48 hours, answers with acceptance, upvotes, outdated flags, faculty verification and AI drafts, hybrid search, points and leaderboards, opportunities, connections, real-time notifications, moderation and the admin console. All 22 unit tests and 41 database assertions pass.'));

// ---------------------------------------------------------------- 8 Conclusion
push(chapter('Conclusion and Future Enhancements'));
push(H2('Conclusion'));
push(P('Batch Wise brings the guidance that seniors can offer within reach of every junior. Instead of depending on personal contacts and chat groups, a junior asks once and the question reaches the seniors best placed to answer it. Answers are kept, verified and searchable, so each batch builds on the previous one, and seniors are recognised for the help they give.'));
push(P('The project also demonstrates a robust way of building such a system: by placing the rules in the database, with Row Level Security, column grants, triggers and security-definer functions, the guarantees of anonymity, fair points and college isolation hold for every client. The work gave us practical experience in full-stack web development, relational database design, security engineering and automated testing.'));
push(P(['In short, Batch Wise turns doubts into clarity, confusion into confidence, and questions into opportunities. ', I('Ask once. Help every batch.')]));
push(H2('Future Enhancements'));
push(...bullets([
  [B('Web push notifications '), r('and a weekly email digest of unanswered questions.')],
  [B('Google Workspace sign-in '), r('and multi-factor authentication for moderators and administrators.')],
  [B('AI-assisted moderation '), r('of posts, in addition to the present rule-based checks.')],
  [B('Subject wiki summaries '), r('generated from the best answers of each subject.')],
  [B('Top Mentor certificates '), r('as downloadable PDFs.')],
  [B('Self-service data export and account deletion.')],
  [B('A native Android application.')],
  [B('Rollout to other colleges, '), r('which the multi-tenant database already supports.')],
]));

// ---------------------------------------------------------------- References
TOC.push({ level: 0, key: 'REFERENCES', label: '', text: 'REFERENCES' });
push(C(B('REFERENCES', { size: 32, color: NAVY, font: HEAD }), { pageBreakBefore: true, after: 360 }));
push(...[
  'Vercel, “Next.js Documentation,” https://nextjs.org/docs',
  'Meta Open Source, “React Documentation,” https://react.dev',
  'Supabase, “Supabase Documentation,” https://supabase.com/docs',
  'The PostgreSQL Global Development Group, “PostgreSQL 17 Documentation: Row Security Policies,” https://www.postgresql.org/docs/17/ddl-rowsecurity.html',
  'pgvector, “Open-source vector similarity search for Postgres,” https://github.com/pgvector/pgvector',
  'pgTAP, “Unit Testing for PostgreSQL,” https://pgtap.org',
  'Vitest, “Vitest Documentation,” https://vitest.dev',
  'Tailwind Labs, “Tailwind CSS Documentation,” https://tailwindcss.com/docs',
  'Deno Land, “Deno Documentation,” https://docs.deno.com',
  'Google, “Gemini API Documentation,” https://ai.google.dev/gemini-api/docs',
  'OWASP Foundation, “OWASP Top 10: 2021,” https://owasp.org/Top10/',
  'Mozilla, “Content Security Policy (CSP),” MDN Web Docs, https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP',
  'University Grants Commission, “UGC Regulations on Curbing the Menace of Ragging in Higher Educational Institutions, 2009.”',
  'Visvesvaraya Technological University, “Scheme and Syllabus, 2022 Scheme,” https://vtu.ac.in',
].map(numbered('refs')));

// ================================================================ CONTENTS PAGES
const contents = [
  C(B('TABLE OF CONTENTS', { size: 32, color: NAVY, font: HEAD }), { pageBreakBefore: true, after: 240 }),
  new Paragraph({ spacing: { after: 80 }, tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }], children: [B('Title', { color: NAVY }), B('\tPage No.', { color: NAVY })] }),
  tocLine('Certificate', '', {}),
  tocLine('Declaration', '', {}),
  tocLine('Acknowledgement', pg('ACKNOWLEDGEMENT') ?? 'i'),
  tocLine('Abstract', pg('ABSTRACT') ?? 'ii'),
  tocLine('List of Figures', pg('LIST OF FIGURES') ?? 'v'),
  tocLine('List of Tables', pg('LIST OF TABLES') ?? 'vi'),
  ...TOC.map((t) => (t.level === 0
    ? tocLine(t.label ? `${t.label}.  ${t.text}` : t.text, pg(t.key), { bold: true, before: 120 })
    : tocLine(`${t.label}  ${t.text}`, pg(t.key), { indent: 500 }))),
];
const lof = [
  C(B('LIST OF FIGURES', { size: 32, color: NAVY, font: HEAD }), { pageBreakBefore: true, after: 240 }),
  ...LOF.map((f) => tocLine(`Figure ${f.label}   ${f.text}`, pg(f.key + f.text))),
];
const lot = [
  C(B('LIST OF TABLES', { size: 32, color: NAVY, font: HEAD }), { pageBreakBefore: true, after: 240 }),
  ...LOT.map((t) => tocLine(`Table ${t.label}   ${t.text}`, pg(t.key + t.text))),
];
// Certificate and Declaration carry no page number; empty their page cells.
contents.splice(2, 2, tocLine('Certificate', ' '), tocLine('Declaration', ' '));

// The keys toc.sh looks up, written beside the document.
fs.writeFileSync(path.join(__dirname, 'headings.json'), JSON.stringify({
  roman: ['ACKNOWLEDGEMENT', 'ABSTRACT', 'LIST OF FIGURES', 'LIST OF TABLES'],
  arabic: [...TOC.map((t) => t.key), ...LOF.map((f) => ({ key: f.key + f.text, find: f.key })), ...LOT.map((t) => ({ key: t.key + t.text, find: t.key }))],
}, null, 1));

// ================================================================ DOCUMENT
const headerRule = { bottom: { style: BorderStyle.SINGLE, size: 8, color: GOLD, space: 4 } };
const footerRule = { top: { style: BorderStyle.SINGLE, size: 8, color: GOLD, space: 4 } };
const mainHeader = new Header({ children: [new Paragraph({ border: headerRule, spacing: { after: 0 }, tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }], children: [r('Batch Wise', { size: 20, bold: true, color: NAVY, font: HEAD }), r('\tMini Project Report ' + AY, { size: 20, italics: true, color: GREY })] })] });
const mainFooter = new Footer({ children: [new Paragraph({ border: footerRule, spacing: { before: 0 }, tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }], children: [r('Dept. of CSE, Jain College of Engineering, Belagavi', { size: 20, color: GREY }), new TextRun({ children: ['\tPage ', PageNumber.CURRENT], font: HEAD, size: 20, bold: true, color: NAVY })] })] });
const romanFooter = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 22 })] })] });
const PAGE = { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1800, right: 1436, header: 708, footer: 708 } };
const empty = { default: new Header({ children: [new Paragraph('')] }) };
const emptyF = { default: new Footer({ children: [new Paragraph('')] }) };

const doc = new Document({
  creator: TEAM.map((t) => t[0]).join(', '),
  title: `${TITLE} – Mini Project Final Phase Report`,
  description: SUBTITLE,
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 32, bold: true, color: '000000' }, paragraph: { spacing: { before: 0, after: 60 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: '000000' }, paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: '000000' }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }, { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 300 } } } }] },
      ...['objectives', 'fr', 'routing', 'refs'].map((ref) => ({ reference: ref, levels: [{ level: 0, format: ref === 'refs' ? LevelFormat.DECIMAL : LevelFormat.DECIMAL, text: ref === 'refs' ? '[%1]' : ref === 'fr' ? 'FR%1.' : '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: ref === 'fr' ? 720 : 540, hanging: ref === 'fr' ? 720 : 400 } } } }] })),
    ],
  },
  sections: [
    { properties: { page: { ...PAGE, margin: { ...PAGE.margin, top: 1000, bottom: 900 }, borders: { pageBorderTop: { style: BorderStyle.THICK_THIN_MEDIUM_GAP, size: 24, color: NAVY, space: 24 }, pageBorderBottom: { style: BorderStyle.THIN_THICK_MEDIUM_GAP, size: 24, color: NAVY, space: 24 }, pageBorderLeft: { style: BorderStyle.THICK_THIN_MEDIUM_GAP, size: 24, color: NAVY, space: 24 }, pageBorderRight: { style: BorderStyle.THIN_THICK_MEDIUM_GAP, size: 24, color: NAVY, space: 24 }, pageBorders: { display: 'firstPage', offsetFrom: 'page' } } }, titlePage: true }, headers: empty, footers: emptyF, children: [...coverPage] },
    { properties: { page: PAGE }, headers: empty, footers: emptyF, children: [...certificate, ...declaration] },
    { properties: { page: { ...PAGE, pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } } }, headers: empty, footers: { default: romanFooter }, children: [...acknowledgement, ...abstract, ...contents, ...lof, ...lot] },
    { properties: { page: { ...PAGE, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } }, headers: { default: mainHeader }, footers: { default: mainFooter }, children: body },
  ],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log('wrote', OUT, `${TOC.length} headings, ${LOF.length} figures, ${LOT.length} tables`); });
