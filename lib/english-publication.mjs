import settings from '../content/translations/en-publication.json' with {type:'json'};
import {fingerprint} from './insights-translations.mjs';
import {readHTML} from './review-html.mjs';
export {settings as publicationSettings};
export function publicationSourceFingerprint(html){const tree=readHTML(html),main=tree.nodes.find(n=>n.tag==='main');return fingerprint({body:main?html.slice(main.innerStart,main.innerEnd):html,metadata:tree.nodes.filter(n=>n.tag==='title'||n.tag==='meta'&&n.attrs.name==='description').map(n=>n.tag==='title'?tree.text(n):n.attrs.content)});}
export function publicationState(route,manifest,config=settings){
 if(config.version!==1||config.enabled!==true)return {public:false,reason:'publication-disabled'};
 const entry=manifest.pages[route],records=config.approvals.filter(a=>a.route===route);
 if(!entry||records.length!==1)return {public:false,reason:records.length>1?'duplicate-approval':'unapproved'};
 const a=records[0],sha=/^[a-f0-9]{64}$/,commit=/^[a-f0-9]{40}$/;
 if(a.publish_approved!==true||a.status!=='approved'||!a.reviewed_by?.trim()||!Number.isFinite(Date.parse(a.reviewed_at))||!commit.test(a.reviewed_commit||'')||!sha.test(a.sourceFingerprint||'')||!sha.test(a.translationFingerprint||''))return {public:false,reason:'incomplete-approval'};
 if(a.sourceFingerprint!==entry.sourceFingerprint||a.translationFingerprint!==entry.translationFingerprint)return {public:false,reason:'approval-stale'};
 // Lists and feeds contain real translated titles/summaries: approval of the shell is insufficient.
 for(const dependency of entry.dependencies||[]){const d=publicationState(dependency,manifest,config);if(!d.public)return {public:false,reason:'dependency-unapproved',dependency};}
 return {public:true,reason:'approved',approval:a};
}
export function publishedRoutes(manifest,config=settings){return Object.keys(manifest.pages).filter(r=>publicationState(r,manifest,config).public);}
export function publicationHTML(html,route,approved){
 const allowed=new Set(approved);
 html=html.replace(/<meta name="robots"[^>]*>/g,'<meta name="robots" content="index,follow">');
 // Navigation can fall back to a real Korean page; an untranslated destination is never fabricated.
 html=html.replace(/<a\b[^>]*href="\/en(\/[^"?#]*)([^\"]*)"[^>]*>/g,(tag,target,suffix)=>allowed.has(target)?tag:tag.replace('href="/en'+target,'href="'+target).replace(/\s(?:lang|hreflang)="[^"]*"/g,'').replace(/>$/,' lang="ko" title="Korean original">'));
 return html;
}
export function publicationSitemap(origin,routes){return routes.map(route=>'<url><loc>'+origin+'/en'+route+'</loc></url>').join('');}
