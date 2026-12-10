// Small offset-preserving reader for the project's generated HTML. It never
// serializes Korean pages; replacements address one verified element at a time.
import {decodeHTML} from 'entities';
import crypto from 'node:crypto';
export const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
export const escapeHTML=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const canonicalText=value=>decodeHTML(String(value)).normalize('NFC').replace(/<[^>]*>/g,'').replace(/^\s*(?:#{1,6}|>)\s*/,'').replace(/^\s*[QA]\.\s*/,'').replace(/[\s\u200b\u00a0]/g,'').replace(/[↗→↓]+$/,'');
const voidTags=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
export function readHTML(html){
 const root={tag:'root',children:[],start:0,innerStart:0,end:html.length,innerEnd:html.length,path:''};const stack=[root];const nodes=[];
 const token=/<\!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>/g;let match;
 while((match=token.exec(html))){const raw=match[0];if(raw.startsWith('<!'))continue;const closing=raw.startsWith('</');const tag=raw.match(/^<\/?([\w-]+)/)?.[1].toLowerCase();
  if(closing){const index=stack.findLastIndex(n=>n.tag===tag);if(index>0){for(let i=stack.length-1;i>=index;i--){stack[i].innerEnd=match.index;stack[i].end=token.lastIndex;}stack.length=index;}continue;}
  const parent=stack.at(-1);const attrs={};for(const a of raw.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[a[1]]=decodeHTML(a[2]??a[3]??a[4]);
  const index=parent.children.length;const node={tag,attrs,parent,children:[],start:match.index,innerStart:token.lastIndex,innerEnd:token.lastIndex,end:token.lastIndex,path:parent.path+'/'+tag+'['+index+']'};parent.children.push(node);nodes.push(node);
  if(['script','style'].includes(tag)){const end=html.indexOf('</'+tag,token.lastIndex);if(end>=0){node.innerEnd=end;node.end=html.indexOf('>',end)+1;token.lastIndex=node.end;}continue;}
  if(!voidTags.has(tag)&&!raw.endsWith('/>'))stack.push(node);
 }
 const text=node=>decodeHTML(html.slice(node.innerStart,node.innerEnd).replace(/<br\s*\/?>/gi,' ').replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,''));
 return {root,nodes,text,html};
}
export function superscript(text){return escapeHTML(text).replaceAll('\n','<br>').replaceAll('GMK®','<span class="no-break">GMK<sup class="registered-mark">®</sup></span>');}
export function applyUnits(html,units){
 const tree=readHTML(html);const byPath=new Map(tree.nodes.map(node=>[node.path,node]));const changes=[];const stale=[];
 for(const unit of units){const node=byPath.get(unit.selector);if(!node){stale.push(unit.key);continue;}
  const current=unit.attribute?node.attrs[unit.attribute]:tree.text(node);
  if(canonicalText(current)!==canonicalText(unit.source)){stale.push(unit.key);continue;}
  if(unit.preserveMedia){changes.push({start:node.children.at(-1)?.end??node.innerStart,end:node.innerEnd,value:superscript(unit.value)});continue;}
  if(unit.attribute){const existing=changes.find(c=>c.start===node.start&&c.end===node.innerStart);const opening=existing?.value??html.slice(node.start,node.innerStart);const attribute=unit.attribute;const re=new RegExp('('+attribute+'=")[^"]*(")');const updated=opening.replace(re,(_,a,b)=>a+escapeHTML(unit.value)+b);if(existing)existing.value=updated;else changes.push({start:node.start,end:node.innerStart,value:updated});}
  else {
   const inner=html.slice(node.innerStart,node.innerEnd);const decorative=[...inner.matchAll(/<(?:span|i)\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/(?:span|i)>/g)].map(m=>m[0]).join('');
   const value=unit.value.replace(/\s*[↗→↓]\s*$/,'');
   let translated=superscript(value);
   for(const time of inner.matchAll(/(<time\b[^>]*>)([^<]+)(<\/time>)/g)){const date=new Date(time[2].trim().replaceAll('.','-'));if(!Number.isNaN(date.valueOf())){const label=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(date);if(translated.includes(label))translated=translated.replace(label,time[1]+label+time[3]);else if(translated.includes(time[2]))translated=translated.replace(time[2],time[0]);}}
   // Reference links keep their exact original href and source numbering.
   for(const anchor of inner.matchAll(/(<a\b[^>]*>)([\s\S]*?)(<\/a>)/g)){
    const source=decodeHTML(anchor[2].replace(/<[^>]*>/g,''));
    const label=source.replace(/\[출처 (\d+)\]/g,'[Source $1]').replace(/^특허 정보$/,'Patent Information').replace(/^원문$/,'Original Source').replace(/^원본 영상 열기$/,'Open Original Video');
    const link=anchor[1]+escapeHTML(label)+anchor[3];
    if(translated.includes(escapeHTML(label)))translated=translated.replace(escapeHTML(label),link);else translated+=' '+link;
   }
   if(/^\s*<strong>/.test(inner)&&translated.includes(':'))translated=translated.replace(/^([^:]+:)/,'<strong>$1</strong>');
   if(['a','button'].includes(node.tag)&&/\b(?:button|text-link)\b/.test(node.attrs.class||''))translated='<span class="button-label">'+translated+'</span>';
   changes.push({start:node.innerStart,end:node.innerEnd,value:translated+(decorative||(/[↗→↓]\s*$/.test(unit.value)?' <span aria-hidden="true">'+unit.value.trim().at(-1)+'</span>':''))});
  }
 }
 // Attribute updates on the same opening tag are combined before this function
 // is called; content updates may not overlap a more specific translated child.
 changes.sort((a,b)=>a.start-b.start||b.end-a.end);const selected=[];
 for(const change of changes)if(!selected.some(c=>change.start<c.end&&change.end>c.start))selected.push(change);
 for(const change of selected.reverse())html=html.slice(0,change.start)+change.value+html.slice(change.end);
 return {html,stale,applied:selected.length};
}
