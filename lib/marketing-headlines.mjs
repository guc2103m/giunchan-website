import headlines from '../locales/en/marketing-headlines.json' with {type:'json'};
import {bodyUnits} from './copyedit-english.mjs';
import {applyUnits,hash} from './review-html.mjs';
export {headlines};
const text=(tree,node)=>tree.text(node).replace(/\s+/g,' ').trim();
// These route-scoped headings run after editorial copyediting. Neither earlier
// copyedit guards nor original Korean, facts, product names or SEO are rewritten.
export function marketingHeadlines(html,source,route,settings=headlines){
 const items=settings.pages[route]||[];if(!items.length)return html;
 const ko=bodyUnits(source),en=bodyUnits(html),units=[];
 for(const item of items){
  const original=ko.nodes[item.index],translated=en.nodes[item.index];
  if(!original||!translated||!/^h[1-6]$/.test(translated.tag)||translated.tag!==item.tag||original.tag!==item.tag||hash(text(ko.tree,original))!==item.sourceHash||hash(text(en.tree,translated))!==item.beforeHash)throw Error('Marketing headline source drift: '+route+' #'+item.id);
  if(/<(?:img|input|select|textarea|video|iframe)\b/i.test(html.slice(translated.innerStart,translated.innerEnd)))throw Error('Marketing headline contains protected media or controls');
  units.push({key:route+'#'+item.id,selector:translated.path,source:text(en.tree,translated),value:item.value});
 }
 const result=applyUnits(html,units);if(result.stale.length||result.applied!==items.length)throw Error('Marketing headline application mismatch: '+route);
 return result.html;
}
