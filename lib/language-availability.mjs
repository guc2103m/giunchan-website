import pages from '../locales/en/pages.json' with {type:'json'};
import products from '../locales/en/product-wording.json' with {type:'json'};
import currentRoutes from '../content/english/routes.json' with {type:'json'};
import fs from 'node:fs';
import path from 'node:path';
import {publicationState} from './english-publication.mjs';

export const englishPageRoutes=new Set(currentRoutes);
export const previousEnglishPageRoutes=new Set([...Object.keys(pages.pages).filter(route=>!route.startsWith('/insights/')),...Object.keys(products),'/insights/']);
export function hasEnglishPage(route){
 if(!englishPageRoutes.has(route))return false;
 if(process.env.VERCEL_ENV!=='production'||process.env.ENGLISH_TEMPLATE_BUILD==='1')return true;
 try{return publicationState(route,JSON.parse(fs.readFileSync(path.resolve('.cms-runtime/english-pages/manifest.json'),'utf8'))).public;}catch{return false;}
}
