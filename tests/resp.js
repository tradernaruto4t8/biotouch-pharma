const { chromium } = require('playwright');
const B='http://localhost:8788';let bad=0;const note=m=>{bad++;console.log('  ISSUE',m)};
(async()=>{const br=await chromium.launch();
const W=[[320,640],[375,812],[390,844],[430,932],[768,1024],[1366,768],[1920,1080]];
const pages=['/','/shop','/shop?cat=Soap','/product/ketosh-ct-soap','/product/lulicad-tb-cream','/cart','/checkout?buy=1','/track','/about','/contact','/faq','/delivery','/returns','/privacy','/terms','/safety','/nope'];
for(const [w,h] of W){
 const ctx=await br.newContext({viewport:{width:w,height:h}});const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(B+'/');await pg.waitForSelector('.pc');
 await pg.evaluate(()=>{localStorage.setItem('bt-cart','{"ketosh-ct-soap":2,"lulicad-tb-cream":1}');sessionStorage.setItem('bt-buy','{"id":"ketosh-ct-soap","q":2}')});
 for(const p of pages){
  await pg.goto(B+p);await pg.waitForTimeout(250);
  const r=await pg.evaluate(()=>{
   const out={};out.sw=document.documentElement.scrollWidth;out.cw=document.documentElement.clientWidth;
   out.over=[...document.querySelectorAll('main *,.site-header *,.topbar *,.site-footer *')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.right>innerWidth+1&&!e.closest('.catnav,.thumbs,.drawer,.filters,.sugg')&&cs.position!=='fixed'}).slice(0,3).map(e=>e.tagName+'.'+e.className);
   const small=[...document.querySelectorAll('main *,.site-footer *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<12&&e.offsetParent);out.small=small.slice(0,3).map(e=>e.tagName+':'+e.textContent.trim().slice(0,20));
   const dock=document.querySelector('.dock').getBoundingClientRect(),bar=document.querySelector('.stickybar');
   out.dockBottom=dock.bottom;out.dockTop=dock.top;out.barTop=bar&&getComputedStyle(bar).display!=='none'?bar.getBoundingClientRect().top:null;
   const btns=[...document.querySelectorAll('main .btn,main .qty button')].filter(e=>e.offsetParent&&!e.closest('.hp')).map(e=>{const r=e.getBoundingClientRect();return[r.width,r.height]});
   out.tiny=btns.filter(([bw,bh])=>bh<38||bw<32).length;
   out.btnOutside=[...document.querySelectorAll('main .btn')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left<-1||r.right>innerWidth+1)}).length;
   return out});
  if(r.sw>r.cw||r.over.length)note(`${w} ${p} overflow sw=${r.sw}/${r.cw} ${r.over}`);
  if(r.small.length)note(`${w} ${p} text<12px ${r.small}`);
  if(r.barTop!==null&&r.dockBottom>r.barTop+1)note(`${w} ${p} dock overlaps sticky bar dockBottom=${r.dockBottom} barTop=${r.barTop}`);
  if(r.tiny)note(`${w} ${p} ${r.tiny} small tap targets`);
  if(r.btnOutside)note(`${w} ${p} button outside screen`);
 }
 if(errs.length)note(w+' JS errors '+errs);
 await ctx.close();
}
// interactions
const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();await pg.goto(B+'/shop');await pg.waitForSelector('.pc');
await pg.click('#menu-btn');await pg.waitForTimeout(400);if(!(await pg.locator('#drawer.on a[href="/track"]').isVisible()))note('mobile drawer not visible');
await pg.click('[data-act=closedrawer]');await pg.waitForTimeout(400);if(await pg.locator('#drawer').isVisible())note('drawer did not close');
await pg.click('#dock-btn');await pg.waitForTimeout(250);const n=await pg.locator('#dock-items a:visible').count();if(n!==3)note('dock should expand to 3 buttons, got '+n);
const hrefs=await pg.$$eval('#dock-items a',a=>a.map(x=>x.href));if(!hrefs.some(h=>/facebook\.com\/share\/1ACioZqK5y/.test(h))||!hrefs.some(h=>/mailto:biotouchpharma@gmail\.com/.test(h))||!hrefs.some(h=>/wa\.me\/8801718878735/.test(h)))note('dock links wrong '+hrefs);
await pg.click('[data-act=openfilters]');await pg.waitForTimeout(400);if(!(await pg.locator('#filters.on').isVisible()))note('filter sheet not visible');
const ctx2=await br.newContext({viewport:{width:1366,height:768}});const d=await ctx2.newPage();await d.goto(B+'/');await d.waitForSelector('.pc');
await d.click('#acct-btn');if(!(await d.locator('#acct-menu').isVisible()))note('account dropdown not shown');
const cols=await d.evaluate(()=>getComputedStyle(document.querySelector('.pgrid')).gridTemplateColumns.split(' ').length);console.log('  desktop 1366 grid columns:',cols);
await d.goto(B+'/shop');await d.waitForSelector('.pc');console.log('  desktop 1366 shop grid columns:',await d.evaluate(()=>getComputedStyle(document.querySelector('.pgrid')).gridTemplateColumns.split(' ').length));
const m=await ctx.newPage();await m.goto(B+'/');await m.waitForSelector('.pc');console.log('  mobile 390 grid columns:',await m.evaluate(()=>getComputedStyle(document.querySelector('.pgrid')).gridTemplateColumns.split(' ').length));
console.log(bad?`ISSUES: ${bad}`:'RESPONSIVE: no issues found');await br.close()})()
