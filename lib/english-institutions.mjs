import config from '../locales/en/institutions.json' with {type:'json'};
import {readHTML,escapeHTML} from './review-html.mjs';
// Company-name fields only; preserve quoted titles, URLs, dates and source data.
export function englishInstitutionWording(html,route){
 html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(_,raw)=>{const schema=JSON.parse(raw);const visit=v=>{if(!v||typeof v!=='object')return;if(['Organization','WebSite'].includes(v['@type'])&&v.name==='주식회사 기운찬')v.name=config.companyName;for(const child of Object.values(v))if(child&&typeof child==='object')visit(child);};visit(schema);return '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';});
 html=html.replace('<meta property="og:site_name" content="주식회사 기운찬">','<meta property="og:site_name" content="'+config.companyName+'">');
 if(route==='/company/')html=html.replace(/\b(alt|aria-label)="([^"]*)"/g,(tag,key,value)=>{const original=readHTML('<img '+key+'="'+value+'">').nodes[0].attrs[key];if(original.includes('건양대학교 의과대학원'))return tag;let translated=original;for(const [ko,en]of Object.entries(config.names))translated=translated.replaceAll(ko,en);return translated===original?tag:key+'="'+escapeHTML(translated)+'"';});
 return html;
}
