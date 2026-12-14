const { chromium } = require('playwright');const OUT='/home/user/Batch-Wise/presentation/screens/';const B='http://localhost:3000';
const mobile={viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true};
async function session(b,email){const ctx=await b.newContext(mobile);const p=await ctx.newPage();await p.goto(B+'/login');await p.fill('input[type=email]',email);await p.fill('input[type=password]','DemoPass#2026');await p.click('button[type=submit]');await p.waitForURL(u=>!u.pathname.startsWith('/login'));await p.waitForTimeout(5000);return p;}
async function go(p,path,name,full){await p.goto(B+path);await p.evaluate(()=>document.documentElement.removeAttribute('data-intro'));await p.waitForTimeout(1800);await p.screenshot({path:OUT+name+'.png'});if(full)await p.screenshot({path:OUT+name+'-full.png',fullPage:true});console.log(name);}
(async()=>{const b=await chromium.launch();
let p=await session(b,'rohan@demo.jce');await go(p,'/for-you','16-senior-for-you',true);await go(p,'/notifications','17-senior-notifications',true);await go(p,'/q/9','18-senior-answer-composer',true);await p.context().close();
p=await session(b,'priya@demo.jce');await go(p,'/for-you','16b-senior-for-you-os',true);await go(p,'/notifications','17b-senior-notifications-os',true);await go(p,'/leaderboard','10-leaderboard',true);await p.context().close();
const ctx=await b.newContext(mobile);p=await ctx.newPage();await p.goto(B+'/welcome');await p.waitForTimeout(6000);
for(let i=0;i<14;i++){await p.waitForTimeout(700);const t=await p.textContent('body');if(t.includes('Step 3 of 3')){await p.waitForTimeout(900);await p.screenshot({path:OUT+'01-welcome-step3.png'});console.log('step3');break;}}
await b.close();})();
