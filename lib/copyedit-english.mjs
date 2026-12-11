import data from '../locales/en/copyedit.json' with {type:'json'};
import {readHTML,applyUnits,hash,escapeHTML} from './review-html.mjs';
export const semanticTags=new Set(['h1','h2','h3','h4','h5','h6','p','li','dt','dd','td','th','summary','label','button','figcaption','caption','option']);
export function bodyUnits(html){
 const tree=readHTML(html),main=tree.nodes.find(n=>n.tag==='main')||tree.root;
 const nested=n=>n.children.some(c=>semanticTags.has(c.tag)||nested(c));
 return {tree,nodes:tree.nodes.filter(n=>n.start>=main.innerStart&&n.end<=main.innerEnd&&semanticTags.has(n.tag)&&!nested(n)&&tree.text(n).trim())};
}
export function refineEnglishText(text){
 let out=data.text[text]??text;
 out=out.replaceAll('코그니칸','Cognikhan').replaceAll('당차진액','Dangcha Essence').replaceAll('당차 진액','Dangcha Essence');
 return out;
}
function refineMarkup(html){
 const protectedParts=[];
 html=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,tag=>{
  if(/^<script[^>]*type="application\/ld\+json"/.test(tag)){
   const raw=tag.replace(/^<script[^>]*>/,'').replace(/<\/script>$/,'');
   const visit=(v,k='')=>typeof v==='string'?(/url|image|@id|contentUrl|embedUrl|thumbnail/i.test(k)?v:refineEnglishText(v)):Array.isArray(v)?v.map(x=>visit(x,k)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,visit(x,k)])):v;
   try{tag=tag.replace(raw,JSON.stringify(visit(JSON.parse(raw))).replaceAll('<','\\u003c'));}catch{}
  }
  const key='COPYEDITPROTECTED'+protectedParts.length+'END';protectedParts.push(tag);return key;
 });
 html=html.split(/(<[^>]+>)/g).map((part,i)=>{
  if(i%2)return part.replace(/\b(alt|title|aria-label|placeholder|content|data-title)=("([^"]*)"|'([^']*)')/g,(all,key,q,a,b)=>{const value=a??b;const next=refineEnglishText(value);return next===value?all:key+'="'+escapeHTML(next)+'"';});
  const value=part.trim(),next=refineEnglishText(value);return next===value?part:part.replace(value,escapeHTML(next));
 }).join('');
 return html.replace(/COPYEDITPROTECTED(\d+)END/g,(_,i)=>protectedParts[+i]);
}
export function copyeditEnglish(html,source,route){
 const ko=bodyUnits(source),en=bodyUnits(html),units=[],labelChanges=[];
 for(const item of data.pages[route]?.body||[]){
  const k=ko.nodes[item.index],n=en.nodes[item.index];
  const text=(tree,n)=>tree.text(n).replace(/\s+/g,' ').trim();
  if(!k||!n||hash(text(ko.tree,k))!==item.sourceHash||hash(text(en.tree,n))!==item.beforeHash)throw Error('Copyedit source drift: '+route+' #'+item.index);
  // Never flatten native form controls or media while editing their labels.
  const inner=html.slice(n.innerStart,n.innerEnd);
  if(n.tag==='label'&&/<(?:input|textarea)\b/i.test(inner)){
   const child=n.children.find(c=>en.tree.text(c).trim());
   if(child)units.push({key:route+'#'+item.index,selector:child.path,source:en.tree.text(child),value:item.value});
   else {const end=n.children[0]?.start??n.innerEnd;labelChanges.push({start:n.innerStart,end,value:escapeHTML(item.value)});}
   continue;
  }
  if(/<(?:input|select|textarea|img|video|source|iframe)\b/i.test(inner))throw Error('Copyedit requires a text-only node: '+route+' #'+item.index);
  const anchor=n.children.length===1&&n.children[0].tag==='a'&&text(en.tree,n)===text(en.tree,n.children[0])?n.children[0]:null;
  const target=anchor||n;
  units.push({key:route+'#'+item.index,selector:target.path,source:text(en.tree,target),value:item.value});
 }
 // Apply all offsets against the same input to retain form controls exactly.
 for(const c of labelChanges)units.push({key:'label',selector:en.nodes.find(n=>n.innerStart===c.start).path,source:en.tree.text(en.nodes.find(n=>n.innerStart===c.start)),value:c.value,preserveLabel:true});
 const ordinary=units.filter(u=>!u.preserveLabel);
 const applied=applyUnits(html,ordinary);if(applied.stale.length)throw Error('Stale copyedit: '+applied.stale.join(','));html=applied.html;
 if(labelChanges.length)for(const item of units.filter(u=>u.preserveLabel)){const updated=readHTML(html),n=updated.nodes.find(n=>n.path===item.selector);const end=n.children[0]?.start??n.innerEnd;html=html.slice(0,n.innerStart)+item.value+html.slice(end);}
 const meta=data.pages[route]?.metadata||{};
 const tree=readHTML(html),changes=[];
 for(const n of tree.nodes){const key=n.tag==='title'?'title':n.tag==='meta'?n.attrs.name||n.attrs.property:null;const type=key&&(/title$/.test(key)?'title':/description$/.test(key)?'description':null);if(!meta[type])continue;
  if(n.tag==='title')changes.push({start:n.innerStart,end:n.innerEnd,value:escapeHTML(meta[type])});
  else changes.push({start:n.start,end:n.innerStart,value:html.slice(n.start,n.innerStart).replace(/content="[^"]*"/,()=> 'content="'+escapeHTML(meta[type])+'"')});
 }
 for(const c of changes.sort((a,b)=>b.start-a.start))html=html.slice(0,c.start)+c.value+html.slice(c.end);
 return refineMarkup(html);
}
