import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createEnglishPagesHandler,previewDraftsEnabled} from '../api/english-pages.js';
import {sourceFingerprint} from '../lib/insights-translations.mjs';
import {readHTML} from '../lib/review-html.mjs';
import {companyConfirmations,confirmedStatusEN} from '../lib/company-confirmations.mjs';
const read=f=>fs.readFileSync(f,'utf8'),snapshot=JSON.parse(read('content/english/public-source.json'));
const manifest=JSON.parse(read('.cms-runtime/english-pages/manifest.json'));
const html=route=>read('.cms-runtime/english-pages/'+manifest.pages[route].file);
const fileRead=async f=>read('.cms-runtime/english-pages/'+f);
async function request(route,{env={VERCEL:'1',VERCEL_ENV:'preview'},post=snapshot.posts[0],method='GET',headers={}}={}){
 const result={status:200,headers:{},body:''};await createEnglishPagesHandler({env,readFile:fileRead,loadPost:async()=>post})({url:'/en'+route,method,headers},{setHeader:(k,v)=>result.headers[k]=v,writeHead:s=>result.status=s,end:s=>result.body=s||''});return result;
}
test('all current canonical public pages and all published CMS sources have separate English drafts',()=>{
 assert.equal(Object.keys(manifest.pages).length,snapshot.pages.length);assert.equal(Object.keys(manifest.posts).length,snapshot.posts.length);assert.deepEqual(manifest.approvals,[]);
 for(const p of snapshot.pages){const h=html(p.route);assert.match(h,/<html lang="en">/);assert.match(h,/<main\b/);assert.match(h,/<meta name="robots" content="noindex,nofollow,noarchive">/);assert.ok(h.includes('<link rel="canonical" href="https://www.guc.co.kr/en'+p.route+'"'),p.route);assert.ok(h.includes('<link rel="alternate" hreflang="ko" href="https://www.guc.co.kr'+p.route+'"'),p.route+' Korean alternate');assert.ok(!h.includes('translation pending'),p.route);}
 assert.ok(html('/insights/ingredient-form-selection/').includes('Why does an ingredient’s form matter?'));
});
test('Preview environment alone enables draft review; Production and forged client headers cannot',async()=>{
 assert.equal(previewDraftsEnabled({VERCEL:'1',VERCEL_ENV:'production',ENGLISH_LOCAL_REVIEW:'1'}),false);
 assert.equal(previewDraftsEnabled({VERCEL:'1',VERCEL_ENV:'preview'}),true);
 assert.equal(previewDraftsEnabled({ENGLISH_LOCAL_REVIEW:'1'}),true);
 const denied=await request('/',{env:{VERCEL:'1',VERCEL_ENV:'production'},headers:{host:'preview.vercel.app','x-review-mode':'1'}});assert.equal(denied.status,404);assert.ok(!denied.body.includes('home-hero'));
 const allowed=await request('/');assert.equal(allowed.status,200);assert.equal(allowed.headers['X-Translation-Status'],'protected-preview-draft');assert.match(allowed.headers['X-Robots-Tag'],/noindex/);
 assert.equal((await request('/?route=/en//')).status,200,'Vercel optional root wildcard can contribute a duplicate slash');
 assert.equal((await request('/',{method:'POST'})).status,405);assert.equal((await request('/',{method:'HEAD'})).body,'');
});
test('all CMS drafts detect changed source, hidden source and compiled-template tampering',async()=>{
 for(const [route,entry]of Object.entries(manifest.posts)){const post=snapshot.posts.find(p=>p.id===entry.id);assert.equal(entry.sourceFingerprint,sourceFingerprint(post));assert.equal((await request(route,{post})).status,200);const stale=await request(route,{post:{...post,title:post.title+'changed'}});assert.equal(stale.status,409);assert.equal(stale.headers['X-Translation-Status'],'stale');assert.equal((await request(route,{post:{...post,status:'draft'}})).status,409);}
 const result={};await createEnglishPagesHandler({env:{VERCEL:'1',VERCEL_ENV:'preview'},readFile:async f=>f==='manifest.json'?fileRead(f):(await fileRead(f))+'tampered'})({url:'/en/',method:'GET'},{setHeader(){},writeHead:s=>result.status=s,end:s=>result.body=s});assert.equal(result.status,503);
});
test('confirmed terminology, clinical numbers, age, visit timing and matched product names remain',()=>{
 const companyHTML=html('/company/'),companyTree=readHTML(companyHTML),company=companyTree.text(companyTree.root);for(const name of ['Giunchan R&D Center','Dean, Graduate School of Medicine, Konyang University','IMS USA','Kapable R&C','GTRA','Chun Yong-Ha','Yoo Young-chun','Kim Ki-dong'])assert.ok(company.includes(name),name);assert.ok(!company.includes('iMAS (U.S.)'));assert.ok(!company.includes('Kapable F&C'));
 for(const route of ['/','/company/','/company/history/','/rnd/','/rnd/evidence/','/business/ingredients/extract/','/ir/','/insights/human-study-and-approval/'])assert.ok(html(route).includes(confirmedStatusEN),route);
 assert.ok(html('/rnd/').includes('Adults aged 55 years or older and younger than 85 years at the time of consent who reported cognitive decline'));
 const evidence=html('/rnd/evidence/');for(const value of ['175','88','87','20','23','0.05','Screening','Week 0','Week 8','Week 16'])assert.ok(evidence.includes(value),value);
 for(const [route,name]of [['/products/immun-mk/','Giunchan Immune-MK'],['/products/ttokttok-jelly/','Smarty Jelly'],['/products/giunchan-bon/','Giunchan'],['/products/mushroom-spoon/','Giunchan Mycelium Powder'],['/products/mushroom-giuncha/','Giunchan Tea'],['/products/giuncha-concentrate/','Giuncha Essence']])assert.ok(html(route).includes(name),route);
});
test('full translation preserves original media source order and native form control names',()=>{
 for(const p of snapshot.pages){const before=readHTML(p.html),after=readHTML(html(p.route));const media=t=>t.nodes.filter(n=>['img','video','source'].includes(n.tag)&&!['header','footer'].includes(n.parent?.tag)).map(n=>[n.tag,n.attrs.src,n.attrs.srcset,n.attrs.poster]);assert.deepEqual(media(after),media(before),p.route+' media');for(const n of before.nodes.filter(n=>n.attrs.id))assert.ok(after.nodes.some(a=>a.attrs.id===n.attrs.id),p.route+' id '+n.attrs.id);}
 const form=readHTML(html('/contact/'));for(const name of ['type','company','name','phone','email','subject','message','consent'])assert.ok(form.nodes.some(n=>n.attrs.name===name),name);
});
test('unapproved D11/D13 Korean edits remain proposals and original linked PDFs are not relabeled Korean',()=>{
 const drink=html('/insights/drink-1/'),food=html('/insights/food-label-guide/');assert.ok(drink.includes('more frequent beverage consumption'));assert.ok(!drink.includes('284.3 g (provisional)'));assert.ok(food.includes('Businesses must use recognized functional ingredients'));assert.ok(!food.includes('The scientific substantiation pathway applies only'));
 const plants=html('/insights/are-mushrooms-plants/');assert.ok(plants.includes('(English PDF)'));assert.ok(!plants.includes('(Korean PDF)'));
 assert.equal(JSON.parse(read('content/translations/en-insights.json')).approvals.length,0);
});
test('only exact approved current status paragraphs are changed; generic recognition prose and historical reports remain',()=>{
 const generic='<p>원료 인정, 제품 적용과 공급 확대는 관련 절차와 협의에 따라 진행됩니다. 기운찬은 각 단계의 결과를 바탕으로 실행계획을 구체화하고 필요한 정보를 안내하겠습니다.</p>';
 assert.equal(companyConfirmations(generic,'/ir/'),generic);
 for(const p of snapshot.pages.filter(p=>p.route.includes('/press/')||p.route.startsWith('/gmk-note/')))assert.equal(companyConfirmations(p.html,p.route),p.html,p.route);
});
