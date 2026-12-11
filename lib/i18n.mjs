import {englishInstitutionWording} from './english-institutions.mjs';
import {approvedGMKName,englishAccessibility,englishPersonalNames} from './approved-wording.mjs';
import ko from '../locales/ko.json' with {type:'json'};
import en from '../locales/en.json' with {type:'json'};
import zh from '../locales/zh-CN.json' with {type:'json'};
import ja from '../locales/ja.json' with {type:'json'};
import {applyEnglishReview,reviewNotice} from './english-review.mjs';
import {hasEnglishPage,previousEnglishPageRoutes} from './language-availability.mjs';
import {companyConfirmations} from './company-confirmations.mjs';
export const messages={ko,en,'zh-CN':zh,ja};
export const prefixes={ko:'',en:'/en','zh-CN':'/zh-cn',ja:'/ja'};
export function parseLocale(pathname){
 for(const [locale,prefix] of Object.entries(prefixes))if(prefix&&(pathname===prefix||pathname.startsWith(prefix+'/')))return {locale,path:pathname.slice(prefix.length)||'/'};
 return {locale:'ko',path:pathname};
}
export function localeURL(url,locale){
 if(!url.startsWith('/')||url.startsWith('//'))return url;
 const match=url.match(/^([^?#]*)(.*)$/);return prefixes[locale]+parseLocale(match[1]).path+match[2];
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const currentRoute=route=>['/business/ingredients/gmk/','/business/ingredients/liquid/'].includes(route)?'/business/ingredients/':route;
export function languageSelector(route,locale){
 const original=currentRoute(route==='404'?'/':route);
 const korean=`<a href="${esc(original)}" lang="ko" hreflang="ko" ${locale==='ko'?'aria-current="true"':''}>한국어</a>`;
 const english=(['ko','en'].includes(locale)?hasEnglishPage(original):previousEnglishPageRoutes.has(original))?`<a href="${esc(localeURL(original,'en'))}" lang="en" hreflang="en" ${locale==='en'?'aria-current="true"':''}>EN</a>`:'<span class="translation-pending" aria-label="English translation pending">EN · 번역 준비 중</span>';
 return `<div class="language-selector" aria-label="${esc(messages[locale].system.language)}">${korean}<span aria-hidden="true">·</span>${english}</div>`;
}
function translateFragment(html,locale){const target=messages[locale];return html.split(/(<[^>]+>)/g).map((part,i)=>{
 if(i%2)return part;
 const trimmed=part.trim();for(const group of ['nav','common','footer','system'])for(const [key,value] of Object.entries(ko[group]))if(trimmed===value)return part.replace(value,esc(target[group][key]??value));return part;
}).join('');}
export function localizeHTML(html,route,locale='ko',options={}){
 const data=messages[locale];
 html=companyConfirmations(html,route,locale);
 if(locale==='en'&&options.review!==false)html=applyEnglishReview(html,route).html;
 html=html.replace(/<div class="language-selector"[\s\S]*?<\/div>/g,'');
 html=html.replace('</nav><button class="menu-toggle"',languageSelector(route,locale)+'</nav><button class="menu-toggle"');
 if(!html.includes('/i18n.css'))html=html.replace('</head>','<link rel="stylesheet" href="/i18n.css"><script src="/i18n-switch.js" defer></script></head>');
 if(locale!=='ko'){
  html=html.replace(/<html lang="ko">/,`<html lang="${locale}">`);
  html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(tag,raw)=>{
   const schema=JSON.parse(raw);function visit(value){if(!value||typeof value!=='object')return;if(value['@type']==='WebPage'||value['@type']==='Article'){value.inLanguage=locale;for(const key of ['url','@id','mainEntityOfPage'])if(typeof value[key]==='string'&&value[key].startsWith('https://www.guc.co.kr/'))value[key]='https://www.guc.co.kr'+localeURL(value[key].slice('https://www.guc.co.kr'.length),locale);}for(const child of Object.values(value))if(typeof child==='object')visit(child);}visit(schema);return `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`;
  });
  if(route==='404')html=translateFragment(html,locale);
  html=html.replace(/<header\b[\s\S]*?<\/header>|<footer\b[\s\S]*?<\/footer>|<a\b[^>]*class="[^"]*(?:button|text-link|skip)[^"]*"[^>]*>[\s\S]*?<\/a>/g,part=>translateFragment(part,locale));
  if(locale==='en')html=html.replace(/aria-label="([^"]*)"/g,(tag,label)=>{for(const group of ['nav','common','system'])for(const [key,value] of Object.entries(ko[group])){if(label===value)return 'aria-label="'+esc(data[group][key]??value)+'"';if(group==='nav'&&label===value+' 하위 메뉴')return 'aria-label="'+esc(data[group][key]??value)+' submenu"';}return tag;});
  html=html.replace(/href="(\/[^"\s]*)"/g,(tag,href)=>{
   if(/^\/(?:api|assets|admin)(?:\/|\?|$)/.test(href)||/\.[a-z0-9]+(?:\?|$)/i.test(href))return tag;
   const original=currentRoute(parseLocale(href.split(/[?#]/)[0]).path);
   const suffix=href.slice(href.split(/[?#]/)[0].length);
   if(locale==='en'&&!hasEnglishPage(original))return `href="${esc(original+suffix)}" lang="ko"`;
   return `href="${esc(localeURL(original+suffix,locale))}"`;
  });
  // Selector links already point to their target languages.
  html=html.replace(/<div class="language-selector"[\s\S]*?<\/div>/,languageSelector(route,locale));
  if(route==='/'&&locale!=='en')html=html.replace(/(<section class="home-hero"[\s\S]*?<h1>)[\s\S]*?<\/h1>/,`$1${esc(data.home.hero.title).replaceAll('\n','<br>')}</h1>`).replace(/(<section class="home-hero"[\s\S]*?<\/h1>\s*<p>)[\s\S]*?<\/p>/,`$1${esc(data.home.hero.description)}</p>`);
  html=html.replace(/<meta name="robots"[^>]*>/g,'<meta name="robots" content="noindex,follow">');
  html=html.replace(/(<meta property="og:locale" content=")[^"]*/,`$1${locale.replace('-','_')}`);
  if(data.metadata[route]){const meta=data.metadata[route];html=html.replace(/<title>[\s\S]*?<\/title>/,`<title>${esc(meta.title)}</title>`).replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g,`$1${esc(meta.description)}`).replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g,`$1${esc(meta.title)}`);}
  html=html.replace(/(<link rel="canonical" href="|<meta property="og:url" content=")https:\/\/www\.guc\.co\.kr[^" ]*/g,`$1https://www.guc.co.kr${localeURL(route,locale)}`);
 }
 if(locale==='en'&&route!=='404'){
  if(data.metadata[route])html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(_,raw)=>{const schema=JSON.parse(raw),meta=data.metadata[route];const visit=value=>{if(!value||typeof value!=='object')return;if(value['@type']==='WebPage'){value.name=meta.title;value.description=meta.description;}if(value['@type']==='Article'){value.headline=meta.title;value.description=meta.description;}for(const child of Object.values(value))if(typeof child==='object')visit(child);};visit(schema);return '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';});
  html=html.replace(/<main id="main">/,()=>'<main id="main">'+reviewNotice(currentRoute(route)));
  html=html.replace('src="/home-insights.js"','src="/home-insights-en.js"').replace('src="/press.js"','src="/press-en.js"').replace('</head>','<script src="/english-review-ui.js" defer></script></head>');
 }
 // Draft locales remain noindex until body translations receive editorial approval.
 html=html.replace(/<link rel="alternate" hreflang="[^"]+"[^>]*>/g,'');
 if(route!=='404')html=html.replace('</head>',['ko',...((['ko','en'].includes(locale)?hasEnglishPage(route):previousEnglishPageRoutes.has(route))?['en']:[])].map(key=>`<link rel="alternate" hreflang="${key}" href="https://www.guc.co.kr${esc(localeURL(currentRoute(route),key))}">`).join('')+`<link rel="alternate" hreflang="x-default" href="https://www.guc.co.kr${esc(currentRoute(route))}"></head>`);
 if(locale==='en')html=html.replace(/<footer\b[\s\S]*?<\/footer>/g,footer=>footer.replaceAll('대표:','Representative:').replaceAll('사업자등록번호:','Business Registration No.:').replaceAll('충남 천안시 동남구 충절로 252, 2층','2F, 252 Chungjeol-ro, Dongnam-gu, Cheonan-si, Chungcheongnam-do, Republic of Korea'));
 return locale==='en'?englishInstitutionWording(approvedGMKName(englishPersonalNames(englishAccessibility(html)),route),route):locale==='ko'?approvedGMKName(html,route):html;
}
