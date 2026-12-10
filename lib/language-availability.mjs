import pages from '../locales/en/pages.json' with {type:'json'};
import products from '../locales/en/product-wording.json' with {type:'json'};

export const englishPageRoutes=new Set([...Object.keys(pages.pages).filter(route=>!route.startsWith('/insights/')),...Object.keys(products),'/insights/']);
export function hasEnglishPage(route){return englishPageRoutes.has(route);}
