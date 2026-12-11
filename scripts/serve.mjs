import englishInsightsHandler from '../api/english-insights.js';
import englishPagesHandler from '../api/english-pages.js';
import blogHandler from '../api/naver-blog.js';
import editorHandler from '../api/editor.js';
import contentHandler from '../api/content.js';
import contactHandler from '../api/contact.js';
import {parseLocale,localizeHTML} from '../lib/i18n.mjs';
import {englishReviewRoutes} from '../lib/english-review.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
const types={'.woff2':'font/woff2','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.mp4':'video/mp4','.gif':'image/gif','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.txt':'text/plain; charset=utf-8','.xml':'application/xml'};
http.createServer((req,res)=>{
 let url;try{url=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);return res.end();}
 if(url==='/api/english-insights'||url==='/api/english-insights/'){englishInsightsHandler(req,res);return;}
 const localized=parseLocale(url);
 if(localized.locale==='en'&&!/\.(?:css|js|json|png|webp|jpg|pdf|txt|xml)$/.test(url)||url==='/en/note-feed.json'||url==='/en/home-insights.json'){englishPagesHandler(req,res);return;}
 if(process.env.ENGLISH_LOCAL_REVIEW==='1'&&!process.env.VERCEL&&localized.locale==='en'&&localized.path.startsWith('/insights/')&&englishReviewRoutes.includes(localized.path.endsWith('/')?localized.path:localized.path+'/')){
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
  const draft=path.join(root,'../.cms-runtime/english-insights/review',localized.path==='/insights/'?'index.html':localized.path.split('/').filter(Boolean).at(-1)+'.html');
  if(!fs.existsSync(draft)){res.writeHead(503);return res.end('Build local English review resources first.');}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, follow','X-Translation-Source':'local-readonly-snapshot-2026-10-09'});
  if(req.method==='HEAD')return res.end();fs.createReadStream(draft).pipe(res);return;
 }
 if(localized.locale==='en'&&(/^\/(insights|newsroom)(\/|$)/.test(localized.path)||url==='/en/home-insights.json'||url.startsWith('/api/english-insights'))){englishInsightsHandler(req,res).catch(()=>{if(!res.writableEnded){res.writeHead(500);res.end('Content unavailable');}});return;}
 if(localized.locale!=='ko'&&/^\/(insights|newsroom)(\/|$)/.test(localized.path)){
  req.url=localized.path+new URL(req.url,'http://localhost').search;
  const end=res.end.bind(res);res.end=(body,...args)=>end(typeof body==='string'&&body.includes('<html')?localizeHTML(body,localized.path,localized.locale):body,...args);
  contentHandler(req,res).catch(()=>{if(!res.writableEnded){res.writeHead(500);res.end('CMS error');}});return;
 }
 if(url==='/api/naver-blog'||url==='/api/naver-blog/'){blogHandler(req,res);return;}
 if(url==='/api/editor'){editorHandler(req,res);return;}
 if(url==='/api/content'||url.startsWith('/insights/')||url.startsWith('/newsroom/')||url==='/sitemap.xml'){contentHandler(req,res).catch(()=>{if(!res.writableEnded){res.writeHead(500);res.end('CMS error');}});return;}
 if(url==='/api/contact'||url==='/api/contact/'){contactHandler(req,res).catch(()=>{if(!res.writableEnded){res.writeHead(500);res.end('{"ok":false}');}});return;}
 if(url==='/rnd/quality/'||url==='/rnd/quality'){res.writeHead(308,{'Location':'/business/development/'});return res.end();}
 let file=path.resolve(root,'.'+url);
 if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end();}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 let status=200;if(!fs.existsSync(file)){file=path.join(root,localized.locale==='ko'?'':({en:'en','zh-CN':'zh-cn',ja:'ja'}[localized.locale]),'404.html');status=404;}
 if(!fs.existsSync(file)){res.writeHead(404);return res.end('Not found');}
 res.writeHead(status,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
 fs.createReadStream(file).pipe(res);
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));

