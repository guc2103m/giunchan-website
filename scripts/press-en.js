if(location.hash==='#press'||new URL(location.href).searchParams.get('category')==='press')location.replace('/en/newsroom/');
(() => {
 const panel=document.getElementById('research-panel');if(!panel)return;
 const cards=[...panel.querySelectorAll('#article-list > .insight-card')],nav=panel.querySelector('.research-pagination'),status=panel.querySelector('.research-page-status');
 const pageSize=9,total=Math.max(1,Math.ceil(cards.length/pageSize));
 const render=(page,move=false)=>{
  const current=Math.max(1,Math.min(total,page));cards.forEach((card,i)=>{card.hidden=i<(current-1)*pageSize||i>=current*pageSize;});nav.hidden=total<=1;nav.replaceChildren();nav.setAttribute('aria-label','Research Resources Pages');
  const button=(label,page,disabled=false,active=false)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.setAttribute('aria-label',label+' Page');if(active)b.setAttribute('aria-current','page');b.addEventListener('click',()=>{const url=new URL(location.href);url.searchParams.set('researchPage',page);url.hash='research';history.pushState(null,'',url);render(page,true);});nav.append(b);};
  if(total>1){button('Previous',current-1,current===1);for(let i=1;i<=total;i++)button(String(i),i,false,i===current);button('Next',current+1,current===total);}
  status.textContent=cards.length?`${cards.length} Resources · Page ${current} / ${total}`:'No research resources are available.';
  if(move){panel.scrollIntoView({block:'start'});nav.querySelector('[aria-current=page]')?.focus({preventScroll:true});}
 };
 const fromURL=()=>render(Number.parseInt(new URL(location.href).searchParams.get('researchPage'),10)||1);window.addEventListener('popstate',fromURL);fromURL();
})();
