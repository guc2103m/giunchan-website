for(const link of document.querySelectorAll('.language-selector a')){
 const target=new URL(link.href);
 // Tracking and review query parameters are valid on corresponding page routes.
 target.search=location.search;
 link.href=target.pathname+target.search;
 if(!location.hash)continue;
 if(target.pathname===location.pathname){link.hash=location.hash;continue;}
 const fragment=location.hash;
 fetch(target.pathname,{method:'GET',credentials:'same-origin'})
  .then(response=>response.ok?response.text():'')
  .then(html=>{
   const page=new DOMParser().parseFromString(html,'text/html');
   let id;try{id=decodeURIComponent(fragment.slice(1));}catch{return;}
   if(page.getElementById(id))link.hash=fragment;
  })
  .catch(()=>{});
}
