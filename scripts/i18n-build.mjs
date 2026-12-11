import fs from 'node:fs';
import path from 'node:path';
import {localizeHTML,prefixes} from '../lib/i18n.mjs';
export function buildLocales(root){
 const dist=path.join(root,'dist');const sources=[];
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(['en','zh-cn','ja','admin','vendor','assets'].includes(entry.name))continue;
  const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(entry.name==='index.html'||entry.name==='404.html')sources.push(file);
 }}walk(dist);
 for(const file of sources){const relative=path.relative(dist,file);const route=relative==='404.html'?'404':'/'+relative.replaceAll(path.sep,'/').replace(/index\.html$/,'');const html=fs.readFileSync(file,'utf8');
  for(const [locale,prefix] of Object.entries(prefixes)){const dest=path.join(dist,prefix.slice(1),relative);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,localizeHTML(html,route,locale));}
 }
 fs.writeFileSync(path.join(dist,'i18n.css'),'html:not([lang=ko]) .hero-content p{word-break:normal;overflow-wrap:anywhere}html:not([lang=ko]) .hero-content h1{word-break:normal;overflow-wrap:anywhere}html:not([lang=ko]) .button{max-width:100%;overflow-wrap:anywhere;min-width:0}html:not([lang=ko]) .button-label{min-width:0}.language-selector{display:flex;gap:8px;align-items:center;white-space:nowrap;font-size:12px}.language-selector a{padding:5px 2px}.language-selector [aria-current]{font-weight:700;text-decoration:underline}@media(min-width:1024px){#main-nav{gap:clamp(6px,1vw,16px)}.language-selector{margin-left:8px}}@media(max-width:1023px){.language-selector{flex-wrap:wrap;padding:12px 0;justify-content:flex-start}}');
 fs.appendFileSync(path.join(dist,'i18n.css'),'html[lang=en] main{min-width:0}html[lang=en] main h1,html[lang=en] main h2,html[lang=en] main h3,html[lang=en] main p,html[lang=en] main li{word-break:normal;overflow-wrap:anywhere}html[lang=en] .table-wrap{max-width:100%;overflow-x:auto}html[lang=en] .english-review-notice{max-width:1140px;margin:16px auto;padding:14px 20px;background:#f4f6f4;border:1px solid #dce4de;overflow-wrap:anywhere}html[lang=en] .english-review-notice p{margin:6px 0;font-size:14px}html[lang=en] .english-review-notice small{display:block}@media(min-width:1024px) and (max-width:1199px){html[lang=en] .header-inner{gap:10px}html[lang=en] .logo{width:130px}html[lang=en] #main-nav{gap:8px;font-size:13px}html[lang=en] .nav-cta{padding:10px}html[lang=en] .language-selector{font-size:10px;gap:5px}}');
 fs.appendFileSync(path.join(dist,'i18n.css'),'html[lang=en] .ingredient-form-grid dl>div{grid-template-columns:minmax(0,7.5rem) minmax(0,1fr);column-gap:16px;row-gap:6px;align-items:start}html[lang=en] .ingredient-form-grid dt,html[lang=en] .ingredient-form-grid dd{min-width:0;line-height:1.65;overflow-wrap:anywhere;word-break:normal}@media(min-width:701px) and (max-width:1199px){html[lang=en] .ingredient-form-grid dl>div{grid-template-columns:minmax(0,1fr)}}@media(max-width:350px){html[lang=en] .ingredient-form-grid dl>div{grid-template-columns:minmax(0,1fr)}}');
 fs.copyFileSync(path.join(root,'scripts/i18n-switch.js'),path.join(dist,'i18n-switch.js'));
 fs.appendFileSync(path.join(dist,'i18n.css'),'html[lang=en] .en-table-scroll{width:100%;max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}html[lang=en] .en-table-scroll:focus-visible{outline:2px solid #006247;outline-offset:3px}html[lang=en] .en-table-scroll table{max-width:none}');
 fs.appendFileSync(path.join(dist,'i18n.css'),'html[lang=en] .sub-hero.standard-hero{height:auto;min-height:clamp(400px,32.29vw,620px)}html[lang=en] .standard-hero>.container{padding-block:40px}@media(max-width:700px){html[lang=en] .sub-hero.standard-hero{height:auto;min-height:380px}html[lang=en] .standard-hero>.container{padding-block:32px}}');
 console.log(`i18n: ${sources.length} shared pages × 4 locales; foreign drafts noindex.`);
}
