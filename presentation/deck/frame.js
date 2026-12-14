// Wraps the real app screenshots in a realistic phone frame (transparent PNG with a soft shadow) and the desktop
// screenshots in a browser window, for the slides and the report. Backgrounds come from theme.js and the logo from logo.js.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const S = path.join(__dirname, '..', 'screens');
const OUT = path.join(__dirname, 'assets');
const b64 = (f) => fs.readFileSync(f).toString('base64');

const PHONES = ['01-welcome-step1', '02-login', '04-home', '05b-ask-filled', '05c-question-posted', '06-question-os', '06b-answer-scrolled', '07-question-web', '09-opportunities', '10-leaderboard', '11-network', '12-notifications', '13-profile-senior', '15-search', '16-senior-for-you', '16b-senior-for-you-os', '17b-senior-notifications-os', '18b-composer-crop', '19-profile-junior', '20-moderation', '24-admin', '14-settings'];
const BROWSERS = ['21-desktop-home', '22-desktop-question', '23-desktop-leaderboard', '24-admin-desktop'];

// Status-bar glyphs (signal, wifi, battery) drawn in SVG, white on the app's navy header.
const STATUS = `<svg width="78" height="14" viewBox="0 0 78 14" fill="#fff">
  <rect x="0" y="9" width="3.2" height="4" rx="1"/><rect x="5" y="6.5" width="3.2" height="6.5" rx="1"/><rect x="10" y="4" width="3.2" height="9" rx="1"/><rect x="15" y="1.5" width="3.2" height="11.5" rx="1"/>
  <path d="M31 3.2c2.9 0 5.5 1.1 7.5 3l-1.5 1.6A8.6 8.6 0 0 0 31 5.4a8.6 8.6 0 0 0-6 2.4L23.5 6.2a10.8 10.8 0 0 1 7.5-3zm0 4.2c1.7 0 3.3.7 4.5 1.8L34 10.8a4.3 4.3 0 0 0-6 0l-1.5-1.6A6.5 6.5 0 0 1 31 7.4zm0 4.1 1.6 1.7L31 14.8l-1.6-1.6L31 11.5z"/>
  <rect x="47" y="1.5" width="25" height="11.5" rx="3.6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/><rect x="49" y="3.5" width="19" height="7.5" rx="2"/><rect x="73.4" y="5" width="1.8" height="4.5" rx=".9" fill-opacity=".45"/>
</svg>`;

function phoneHtml(img) {
  return `<html><body style="margin:0;background:transparent">
  <div id="wrap" style="position:absolute;left:0;top:0;padding:34px 46px 64px 46px">
   <div style="position:relative;width:420px;height:934px">
    <!-- side buttons -->
    <i style="position:absolute;left:-4px;top:150px;width:5px;height:30px;border-radius:3px 0 0 3px;background:linear-gradient(90deg,#4a4f5e,#7d8394)"></i>
    <i style="position:absolute;left:-4px;top:210px;width:5px;height:58px;border-radius:3px 0 0 3px;background:linear-gradient(90deg,#4a4f5e,#7d8394)"></i>
    <i style="position:absolute;left:-4px;top:280px;width:5px;height:58px;border-radius:3px 0 0 3px;background:linear-gradient(90deg,#4a4f5e,#7d8394)"></i>
    <i style="position:absolute;right:-4px;top:236px;width:5px;height:92px;border-radius:0 3px 3px 0;background:linear-gradient(270deg,#4a4f5e,#7d8394)"></i>
    <!-- titanium body -->
    <div style="position:absolute;inset:0;border-radius:68px;background:linear-gradient(140deg,#9aa0ae 0%,#5d6271 18%,#30333d 50%,#5d6271 82%,#9aa0ae 100%);box-shadow:0 34px 60px -18px rgba(4,8,30,.55),0 10px 24px rgba(4,8,30,.25)"></div>
    <div style="position:absolute;inset:3px;border-radius:65px;background:#07080c"></div>
    <!-- screen -->
    <div style="position:absolute;left:15px;top:15px;width:390px;height:904px;border-radius:54px;overflow:hidden;background:#161c4f">
      <div style="position:absolute;left:0;right:0;top:0;height:44px;background:#161c4f;display:flex;align-items:center;justify-content:space-between;padding:4px 30px 0 44px;box-sizing:border-box;font:600 16px Inter,Arial;color:#fff;letter-spacing:-.2px"><span>9:41</span>${STATUS}</div>
      <div style="position:absolute;left:50%;top:11px;width:118px;height:34px;margin-left:-59px;border-radius:20px;background:#000"></div>
      <img src="data:image/jpeg;base64,${img}" style="position:absolute;left:0;top:42px;width:390px;height:844px;object-fit:cover;object-position:top">
      <div style="position:absolute;left:50%;bottom:7px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:rgba(255,255,255,.85)"></div>
      <div style="position:absolute;inset:0;border-radius:54px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.05);background:linear-gradient(115deg,rgba(255,255,255,.07) 0%,rgba(255,255,255,0) 28%)"></div>
    </div>
   </div>
  </div></body></html>`;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 520, height: 1020 }, deviceScaleFactor: 2 });
  for (const s of PHONES) {
    await p.setContent(phoneHtml(b64(`${S}/${s}.jpg`)));
    await p.waitForTimeout(120);
    await p.locator('#wrap').screenshot({ path: `${OUT}/phone-${s}.png`, omitBackground: true });
  }
  await p.setViewportSize({ width: 1540, height: 1040 });
  for (const s of BROWSERS) {
    await p.setContent(`<html><body style="margin:0;background:transparent"><div id="wrap" style="position:absolute;padding:20px 40px 56px">
      <div style="width:1440px;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgba(20,26,60,.25),0 30px 60px -20px rgba(4,8,30,.55)">
      <div style="height:42px;background:#e9ebf3;display:flex;align-items:center;gap:8px;padding:0 16px"><i style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></i><i style="width:12px;height:12px;border-radius:50%;background:#febc2e"></i><i style="width:12px;height:12px;border-radius:50%;background:#28c840"></i><span style="margin-left:24px;flex:1;max-width:520px;height:26px;border-radius:8px;background:#fff;font:13px Inter,Arial;color:#5d6488;display:flex;align-items:center;padding-left:12px">batchwise.vercel.app</span></div>
      <img src="data:image/jpeg;base64,${b64(`${S}/${s}.jpg`)}" style="display:block;width:1440px;height:900px;object-fit:cover;object-position:top"></div></div></body></html>`);
    await p.waitForTimeout(120);
    await p.locator('#wrap').screenshot({ path: `${OUT}/browser-${s}.png`, omitBackground: true });
  }

  // The logo and app icon are rendered from the app's own source by logo.js.

  // Slide backgrounds and the cover lockup are rendered by theme.js.
  await b.close();
})();
