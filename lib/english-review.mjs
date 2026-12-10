import productWording from '../locales/en/product-wording.json' with {type:'json'};
import resources from '../locales/en/pages.json' with {type:'json'};
import {applyUnits,escapeHTML} from './review-html.mjs';
export const englishReviewRoutes=Object.keys(resources.pages);
export function applyEnglishReview(html,route){
 const page=resources.pages[route];if(!page)return productWording[route]?applyUnits(html,productWording[route]):{html,stale:[],applied:0};
 return applyUnits(html,page.units);
}
export function reviewNotice(route){
 const page=resources.pages[route];const source=page?.sourcePost;
 if(productWording[route])return `<aside class="english-review-notice" aria-label="Translation review status"><b>English product wording — local review</b><p>Product names and selected descriptions are available in English. <a href="${escapeHTML(route)}" lang="ko">View the Korean Original</a></p></aside>`;
 return `<aside class="english-review-notice" aria-label="Translation review status"><b>${page?'English translation draft — local review':'Korean original — translation pending'}</b><p>${page?'Unconfirmed names, research details, regulatory wording, and Korean text inside media remain subject to review.':'This page is currently available in Korean. Common navigation is in English.'} <a href="${escapeHTML(route)}" lang="ko">View the Korean Original</a></p>${source?`<small>Source updated: <time datetime="${escapeHTML(source.updated_at)}">${escapeHTML(source.updated_at)}</time>. Local read-only snapshot: 2026-10-09. Original publication and update dates are unchanged.</small>`:''}</aside>`;
}
export function translationCoverage(){return Object.fromEntries(Object.entries(resources.pages).map(([route,page])=>[route,{units:page.units.length,status:page.status,sourcePost:page.sourcePost}]));}
