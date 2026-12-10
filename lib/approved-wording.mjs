import {readHTML,escapeHTML} from './review-html.mjs';
import labels from '../locales/en/accessibility.json' with {type:'json'};
// D01 authorizes this company-owned definition only, never a global biological-term replacement.
export function approvedGMKName(html,route){
 if(!['/rnd/gmk/','/insights/gmk-material/'].includes(route))return html;
 const tree=readHTML(html),changes=[];
 for(const n of tree.nodes){if(n.tag!=='p')continue;let parent=n,protectedText=false;while(parent){if(['blockquote','q','cite'].includes(parent.tag)||/ref|citation|source/.test(parent.attrs?.id||''))protectedText=true;parent=parent.parent;}if(protectedText)continue;
 const inner=html.slice(n.innerStart,n.innerEnd);
 const text=tree.text(n).trim();const definition=text.startsWith('‘GMK’는 Giunchan Mycelia of Korea의 머리글자')||text.startsWith('‘GMK’ is formed from the initials of ‘Giunchan Mycelia of Korea’');const updated=definition?inner.replace('Giunchan Mycelia of Korea','Giunchan Mycelium of Korea'):inner;
 if(updated!==inner)changes.push({start:n.innerStart,end:n.innerEnd,value:updated});}
 for(const c of changes.sort((a,b)=>b.start-a.start))html=html.slice(0,c.start)+c.value+html.slice(c.end);return html;
}
export function englishAccessibility(html){return html.replace(/\b(alt|aria-label)="([^"]*)"/g,(tag,key,value)=>{const decoded=readHTML('<img '+key+'="'+value+'">').nodes[0].attrs[key];return Object.hasOwn(labels,decoded)?key+'="'+escapeHTML(labels[decoded])+'"':tag;});}

// Existing IR spellings supplied by the user; only visible names and accessibility attributes.
export function englishPersonalNames(html){const names={"박종례":"Park Jong-Yea","이남욱":"Lee Nam-Uk","장신환":"Jang Shin-hwan","전용하":"Chun Yong-Ha","유영춘":"Yoo Young-chun","김기동":"Kim Ki-dong"};const rename=s=>{for(const [ko,en]of Object.entries(names))s=s.replaceAll(ko,en);return s;};const tree=readHTML(html),changes=[];for(const n of tree.nodes){if(['script','style'].includes(n.tag))continue;let at=n.innerStart;for(const c of [...n.children,{start:n.innerEnd,end:n.innerEnd}]){const text=html.slice(at,c.start),value=rename(text);if(text!==value)changes.push({start:at,end:c.start,value});at=c.end;}const open=html.slice(n.start,n.innerStart),value=open.replace(/\b(alt|aria-label)="([^"]*)"/g,(_,key,text)=>key+'="'+rename(text)+'"');if(open!==value)changes.push({start:n.start,end:n.innerStart,value});}for(const c of changes.sort((a,b)=>b.start-a.start))html=html.slice(0,c.start)+c.value+html.slice(c.end);return html;}
