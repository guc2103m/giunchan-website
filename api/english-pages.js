import fs from 'node:fs/promises';
import path from 'node:path';
import {publicCMSConfig} from '../lib/content-config.mjs';
import {sourceFingerprint,fingerprint} from '../lib/insights-translations.mjs';
import {publicationState,publishedRoutes,publicationHTML,publicationSettings} from '../lib/english-publication.mjs';
const runtime=path.resolve(process.cwd(),'.cms-runtime/english-pages');
const read=file=>fs.readFile(path.join(runtime,file),'utf8');
export function previewDraftsEnabled(env=process.env){return env.VERCEL==='1'&&env.VERCEL_ENV==='preview'||!env.VERCEL&&env.ENGLISH_LOCAL_REVIEW==='1';}
export function createEnglishPagesHandler({readFile=read,loadPost,loadPosts,env=process.env,publication=publicationSettings}={}){
 loadPost??=async id=>{const r=await fetch(publicCMSConfig.url+'/rest/v1/posts?select=*&id=eq.'+encodeURIComponent(id),{method:'GET',headers:{apikey:publicCMSConfig.key},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Source GET failed');const rows=await r.json();return rows[0];};
 loadPosts??=async()=>{const r=await fetch(publicCMSConfig.url+'/rest/v1/posts?select=*&status=eq.published&category=in.(research-insight,research-data,newsroom)&limit=1000',{method:'GET',headers:{apikey:publicCMSConfig.key},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Source list GET failed');return r.json();};
 return async(req,res)=>{
  const u=new URL(req.url,'http://local');let route=typeof req.query?.route==='string'?req.query.route:u.searchParams.get('route')||u.pathname;
  route=route.replace(/\/+/g,'/').replace(/^\/en(?=\/|$)/,'')||'/';if(!route.endsWith('/')&&!route.endsWith('.json'))route+='/';
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex,nofollow,noarchive');res.setHeader('X-Content-Type-Options','nosniff');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end('Method not allowed');}
  try{
   const manifest=JSON.parse(await readFile('manifest.json'));
   const preview=previewDraftsEnabled(env),approvalRoute=route==='/home-insights.json'?'/':route==='/note-feed.json'?'/gmk-note/':route;
   if(!preview&&!publicationState(approvalRoute,manifest,publication).public){
    res.setHeader('X-Translation-Status',publicationState(approvalRoute,manifest,publication).reason);
    res.setHeader('Content-Type',route.endsWith('.json')?'application/json; charset=utf-8':'text/html; charset=utf-8');res.writeHead(404);
    return res.end(req.method==='HEAD'?undefined:route.endsWith('.json')?JSON.stringify({html:'',posts:[],count:0,error:'unapproved'}):'<!doctype html><html lang="en"><head><meta name="robots" content="noindex,nofollow"><title>English translation under review</title></head><body><main><h1>English translation under review</h1><a lang="ko" href="'+route.replace(/[<>"&]/g,'')+'">View the Korean original</a></main></body></html>');
   }
   if(['/insights/','/newsroom/','/home-insights.json'].includes(route)){
    const current=(await loadPosts()).filter(p=>!p.published_at||Date.parse(p.published_at)<=Date.now()),expected=Object.values(manifest.posts);
    if(current.length!==expected.length||expected.some(p=>{const row=current.find(c=>c.id===p.id);return !row||sourceFingerprint(row)!==p.sourceFingerprint;})){
     res.setHeader('X-Translation-Status','stale');res.writeHead(409);res.setHeader('Content-Type',route.endsWith('.json')?'application/json; charset=utf-8':'text/html; charset=utf-8');return res.end(route.endsWith('.json')?JSON.stringify({html:'',count:0,error:'source-changed'}):'<main><h1>Translation list requires review after a source change</h1><a lang="ko" href="'+route+'">View Korean original</a></main>');
    }
   }
   const resource=async file=>{const body=await readFile(file);if(fingerprint(body)!==manifest.resources[file])throw Error('Compiled resource integrity mismatch');return body;};
   if(route==='/note-feed.json'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(req.method==='HEAD'?undefined:await resource('feed.json'));}
   if(route==='/home-insights.json'){
    res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(req.method==='HEAD'?undefined:await resource('home-insights.json'));
   }
   const entry=manifest.pages[route];res.setHeader('Content-Type','text/html; charset=utf-8');
   if(!entry){res.writeHead(404);return res.end('<!doctype html><html lang="en"><head><title>Page not found</title></head><body><main><h1>Page not found</h1><a href="/en/">English home</a></main></body></html>');}
   const post=manifest.posts[route];if(post){const current=await loadPost(post.id);if(!current||sourceFingerprint(current)!==post.sourceFingerprint){res.setHeader('X-Translation-Status','stale');res.writeHead(409);return res.end('<!doctype html><html lang="en"><head><title>Translation requires review</title></head><body><main><h1>Translation requires review after a source change</h1><a lang="ko" href="'+route+'">View Korean original</a></main></body></html>');}}
   const html=await readFile(entry.file);if(fingerprint(html)!==entry.sha256)throw Error('Compiled draft integrity mismatch');
   res.setHeader('X-Translation-Fingerprint',entry.translationFingerprint);res.setHeader('X-Source-Fingerprint',entry.sourceFingerprint);
   res.setHeader('X-Translation-Status',preview?'protected-preview-draft':'approved');
   if(!preview)res.setHeader('X-Robots-Tag','index,follow');
   return res.end(req.method==='HEAD'?undefined:preview?html:publicationHTML(html,route,publishedRoutes(manifest,publication)));
  }catch(error){console.error('[english-pages]',error.name);res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(503);res.end('<!doctype html><html lang="en"><head><title>Content unavailable</title></head><body><main><h1>Content temporarily unavailable</h1><a href="/en/">English home</a></main></body></html>');}
 };
}
export default createEnglishPagesHandler();
