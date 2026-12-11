import fs from 'node:fs';
import path from 'node:path';
import {localizeHTML} from '../lib/i18n.mjs';
import {companyConfirmations} from '../lib/company-confirmations.mjs';
import {fullEnglish,englishText} from '../lib/full-english.mjs';
import {sourceFingerprint, fingerprint} from '../lib/insights-translations.mjs';
import {postUrl} from '../lib/content-render.mjs';
import {renderCard} from '../lib/content-render.mjs';
import {copyeditEnglish,refineEnglishText} from '../lib/copyedit-english.mjs';
import {publicationSourceFingerprint} from '../lib/english-publication.mjs';
import {marketingHeadlines} from '../lib/marketing-headlines.mjs';
export function buildFullEnglish(root){
 const previousTemplateMode=process.env.ENGLISH_TEMPLATE_BUILD;process.env.ENGLISH_TEMPLATE_BUILD='1';
 const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
 const snapshot=read('content/english/public-source.json');
 const runtime=path.join(root,'.cms-runtime/english-pages');fs.mkdirSync(runtime,{recursive:true});
 const manifest={checkedAt:snapshot.checkedAt,pages:{},posts:{},approvals:[]};
 const translated=value=>refineEnglishText(englishText(value));
 const homeCards=snapshot.posts.filter(p=>p.category!=='newsroom').slice(0,2).map(p=>fullEnglish(renderCard({...p,title:translated(p.title),summary:translated(p.summary||''),details:{...p.details,card_title:translated(p.title)}})).replaceAll('href="/insights/','href="/en/insights/'));
 fs.writeFileSync(path.join(runtime,'home-insights.json'),JSON.stringify({html:homeCards.join(''),count:homeCards.length}));
 for(const post of snapshot.posts)manifest.posts[postUrl(post)]={id:post.id,slug:post.slug,category:post.category,locale:'en',status:'draft',publish_approved:false,source_updated_at:post.updated_at,published_at:post.published_at,sourceFingerprint:sourceFingerprint(post),title:translated(post.title),summary:translated(post.summary||''),source:post};
 for(const page of snapshot.pages){
  const route=page.route,sourceFile=path.join(root,'dist',route.slice(1),'index.html');
  // CMS originals come from the fresh read-only public snapshot; static source is the current branch build.
  const source=route.startsWith('/insights/')||route==='/newsroom/'?page.html:fs.existsSync(sourceFile)?fs.readFileSync(sourceFile,'utf8'):page.html;
  let html=fullEnglish(localizeHTML(companyConfirmations(source,route),route,'en'));
  html=html.replace(/<aside class="english-review-notice"[\s\S]*?<\/aside>/g,'');
  html=html.replace('src="/gmk-note.js"','src="/gmk-note-en.js"').replace('src="/newsroom.js"','src="/newsroom-en.js"');
  html=html.replace(/(<a\b[^>]*?href=")https:\/\/(?:www\.)?guc\.co\.kr(\/[^" ]*)"/g,(all,open,href)=>{const u=new URL(href,'https://www.guc.co.kr');return snapshot.pages.some(p=>p.route===u.pathname)?open+'/en'+href+'"':all;});
  html=html.replace(/<table\b[\s\S]*?<\/table>/g,table=>'<div class="en-table-scroll" tabindex="0" role="region" aria-label="Scrollable table">'+table+'</div>');
  // Review status belongs to the protected review UI, not to consumer copy.
  html=html.replace(/<meta name="robots"[^>]*>/g,'<meta name="robots" content="noindex,nofollow,noarchive">');
  html=html.replace(/(<a\b[^>]*href="https:\/\/research\.fs\.usda\.gov\/download\/treesearch\/\d+\.pdf"[^>]*>)([\s\S]*?)(<\/a>)/gi,(_,open,label,close)=>open+label+' <small lang="en">(English PDF)</small>'+close);
  html=copyeditEnglish(html,companyConfirmations(source,route),route);
  html=marketingHeadlines(html,companyConfirmations(source,route),route);
  const filename=route==='/'?'home.html':route.slice(1,-1).replaceAll('/','__')+'.html';
  fs.writeFileSync(path.join(runtime,filename),html);
  manifest.pages[route]={file:filename,sha256:fingerprint(html),sourceFingerprint:publicationSourceFingerprint(companyConfirmations(source,route)),cms:Boolean(manifest.posts[route]),status:'draft',publish_approved:false};
  const target=path.join(root,'dist/en',route.slice(1),'index.html');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,html);
 }
 const feed=snapshot.feed.posts.map(p=>({...p,sourceTitle:p.title,sourceDescription:p.description,title:translated(p.title),description:translated(p.description||''),categories:(p.categories||[]).map(translated)}));
 fs.writeFileSync(path.join(runtime,'feed.json'),JSON.stringify({...snapshot.feed,posts:feed}));
 manifest.resources=Object.fromEntries(['feed.json','home-insights.json'].map(file=>[file,fingerprint(fs.readFileSync(path.join(runtime,file),'utf8'))]));
 for(const [route,entry]of Object.entries(manifest.pages)){
  entry.dependencies=route==='/'?snapshot.posts.filter(p=>p.category!=='newsroom').slice(0,2).map(postUrl):['/insights/','/newsroom/'].includes(route)?Object.keys(manifest.posts).filter(r=>route==='/insights/'||r.startsWith('/insights/press/')):route==='/gmk-note/'?feed.map(p=>'/gmk-note/'+p.slug+'/').filter(r=>manifest.pages[r]):[];
  entry.sourceFingerprint=fingerprint({page:entry.sourceFingerprint,cms:manifest.posts[route]?.sourceFingerprint||null,collection:entry.dependencies.map(r=>manifest.posts[r]?.sourceFingerprint||manifest.pages[r].sourceFingerprint)});
  entry.translationFingerprint=fingerprint({html:entry.sha256,feed:route==='/gmk-note/'?feed:null,home:route==='/'?homeCards:null});
 }
 fs.writeFileSync(path.join(runtime,'manifest.json'),JSON.stringify(manifest));
 fs.copyFileSync(path.join(root,'scripts/gmk-note-en.js'),path.join(root,'dist/gmk-note-en.js'));
 fs.copyFileSync(path.join(root,'scripts/newsroom-en.js'),path.join(root,'dist/newsroom-en.js'));
 // Every English draft body is behind a server-only Preview gate. No static filesystem bypass.
 if(process.env.VERCEL)fs.rmSync(path.join(root,'dist/en'),{recursive:true,force:true});
 fs.mkdirSync(path.join(root,'dist/en'),{recursive:true});
 fs.writeFileSync(path.join(root,'dist/en/robots.txt'),'User-agent: *\nDisallow: /\n');
 // No unapproved English URL is added to the public sitemap.
 console.log('Full English: '+Object.keys(manifest.pages).length+' canonical source pages; '+snapshot.posts.length+' CMS drafts; 0 new content approvals. Static bypass removed='+Boolean(process.env.VERCEL));
 if(previousTemplateMode===undefined)delete process.env.ENGLISH_TEMPLATE_BUILD;else process.env.ENGLISH_TEMPLATE_BUILD=previousTemplateMode;
}
