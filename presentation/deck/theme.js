// Renders the light "royal blue and gold" theme of the team's title slide: slide backgrounds (cover, content, section)
// with corner swooshes and faint circuit lines, and the cover lockup (app icon | wordmark) used by the deck and report.
// Run after logo.js: NODE_PATH=$(npm root -g) node deck/theme.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const OUT = path.join(__dirname, 'assets');
const b64 = (f) => fs.readFileSync(path.join(OUT, f)).toString('base64');

// Swoosh bands: navy and royal-blue sweeps edged with gold, mirrored into corners.
const defs = `<defs>
  <linearGradient id="nav" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06185a"/><stop offset=".6" stop-color="#0b2a7a"/><stop offset="1" stop-color="#1546c8"/></linearGradient>
  <linearGradient id="blu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1546c8"/><stop offset="1" stop-color="#2f6be8"/></linearGradient>
  <linearGradient id="gld" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7d774"/><stop offset=".5" stop-color="#e0a100"/><stop offset="1" stop-color="#b97f00"/></linearGradient>
  <radialGradient id="sky" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f1f6fe"/><stop offset="1" stop-color="#dce8fb"/></radialGradient>
</defs>`;
const corner = (s) => `
  <path d="M0 0 H${520 * s} C${330 * s} ${120 * s} ${130 * s} ${250 * s} 0 ${400 * s} Z" fill="url(#nav)"/>
  <path d="M${520 * s} 0 C${330 * s} ${120 * s} ${130 * s} ${250 * s} 0 ${400 * s}" stroke="url(#gld)" stroke-width="${14 * s}" fill="none"/>
  <path d="M${640 * s} 0 C${420 * s} ${140 * s} ${170 * s} ${300 * s} 0 ${490 * s}" stroke="url(#gld)" stroke-width="${4 * s}" fill="none" opacity=".85"/>
  <path d="M${760 * s} 0 C${500 * s} ${170 * s} ${200 * s} ${360 * s} 0 ${580 * s}" stroke="#1546c8" stroke-width="${3 * s}" fill="none" opacity=".35"/>`;
const at = (x, y, sx, sy, inner) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${inner}</g>`;
// Faint circuit traces.
const circuit = (x, y, k = 1, op = 0.22) => `<g transform="translate(${x} ${y}) scale(${k})" stroke="#7fa6ea" stroke-width="3" fill="none" opacity="${op}">
  <path d="M0 40 H120 L160 80 H260"/><circle cx="268" cy="80" r="8"/><path d="M0 110 H80 L120 150 H200"/><circle cx="208" cy="150" r="8"/>
  <path d="M40 0 V20 L80 60 H180"/><circle cx="188" cy="60" r="8"/><path d="M0 180 H140 L170 210 H240"/><circle cx="248" cy="210" r="8"/></g>`;
const gear = (x, y, r, op) => {
  const teeth = Array.from({ length: 10 }, (_, i) => `<rect x="${-r * 0.13}" y="${-r * 1.18}" width="${r * 0.26}" height="${r * 0.3}" rx="4" transform="rotate(${i * 36})"/>`).join('');
  return `<g transform="translate(${x} ${y})" fill="none" stroke="#8fb0ea" stroke-width="5" opacity="${op}"><circle r="${r * 0.92}"/><circle r="${r * 0.4}"/><g fill="#8fb0ea" stroke="none">${teeth}</g></g>`;
};
const svg = (inner) => `<svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">${defs}${inner}</svg>`;
const BG = {
  'bg-cover': svg(`<rect width="1920" height="1080" fill="url(#sky)"/>
    ${circuit(10, 250, 1, 0.3)}${circuit(1640, 380, 1, 0.3)}${gear(1790, 250, 90, 0.35)}
    ${at(0, 0, 1, 1, corner(0.5))}${at(1920, 0, -1, 1, corner(0.42))}${at(0, 1080, 1, -1, corner(0.36))}${at(1920, 1080, -1, -1, corner(0.62))}`),
  'bg-main': svg(`<rect width="1920" height="1080" fill="url(#sky)"/>
    ${circuit(1680, 300, 0.9, 0.16)}${gear(1830, 170, 70, 0.18)}
    ${at(1920, 0, -1, 1, corner(0.26))}${at(1920, 1080, -1, -1, corner(0.24))}
    <rect x="0" y="1010" width="1920" height="2" fill="#e0a100" opacity=".55"/>`),
  'bg-section': svg(`<rect width="1920" height="1080" fill="url(#nav)"/>
    <rect width="1920" height="1080" fill="url(#blu)" opacity=".25"/>${circuit(1400, 120, 1.6, 0.18)}${gear(1680, 820, 160, 0.16)}
    ${at(0, 0, 1, 1, `<path d="M0 0 H540 C360 40 150 140 0 380 Z" fill="#ffffff" opacity=".07"/><path d="M540 0 C360 42 140 156 0 420" stroke="url(#gld)" stroke-width="12" fill="none"/>`)}
    ${at(1920, 0, -1, 1, `<path d="M640 0 C430 70 160 210 0 520" stroke="url(#gld)" stroke-width="8" fill="none"/>`)}`),
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [name, s] of Object.entries(BG)) {
    await p.setContent(`<body style="margin:0">${s}</body>`);
    await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 92 });
    console.log(name);
  }
  // Cover lockup: the app's own icon, a thin rule, and the app's own wordmark (logo-on-white.png from logo.js).
  const q = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 400 } });
  await q.setContent(`<body style="margin:0;background:transparent"><div id="w" style="display:inline-flex;align-items:center;gap:30px;padding:10px 16px">
    <img src="data:image/png;base64,${b64('app-icon.png')}" style="width:190px;height:190px;filter:drop-shadow(0 8px 14px rgba(11,42,122,.35))">
    <div style="width:4px;height:150px;background:#0b2a7a;border-radius:2px"></div>
    <img src="data:image/png;base64,${b64('wordmark-on-white.png')}" style="height:150px;margin-left:-14px"></div></body>`);
  await q.waitForTimeout(200);
  await q.locator('#w').screenshot({ path: path.join(OUT, 'logo-lockup.png'), omitBackground: true });
  console.log('logo-lockup');
  await b.close();
})();
