import resources from '../locales/en/pages.json' with {type:'json'};
import fs from 'node:fs';
import path from 'node:path';
import {sourceFingerprint,fingerprint,pendingMain,neutralDocument,translationState} from '../lib/insights-translations.mjs';
import {localizeHTML} from '../lib/i18n.mjs';
export function prepareEnglishInsights(root){
 const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
 const posts=read('content/en-review/source-posts.json'),drafts=read('content/en-review/import-draft.json'),{approvals}=read('content/translations/en-insights.json');
 if(!Array.isArray(approvals)||new Set(approvals.map(a=>a.post_id+':'+a.locale)).size!==approvals.length)throw new Error('Invalid/duplicate English approval records');
 for(const draft of drafts){const units=resources.pages['/insights/'+draft.slug+'/']?.units;if(fingerprint(draft.content?.units)!==fingerprint(units))throw new Error('Draft/template units mismatch: '+draft.slug);}
 const fixture=read('docs/i18n/fixture-build.json');if(fixture.some(f=>!f.sourceMainMatchesSnapshot))throw new Error('Source template drift');
 const runtime=path.join(root,'.cms-runtime/english-insights');fs.mkdirSync(runtime,{recursive:true});fs.mkdirSync(path.join(runtime,'review'),{recursive:true});
 const shell=localizeHTML(fs.readFileSync(path.join(root,'.cms-runtime/insights/index.html'),'utf8'),'/insights/','en',{review:false});
 fs.writeFileSync(path.join(runtime,'shell.html'),shell);
 const sourceFingerprints=Object.fromEntries(posts.map(p=>[p.id,sourceFingerprint(p)]));
 const templateFingerprints={};
 const statuses=posts.map(p=>{const draft=drafts.find(d=>d.post_id===p.id),approval=approvals.find(a=>a.post_id===p.id&&a.locale==='en');return {post_id:p.id,slug:p.slug,published_at:p.published_at,source_updated_at:p.updated_at,source_fingerprint:sourceFingerprint(p),translation_fingerprint:fingerprint(draft),state:translationState(p,draft,approval)};});
 for(const p of posts){const filename=path.join(root,'dist/en/insights',p.slug,'index.html');const html=fs.readFileSync(filename,'utf8').replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(_,raw)=>{const schema=JSON.parse(raw);function visit(v){if(!v||typeof v!=='object')return;if(v['@type']==='Article'){v.datePublished=p.published_at;v.dateModified=p.updated_at;}for(const child of Object.values(v))if(typeof child==='object')visit(child);}visit(schema);return '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';});templateFingerprints[p.id]=fingerprint(html);fs.writeFileSync(path.join(runtime,p.slug+'.html'),html);fs.writeFileSync(path.join(runtime,'review',p.slug+'.html'),html);}
 fs.writeFileSync(path.join(runtime,'bundle.json'),JSON.stringify({drafts,approvals,sourceFingerprints,templateFingerprints}));
 for(const status of statuses){status.template_fingerprint=templateFingerprints[status.post_id];const approval=approvals.find(a=>a.post_id===status.post_id&&a.locale==='en');if(status.state==='approved'&&approval.template_fingerprint!==status.template_fingerprint)status.state='stale';}
 fs.copyFileSync(path.join(root,'dist/en/insights/index.html'),path.join(runtime,'review/index.html'));
 const publicFiles=[];
 function protect(dir){if(!fs.existsSync(dir))return;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())protect(f);else if(e.name.endsWith('.html')){const route='/'+path.relative(path.join(root,'dist'),f).replaceAll(path.sep,'/').replace(/index\.html$/,'').replace(/\.html$/,'/');fs.writeFileSync(f,neutralDocument(shell,route.slice(3),pendingMain(route.slice(3),'missing')));publicFiles.push(f);}}}
 protect(path.join(root,'dist/en/insights'));protect(path.join(root,'dist/en/newsroom'));
 const home=path.join(root,'dist/en/home-insights.json');fs.writeFileSync(home,JSON.stringify({html:'',count:0,source:'runtime-approval-required'}));publicFiles.push(home);
 if(process.env.VERCEL)for(const f of publicFiles)fs.unlinkSync(f);
 fs.mkdirSync(path.join(root,'docs/i18n/insights-connection'),{recursive:true});
 fs.writeFileSync(path.join(root,'docs/i18n/insights-connection/translation-status.json'),JSON.stringify(statuses,null,2)+'\n');
 console.log('English Insights: approval gate prepared; '+statuses.filter(s=>s.state==='approved').length+' approved; review drafts private; Vercel static bypass removed='+Boolean(process.env.VERCEL));
}
