const { chromium } = require('playwright');
const OUT='/home/user/Batch-Wise/presentation/screens/';
const B='http://localhost:3000';
const mobile={viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true};
async function session(b,email,opts){const ctx=await b.newContext(opts);const p=await ctx.newPage();
 await p.goto(B+'/login');await p.fill('input[type=email]',email);await p.fill('input[type=password]','DemoPass#2026');
 await p.click('button[type=submit]');await p.waitForURL(u=>!u.pathname.startsWith('/login'),{timeout:20000});await p.waitForTimeout(5000);return p;}
async function go(p,path,name,full){await p.goto(B+path);await p.evaluate(()=>document.documentElement.removeAttribute('data-intro'));await p.waitForTimeout(1800);await p.screenshot({path:OUT+name+'.png'});if(full)await p.screenshot({path:OUT+name+'-full.png',fullPage:true});console.log(name);}
(async()=>{const b=await chromium.launch();
 // welcome carousel steps
 {const ctx=await b.newContext(mobile);const p=await ctx.newPage();await p.goto(B+'/welcome');
  for(const t of [5500,4000,4000]){await p.waitForTimeout(t);} 
  for(let i=1;i<=3;i++){await p.waitForTimeout(3300);await p.screenshot({path:OUT+`01-welcome-step${i}.png`});}
  await ctx.close();}
 // Aarav: filled ask form
 let p=await session(b,'aarav@demo.jce',mobile);
 await go(p,'/ask','05-ask');
 await p.fill('#title','Can someone explain the OS scheduling algorithms? I am preparing for my exams.');
 await p.locator('textarea').first().fill('Our Operating Systems exam is in two weeks. I get confused between FCFS, SJF, Priority and Round Robin, and the numericals on them.');
 const opt=await p.$$eval('#subject option',os=>os.map(o=>[o.value,o.textContent]));const os=opt.find(o=>o[1].includes('Operating Systems'));
 await p.selectOption('#subject',os[0]);await p.waitForTimeout(1500);
 await p.screenshot({path:OUT+'05b-ask-filled.png'});await p.screenshot({path:OUT+'05b-ask-filled-full.png',fullPage:true});
 await go(p,'/notifications','12-notifications',true);
 await go(p,'/q/7','06-question-os',true);
 await p.context().close();
 // Rohan senior view
 p=await session(b,'rohan@demo.jce',mobile);
 await go(p,'/for-you','16-senior-for-you',true);
 await go(p,'/notifications','17-senior-notifications',true);
 await go(p,'/q/9','18-senior-answer-composer',true);
 await go(p,'/profile/'+require('./users.json').find(u=>u.email.startsWith('aarav')).id,'19-profile-junior',true);
 await p.context().close();
 // Vikram moderator
 p=await session(b,'vikram@demo.jce',mobile); await go(p,'/moderation','20-moderation',true); await p.context().close();
 // Desktop
 p=await session(b,'aarav@demo.jce',{viewport:{width:1440,height:900},deviceScaleFactor:2});
 await go(p,'/','21-desktop-home'); await go(p,'/q/7','22-desktop-question'); await go(p,'/leaderboard','23-desktop-leaderboard');
 await p.context().close();
 await b.close();})();
