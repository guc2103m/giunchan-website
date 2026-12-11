import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {headlines,marketingHeadlines} from '../lib/marketing-headlines.mjs';
import {bodyUnits} from '../lib/copyedit-english.mjs';
import {readHTML,hash} from '../lib/review-html.mjs';
import {publicationSettings} from '../lib/english-publication.mjs';
const manifest=JSON.parse(fs.readFileSync('.cms-runtime/english-pages/manifest.json'));
const html=route=>fs.readFileSync('.cms-runtime/english-pages/'+manifest.pages[route].file,'utf8');
const normalized=text=>text.replace(/\s+/g,' ').trim();
test('79 route-scoped integrated headlines render on 25 existing pages after copyediting',()=>{
 assert.equal(Object.keys(headlines.pages).length,25);assert.equal(Object.values(headlines.pages).flat().length,79);
 for(const [route,items]of Object.entries(headlines.pages)){const {tree,nodes}=bodyUnits(html(route));for(const item of items){assert.equal(nodes[item.index].tag,item.tag,route+' '+item.id);assert.equal(normalized(tree.text(nodes[item.index])),normalized(item.value),route+' '+item.id);}}
});
test('the approved home sentences retain order, punctuation and a real line break',()=>{const {tree,nodes}=bodyUnits(html('/')),h=nodes.find(n=>n.tag==='h1');assert.equal(tree.html.slice(h.innerStart,h.innerEnd),'A deeper understanding of nature.<br>Its potential, revealed through science.');});
test('integrated beverage and powder copy supersedes the earlier unconfirmed packaging/cooking proposals',()=>{assert.ok(html('/products/masimyeon-giuncha/').includes('A moment to pause. A cup to enjoy.'));assert.ok(!html('/products/masimyeon-giuncha/').includes('Your daily pause, bottled.'));assert.ok(html('/products/mushroom-spoon/').includes('Mycelium powder. Made for your daily routine.'));});
test('source and previous English guards fail closed; they are never disabled for new copy',()=>{const ko='<main><h1>원문 제목</h1></main>',en='<main><h1>Previous heading</h1></main>',settings={pages:{'/test/':[{id:1,index:0,tag:'h1',sourceHash:hash('원문 제목'),beforeHash:hash('Previous heading'),value:'New heading'}]}};assert.match(marketingHeadlines(en,ko,'/test/',settings),/New heading/);assert.throws(()=>marketingHeadlines(en,ko.replace('원문','변경'),'/test/',settings),/source drift/);assert.throws(()=>marketingHeadlines(en.replace('Previous','Changed'),ko,'/test/',settings),/source drift/);});
test('unlisted routes remain byte-for-byte unchanged and do not expand the public scope',()=>{const raw='<main><h1>Historical report title</h1><p>175</p></main>';assert.equal(marketingHeadlines(raw,raw,'/insights/press/example/'),raw);assert.equal(publicationSettings.enabled,false);assert.deepEqual(publicationSettings.approvals,[]);});
test('research-note feed depends only on its ten hosted RSS destinations; two archived pages are separate',()=>{assert.equal(manifest.pages['/gmk-note/'].dependencies.length,10);assert.ok(!manifest.pages['/gmk-note/'].dependencies.includes('/gmk-note/gmk-learning-journey/'));assert.ok(!manifest.pages['/gmk-note/'].dependencies.includes('/gmk-note/gmk-natural-material/'));});
test('confirmed names, planned Cognikhan launch and clinical information remain present',()=>{for(const name of ['Giunchan R&D Center','Dean, Graduate School of Medicine, Konyang University','IMS USA','Kapable R&C','GTRA']){const t=readHTML(html('/company/'));assert.ok(t.text(t.root).includes(name),name);}assert.ok(html('/products/cognikhan/').includes('Cognikhan'));assert.match(html('/products/cognikhan/'),/prepared for launch/);const evidence=html('/rnd/evidence/');for(const text of ['175','88','87','1,200','20','23','Screening','Week 0','Week 8','Week 16','p &lt; 0.05','SAE = 0'])assert.ok(evidence.includes(text),text);});
