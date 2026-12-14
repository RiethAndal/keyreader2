/* Keyreader: app shell — screens, songs, chords explorer, settings, celebrations */
(function(){
const KR=window.KR;const IO=KR.IO,store=KR.store,esc=KR.esc,G=KR.Game;const $=id=>document.getElementById(id);
KR.screen='home';
KR.show=function(id){['home','player','lesson','drill'].forEach(s=>$(s).classList.toggle('hide',s!==id));KR.screen=id;window.scrollTo(0,0);if(id==='home')KR.renderStats()};
KR.dark=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)};
KR.toast=function(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2300)};
KR.modal=function(html,btns){KR._noteModal=false;const m=$('modal');$('modalBody').innerHTML=html;const f=$('modalBtns');f.innerHTML='';(btns||[['OK',()=>{}]]).forEach(([t,fn],i)=>{const b=document.createElement('button');b.textContent=t;b.className=i===btns.length-1?'primary':'';b.onclick=()=>{m.classList.remove('on');fn&&fn()};f.appendChild(b)});m.classList.add('on')};

/* ---------- settings ---------- */
const S=KR.S;
/* player.js captured KR.S at load; keep the same object */

/* ---------- library ---------- */
const LIB=(KR.LIBRARY||[]).map(x=>({id:x[0],title:x[1],composer:x[2],opus:x[3],aka:x[4],pop:x[5],pack:x[6],lvl:x[7],genre:x[8],era:x[9],ts:x[10],speed:x[11],dur:x[12],key:x[13]}));
/* course tunes are songs too */
const TXT={ode:[0,'Beethoven'],mary:[0,'Traditional'],twinkle:[0,'Traditional'],odeL:[0,'Beethoven'],odeB:[0,'Beethoven'],canon:[1,'Pachelbel'],jingle:[1,'Pierpont'],saints:[1,'Traditional'],greensleeves:[2,'Traditional'],elise:[2,'Beethoven'],minuet:[1,'Petzold'],i_iv_v:[0,'Exercise'],pop:[1,'Exercise']};
for(const k in TXT){const d=KR.SONGS&&KR.SONGS[k];if(!d)continue;const bars=(d.rh||'').split(/\s+/).reduce((a,t)=>a+(+(t.split('/')[1]?eval(t.split('/')[1]):1)),0);LIB.push({id:'txt:'+k,title:d.title,composer:TXT[k][1],opus:'',aka:'',pop:1,lvl:TXT[k][0],genre:k==='canon'?'Other':k==='i_iv_v'||k==='pop'?'Étude':'Song',era:/Beethoven|Petzold/.test(TXT[k][1])?'Classical':k==='canon'?'Baroque':'Traditional',ts:(d.num||4)+'/'+(d.den||4),speed:'slow',dur:Math.round(bars*60/(d.bpm||90)),key:''})}const PACKS={};
const getPack=n=>PACKS[n]||(PACKS[n]=fetch('packs/p'+n+'.json').then(r=>{if(!r.ok)throw new Error('pack');return r.json()}).catch(e=>{delete PACKS[n];throw e}));
const b64=s=>{const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ');
LIB.forEach(x=>x.h=' '+norm(x.title+' '+x.composer+' '+x.opus+' '+x.aka)+' ');
KR.loadLib=function(id){if(String(id).startsWith('txt:')){const d=KR.SONGS[id.slice(4)];return Promise.resolve(KR.songFromText({...d,trustKey:true}))}const e=LIB.find(y=>y.id===id);return (e&&e.pack!=null?getPack(e.pack).then(p=>{if(!p[id])throw new Error('missing');return b64(p[id])}):fetch('library/'+encodeURIComponent(id)+'.mid').then(r=>{if(!r.ok)throw new Error('missing');return r.arrayBuffer()})).then(b=>{const x=LIB.find(y=>y.id===id)||{};return KR.songFromMidi(KR.parseMidi(b),{id,title:x.title,sub:x.composer})})};
function score(x,toks){let s=0;for(const t of toks){if(x.h.includes(' '+t))s+=3;else if(x.h.includes(t))s+=2;else if(t.length>3&&x.h.split(' ').some(w=>w.length>3&&(w.startsWith(t.slice(0,4))||t.startsWith(w))))s+=1;else return 0}return s+(x.pop?1:0)}
KR.searchLib=q=>{const toks=norm(q).split(/\s+/).filter(t=>t.length>1);if(!toks.length)return LIB.filter(x=>x.pop).concat(LIB.filter(x=>!x.pop));return LIB.map(x=>[x,score(x,toks)]).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]).map(a=>a[0])};
KR.recent=function(meta){if(!meta||!meta.id||String(meta.id).startsWith('course:'))return;let r=store.get('recent',[]);r=r.filter(x=>x.id!==meta.id);r.unshift({id:meta.id,title:meta.title,sub:meta.sub,src:meta.src||'lib'});store.set('recent',r.slice(0,8))};
const LV=l=>l===0?'Basics':l>=9?'Advanced':'Grade '+l;const LVS=l=>l===0?'B':l>=9?'A+':'G'+l;
const F=KR.songFilter=Object.assign({lvl:'',genre:'',era:'',ts:'',speed:'',len:'',sort:'best'},store.get('songFilter',{}));
const uniq=k=>[...new Set(LIB.map(x=>x[k]).filter(Boolean))].sort();
function filtered(q){let list=q?KR.searchLib(q):LIB.slice();
  list=list.filter(x=>(F.lvl===''||String(x.lvl)===F.lvl)&&(!F.genre||x.genre===F.genre)&&(!F.era||x.era===F.era)&&(!F.ts||(F.ts==='other'?!['2/4','3/4','4/4','6/8','3/8','9/8','12/8'].includes(x.ts):x.ts===F.ts))&&(!F.speed||x.speed===F.speed)&&(!F.len||(F.len==='s'?x.dur<120:F.len==='m'?x.dur>=120&&x.dur<300:x.dur>=300)));
  const by={easy:(a,b)=>a.lvl-b.lvl||a.dur-b.dur,hard:(a,b)=>b.lvl-a.lvl||b.dur-a.dur,short:(a,b)=>a.dur-b.dur,long:(a,b)=>b.dur-a.dur,comp:(a,b)=>a.composer.localeCompare(b.composer)||a.title.localeCompare(b.title),title:(a,b)=>a.title.localeCompare(b.title)}[F.sort];
  if(by)list.sort(by);else if(!q)list.sort((a,b)=>(b.pop-a.pop)||(a.lvl-b.lvl));return list}
function renderFilters(){const sel=(k,label,opts)=>`<label><span>${label}</span><select data-f="${k}"><option value="">Any</option>${opts.map(([v,t])=>`<option value="${esc(v)}" ${String(F[k])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const n=['lvl','genre','era','ts','speed','len'].filter(k=>F[k]!=='').length;
  $('songFilters').innerHTML=`<div class="frow"><button id="fToggle" class="${n?'on':''}">Filters${n?' · '+n:''}</button><label class="fsort"><span class="vh">Sort</span><select data-f="sort">${[['best','Best match'],['easy','Easiest first'],['hard','Hardest first'],['short','Shortest first'],['long','Longest first'],['comp','Composer A–Z'],['title','Title A–Z']].map(([v,t])=>`<option value="${v}" ${F.sort===v?'selected':''}>${t}</option>`).join('')}</select></label>${n?'<button id="fClear" class="ghost">Clear</button>':''}</div>
  <div class="fpanel ${KR._fOpen?'':'hide'}">${sel('lvl','Level',[0,1,2,3,4,5,6,7,8,9].map(l=>[String(l),LV(l)]))}${sel('genre','Type',uniq('genre').map(g=>[g,g]))}${sel('era','Era',['Renaissance','Baroque','Classical','Romantic','20th century','Traditional','Other'].map(g=>[g,g]))}${sel('ts','Time signature',['2/4','3/4','4/4','6/8','3/8','9/8','12/8'].map(t=>[t,t]).concat([['other','Other']]))}${sel('speed','Speed',[['slow','Slow & calm'],['medium','Moderate'],['fast','Fast & busy']])}${sel('len','Length',[['s','Under 2 min'],['m','2–5 min'],['l','Over 5 min']])}</div>`;
  $('songFilters').querySelectorAll('select').forEach(s=>s.onchange=()=>{F[s.dataset.f]=s.value;store.set('songFilter',F);renderSongs()});
  $('fToggle').onclick=()=>{KR._fOpen=!KR._fOpen;renderFilters()};if($('fClear'))$('fClear').onclick=()=>{Object.assign(F,{lvl:'',genre:'',era:'',ts:'',speed:'',len:''});store.set('songFilter',F);renderSongs()}}
const mmss=s=>s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'';
function renderSongs(){const q=$('songQ').value.trim();const list=filtered(q);const prog=store.get('songProg',{});renderFilters();
  const any=['lvl','genre','era','ts','speed','len'].some(k=>F[k]!=='');
  $('songCount').textContent=list.length?`${list.length} piece${list.length===1?'':'s'}${q||any?' match':' built in'}`:(q?'Not in the library. Get it from the web below ↓':'Nothing matches these filters.');
  $('songList').innerHTML=list.slice(0,120).map(x=>{const p=prog[x.id];return `<li><button class="song" data-id="${esc(x.id)}"><span class="lvb l${Math.min(9,x.lvl)}">${LVS(x.lvl)}</span><span class="sbody"><span class="sname">${esc(x.title)}</span><span class="scomp">${esc(x.composer)}${x.opus?' · '+esc(x.opus):''}</span><span class="stags">${esc(LV(x.lvl))} · ${esc(x.genre)} · ${esc(x.era)} · ${esc(x.ts)}${x.dur?' · '+mmss(x.dur):''}</span>${p?`<span class="spct"><i style="width:${p.pct}%"></i></span>`:''}</span></button></li>`}).join('')+(list.length>120?`<li class="mute" style="padding:10px 4px">Showing the first 120. Search or filter to narrow it down.</li>`:'');
  const r=store.get('recent',[]).filter(x=>x.src==='lib');$('recentWrap').classList.toggle('hide',!!q||any||!r.length);$('recentList').innerHTML=r.map(x=>`<button class="chipbtn" data-id="${esc(x.id)}">${esc(x.title)}</button>`).join('');
  const enc=encodeURIComponent(q||'piano');$('webLinks').innerHTML=[['MuseScore',`https://musescore.com/sheetmusic?text=${enc}`],['BitMidi',`https://bitmidi.com/search?q=${enc}`],['IMSLP',`https://imslp.org/index.php?search=${enc}`],['Web search',`https://www.google.com/search?q=${encodeURIComponent((q||'piano')+' midi file')}`]].map(([n,u])=>`<a class="weblink" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}
function openLib(id){KR.loadLib(id).then(s=>{const x=LIB.find(y=>y.id===id);KR.Player.open(s,{id,title:x.title,sub:x.composer})}).catch(()=>KR.toast('Could not load that piece'))}
function openBuffer(buf,name,src){try{const s=KR.songFromMidi(KR.parseMidi(buf),{});KR.Player.open(s,{id:'file:'+name,title:name.replace(/\.(mid|midi)$/i,'').replace(/[_-]+/g,' '),sub:src||'Imported',src:'file'})}catch(e){KR.toast('That file is not a MIDI file I can read')}}
async function fetchLink(url){url=url.trim();if(!/^https?:\/\//i.test(url))url='https://'+url;
  const tries=[url,'https://corsproxy.io/?url='+encodeURIComponent(url),'https://api.allorigins.win/raw?url='+encodeURIComponent(url)];
  for(const u of tries){try{const r=await fetch(u);if(!r.ok)continue;const b=await r.arrayBuffer();const h=new Uint8Array(b.slice(0,4));if(String.fromCharCode(...h)==='MThd')return b;
      const txt=new TextDecoder().decode(b.slice(0,200000));const m=txt.match(/https?:[^"'\s>]+\.midi?\b/i);if(m&&m[0]!==url)return fetchLink(m[0]);}catch(e){}}
  throw new Error('fail')}

/* ---------- chord sheet ---------- */
const CSCALE={maj:['Major scale (Ionian)',[0,2,4,5,7,9,11]],min:['Natural minor (Aeolian)',[0,2,3,5,7,8,10]],dim:['Locrian',[0,1,3,5,6,8,10]],aug:['Whole-tone scale',[0,2,4,6,8,10]],sus2:['Major pentatonic',[0,2,4,7,9]],sus4:['Mixolydian',[0,2,4,5,7,9,10]],five:['Minor pentatonic',[0,3,5,7,10]],'6':['Major pentatonic',[0,2,4,7,9]],m6:['Dorian',[0,2,3,5,7,9,10]],'69':['Major pentatonic',[0,2,4,7,9]],'7':['Mixolydian',[0,2,4,5,7,9,10]],maj7:['Lydian',[0,2,4,6,7,9,11]],m7:['Dorian',[0,2,3,5,7,9,10]],mmaj7:['Melodic minor',[0,2,3,5,7,9,11]],m7b5:['Locrian',[0,1,3,5,6,8,10]],dim7:['Diminished (whole-half)',[0,2,3,5,6,8,9,11]],'7sus4':['Mixolydian',[0,2,4,5,7,9,10]],add9:['Major pentatonic',[0,2,4,7,9]],madd9:['Dorian',[0,2,3,5,7,9,10]],'9':['Mixolydian',[0,2,4,5,7,9,10]],maj9:['Lydian',[0,2,4,6,7,9,11]],m9:['Dorian',[0,2,3,5,7,9,10]],'11':['Dorian',[0,2,3,5,7,9,10]],'13':['Mixolydian',[0,2,4,5,7,9,10]],'7b9':['Phrygian dominant',[0,1,4,5,7,8,10]],'7s9':['Blues scale',[0,3,5,6,7,10]],aug7:['Whole-tone scale',[0,2,4,6,8,10]],'7b5':['Whole-tone scale',[0,2,4,6,8,10]]};
KR.chordSheet=function(root,id,o){o=o||{};const sf=o.sf!=null?o.sf:(o.key?o.key.sf:0);const c=KR.chordById(id);const sym=KR.chordSym(root,id,sf,o.bass);
  const notes=KR.chordNotes(root,id);const v=KR.voicing(root,id);const rn=o.key?KR.roman(root,id,o.key.sf,o.key.mi):'';const fn=o.key?KR.functionOf(root,o.key.sf,o.key.mi,id):null;
  const inv=c.iv.length<=4&&c.iv.length>=3?[1,2].concat(c.iv.length===4?[3]:[]).map(i=>KR.voicing(root,id,i)):[];const all=v.concat(...inv);const ilo=Math.floor(Math.min(...all)/12)*12,ihi=Math.max(ilo+23,Math.ceil((Math.max(...all)+1)/12)*12-1);
  const sc=CSCALE[id]||CSCALE.maj;const scale=sc[1].map(i=>60+root+i);const scaleTones=scale.filter(m=>!notes.includes(m%12));
  const lh=[36+root+(root<5?12:0)],rhv=c.iv.slice(1).map(i=>60+((root+i)%12)).sort((a,b)=>a-b);
  const html=`<div class="cs-head"><div><b class="cs-sym">${esc(sym)}</b><span>${esc(c.name)}${rn?` · <em>${esc(rn)}</em>`:''}</span></div><button class="round" id="csPlay" aria-label="Play chord">▶</button></div>
  ${o.where?`<p class="mute">${esc(o.where)} of the song</p>`:''}
  ${fn?`<div class="cs-fn"><b>${esc(fn[0])}</b> in ${esc(KR.keyName(o.key.sf,o.key.mi))}. ${esc(fn[1])}</div>`:''}
  ${o.why?`<div class="cs-fn spice">${esc(o.why)}</div>`:''}
  <div class="cs-grid"><div><small>Sounds</small><p>${esc(c.feel)}</p></div><div><small>How to use it</small><p>${esc(c.use)}</p></div></div>
  <div class="cs-row"><div><small>Formula</small><p class="mono">${esc(KR.formula(id))}</p></div><div><small>Notes</small><p class="mono">${notes.map(p=>esc(KR.pcName(p,sf))).join(' ')}</p></div></div>
  <small>Root position</small><div class="cs-keys">${KR.miniKeys(v,{sf,names:true,width:'100%'})}</div>
  ${inv.length?`<small>Inversions (same notes, different order)</small><div class="cs-inv">${inv.map((n,i)=>`<button data-inv="${i+1}"><span>${['1st','2nd','3rd'][i]}</span>${KR.miniKeys(n,{sf,names:true,width:'100%',lo:ilo,hi:ihi})}</button>`).join('')}</div>`:''}
  <small>Two-hand voicing (left hand root, right hand the rest)</small><div class="cs-keys">${KR.miniKeys(lh.concat(rhv),{sf,names:true,width:'100%'})}</div>
  <small>Improvise over it: <b>${esc(sc[0])}</b></small><div class="cs-keys">${KR.miniKeys(scale,{sf,names:true,width:'100%',light:scaleTones})}</div><p class="mute">Dark keys = chord tones (land on these). Light keys = scale notes that fit in between.</p>
  <small>${esc(c.name)} in every key</small><div class="cs-roots">${[...Array(12)].map((_,r)=>`<button class="${r===root?'on':''}" data-root="${r}">${esc(KR.pcName(r,[1,3,6,8,10].includes(r)?-1:0))}${esc(c.sym)}</button>`).join('')}</div>
  ${o.jump?'<button class="primary wide" id="csJump">Practise this spot</button>':''}`;
  $('sheetBody').innerHTML=html;$('sheet').classList.add('on');$('sheetBody').scrollTop=0;
  $('csPlay').onclick=()=>{IO.play(lh.concat(rhv),1.6,.55)};
  $('sheetBody').querySelectorAll('.cs-inv button').forEach(b=>b.onclick=()=>IO.play(KR.voicing(root,id,+b.dataset.inv),1.2,.5));
  $('sheetBody').querySelectorAll('.cs-keys').forEach((el,i)=>el.onclick=()=>{if(i===0)IO.play(v,1.2,.5);if(i===1)IO.play(lh.concat(rhv),1.4,.5);if(i===2)scale.concat([scale[0]+12]).forEach((m,j)=>IO.play([m],.35,.45,j*.18))});
  $('sheetBody').querySelectorAll('[data-root]').forEach(b=>b.onclick=()=>KR.chordSheet(+b.dataset.root,id,{...o,bass:null,jump:null,where:null,sf:[1,3,6,8,10].includes(+b.dataset.root)?-1:(+b.dataset.root===6?1:0)}));
  if(o.jump)$('csJump').onclick=()=>{$('sheet').classList.remove('on');o.jump()};
  IO.play(lh.concat(rhv),1.4,.5)};

/* ---------- chords tab (explorer) ---------- */
let exKey={sf:0,mi:0},exSev=false,exRoot=0;
function renderChordsTab(){const k=exKey;const dia=KR.diatonic(k.sf,k.mi,exSev);const P=KR.Player;
  const keyOpts=KR.ALL_KEYS.map(x=>`<option value="${x.sf},${x.mi}" ${x.sf===k.sf&&x.mi===k.mi?'selected':''}>${KR.keyName(x.sf,x.mi)}</option>`).join('');
  const fams=[...new Set(KR.CHORDS.map(c=>c.fam))];
  $('chordsTab').innerHTML=`<h2 class="tabh">Chords</h2>
  <section class="card"><div class="row between"><h3>Chords in a key</h3><div class="seg sm" id="exSev"><button class="${exSev?'':'on'}" data-s="0">Triads</button><button class="${exSev?'on':''}" data-s="1">7ths</button></div></div>
  <label class="keysel">Key <select id="exKey">${keyOpts}</select></label>
  <p class="mute">Every chord built from the ${KR.keyName(k.sf,k.mi)} scale. Change the key and watch the shapes move.</p>
  <div class="cgrid">${dia.map(c=>P.chordCard(c.root,c.id,k.sf,k)).join('')}</div>
  <h4>Spice chords</h4><div class="cgrid">${KR.spiceChords(k.sf,k.mi).map(c=>P.chordCard(c.root,c.id,k.sf,k,null,null,c.why)).join('')}</div>
  <h4>Famous progressions in ${esc(KR.keyShort(k.sf,k.mi))}</h4><div class="progs">${KR.PROGRESSIONS.map((p,i)=>{const t=KR.tonicPc(k.sf,k.mi)+(k.mi?3:0);return `<button class="prog" data-pi="${i}"><b>${esc(p.name)}</b><span>${p.deg.map(([iv,id])=>esc(KR.chordSym((t+iv)%12,id,k.sf))).join(' → ')}</span><small>${esc(p.note)}</small></button>`}).join('')}</div></section>
  <section class="card"><h3>Chord dictionary</h3><p class="mute">Pick a root, then tap any chord type to see it, hear it, and learn how to use it.</p>
  <div class="cs-roots" id="exRoots">${[...Array(12)].map((_,r)=>`<button class="${r===exRoot?'on':''}" data-r="${r}">${esc(KR.pcName(r,[1,3,6,8,10].includes(r)?-1:0))}</button>`).join('')}</div>
  ${fams.map(f=>`<h4>${esc(f)}</h4><div class="cgrid">${KR.CHORDS.filter(c=>c.fam===f).map(c=>P.chordCard(exRoot,c.id,[1,3,6,8,10].includes(exRoot)?-1:0,null)).join('')}</div>`).join('')}</section>`;
  const box=$('chordsTab');
  box.querySelectorAll('.ccard').forEach(b=>b.onclick=()=>KR.chordSheet(+b.dataset.r,b.dataset.id,{key:b.closest('.card').querySelector('#exKey')?JSON.parse(b.dataset.k):null,sf:+b.dataset.sf,why:b.dataset.why||''}));
  $('exSev').onclick=e=>{const b=e.target.closest('button');if(b){exSev=b.dataset.s==='1';renderChordsTab()}};
  $('exKey').onchange=e=>{const [sf,mi]=e.target.value.split(',').map(Number);exKey={sf,mi};renderChordsTab()};
  $('exRoots').onclick=e=>{const b=e.target.closest('button');if(b){exRoot=+b.dataset.r;renderChordsTab();$('exRoots').scrollIntoView({block:'start'})}};
  box.querySelectorAll('.prog').forEach(b=>b.onclick=()=>{const p=KR.PROGRESSIONS[+b.dataset.pi];const t=KR.tonicPc(k.sf,k.mi)+(k.mi?3:0);let d=0;p.deg.forEach(([iv,id])=>{const r=(t+iv)%12;IO.play([36+r].concat(KR.voicing(r,id)),.95,.5,d);d+=1})})}

/* ---------- settings ---------- */
function renderSettings(){const dev=IO.devices();
  $('settingsTab').innerHTML=`<h2 class="tabh">Settings</h2>
  <section class="card"><h3>Sync across devices</h3>
   ${KR.Sync.token?`<p class="mute">Your progress is saved to a private file on your GitHub account and shared by every device you connect.</p><p id="syncStatus" class="mute"></p><div class="row"><button class="primary" id="syncNow">Sync now</button><button id="syncOff">Disconnect this device</button></div>`:
   `<p class="mute">Keep XP, streak, lesson stars and song progress the same on your phone and computer. Do this once on each device:</p>
   <ol class="steps"><li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub → new fine-grained token</a>.</li><li>Name it <b>Keyreader</b>, set expiration to the longest option.</li><li>Under <b>Permissions → Account permissions</b>, set <b>Gists</b> to <b>Read and write</b>. Nothing else is needed.</li><li>Tap <b>Generate token</b>, copy it, and paste it here.</li></ol>
   <div class="linkrow"><input id="tokIn" type="password" placeholder="github_pat_…" aria-label="GitHub token" autocomplete="off"><button class="primary" id="tokGo">Connect</button></div><p class="mute">The token stays on this device and can only touch your gists.</p>`}
  </section>
  <section class="card"><h3>How the app hears you</h3>
   <div class="setrow"><div><b>Microphone</b><p class="mute">Put your phone near your piano or speakers. Works over https.</p></div><button class="micBtn ${IO.micOn?'on':''}">${IO.micOn?'Mic on':'Mic off'}</button></div>
   <div class="setrow col"><label for="sSens"><b>Mic sensitivity</b></label><input id="sSens" type="range" min="1" max="10" value="${IO.sens}"><div class="meter"><i id="setMeter"></i></div><p class="mute">Raise it if right notes are missed; lower it if wrong notes count.</p></div>
   <div class="setrow col"><label for="sCheck"><b>With the mic, check</b></label><select id="sCheck"><option value="top" ${S.check==='top'?'selected':''}>The top note of each chord (easier)</option><option value="all" ${S.check==='all'?'selected':''}>Every note (harder)</option></select></div>
  </section>
  <section class="card"><h3>Link phone &amp; computer</h3>
   <p class="mute">Keyboard plugged into your computer, phone on the music stand. Play on the keyboard and the notes show up on the phone, which checks what you play.</p>
   <div class="row"><button class="primary" id="lkHost">This is the computer: show code</button></div>
   <div class="linkrow"><input id="lkCode" placeholder="Code from computer" aria-label="Link code" autocomplete="off" autocapitalize="none" value="${esc(KR.Link.role==='guest'?KR.Link.code:store.get('linkCode',''))}"><button id="lkJoin">This is the phone: connect</button></div>
   <p id="lkStat" class="mute"></p>
   ${KR.Link.state!=='off'?'<div class="row"><button id="lkStop">Unlink</button></div>':''}
  </section>
  <section class="card"><h3>MIDI keyboard &amp; Pianoteq</h3>
   ${IO.midiSupported?`${IO.midiAccess?'':'<button class="primary wide" id="midiGo">Connect MIDI</button>'}
   ${IO.midiAccess?`<div class="setrow col"><label for="mIn"><b>MIDI input</b> (your keyboard)</label><select id="mIn"><option value="all">All inputs</option>${dev.inputs.map(d=>`<option value="${esc(d.id)}" ${IO.inId===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select></div>
   <div class="setrow col"><label for="mOut"><b>Sound output</b></label><select id="mOut"><option value="">Built-in piano sound</option>${dev.outputs.map(d=>`<option value="${esc(d.id)}" ${IO.outId===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select><p class="mute">To hear demos through Pianoteq, pick a virtual port (loopMIDI on Windows, IAC Driver on Mac) and set Pianoteq to listen to it.</p></div>
   <div class="setrow"><div><b>MIDI thru</b><p class="mute">Send what you play to the output too.</p></div><button id="thru" class="${IO.thru?'on':''}">${IO.thru?'On':'Off'}</button></div>`:''}
   <p class="mute">MIDI works in Chrome and Edge on computers and Android. iPhone Safari doesn't support MIDI. Use the mic there.</p>`:'<p class="mute">This browser has no MIDI support. Use Chrome or Edge on a computer or Android, or use the mic.</p>'}
  </section>
  <section class="card"><h3>Learning</h3>
   <div class="setrow col"><label for="sHelp"><b>Reading helpers</b></label><select id="sHelp"><option value="auto" ${S.help==='auto'?'selected':''}>Auto: fade as I improve</option><option value="0" ${S.help==='0'?'selected':''}>Note names + keys</option><option value="1" ${S.help==='1'?'selected':''}>Keys only</option><option value="2" ${S.help==='2'?'selected':''}>Score only</option></select></div>
   <div class="setrow col"><label for="sGoal"><b>Daily goal</b></label><select id="sGoal">${[[20,'Relaxed · 20 XP'],[40,'Steady · 40 XP'],[80,'Serious · 80 XP'],[150,'Intense · 150 XP']].map(([v,t])=>`<option value="${v}" ${G.st.goal===v?'selected':''}>${t}</option>`).join('')}</select></div>
   <div class="setrow"><div><b>Sound effects</b></div><button id="fxT" class="${IO.fxOn?'on':''}">${IO.fxOn?'On':'Off'}</button></div>
   <div class="setrow"><div><b>Unlock every lesson</b><p class="mute">Skip ahead if you already know the basics.</p></div><button id="unl" class="${store.get('unlockAll',false)?'on':''}">${store.get('unlockAll',false)?'On':'Off'}</button></div>
   <div class="setrow"><div><b>Reset course progress</b></div><button id="reset">Reset</button></div>
  </section>
  <section class="card"><h3>About</h3><p class="mute">Built-in pieces come from the Mutopia Project: public-domain scores typeset by volunteers. Imported songs stay on your device.</p></section>`;
  bindMic();KR.Sync.render();
  const lkSt=()=>{const e=$('lkStat');if(!e)return;const L=KR.Link;e.innerHTML=(L.role==='host'&&L.code?'Code: <b style="font-size:1.6em;letter-spacing:.15em">'+L.code.toUpperCase()+'</b><br>':'')+esc(L.msg);e.style.color=L.state==='err'?'var(--bad,#e5484d)':''};
  KR.Link.onChange=()=>{if($('lkStat'))lkSt();else KR.Link.onChange=null};lkSt();
  $('lkHost').onclick=async()=>{await KR.Link.host();renderSettings()};
  $('lkJoin').onclick=()=>KR.Link.join($('lkCode').value).then(renderSettings);
  if($('lkStop'))$('lkStop').onclick=()=>{KR.Link.stop();renderSettings()};
  if($('tokGo'))$('tokGo').onclick=async()=>{const t=$('tokIn').value.trim();if(!t)return;$('tokGo').textContent='Connecting…';await KR.Sync.connect(t);renderSettings()};
  if($('syncNow'))$('syncNow').onclick=()=>KR.Sync.syncNow(false);
  if($('syncOff'))$('syncOff').onclick=()=>{KR.Sync.disconnect();renderSettings()};
  $('sSens').oninput=e=>{IO.sens=+e.target.value;store.set('sens',IO.sens)};
  $('sCheck').onchange=e=>{S.check=e.target.value;store.set('check',S.check)};
  $('sHelp').onchange=e=>{S.help=e.target.value;store.set('help',S.help)};
  $('sGoal').onchange=e=>{G.st.goal=+e.target.value;G.save();KR.renderStats()};
  $('fxT').onclick=()=>{IO.fxOn=!IO.fxOn;store.set('fx',IO.fxOn);renderSettings()};
  $('unl').onclick=()=>{store.set('unlockAll',!store.get('unlockAll',false));renderSettings();KR.renderCourse()};
  $('reset').onclick=()=>KR.modal('<h2>Reset everything?</h2><p>XP, streak and lesson stars will be erased.</p>',[['Cancel',()=>{}],['Reset',()=>{G.st={xp:0,today:0,day:'',last:'',streak:0,best:0,goal:40,done:{},lessons:0};G.save();KR.renderCourse();KR.renderStats();renderSettings()}]]);
  if($('midiGo'))$('midiGo').onclick=()=>IO.initMidi().then(()=>{IO.onDevices=renderSettings;renderSettings();KR.toast('MIDI connected')}).catch(()=>KR.toast('MIDI access was blocked here. Open the app in Chrome or Edge.'));
  if($('mIn'))$('mIn').onchange=e=>IO.setIn(e.target.value);
  if($('mOut'))$('mOut').onchange=e=>IO.setOut(e.target.value);
  if($('thru'))$('thru').onclick=()=>{IO.thru=!IO.thru;renderSettings()};
  const met=()=>{const m=$('setMeter');if(!m)return;m.style.width=(IO.level*100)+'%';if(KR.tab==='settings')requestAnimationFrame(met)};met()}

/* ---------- mic toggle shared ---------- */
async function toggleMic(){if(IO.micOn){IO.stopMic();bindMic();return}
  try{await IO.startMic();KR.toast('Listening… play a note!');IO.setTargets(KR.screen==='player'&&KR.Player.tab==='learn'?KR.Player.targets():[])}
  catch(e){KR.modal('<h2>Microphone unavailable</h2><p>'+(window.top!==window.self?'The Claude viewer blocks the microphone and MIDI. Tap the on-screen keys here, or open Keyreader from its own web address to use your piano.':(location.protocol!=='https:'&&location.hostname!=='localhost'?'The microphone needs a secure https address.':'Microphone access was blocked. Allow it for this site in your browser settings, then try again.'))+'</p><p>You can still tap the on-screen keys, or connect a MIDI keyboard.</p>',[['OK',()=>{}]])}
  bindMic()}
function bindMic(){document.querySelectorAll('.micBtn').forEach(b=>{b.classList.toggle('on',IO.micOn);b.innerHTML=(IO.micOn?'<i class="dot"></i>Mic on':'Mic off');b.onclick=toggleMic})}
KR.bindMic=bindMic;

/* ---------- stats header ---------- */
KR.renderStats=function(){G.touch();const lv=G.levelOf(G.st.xp);const pct=Math.min(1,G.st.today/G.st.goal);
  $('stats').innerHTML=`<div class="lvl"><b>${lv.l}</b><small>LEVEL</small></div><div class="lvlinfo"><b>${esc(G.title(lv.l))}</b><div class="xpbar"><i style="width:${100*lv.into/lv.need}%"></i></div><small>${lv.into} / ${lv.need} XP to level ${lv.l+1}</small></div>
  <div class="streak ${G.st.last===new Date().getFullYear()+'-'+(new Date().getMonth()+1)+'-'+new Date().getDate()?'lit':''}"><span class="flame">🔥</span><b>${G.st.streak||0}</b><small>day${G.st.streak===1?'':'s'}</small></div>
  <div class="goal" title="Daily goal"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="var(--xp)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${94.2*pct} 94.2" transform="rotate(-90 18 18)"/></svg><b>${Math.min(G.st.today,G.st.goal)}</b><small>/${G.st.goal}</small></div>`};

/* ---------- celebration ---------- */
KR.celebrate=function(r){IO.fx('done');confetti(r.stars===3?180:90);
  const streakUp=G._streakUp;G._streakUp=false;const goal=G._goalHit;G._goalHit=false;const lvUp=G._levelUp;G._levelUp=0;
  const html=`<div class="cele"><div class="stars">${[1,2,3].map(i=>`<span class="${i<=r.stars?'on':''}" style="animation-delay:${.15+i*.18}s">★</span>`).join('')}</div><h2>${esc(r.title)}</h2>
  <div class="cstats"><div><b class="count" data-to="${r.xp}">0</b><small>XP earned</small></div><div><b>${r.acc}%</b><small>accuracy</small></div><div><b>${r.combo}</b><small>best streak</small></div></div>
  ${streakUp?`<p class="streakmsg">🔥 ${G.st.streak}-day streak!${G.st.streak>=3?' Keep it alive tomorrow.':''}</p>`:''}${goal?'<p class="streakmsg goalmsg">Daily goal complete!</p>':''}</div>`;
  const after=()=>{if(lvUp)setTimeout(()=>levelUp(lvUp),250);else if(KR._pendingCert)setTimeout(cert,250)};
  const btns=[];if(r.again)btns.push([r.againLabel||'Practise again',()=>{r.again();after()}]);if(r.map)btns.push(['Course map',()=>{r.map();after()}]);btns.push([r.nextLabel||'Continue',()=>{r.next&&r.next();after()}]);
  KR.modal(html,btns);KR._noteModal=true;KR._noteOkAt=performance.now()+1500;
  const el=document.querySelector('#modalBody .count');if(el){const to=+el.dataset.to;let v=0;const st=performance.now();const f=now=>{const p=Math.min(1,(now-st)/900);v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent='+'+v;if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}};
function levelUp(l){IO.fx('level');confetti(220);KR.modal(`<div class="cele"><div class="bigbadge">${l}</div><h2>Level up!</h2><p>You are now a <b>${esc(G.title(l))}</b>.</p></div>`,[['Awesome',()=>{if(KR._pendingCert)setTimeout(cert,250)}]]);KR._noteModal=true;KR._noteOkAt=performance.now()+1200}
function cert(){const g=KR._pendingCert;KR._pendingCert=0;if(!g)return;IO.fx('level');confetti(260);KR.modal(`<div class="cele"><div class="bigbadge">🏅</div><h2>Grade ${g} certificate!</h2><p>You passed the Grade ${g} exam.${g<8?` <b>Grade ${g+1}</b> is now unlocked.`:' You have finished every grade. Maestro!'}</p></div>`,[['Onward',()=>{KR.courseGrade=Math.min(8,g+1);KR.renderCourse&&KR.renderCourse()}]]);KR._noteModal=true;KR._noteOkAt=performance.now()+1500}
/* a note on the piano presses the main button of any pop-up */
IO.on((m,src)=>{if(src==='tap'||!KR._noteModal||!$('modal').classList.contains('on')||performance.now()<(KR._noteOkAt||0))return;const bs=$('modalBtns').querySelectorAll('button');if(bs.length){KR._noteOkAt=performance.now()+800;bs[bs.length-1].click()}});
function confetti(n){const c=$('confetti'),x=c.getContext('2d');const W=c.width=innerWidth,H=c.height=innerHeight;const cols=['#ff5a36','#e64980','#7048e8','#12b886','#fab005','#228be6'];
  const ps=[...Array(n)].map(()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*14,vy:-Math.random()*16-4,r:Math.random()*6+4,c:cols[Math.floor(Math.random()*cols.length)],a:Math.random()*6,va:(Math.random()-.5)*.3}));
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let fr=0;const f=()=>{x.clearRect(0,0,W,H);ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.vx*=.99;p.a+=p.va;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);x.restore()});if(++fr<160)requestAnimationFrame(f);else x.clearRect(0,0,W,H)};f()}

/* ---------- tabs ---------- */
KR.setTab=function(t){KR.tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));['course','practice','songs','chords','settings'].forEach(x=>$('tab-'+x).classList.toggle('hide',x!==t));if(t==='practice')KR.renderPractice();
  if(t==='course')KR.renderCourse();if(t==='songs')renderSongs();if(t==='chords')renderChordsTab();if(t==='settings')renderSettings();window.scrollTo(0,0)};

/* ---------- init ---------- */
KR.reloadState=function(){G.st=store.get('game',G.st);KR.renderStats();if(KR.screen==='home'){if(KR.tab==='course')KR.renderCourse();if(KR.tab==='practice')KR.renderPractice()}};
function init(){
  KR.Player.init();KR.initLesson();KR.initPractice();
  $('nav').onclick=e=>{const b=e.target.closest('button');if(b)KR.setTab(b.dataset.t)};
  $('songQ').oninput=renderSongs;
  $('songList').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openLib(b.dataset.id)};
  $('recentList').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openLib(b.dataset.id)};
  $('fileIn').onchange=e=>{const f=e.target.files[0];if(f)f.arrayBuffer().then(b=>openBuffer(b,f.name,'Your file'));e.target.value=''};
  $('linkGo').onclick=async()=>{const u=$('linkIn').value;if(!u.trim())return;$('linkGo').textContent='Loading…';try{const b=await fetchLink(u);openBuffer(b,decodeURIComponent(u.split('/').pop().split('?')[0])||'Song','From the web')}catch(e){KR.modal('<h2>Couldn\'t load that link</h2><p>Some sites block apps from downloading their files. Download the .mid file instead, then use <b>Open a MIDI file</b>.</p>',[['OK',()=>{}]])}$('linkGo').textContent='Load'};
  $('sheetClose').onclick=()=>$('sheet').classList.remove('on');$('sheet').onclick=e=>{if(e.target.id==='sheet')$('sheet').classList.remove('on')};
  bindMic();
  document.addEventListener('pointerdown',()=>IO.ctx(),{once:true});
  G.touch();KR.setTab('course');KR.renderStats();if(KR.Sync.token)KR.Sync.syncNow(true);
  if(!store.get('welcomed',false)){store.set('welcomed',true);KR.modal(`<div class="cele"><div class="bigbadge">♪</div><h2>Welcome to Keyreader</h2><p>Learn to read music and play real piano pieces, from your first C to Clair de Lune.</p><p class="mute">Play on any piano: tap the keys on screen, turn on the <b>mic</b>, or connect a <b>MIDI keyboard</b> in Settings.</p></div>`,[['Start learning',()=>{}]])}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
