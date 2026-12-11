import fs from 'node:fs';
import path from 'node:path';
import {localizeHTML} from '../lib/i18n.mjs';
import {publishedRoutes,publicationSitemap} from '../lib/english-publication.mjs';
export function preparePublicationSEO(root){
 const preview=process.env.VERCEL_ENV==='preview',production=process.env.VERCEL_ENV==='production';
 if(!preview&&!production)return;
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'.cms-runtime/english-pages/manifest.json'),'utf8'));
 const approved=production?publishedRoutes(manifest):[];
 const visit=folder=>{for(const entry of fs.readdirSync(folder,{withFileTypes:true})){const filename=path.join(folder,entry.name);if(entry.isDirectory())visit(filename);else if(entry.name==='index.html'){
  const route='/'+path.relative(path.join(root,'dist'),path.dirname(filename)).replaceAll('\\','/')+'/',normalized=route==='//'?'/':route;
  if(/^\/(en|ja|zh-cn)\//.test(normalized))continue;
  let html=fs.readFileSync(filename,'utf8');if(preview)html=html.replace(/<meta name="robots"[^>]*>/g,'').replace('</head>','<meta name="robots" content="noindex,nofollow,noarchive"></head>');
  else html=localizeHTML(html,normalized,'ko');
  fs.writeFileSync(filename,html);
 }}};
 visit(path.join(root,'dist'));
 if(preview)fs.writeFileSync(path.join(root,'dist/robots.txt'),'User-agent: *\nDisallow: /\n');
 const sitemap=path.join(root,'dist/sitemap.xml'),runtimeSitemap=path.join(root,'.cms-runtime/sitemap.xml');if(production){let xml=fs.readFileSync(fs.existsSync(sitemap)?sitemap:runtimeSitemap,'utf8');xml=xml.replace('</urlset>',publicationSitemap('https://www.guc.co.kr',approved.filter(r=>!manifest.pages[r].cms))+'</urlset>');if(fs.existsSync(sitemap))fs.writeFileSync(sitemap,xml);fs.writeFileSync(runtimeSitemap,xml);}
}
