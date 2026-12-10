import {englishAccessibility} from './approved-wording.mjs';
import {undatedMigratedSlugs} from './content-migrations.mjs';
import crypto from 'node:crypto';
import {escape,postUrl,renderCard,optimizeImageHTML} from './content-render.mjs';
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
export const fingerprint=value=>crypto.createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
export const sourceFingerprint=post=>fingerprint(Object.fromEntries(['id','slug','category','status','title','summary','author','published_at','updated_at','content','details','thumbnail_path','thumbnail_alt','seo_title','seo_description'].map(k=>[k,post[k]??null])));
export const isPublicSource=(post,now=Date.now())=>post.status==='published'&&['research-insight','research-data'].includes(post.category)&&(!post.published_at?undatedMigratedSlugs.includes(post.slug):Number.isFinite(Date.parse(post.published_at))&&Date.parse(post.published_at)<=now);
export function translationState(post,draft,approval,now=Date.now()){
 if(!isPublicSource(post,now))return 'unavailable';
 if(!draft||draft.post_id!==post.id||draft.slug!==post.slug)return 'missing';
 if(draft.source_updated_at!==post.updated_at||draft.published_at!==post.published_at||draft.source_content_sha256!==crypto.createHash('sha256').update(JSON.stringify(post.content)).digest('hex'))return 'stale';
 if(!approval)return 'draft';
 if(approval.source_fingerprint!==sourceFingerprint(post)||approval.translation_fingerprint!==fingerprint(draft))return 'stale';
 if(approval.post_id!==post.id||approval.locale!=='en'||approval.slug!==post.slug||approval.status!=='approved'||approval.publish_approved!==true||!approval.reviewed_by?.trim()||!Number.isFinite(Date.parse(approval.reviewed_at))||Date.parse(approval.reviewed_at)>now)return 'draft';
 return 'approved';
}
function rawEnglishCard(post,title,summary,approved=false,state='missing'){
 let card=optimizeImageHTML(renderCard({...post,title,summary,details:{...post.details,card_title:title}}),post.details?.image_variants,true).replace('연구 인사이트','Research Insights').replace('연구자료','Research Resources').replace('자세히 보기',approved?'Read More':'Read in Korean');
 if(approved)card=card.replace('href="'+postUrl(post)+'"','href="/en'+postUrl(post)+'"');
 const notice=approved?'English translation':state==='stale'?'English translation requires review. Korean original.':'Korean original — English translation pending review';
 return card.replace('<div class="insight-card-footer">','<p>'+escape(notice)+'</p><div class="insight-card-footer">');
}
export function pendingMain(route,status='missing'){return '<main id="main"><section class="container section"><h1>Korean original</h1><p>'+(status==='stale'?'The English translation requires review after a source change.':'An approved English translation is not available for this page.')+'</p><a class="button" lang="ko" href="'+escape(route)+'">View the Korean Original</a><p><a href="/en/insights/">Back to Insights</a></p></section></main>';}
export function neutralDocument(shell,route,main){return shell.replace(/<main id="main">[\s\S]*?<\/main>/,()=>main).replace(/<title>[\s\S]*?<\/title>/g,'<title>Insights</title>').replace(/<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'').replace(/<link rel="canonical"[^>]*>/g,'').replace('</head>','<link rel="canonical" href="https://www.guc.co.kr/en'+escape(route)+'"></head>');}

export function englishCard(...args){return englishAccessibility(rawEnglishCard(...args));}
