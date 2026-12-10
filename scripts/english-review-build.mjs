import fs from 'node:fs';
import path from 'node:path';
import {renderCard,renderArticle,renderBlocks,optimizeImageHTML} from '../lib/content-render.mjs';
import {articleDocument} from '../api/content.js';
import {readHTML,hash} from '../lib/review-html.mjs';
import {localizeHTML} from '../lib/i18n.mjs';
import resources from '../locales/en/pages.json' with {type:'json'};
export function buildEnglishArticles(root){
 fs.mkdirSync(path.join(root,'docs/i18n'),{recursive:true});
 const posts=JSON.parse(fs.readFileSync(path.join(root,'content/en-review/source-posts.json'),'utf8'));
 const imports=JSON.parse(fs.readFileSync(path.join(root,'content/en-review/import-draft.json'),'utf8'));
 const listShell=fs.readFileSync(path.join(root,'.cms-runtime/insights/index.html'),'utf8');
 const cardItems=posts.map(post=>{const translation=imports.find(t=>t.post_id===post.id);return renderCard({...post,title:translation.title,summary:translation.summary,details:{...post.details,card_title:translation.title}}).replace('연구 인사이트','Research Insights').replace('연구자료','Research Resources').replace('자세히 보기','Read More');});
 const cards=cardItems.join('');
 fs.writeFileSync(path.join(root,'dist/en/home-insights.json'),JSON.stringify({html:cardItems.slice(0,2).join('').replaceAll('href="/insights/','href="/en/insights/'),count:Math.min(2,posts.length),source:'local-readonly-snapshot-2026-10-09'}));
 fs.copyFileSync(path.join(root,'scripts/home-insights-en.js'),path.join(root,'dist/home-insights-en.js'));
 fs.copyFileSync(path.join(root,'scripts/english-review-ui.js'),path.join(root,'dist/english-review-ui.js'));
 fs.copyFileSync(path.join(root,'scripts/press-en.js'),path.join(root,'dist/press-en.js'));
 let list=localizeHTML(listShell,'/insights/','en');const tree=readHTML(list);const grid=tree.nodes.find(n=>n.attrs.id==='article-list');
 list=list.slice(0,grid.innerStart)+cards.replaceAll('href="/insights/','href="/en/insights/')+list.slice(grid.innerEnd);
 fs.writeFileSync(path.join(root,'dist/en/insights/index.html'),list);
 const checks=[];
 for(const post of posts){const route='/insights/'+post.slug+'/';const existing=path.join(root,'.cms-runtime',route.slice(1),'index.html');let shell=fs.existsSync(existing)?fs.readFileSync(existing,'utf8'):articleDocument(listShell,post,[],'https://www.guc.co.kr');
  let body;
  if(post.details?.migration){body=renderBlocks(post.content?.blocks);if(post.details.migration.layout!=='main')body='<div class="container article-wrap reading"><article class="individual-article mushroom-insight">'+body+'</article></div>';
   if(post.details.migration.date_unknown&&post.published_at)body=body.replace('</h1>','</h1><p class="cms-publication">최초 게시일: '+new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(post.published_at))+'</p>');
  }else body=renderArticle(post,[]);
  const main='<main id="main">'+optimizeImageHTML(body,post.details?.image_variants)+'</main>';
  shell=shell.replace(/<main id="main">[\s\S]*?<\/main>/,()=>main).replace('</head>','<link rel="stylesheet" href="/cms-editorial.css"><link rel="stylesheet" href="/cms.css"></head>');
  const out=localizeHTML(shell,route,'en');const target=path.join(root,'dist/en',route.slice(1),'index.html');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,out);
  checks.push({route,post_id:post.id,updated_at:post.updated_at,sourceMainMatchesSnapshot:hash(main)===resources.pages[route].sourceMainSHA256});
 }
 fs.writeFileSync(path.join(root,'docs/i18n/fixture-build.json'),JSON.stringify(checks,null,2)+'\n');
 console.log('English local review: six published-source snapshots, separate draft translations; no DB writes.');
}
