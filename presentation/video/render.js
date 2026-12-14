// Renders a composition (index.html, or --page story.html) frame by frame (deterministic, time-driven) and pipes the frames to ffmpeg.
// Usage: node render.js [--fps 30] [--from 0] [--to 122] [--out out.mp4] [--stills 10,25,40]  [--footage s1,s2]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const fps = +arg('fps', 30), from = +arg('from', 0), stills = arg('stills', ''), footage = arg('footage', '');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const url = 'file://' + path.join(__dirname, arg('page', 'index.html')) + '?render=1' + (footage ? '&footage=' + footage : '');
  await p.goto(url);
  await p.evaluate(() => window.ready);
  const total = await p.evaluate(() => window.TOTAL);
  const to = +arg('to', total);
  const draw = (t) => p.evaluate(async (t) => { window.renderAt(t); if (window.settle) { await window.settle(); return; } const i = document.getElementById('pimg'); if (i.src && !i.complete) await i.decode().catch(() => {}); }, t);
  if (stills) {
    fs.mkdirSync(path.join(__dirname, 'preview'), { recursive: true });
    for (const s of stills.split(',')) { await draw(+s); await p.screenshot({ path: path.join(__dirname, 'preview', `${arg('prefix', 't')}${(+s).toFixed(1).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 80 }); }
    await b.close(); return;
  }
  const out = arg('out', path.join(__dirname, 'out', 'frames.mp4'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const transparent = !!footage;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    ...(transparent ? ['-c:v', 'qtrle', '-pix_fmt', 'argb'] : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p']), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round((to - from) * fps);
  const t0 = Date.now();
  for (let f = 0; f < n; f++) {
    const t = from + f / fps;
    await draw(t);
    const buf = await p.screenshot(transparent ? { type: 'png', omitBackground: true } : { type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.log(`frame ${f}/${n}  t=${t.toFixed(1)}s  ${((Date.now() - t0) / 1000).toFixed(0)}s elapsed`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();
  console.log('wrote', out);
})();
