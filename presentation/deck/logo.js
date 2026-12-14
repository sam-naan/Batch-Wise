// Renders the exact Batch Wise logo from the app's own source: the mark geometry (apps/web/components/brand-paths.ts),
// the display font (apps/web/app/fonts/Bricolage-Variable.woff2), the colour tokens of globals.css and the
// <Logo> layout (mark + "Batch" + "Wise" in the accent colour, extra-bold, tracking -0.02em). The app icon is the PWA icon.
// Run: NODE_PATH=$(npm root -g) node deck/logo.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const WEB = path.join(__dirname, '..', '..', 'apps', 'web');
const OUT = path.join(__dirname, 'assets');
const paths = fs.readFileSync(path.join(WEB, 'components', 'brand-paths.ts'), 'utf8');
const COLS = [...paths.matchAll(/left: '([^']+)', right: '([^']+)', top: '([^']+)'/g)].map((m) => [m[1], m[2], m[3]]);
if (COLS.length !== 3) throw new Error('brand-paths.ts changed shape');
const font = fs.readFileSync(path.join(WEB, 'app', 'fonts', 'Bricolage-Variable.woff2')).toString('base64');
// Light theme (:root) and the brighter on-chrome variant used on dark surfaces.
const THEMES = {
  'logo-on-white': { top: '#7b8ce8', left: '#2b3a8c', right: '#1c2560', cap: '#f0b13e', ink: '#1c2346', accent: '#d9901a' },
  'logo-on-dark': { top: '#b9c5ff', left: '#6f82e8', right: '#3f4fb0', cap: '#f0b13e', ink: '#ffffff', accent: '#f0b13e' },
};
const mark = (t, size) => `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="flex-shrink:0;overflow:visible">${COLS.map((c, i) =>
  `<path d="${c[0]}" fill="${t.left}"/><path d="${c[1]}" fill="${t.right}"/>${i < 2 ? `<path d="${c[2]}" fill="${t.top}"/>` : ''}`).join('')}<path d="${COLS[2][2]}" fill="${t.cap}"/></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 400 } });
  for (const [file, t] of Object.entries(THEMES)) {
    // <Logo size={28}> renders the word at text-lg (18px) with gap-2 (8px); scaled here to a 168px mark.
    const S = 168, k = S / 28;
    await p.setContent(`<style>@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:200 800}</style>
      <body style="margin:0;background:transparent"><div id="wrap" style="display:inline-flex;align-items:center;gap:${8 * k}px;padding:12px 24px;font-family:Bricolage;font-weight:800;letter-spacing:-0.02em;font-size:${18 * k}px;line-height:1;color:${t.ink}">
      ${mark(t, S)}<span>Batch<span style="color:${t.accent}">Wise</span></span></div></body>`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.locator('#wrap').screenshot({ path: path.join(OUT, file + '.png'), omitBackground: true });
    console.log(file);
    // The same word alone, for lockups that place the app icon beside it.
    await p.evaluate(() => document.querySelector('#wrap svg').remove());
    await p.locator('#wrap').screenshot({ path: path.join(OUT, file.replace('logo', 'wordmark') + '.png'), omitBackground: true });
  }
  await b.close();
  fs.copyFileSync(path.join(WEB, 'public', 'icons', 'icon-512.png'), path.join(OUT, 'app-icon.png'));
  console.log('app-icon (PWA icon)');
})();
