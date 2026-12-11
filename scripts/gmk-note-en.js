(()=>{
 const grid=document.querySelector('#note-grid'),status=document.querySelector('#note-status'),retry=document.querySelector('#note-retry');if(!grid||!status||!retry)return;
 let posts=[],activeFilter='all';
 const el=(tag,text,className)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;};
 const terms={mushroom:['버섯'],mycelium:['균사','균사체'],gmk:['gmk'],food:['식품','건강']};
 function render(){
  const shown=posts.filter(p=>activeFilter==='all'||terms[activeFilter].some(term=>((p.sourceTitle||p.title)+' '+(p.sourceDescription||p.description)).toLocaleLowerCase('ko').includes(term)));grid.replaceChildren();
  for(const [index,p]of shown.entries()){
   const original=p.detailUrl||((p.importStatus==='ready'||p.slug==='hyphae-mycelium-mushrooms')?'/gmk-note/'+encodeURIComponent(p.slug)+'/':null);
   const href=original?'/en'+original:p.url;
   const card=el('article',null,'note-card'),a=el(href?'a':'div');if(href){a.href=href;a.setAttribute('aria-label',p.title+(original?' — Read research note':' — Korean original on Naver'));if(!original){a.lang='ko';a.rel='noopener noreferrer';}}
   const media=el('div',null,'note-media'),placeholder=el('span','GMK RESEARCH NOTE','note-placeholder');media.append(placeholder);
   if(p.image){if(['gmk-brain-research','gmk-natural-material','gmk-learning-journey','reading-mushrooms'].includes(p.slug))media.classList.add('note-media--contain');const img=el('img');img.alt=p.title+' — article image';img.width=800;img.height=500;img.loading=index<3?'eager':'lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.addEventListener('load',()=>placeholder.hidden=true);img.addEventListener('error',()=>{img.remove();placeholder.hidden=false},{once:true});img.src=p.image;media.append(img);}
   const content=el('div',null,'note-content');content.append(el('p','GMK Research Notes','note-category'),el('h2',p.title),el('p',p.description||'','note-summary'));
   if(p.date){const time=el('time',new Date(p.date).toLocaleDateString('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'}));time.dateTime=p.date;content.append(time);}
   content.append(el('span',original?'Read article →':'Read Korean original on Naver →','note-read'));a.append(media,content);card.append(a);grid.append(card);
  }
  status.textContent=shown.length?'GMK Research Notes: '+shown.length:'No research notes are available.';
 }
 async function load(){retry.hidden=true;grid.setAttribute('aria-busy','true');status.textContent='Loading research notes…';try{const response=await fetch('/en/note-feed.json',{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Feed unavailable');posts=(await response.json()).posts;render();}catch{grid.replaceChildren();status.textContent='Research notes could not be loaded. Please try again later.';retry.hidden=false;}finally{grid.setAttribute('aria-busy','false');}}
 document.querySelectorAll('[data-note-filter]').forEach(button=>button.addEventListener('click',()=>{activeFilter=button.dataset.noteFilter;document.querySelectorAll('[data-note-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));render();}));retry.addEventListener('click',load);load();
})();
