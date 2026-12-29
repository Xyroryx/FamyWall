/* FamyWall auf dem Handy, online: alle Daten kommen aus dem Familien-Speicher. Läuft auch ohne Netz weiter und trägt Änderungen nach. */
{
const C=window.FWC,D={},L={},SN='fw-csnap',OB='fw-cout',CU='fw-ccur';
const ls=(k,x)=>{try{if(x===undefined)return JSON.parse(localStorage.getItem(k)||'null');x===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(x))}catch{return null}};
const nap=t=>new Promise(r=>setTimeout(r,t)),J=x=>JSON.stringify(x??null);
let out=ls(OB)||[],cur=ls(CU)||'',first,ready=new Promise(r=>first=r),off=0,sv,kick=()=>{};
/* Fotos über den Service Worker, mit Anmeldung, auch ohne Netz aus dem Zwischenspeicher */
const sw=navigator.serviceWorker;
const giveToken=async()=>{try{const t=C.on()?await C.token():'';const c=await caches.open('fw-auth');await c.put('/__fw_token',new Response(JSON.stringify({t,u:C.url,k:C.key})))}catch{}};
if(sw){sw.register('sw.js').then(()=>sw.ready).then(()=>{giveToken();if(!sw.controller&&!sessionStorage.getItem('fw-sw')){sessionStorage.setItem('fw-sw','1');location.reload()}}).catch(()=>{})}
C.onToken(()=>giveToken());

/* Anmelden: einmal pro Gerät mit dem Familien-Zugang */
function login(msg){
 const w=document.createElement('div');w.id='fwlogin';w.innerHTML=`<style>#fwlogin{position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:24px;background:linear-gradient(160deg,#4f7fd1,#9cc0ec 55%,#f3c58c);font:16px/1.45 Figtree,system-ui,sans-serif;color:#1c2539}#fwlogin form{width:min(380px,100%);display:grid;gap:14px;padding:28px 24px;border-radius:32px;background:linear-gradient(150deg,#ffffffe6,#fbf4ebd9);box-shadow:inset 0 1.5px 1px -.5px #fff,0 24px 60px #0b10304d;-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}#fwlogin i{width:72px;height:72px;border-radius:20px;background:#f6ede3 center/contain no-repeat url(icon.png);box-shadow:0 6px 18px #0b103033}#fwlogin h1{margin:6px 0 0;font:700 30px/1.1 Urbanist,Figtree,sans-serif}#fwlogin p{margin:0;color:#39405e}#fwlogin label{display:grid;gap:6px;font-weight:600;font-size:15px}#fwlogin input{min-height:52px;padding:0 16px;border-radius:18px;border:0;background:#1c25390f;font:inherit;color:inherit}#fwlogin button{min-height:54px;border:0;text-align:center;justify-content:center;border-radius:27px;background:#1c2539;color:#fff;font:600 17px Figtree,sans-serif}#fwlogin .e{color:#b3402b;font-weight:600}</style><form><i></i><h1>FamyWall</h1><p>Melde dich einmal mit eurem Familien-Zugang an. Danach bleibt das Handy angemeldet.</p><label>E-Mail<input name="e" type="email" autocomplete="username" required></label><label>Passwort<input name="p" type="password" autocomplete="current-password" required></label><p class="e" role="alert">${msg||''}</p><button>Anmelden</button></form>`;
 document.body.append(w);const f=w.querySelector('form'),E=w.querySelector('.e'),b=w.querySelector('button');
 f.onsubmit=async e=>{e.preventDefault();e.stopPropagation();b.disabled=true;b.textContent='Einen Moment …';E.textContent='';
  try{await C.login(f.e.value,f.p.value);location.reload()}
  catch(x){E.textContent=x.code==='offline'?'Keine Verbindung. Ist das Handy online?':'E-Mail oder Passwort stimmt nicht.';b.disabled=false;b.textContent='Anmelden'}}}
/* Abgemeldet: nichts auf dem Handy zurücklassen */
const bye=msg=>{for(const k in D)delete D[k];[SN,OB,CU].forEach(k=>ls(k,null));C.logout();caches.delete('fw-blobs').catch(()=>{});caches.delete('fw-auth').catch(()=>{});if(msg===undefined)location.reload();else login(msg)};

const bar=document.createElement('div');bar.hidden=true;bar.setAttribute('role','status');bar.style.cssText='position:fixed;z-index:40;top:calc(8px + env(safe-area-inset-top,0px));left:50%;translate:-50% 0;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;background:#1c2539f2;color:#fff;text-align:center;padding:10px 18px;border-radius:22px;font-weight:600;font-size:15px;line-height:1.3;box-shadow:0 6px 20px #0006;pointer-events:none';document.body.append(bar);
const show=()=>{const n=out.length;bar.hidden=off<3;bar.textContent=n?`Ohne Verbindung. ${n===1?'1 Änderung wird':n+' Änderungen werden'} nachgetragen.`:'Gerade keine Verbindung. Weitermachen geht trotzdem.'};
const save=()=>{clearTimeout(sv);sv=setTimeout(()=>ls(SN,D),600)};addEventListener('pagehide',()=>{if(D.people)ls(SN,D)});
const snap=c=>({docs:Object.keys(D[c]||{}).map(id=>({id,exists:true,data:()=>D[c]?.[id]})),metadata:{fromCache:false}});
const tell=c=>queueMicrotask(()=>(L[c]||[]).forEach(f=>f(snap(c))));
const mix=(a,b)=>{const r={...a};for(const k in b)r[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?mix(r[k]||{},b[k]):b[k];return r};

/* Abgleich: erst eigene Änderungen hoch, dann Neues holen */
async function flush(){while(out.length){const B=out.slice(0,100);await C.push(B.map(x=>({col:x.col,id:x.id,data:x.data})));out.splice(0,B.length);ls(OB,out)}}
async function pull(){const R=await C.pull(cur);const wait=new Set(out.map(x=>x.col+'/'+x.id)),ch=new Set();
 for(const r of R){if(r.updated_at>cur)cur=r.updated_at;if(wait.has(r.col+'/'+r.id))continue;const had=D[r.col]?.[r.id];if(J(had)===J(r.data))continue;D[r.col]??={};if(r.data==null)delete D[r.col][r.id];else D[r.col][r.id]=r.data;ch.add(r.col)}
 ls(CU,cur);if(ch.size){D.people??={};for(const c of ch)tell(c);save()}}
async function loop(){for(;;){
 try{await flush();await pull();off=0;show();first()}
 catch(e){if(e.code==='auth'){bye('Bitte melde dich neu an.');return}if(e.code==='refused'){bar.hidden=false;bar.textContent=e.msg||'Der Familien-Speicher lehnt ab.'}else{off++;show()}}
 await new Promise(r=>{kick=r;setTimeout(r,document.hidden?60000:off>2?8000:3000)})}}
if(!C.on()){login()}else{const old=ls(SN);if(old?.people){Object.assign(D,old);first()}loop()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick()});addEventListener('online',()=>kick());

const op=async(kind,path,x)=>{x=JSON.parse(J(x||{}));const [c,id]=path.split('/');D[c]={...D[c]};if(kind==='del')delete D[c][id];else D[c][id]=kind==='merge'?mix(D[c][id],x):x;tell(c);save();
 const i=out.findIndex(o=>o.col===c&&o.id===id);const o={col:c,id,data:D[c][id]??null};if(i>=0)out[i]=o;else out.push(o);ls(OB,out);setTimeout(()=>kick(),150)};
const db={doc:p=>({set:x=>op('set',p,x),update:x=>op('merge',p,x),delete:()=>op('del',p)}),collection:c=>({onSnapshot:f=>{(L[c]??=[]).push(f);ready.then(()=>tell(c))}})};
const b64=b=>new Promise((a,z)=>{const r=new FileReader();r.onload=()=>a(r.result.split(',')[1]);r.onerror=z;r.readAsDataURL(b)});
/* Fotos verkleinern wie am Tablet, dann hoch */
const shrink=async b=>{try{const i=await createImageBitmap(b),k=Math.min(1,2600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',.85))||b}catch{return b}};
window.FWK={db,b64,raw:async()=>({status:0,body:''}),key:()=>'',assets:{upload:async b=>{const id=C.newId();try{await C.putPhoto(id,await shrink(b))}catch(e){throw {code:e.code==='offline'?'unavailable':'quota_or_state'}}return {id}},delete:async()=>{}}};
window.FWX={remote:true,cloud:true,app:false,
 http:u=>fetch(u).then(async r=>({status:r.status,body:await r.text()})).catch(()=>({status:0,body:''})),photo:async()=>'',get:()=>'',set(){},
 calDo:async()=>'Das geht nur am Tablet.',email:()=>C.email(),leave:()=>bye()};
}

/* Neue Fassung von selbst holen: beim Zurückkommen und alle 15 Minuten, nie mitten in einer Eingabe */
{const V=document.querySelector('meta[name=fwv]')?.content||'';let at=Date.now();
const look=async()=>{if(!V||document.hidden||Date.now()-at<20000)return;at=Date.now();try{const r=await fetch('version.txt?'+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.text()).trim();if(!/^[0-9a-f]{12}$/.test(v)||v===V)return;
 if(document.querySelector('dialog[open]')||document.querySelector('#fwlogin')||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))return;let t='';try{t=sessionStorage.getItem('fw-v')||'';sessionStorage.setItem('fw-v',v)}catch{}if(t!==v){await fetch('index.html',{cache:'reload'}).catch(()=>{});await fetch('./',{cache:'reload'}).catch(()=>{});location.reload()}}catch{}};
document.addEventListener('visibilitychange',look);addEventListener('pageshow',look);setInterval(look,9e5)}
/* Gemeinsam für Tablet und Handy: Anfragen an Claude mit eigenem Schlüssel */
{
const K=window.FWK;
async function askClaude(q,o={}){const content=[];for(const b of o.images||[])content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:await K.b64(b)}});content.push({type:'text',text:q});
 const r=await K.raw(JSON.stringify({model:'claude-sonnet-5-5',max_tokens:8000,messages:[{role:'user',content}]}));
 if(o.signal?.aborted)throw {code:'cancelled'};if(r.status===401||r.status===403)throw {code:'bad_key'};if(r.status===429||r.status===402)throw {code:'rate_limited'};if(r.status!==200)throw {code:r.status?'upstream_error':'offline'};
 let t='';try{t=(JSON.parse(r.body).content||[]).filter(x=>x.type==='text').map(x=>x.text).join('');return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}catch{throw {code:'invalid_json'}}}
const sample=Object.assign(async()=>{},{json:askClaude,limits:async()=>({images:{maxCount:6}})});
window.claude={use:async n=>n==='db'?K.db:n==='assets'?K.assets:n==='sample'&&K.key()?sample:null};
}
