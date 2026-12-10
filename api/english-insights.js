import fs from 'node:fs/promises';
import path from 'node:path';
import {publicCMSConfig} from '../lib/content-config.mjs';
import {publicDateFilter} from '../lib/content-migrations.mjs';
import {translationState,englishCard,neutralDocument,pendingMain,sourceFingerprint,isPublicSource,fingerprint} from '../lib/insights-translations.mjs';
const root=path.resolve(process.cwd(),'.cms-runtime/english-insights');
async function read(file){return fs.readFile(path.join(root,file),'utf8');}
export function createEnglishInsightsHandler({loadPosts,loadBundle,readTemplate}={}){
 loadBundle??=async()=>JSON.parse(await read('bundle.json'));
 readTemplate??=read;
 loadPosts??=async slug=>{const url=process.env.SUPABASE_URL||publicCMSConfig.url,key=process.env.SUPABASE_PUBLISHABLE_KEY||publicCMSConfig.key;if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url))throw new Error('Invalid CMS URL');
 const query='/rest/v1/posts?select=*&category=in.(research-insight,research-data)&status=eq.published&'+publicDateFilter()+'&order=published_at.desc.nullslast,slug.asc&limit=1000'+(slug?'&slug=eq.'+encodeURIComponent(slug):'');
 const r=await fetch(url+query,{method:'GET',headers:{apikey:key},signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error('CMS read failed');const rows=await r.json();if(!Array.isArray(rows))throw new Error('Invalid CMS response');return rows;};
 return async function handler(req,res){
 const u=new URL(req.url,'http://local');let route=(typeof req.query?.route==='string'?req.query.route:u.searchParams.get('route'))||u.pathname;route=route.replace(/\/+/g,'/');if(!route.endsWith('/'))route+='/';
 res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, follow');res.setHeader('X-Content-Type-Options','nosniff');
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end('Method not allowed');}
 const home=route==='/en/home-insights.json/';const match=route.match(/^\/en\/insights\/(?:([a-z0-9]+(?:-[a-z0-9]+)*)\/)?$/);const outside=/^\/en\/(?:insights|newsroom)(?:\/[-a-z0-9]+)*\/$/.test(route);
 if(!match&&!outside&&!home){res.writeHead(404);return res.end('Not found');}
 const original=home?'/insights/':route.slice(3);let bundle,shell;
 const end=body=>res.end(req.method==='HEAD'?undefined:body);
 try{
 bundle=await loadBundle();shell=await readTemplate('shell.html');
 if(!match&&!home){res.setHeader('X-Translation-Status','out-of-scope');return end(neutralDocument(shell,original,pendingMain(original)));}
 const posts=(await loadPosts(match?.[1])).filter(p=>isPublicSource(p));
 const getRecord=post=>{const draft=bundle.drafts.find(d=>d.post_id===post.id);const approval=bundle.approvals.find(a=>a.post_id===post.id&&a.locale==='en');let state=translationState(post,draft,approval);if(draft&&state!=='unavailable'&&bundle.sourceFingerprints[post.id]!==sourceFingerprint(post))state='stale';if(state==='approved'&&(!/^[a-f0-9]{64}$/.test(approval.template_fingerprint||'')||approval.template_fingerprint!==bundle.templateFingerprints?.[post.id]))state='stale';return {draft,state};};
 if(home||!match[1]){
 const cards=posts.map(post=>{const {draft,state}=getRecord(post);return englishCard(post,state==='approved'?draft.title:post.title,state==='approved'?draft.summary:'Read this article in Korean.',state==='approved',state);});
 res.setHeader('X-Translation-Status','approval-filtered');
 if(home){res.setHeader('Content-Type','application/json; charset=utf-8');return end(JSON.stringify({html:cards.slice(0,2).join(''),count:Math.min(2,cards.length)}));}
 return end(neutralDocument(shell,original,'<main id="main"><section class="container section"><h1>Insights</h1><p>Articles without an approved English translation link to the Korean original.</p><div class="insight-grid" id="article-list">'+cards.join('')+'</div><a href="/insights/" lang="ko">View Korean Insights</a></section></main>'));
 }
 if(posts.length!==1){res.writeHead(404);return end(neutralDocument(shell,original,pendingMain(original,'missing')));}
 const post=posts[0],{state}=getRecord(post);res.setHeader('X-Translation-Status',state);
 if(state!=='approved')return end(neutralDocument(shell,original,pendingMain(original,state)));
 const template=await readTemplate(post.slug+'.html');if(fingerprint(template)!==bundle.templateFingerprints[post.id])throw new Error('Compiled translation changed');return end(template.replace(/<aside class="english-review-notice"[\s\S]*?<\/aside>/,'<aside class="english-review-notice"><p>English translation reviewed. <a href="'+original+'" lang="ko">View the Korean Original</a></p></aside>'));
 }catch(error){console.error('[english-insights]',error.name);res.setHeader('X-Translation-Status','unavailable');res.writeHead(503);
 if(home){res.setHeader('Content-Type','application/json; charset=utf-8');return end(JSON.stringify({html:'',count:0,error:'unavailable'}));}
 return end(shell?neutralDocument(shell,original,pendingMain(original)):'<!doctype html><html lang="en"><head><meta name="robots" content="noindex,follow"><title>Insights unavailable</title></head><body><main><h1>Insights unavailable</h1><a lang="ko" href="'+original+'">View the Korean Original</a></main></body></html>');
 }
 };
}
export default createEnglishInsightsHandler();
