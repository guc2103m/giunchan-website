import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(require.resolve('playwright',{paths:[process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES]}));
const origin=process.env.REVIEW_ORIGIN||'http://127.0.0.1:4184';
const routes=process.env.REVIEW_ROUTES?JSON.parse(process.env.REVIEW_ROUTES):JSON.parse(fs.readFileSync('content/english/routes.json','utf8'));
const folder=process.env.REVIEW_FOLDER||'review/full-en-20261210';fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true});const results=[],errors=[],actions=[];
const screenshots=new Set(['/','/company/','/products/','/rnd/evidence/','/business/ingredients/','/contact/','/insights/ingredient-form-selection/','/gmk-note/gmk-three-mushrooms/']);
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push({width,route:new URL(page.url()).pathname,error:error.message}));
  // An automated review must never deliver a real inquiry.
  await page.route('**/api/contact/**',route=>route.fulfill({json:{ok:true}}));
  await page.route('**/api/contact/',route=>route.fulfill({json:{ok:true}}));
  for(const route of routes){
   const response=await page.goto(origin+'/en'+route,{waitUntil:'domcontentloaded',timeout:30000});
   await page.locator('main').waitFor();
   if(route==='/gmk-note/')await page.waitForFunction(()=>document.querySelector('#note-grid')?.getAttribute('aria-busy')==='false',{timeout:20000});
   if(route==='/')await page.waitForFunction(()=>document.querySelector('#home-insight-cards')?.getAttribute('aria-busy')==='false',{timeout:20000});
   await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(async()=>{for(const img of document.images){img.loading='eager';}await Promise.all([...document.images].map(img=>img.complete?Promise.resolve():new Promise(r=>{img.addEventListener('load',r,{once:true});img.addEventListener('error',r,{once:true});setTimeout(r,10000);})));});
   const data=await page.evaluate(()=>({lang:document.documentElement.lang,title:document.title,description:document.querySelector('meta[name=description]')?.content,overflow:document.documentElement.scrollWidth>innerWidth+1,broken:[...document.images].filter(i=>i.getAttribute('src')&&(!i.complete||i.naturalWidth===0)).map(i=>({src:i.getAttribute('src'),hidden:i.hidden})),koreanLink:[...document.querySelectorAll('.language-selector a')].find(a=>a.lang==='ko')?.getAttribute('href'),canonical:document.querySelector('link[rel=canonical]')?.href,remaining:[...document.querySelectorAll('main *')].flatMap(n=>[...n.childNodes].filter(c=>c.nodeType===3&&/[가-힣]/.test(c.textContent)).map(c=>c.textContent.trim())).filter(Boolean)}));
   const heroOverflow=await page.evaluate(()=>[...document.querySelectorAll('.standard-hero')].some(hero=>{const bounds=hero.getBoundingClientRect();return [...hero.querySelectorAll('h1,p')].some(n=>{const r=n.getBoundingClientRect();return r.top<bounds.top-1||r.bottom>bounds.bottom+1;});}));
   results.push({width,route,status:response.status(),...data,heroOverflow});
   if(screenshots.has(route))await page.screenshot({path:folder+'/'+(route==='/'?'home':route.slice(1,-1).replaceAll('/','-'))+'-'+width+'.png',fullPage:true});
   if(width===390){await page.locator('.menu-toggle').click();const visible=await page.locator('#main-nav .language-selector').isVisible();actions.push({width,route,mobileLanguageSwitchVisible:visible});await page.keyboard.press('Escape');}
  }
  await page.goto(origin+'/en/contact/?type=ingredient&material=gmk#contact-form');
  await page.locator('.contact-form button[type=submit]').click();
  const validation=await page.locator('#error-name').textContent();actions.push({width,contactRequiredEnglish:/required/i.test(validation)});
  for(const [name,value]of Object.entries({name:'Preview Test',phone:'010-1234-5678',email:'preview@example.com',subject:'Local review only',message:'Mocked form interaction; no external delivery.'}))await page.locator('[name='+name+']').fill(value);
  await page.locator('[name=consent]').check();await page.locator('.contact-form button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('.result')?.textContent.includes('received'));
  actions.push({width,contactMockSuccess:await page.locator('.result').textContent()});
  await page.goto(origin+'/en/rnd/evidence/?review=1#RE04');await page.waitForFunction(()=>document.querySelector('.language-selector a[lang=ko]')?.hash==='#RE04');
  actions.push({width,switchQueryHash:await page.locator('.language-selector a[lang=ko]').getAttribute('href')});
  await page.close();console.log('Browser views completed',width,results.filter(r=>r.width===width).length);
 }
}finally{await browser.close();fs.writeFileSync(folder+'/browser-results.json',JSON.stringify({checkedAt:new Date().toISOString(),origin,results,actions,errors},null,2));}
console.log(JSON.stringify({views:results.length,non200:results.filter(r=>r.status!==200).map(r=>r.route),overflow:results.filter(r=>r.overflow).map(r=>({width:r.width,route:r.route})),broken:results.filter(r=>r.broken.length).map(r=>({width:r.width,route:r.route,broken:r.broken})),actionsFailed:actions.filter(a=>a.mobileLanguageSwitchVisible===false||a.contactRequiredEnglish===false),errors},null,2));
