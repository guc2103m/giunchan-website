import fs from 'node:fs';
import {publicationSettings,publishedRoutes,publicationState} from '../lib/english-publication.mjs';
const manifest=JSON.parse(fs.readFileSync('.cms-runtime/english-pages/manifest.json','utf8'));
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
const approved=publishedRoutes(manifest);
const report={enabled:publicationSettings.enabled,approvedRoutes:approved,approvals:publicationSettings.approvals.length,globalNoindex:config.headers.some(h=>h.source==='/:path*'&&h.headers.some(v=>v.key==='X-Robots-Tag'&&v.value.includes('noindex'))),blocked:Object.keys(manifest.pages).filter(r=>!approved.includes(r)).map(route=>({route,...publicationState(route,manifest)}))};
// No approval records or deployment settings are written by this command.
console.log(JSON.stringify(report,null,2));
if(process.argv.includes('--require-public')&&(!report.enabled||!approved.length||report.globalNoindex))process.exitCode=1;
