// Wraps real app screenshots in a phone frame (transparent PNG) for the slides.
const { chromium } = require('playwright');
const path = require('path');
const S = path.join(__dirname, '..', 'screens');
const OUT = path.join(__dirname, 'assets');
const shots = ['01-welcome-step1', '02-login', '03-intro', '04-home', '05b-ask-filled', '05c-question-posted', '06-question-os', '06b-answer-scrolled', '07-question-web', '09-opportunities', '10-leaderboard', '11-network', '12-notifications', '13-profile-senior', '15-search', '16-senior-for-you', '16b-senior-for-you-os', '17b-senior-notifications-os', '18b-composer-crop', '19-profile-junior', '20-moderation', '24-admin', '14-settings'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 500, height: 960 }, deviceScaleFactor: 2 });
  for (const s of shots) {
    await p.setContent(`<html><body style="margin:0;background:transparent">
      <div id="ph" style="position:absolute;left:24px;top:20px;width:414px;height:896px;border-radius:64px;background:#0b0d1c;padding:12px;box-sizing:border-box;box-shadow:0 0 0 2px #2a2f52,0 0 0 8px #11142b,0 0 0 10px #3a4070">
        <div style="position:relative;width:390px;height:872px;border-radius:52px;overflow:hidden;background:#161c4f">
          <div style="position:absolute;left:0;right:0;top:0;height:30px;background:#161c4f;color:#fff;font:600 14px -apple-system,Arial;display:flex;justify-content:space-between;align-items:flex-end;padding:0 34px 2px 40px;box-sizing:border-box"><span>9:41</span><span>●●● ▮</span></div>
          <div style="position:absolute;left:50%;top:10px;width:112px;height:32px;margin-left:-56px;border-radius:18px;background:#000"></div>
          <img src="data:image/jpeg;base64,${require("fs").readFileSync(`${S}/${s}.jpg`).toString("base64")}" style="position:absolute;left:0;top:28px;width:390px;height:844px;object-fit:cover;object-position:top">
        </div></div></body></html>`);
    await p.waitForTimeout(150);
    await p.locator('#ph').screenshot({ path: `${OUT}/phone-${s}.png`, omitBackground: true });
  }
  // desktop screenshots in a browser frame
  for (const s of ['21-desktop-home', '22-desktop-question', '23-desktop-leaderboard', '24-admin-desktop']) {
    await p.setViewportSize({ width: 1480, height: 960 });
    await p.setContent(`<html><body style="margin:0;background:transparent"><div id="br" style="position:absolute;left:20px;top:20px;width:1440px;border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px #c9cde0">
      <div style="height:40px;background:#e9ebf3;display:flex;align-items:center;gap:8px;padding:0 16px"><i style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></i><i style="width:12px;height:12px;border-radius:50%;background:#febc2e"></i><i style="width:12px;height:12px;border-radius:50%;background:#28c840"></i><span style="margin-left:24px;flex:1;max-width:520px;height:24px;border-radius:8px;background:#fff;font:13px Arial;color:#5d6488;display:flex;align-items:center;padding-left:12px">batchwise.vercel.app</span></div>
      <img src="data:image/jpeg;base64,${require("fs").readFileSync(`${S}/${s}.jpg`).toString("base64")}" style="display:block;width:1440px;height:900px;object-fit:cover;object-position:top"></div></body></html>`);
    await p.waitForTimeout(150);
    await p.locator('#br').screenshot({ path: `${OUT}/browser-${s}.png`, omitBackground: true });
  }
  await b.close();
})();
