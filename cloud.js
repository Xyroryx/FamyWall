/* Online-Abgleich über Supabase (Frankfurt): Anmeldung, Lesen, Schreiben, Fotos. Für Tablet und Handys gleich. */
{
const SB=window.FW_SB||'https://upqosnpoodzclwlurgrw.supabase.co',KEY=window.FW_KEY||'sb_publishable_D3swjiCe9VnHqwRjE2u1uQ_s-QLCsrS',SK='fw-sb';
const ls=(k,x)=>{try{if(x===undefined)return JSON.parse(localStorage.getItem(k)||'null');x===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(x))}catch{return null}};
let s=ls(SK),renew=null;const hooks=[];
const keep=x=>{s=x;ls(SK,x);for(const f of hooks)try{f(x)}catch{}};
async function auth(body,grant){
 let r;try{r=await fetch(SB+'/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)})}catch{throw {code:'offline'}}
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw {code:r.status>=500?'offline':'auth',msg:j.error_description||j.msg||j.message||''};
 keep({at:j.access_token,rt:j.refresh_token,exp:Date.now()+((j.expires_in||3600)-120)*1000,email:j.user?.email||s?.email||''});return s}
async function token(){
 if(!s)throw {code:'auth'};if(Date.now()<s.exp)return s.at;
 renew??=auth({refresh_token:s.rt},'refresh_token').catch(e=>{if(e.code==='auth')keep(null);throw e}).finally(()=>renew=null);
 return (await renew).at}
async function call(method,path,body,head={}){
 const t=await token(),blob=body instanceof Blob;let r;
 try{r=await fetch(SB+path,{method,headers:{apikey:KEY,Authorization:'Bearer '+t,...(body!=null&&!blob?{'Content-Type':'application/json'}:{}),...head},body:body==null?undefined:blob?body:JSON.stringify(body)})}catch{throw {code:'offline'}}
 if(r.ok)return r;
 const txt=await r.text().catch(()=>'');
 if(r.status===401&&!/42501/.test(txt)){if(s)s.exp=0;throw {code:'offline'}}   // Zugang abgelaufen: beim nächsten Mal erneuern
 throw {code:r.status>=500||r.status===429?'offline':'refused',status:r.status,msg:/42501/.test(txt)?'In Supabase fehlt noch die Freigabe (grant … to authenticated).':txt.slice(0,200)}}
window.FWC={
 url:SB,key:KEY,on:()=>!!s,email:()=>s?.email||'',token,onToken(f){hooks.push(f)},
 login:(email,password)=>auth({email:String(email).trim(),password},'password'),
 logout(){keep(null)},
 /* Alles, was sich seit dem Zeitpunkt geändert hat; gelöschte Einträge kommen mit data:null */
 async pull(since){const all=[];let from=since||'';for(;;){const r=await call('GET','/rest/v1/docs?select=col,id,data,updated_at&order=updated_at.asc,col.asc,id.asc&limit=1000'+(from?'&updated_at=gte.'+encodeURIComponent(from):''));const L=await r.json();all.push(...L);if(L.length<1000)return all;if(L.at(-1).updated_at===from)return all;from=L.at(-1).updated_at}},
 async push(rows){for(let i=0;i<rows.length;i+=200)await call('POST','/rest/v1/docs?on_conflict=col,id',rows.slice(i,i+200),{Prefer:'resolution=merge-duplicates,return=minimal'})},
 async putPhoto(id,blob){await call('POST','/storage/v1/object/fotos/'+id+'.jpg',blob,{'Content-Type':'image/jpeg','x-upsert':'true','Cache-Control':'31536000'})},
 async getPhoto(id){return (await call('GET','/storage/v1/object/authenticated/fotos/'+id+'.jpg')).blob()},
 /* Fotos, die in den Daten vorkommen */
 refs(all){const r=new Set();for(const [c,k] of [['people','photo'],['recipes','photo'],['photos','asset']])for(const d of Object.values(all[c]||{}))if(/^[a-z0-9]{8,40}$/.test(d?.[k]||''))r.add(d[k]);return r},
 newId:()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/g,'').slice(0,32)
};
}
