const { chromium } = require('playwright');const OUT='/home/user/Batch-Wise/presentation/screens/';const B='http://localhost:3000';
(async()=>{const b=await chromium.launch();
for (const [vp,suf,dsf] of [[{width:390,height:844},'',3],[{width:1440,height:900},'-desktop',2]]){
const ctx=await b.newContext({viewport:vp,deviceScaleFactor:dsf,isMobile:!suf});const p=await ctx.newPage();
await p.goto(B+'/login');await p.fill('input[type=email]','meera@demo.jce');await p.fill('input[type=password]','DemoPass#2026');
await p.click('button[type=submit]');await p.waitForURL(u=>!u.pathname.startsWith('/login'));await p.waitForTimeout(5000);
await p.goto(B+'/admin');await p.evaluate(()=>document.documentElement.removeAttribute('data-intro'));await p.waitForTimeout(2500);
await p.screenshot({path:OUT+'24-admin'+suf+'.png'});if(!suf)await p.screenshot({path:OUT+'24-admin-full.png',fullPage:true});await ctx.close();}
await b.close();})();
