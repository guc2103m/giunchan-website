import dictionary from '../locales/en/full-content.json' with {type:'json'};
import blocks from '../locales/en/full-blocks.json' with {type:'json'};
import {readHTML} from './review-html.mjs';
import {decodeHTML} from 'entities';
import {escapeHTML} from './review-html.mjs';
export const hasKorean=s=>/[가-힣]/.test(s);
export const translationKey=s=>decodeHTML(s).trim();
export function englishText(value){const k=translationKey(value);return dictionary[k]??value;}
// Offset/string-token replacements preserve every source tag, URL, image and inline element.
export function fullEnglish(html){
 const tree=readHTML(html),changes=[];
 for(const n of tree.nodes){const inner=html.slice(n.innerStart,n.innerEnd);if(Object.hasOwn(blocks,inner))changes.push({start:n.innerStart,end:n.innerEnd,value:blocks[inner]});}
 const chosen=[];for(const c of changes.sort((a,b)=>a.start-b.start||b.end-a.end))if(!chosen.some(x=>c.start<x.end&&c.end>x.start))chosen.push(c);
 for(const c of chosen.reverse())html=html.slice(0,c.start)+c.value+html.slice(c.end);
 const protectedParts=[];
 html=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,tag=>{
  if(/^<script[^>]*type="application\/ld\+json"/.test(tag)){
   const raw=tag.replace(/^<script[^>]*>/,'').replace(/<\/script>$/,'');
   try{const visit=v=>typeof v==='string'?englishText(v):Array.isArray(v)?v.map(visit):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,visit(x)])):v;tag=tag.replace(raw,JSON.stringify(visit(JSON.parse(raw))).replaceAll('<','\\u003c'));}catch{}
  }
  const key='FULLENPROTECTED'+protectedParts.length+'END';protectedParts.push(tag);return key;
 });
 html=html.split(/(<[^>]+>)/g).map((part,i)=>{
  if(i%2)return part.replace(/\b(alt|title|aria-label|placeholder|content|data-title)=("([^"]*)"|'([^']*)')/g,(all,key,q,a,b)=>{
   const source=a??b;if(!hasKorean(source))return all;
   const translated=englishText(source);return key+'="'+escapeHTML(translated)+'"';
  });
  if(!hasKorean(part))return part;
  const key=translationKey(part),translated=dictionary[key];
  return translated===undefined?part:part.replace(part.trim(),escapeHTML(translated));
 }).join('');
 return html.replace(/FULLENPROTECTED(\d+)END/g,(_,index)=>protectedParts[+index]);
}
