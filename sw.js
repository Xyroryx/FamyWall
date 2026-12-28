/* Hilft FamyWall auf dem Handy: Seite auch ohne Netz öffnen, Fotos mit Anmeldung laden und merken. */
const SHELL='fw-shell-v1',FILES=['./','index.html','shim.js','cloud.js','figtree.ttf','urbanist.ttf','icon.png','manifest.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('fw-shell')&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function photo(req,id){
 const box=await caches.open('fw-blobs'),hit=await box.match('/_blob/'+id);if(hit)return hit;
 try{const a=await caches.open('fw-auth'),t=await(await a.match('/__fw_token'))?.json();if(!t?.t)return new Response('',{status:404});
  const r=await fetch(t.u+'/storage/v1/object/authenticated/fotos/'+id+'.jpg',{headers:{Authorization:'Bearer '+t.t,apikey:t.k||''}});
  if(!r.ok)return new Response('',{status:404});
  const b=new Response(await r.blob(),{headers:{'Content-Type':'image/jpeg','Cache-Control':'max-age=31536000'}});await box.put('/_blob/'+id,b.clone());return b}
 catch{return new Response('',{status:404})}}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 const m=u.pathname.match(/\/_blob\/([a-z0-9]{8,40})$/);if(m){e.respondWith(photo(e.request,m[1]));return}
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 // Erst das Netz (damit Updates sofort ankommen), ohne Netz der letzte Stand
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(SHELL).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
