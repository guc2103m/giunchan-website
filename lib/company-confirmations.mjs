import {readHTML,escapeHTML} from './review-html.mjs';
export const confirmedStatusKO='GMK®추출물은 건강기능식품 개별인정형 원료로 신청되어, 현재 식품의약품안전처의 검토가 진행 중입니다.';
export const confirmedStatusEN='An application for individual recognition of GMK® extract as a functional ingredient for health functional foods has been submitted and is currently under review by Korea’s Ministry of Food and Drug Safety (MFDS).';
// Company confirmation, 2026-12-10. No regulatory notice or registry was inspected.
// Historical newsroom reports, citations, dates and career titles are outside this override.
const currentRoutes=new Set(['/','/company/','/company/history/','/rnd/','/rnd/evidence/','/business/ingredients/extract/','/ir/','/insights/human-study-and-approval/']);
const replacements=new Map([
 ['기운찬은 GMK®와 GMK®추출물에 관한 전임상·안전성 연구를 이어 왔으며, GMK®추출물의 인지기능 관련 인체적용시험을 완료했습니다. 현재 건강기능식품 개별인정형 원료 인정을 위한 절차를 진행하고 있습니다.','기운찬은 GMK®와 GMK®추출물에 관한 전임상·안전성 연구를 이어 왔으며, GMK®추출물의 인지기능 관련 인체적용시험을 완료했습니다. '+confirmedStatusKO],
 ['복합배양·발효 기술을 고도화하고, 인체적용시험과 학술연구를 통해 과학적 근거를 축적합니다. 현재 식품 원료·제품 사업을 이어가며 GMK®추출물의 건강기능식품 원료 인정 절차를 진행하고 있습니다. 제약·화장품·동물사료 등은 향후 적용 가능성을 검토하는 분야입니다.','복합배양·발효 기술을 고도화하고, 인체적용시험과 학술연구를 통해 과학적 근거를 축적합니다. 현재 식품 원료·제품 사업을 이어가고 있습니다. '+confirmedStatusKO+' 제약·화장품·동물사료 등은 향후 적용 가능성을 검토하는 분야입니다.'],
 ['GMK®추출물의 인지기능 관련 인체적용시험을 완료하고, 건강기능식품 개별인정형 원료 인정을 위한 절차를 진행하고 있습니다.','GMK®추출물의 인지기능 관련 인체적용시험을 완료했습니다. '+confirmedStatusKO],
 ["기운찬은 GMK의 '인지기능개선'에 대한 세포 시험과 동물시험에서 확인한 연구 결과를 인체적용시험으로 확장, 현재는 식약처 개별인정형 원료 인정을 위한 절차를 수행하고 있습니다.","기운찬은 GMK의 '인지기능개선'에 대한 세포 시험과 동물시험에서 확인한 연구 결과를 인체적용시험으로 확장했습니다. "+confirmedStatusKO],
 ['식약처 ‘개별인정형 원료 인정’을 위한 절차를 수행하고 있습니다.',confirmedStatusKO],
 ['세포시험과 동물시험에서 인체적용시험으로 연구를 확장했으며, 현재 식약처 개별인정형 원료 인정을 위한 절차를 이어가고 있습니다.','세포시험과 동물시험에서 인체적용시험으로 연구를 확장했습니다. '+confirmedStatusKO],
 ['본 내용은 해당 인체적용시험의 결과 요약입니다. GMK® 추출물은 건강기능식품 개별인정형 원료 인정 절차가 진행 중이며, 이 연구 결과가 원료의 기능성 인정이나 제품 효능을 의미하지는 않습니다.','본 내용은 해당 인체적용시험의 결과 요약입니다. '+confirmedStatusKO+' 이 연구 결과가 원료의 기능성 인정이나 제품 효능을 의미하지는 않습니다.'],
 ['기운찬은 GMK®추출물의 인지기능 관련 연구를 수행해 왔으며, 현재 개별인정형 원료 인정을 위한 절차를 진행하고 있습니다. 공급 용도와 기능성 표시 범위는 해당 인정 상태와 제품 유형에 따라 별도로 확인합니다.','기운찬은 GMK®추출물의 인지기능 관련 연구를 수행해 왔습니다. '+confirmedStatusKO+' 공급 용도와 기능성 표시 범위는 해당 인정 상태와 제품 유형에 따라 별도로 확인합니다.'],
 ['GMK®추출물의 인체적용시험 완료를 바탕으로 건강기능식품 개별인정형 원료 인정을 위한 절차를 진행하고 있습니다. 향후 인정 범위에 맞춘 B2B 원료 협력과 공급을 추진하고, 코그니칸 등 제품화 방향을 구체화할 계획입니다.',confirmedStatusKO+' 향후 인정 범위에 맞춘 B2B 원료 협력과 공급을 추진하고, 코그니칸 등 제품화 방향을 구체화할 계획입니다.'],
 ['기운찬은 그동안 축적한 연구 결과를 바탕으로 GMK® 추출물의 개별인정형 기능성 원료 인정 절차를 진행하고 있습니다.',confirmedStatusKO],
 ['※ GMK® 추출물은 이 글의 작성일 현재 식약처 개별인정 절차를 진행 중인 원료입니다. 최종 인정 여부와 인정되는 기능성 내용은 식약처의 심사 결과에 따라 결정됩니다.','※ '+confirmedStatusKO+' 최종 인정 여부와 인정되는 기능성 내용은 식약처의 심사 결과에 따라 결정됩니다.']
]);
export function companyConfirmations(html,route,locale='ko'){
 if(!['ko','en'].includes(locale))return html;
 if(route==='/company/')html=html.replaceAll('iMAS 미국','IMS USA').replaceAll('iMAS (U.S.)','IMS USA').replaceAll('Kapable F&C','Kapable R&C').replaceAll('Kapable F&amp;C','Kapable R&amp;C');
 if(!currentRoutes.has(route))return html;
 const tree=readHTML(html),changes=[];
 for(const node of tree.nodes){
  if(node.tag!=='p')continue;
  const text=tree.text(node).trim();
  const replacement=replacements.get(text);if(!replacement)continue;
  changes.push({start:node.innerStart,end:node.innerEnd,value:escapeHTML(replacement)});
 }
 for(const change of changes.sort((a,b)=>b.start-a.start))html=html.slice(0,change.start)+change.value+html.slice(change.end);
 return html;
}
