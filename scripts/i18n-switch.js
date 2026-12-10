const languageLinks=[...document.querySelectorAll('.language-selector a')];
const baseURLs=new Map(languageLinks.map(link=>[link,new URL(link.href)]));
let revision=0;

function refreshLanguageLinks(){
 const current=++revision;
 const fragment=location.hash;
 let id;
 try{id=decodeURIComponent(fragment.slice(1));}catch{id='';}
 for(const link of languageLinks){
  const target=baseURLs.get(link);
  link.href=target.pathname+location.search;
  if(!fragment||!id)continue;
  if(target.pathname===location.pathname){
   if(document.getElementById(id))link.hash=fragment;
   continue;
  }
  fetch(target.pathname,{method:'GET',credentials:'same-origin'})
   .then(response=>response.ok?response.text():'')
   .then(html=>{
    if(current!==revision)return;
    const page=new DOMParser().parseFromString(html,'text/html');
    if(page.getElementById(id))link.hash=fragment;
   })
   .catch(()=>{});
 }
}

refreshLanguageLinks();
addEventListener('hashchange',refreshLanguageLinks);
addEventListener('popstate',refreshLanguageLinks);
