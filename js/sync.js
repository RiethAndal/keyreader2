/* Keyreader: sync progress across devices through a private GitHub gist */
(function(){
const KR=window.KR;const store=KR.store;
const FILE='keyreader-progress.json',API='https://api.github.com';
const KEYS=['game','songProg','recent','speedBest','practice','helpLvl'];
const Y=KR.Sync={token:store.get('ghToken',''),gist:store.get('gistId',''),last:store.get('syncAt',0),busy:false,dirty:false,err:''};
const parseDay=s=>{if(!s)return 0;const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1).getTime()};
const newer=(a,b,f)=>((a&&a[f])||0)>=((b&&b[f])||0)?a:b;

/* ---------- merging ---------- */
const M={
 game(a,b){if(!a)return b;if(!b)return a;const n=newer(a,b,'at');const r={...n};
  r.xp=Math.max(a.xp||0,b.xp||0);r.best=Math.max(a.best||0,b.best||0);r.lessons=Math.max(a.lessons||0,b.lessons||0);
  r.done={...(a.done||{})};for(const k in (b.done||{})){const x=r.done[k],y=b.done[k];r.done[k]=!x?y:{...x,stars:Math.max(x.stars||0,y.stars||0)}}
  const da=parseDay(a.day),db=parseDay(b.day);if(da===db)r.today=Math.max(a.today||0,b.today||0);else{const t=da>db?a:b;r.day=t.day;r.today=t.today}
  const la=parseDay(a.last),lb=parseDay(b.last);if(la===lb)r.streak=Math.max(a.streak||0,b.streak||0);else{const t=la>lb?a:b;r.last=t.last;r.streak=t.streak}
  r.at=Math.max(a.at||0,b.at||0);return r},
 songProg(a,b){const r={...(a||{})};for(const k in (b||{})){const x=r[k],y=b[k];if(!x){r[k]=y;continue}const n=(x.at||0)>=(y.at||0)?x:y;r[k]={...n,pct:Math.max(x.pct||0,y.pct||0)}}return r},
 recent(a,b){const all=(a||[]).concat(b||[]);const seen=new Set();return all.filter(x=>x&&!seen.has(x.id)&&seen.add(x.id)).slice(0,8)},
 speedBest:(a,b)=>Math.max(a||0,b||0),helpLvl:(a,b)=>Math.max(a||0,b||0),
 practice(a,b){if(!a)return b;if(!b)return a;const r={best:{...(a.best||{})},notes:{...(a.notes||{})},xp:Math.max(a.xp||0,b.xp||0)};
  for(const k in (b.best||{}))r.best[k]=Math.max(r.best[k]||0,b.best[k]);
  for(const k in (b.notes||{})){const x=r.notes[k]||[0,0],y=b.notes[k];r.notes[k]=[Math.max(x[0],y[0]),Math.max(x[1],y[1])]}return r}};
Y.merge=function(local,remote){const out={};for(const k of KEYS){const a=local[k],b=remote?remote[k]:undefined;out[k]=b===undefined?a:a===undefined?b:M[k](a,b)}return out};
const collect=()=>{const d={};KEYS.forEach(k=>{const v=store.get(k,undefined);if(v!==undefined)d[k]=v});return d};

/* ---------- GitHub API ---------- */
async function api(path,opt){opt=opt||{};const r=await fetch(API+path,{...opt,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+Y.token,'Content-Type':'application/json',...(opt.headers||{})}});
  if(r.status===401)throw new Error('The token was rejected. Make a new one and paste it again.');
  if(r.status===403||r.status===404&&path.startsWith('/gists/'))throw new Error(r.status===404?'notfound':'The token needs the Gists permission (read and write).');
  if(!r.ok)throw new Error('GitHub said '+r.status);return r.status===204?null:r.json()}
async function findGist(){for(let page=1;page<=5;page++){const list=await api('/gists?per_page=100&page='+page);const g=list.find(x=>x.files&&x.files[FILE]);if(g)return g.id;if(list.length<100)break}return ''}
async function readGist(){const g=await api('/gists/'+Y.gist);const f=g.files[FILE];if(!f)return null;let txt=f.content;if(f.truncated)txt=await (await fetch(f.raw_url)).text();try{return JSON.parse(txt).data||null}catch(e){return null}}
const body=data=>JSON.stringify({description:'Keyreader piano progress (synced by the app)',files:{[FILE]:{content:JSON.stringify({v:1,at:Date.now(),data},null,1)}}});

/* ---------- sync ---------- */
let applying=false;
Y.syncNow=async function(quiet){if(!Y.token||Y.busy)return;Y.busy=true;Y.err='';Y.render();
  try{if(!Y.gist){Y.gist=await findGist();store.set('gistId',Y.gist)}
    let remote=null;if(Y.gist){try{remote=await readGist()}catch(e){if(e.message==='notfound'){Y.gist='';store.set('gistId','')}else throw e}}
    const merged=Y.merge(collect(),remote||{});
    applying=true;KEYS.forEach(k=>{if(merged[k]!==undefined)store.set(k,merged[k])});applying=false;
    if(Y.gist)await api('/gists/'+Y.gist,{method:'PATCH',body:body(merged)});
    else{const g=await api('/gists',{method:'POST',body:JSON.stringify({...JSON.parse(body(merged)),public:false})});Y.gist=g.id;store.set('gistId',Y.gist)}
    Y.dirty=false;Y.last=Date.now();store.set('syncAt',Y.last);KR.reloadState&&KR.reloadState();if(!quiet)KR.toast('Progress synced')}
  catch(e){Y.err=e.message||'Sync failed';if(!quiet)KR.toast(Y.err)}
  finally{applying=false;Y.busy=false;Y.render()}};
/* push quickly when leaving the page */
Y.flush=function(){if(!Y.token||!Y.gist||!Y.dirty)return;try{fetch(API+'/gists/'+Y.gist,{method:'PATCH',keepalive:true,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+Y.token,'Content-Type':'application/json'},body:body(collect())});Y.dirty=false}catch(e){}};
/* watch saves */
let timer=0;const set0=store.set;store.set=function(k,v){set0(k,v);if(!applying&&KEYS.includes(k)&&Y.token){Y.dirty=true;clearTimeout(timer);timer=setTimeout(()=>Y.syncNow(true),5000)}};
Y.connect=async function(tok){Y.token=tok.trim();store.set('ghToken',Y.token);Y.gist='';store.set('gistId','');await Y.syncNow(false)};
Y.disconnect=function(){Y.token='';Y.gist='';store.set('ghToken','');store.set('gistId','');Y.render()};
Y.render=function(){const e=document.getElementById('syncStatus');if(!e)return;
  e.textContent=Y.busy?'Syncing…':Y.err?Y.err:Y.last?'Last synced '+ago(Y.last):'Not synced yet';e.className='mute'+(Y.err?' err':'')};
const ago=t=>{const s=(Date.now()-t)/1000;return s<60?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':new Date(t).toLocaleDateString()};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')Y.flush();else if(Y.token&&Date.now()-Y.last>20000)Y.syncNow(true)});
window.addEventListener('pagehide',()=>Y.flush());
})();
