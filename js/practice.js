/* Keyreader: Practice anywhere — note-reading drills that need no piano */
(function(){
const KR=window.KR;const IO=KR.IO,store=KR.store,esc=KR.esc,G=KR.Game;const $=id=>document.getElementById(id);const N=s=>KR.parseNote(s);
const NS=s=>s.split(' ').map(N);
const PS=()=>store.get('practice',{best:{},notes:{},xp:0});
const LEVELS={
 t:[['Starter','C4 D4 E4 F4 G4'],['Whole staff','C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5'],['+ Ledger lines','G3 A3 B3 C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6 D6'],['Key signatures','KEYS']],
 b:[['Starter','C3 D3 E3 F3 G3'],['Whole staff','F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4'],['+ Ledger lines','C2 D2 E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4 D4 E4'],['Key signatures','KEYS']],
 g:[['Starter','C3 D3 E3 F3 G3 C4 D4 E4 F4 G4'],['Whole staves','F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5'],['+ Ledger lines','C2 E2 G2 B2 D3 F3 A3 C4 E4 G4 B4 D5 F5 A5 C6'],['Key signatures','KEYS']]};
const DRILLS=[
 {id:'name',title:'Name the note',sub:'See a note, tap its letter. The core reading skill.',icon:'A'},
 {id:'find',title:'Find the key',sub:'See a note, tap the exact key on the keyboard, in the right octave.',icon:'♪'},
 {id:'keysig',title:'Key signatures',sub:'How many sharps or flats? Which key is it?',icon:'♯'},
 {id:'interval',title:'Intervals',sub:'Read the distance between two notes at a glance.',icon:'⇅'},
 {id:'chord',title:'Chords on the staff',sub:'Name triads and 7th chords from the score.',icon:'𝄞'},
];
const D=KR.Drill={};let clef=store.get('drClef','t'),lvl=store.get('drLvl',0),mode=store.get('drMode','sprint');

KR.renderPractice=function(){const ps=PS();const box=$('practiceTab');
  const best=id=>ps.best[`${id}:${id==='name'||id==='find'?clef+lvl:''}:${mode}`]||0;
  box.innerHTML=`<h2 class="tabh">Practice</h2><p class="mute" style="margin-top:-8px">Reading drills that only need your phone. Perfect for the bus, a queue, or bed.</p>
  <section class="card"><div class="drset"><label>Staff<div class="seg" id="drClef">${[['t','Treble'],['b','Bass'],['g','Both']].map(([v,t])=>`<button data-v="${v}" class="${clef===v?'on':''}">${t}</button>`).join('')}</div></label>
  <label>Level<div class="seg" id="drLvl">${LEVELS[clef].map(([t],i)=>`<button data-v="${i}" class="${lvl===i?'on':''}">${esc(t)}</button>`).join('')}</div></label>
  <label>Mode<div class="seg" id="drMode"><button data-v="sprint" class="${mode==='sprint'?'on':''}">60-second sprint</button><button data-v="lives" class="${mode==='lives'?'on':''}">3 lives</button><button data-v="zen" class="${mode==='zen'?'on':''}">Relaxed</button></div></label></div></section>
  <div class="drills">${DRILLS.map(d=>`<button class="drill" data-d="${d.id}"><span class="dic">${esc(d.icon)}</span><span><b>${esc(d.title)}</b><small>${esc(d.sub)}</small></span>${mode!=='zen'&&best(d.id)?`<em>Best ${best(d.id)}</em>`:''}</button>`).join('')}</div>
  <section class="card"><h3>Your weak spots</h3><p class="mute">Each note's colour shows how often you get it right. Drills automatically show weak notes more often.</p>${heat(ps,'t')}${heat(ps,'b')}</section>`;
  $('drClef').onclick=e=>{const b=e.target.closest('button');if(!b)return;clef=b.dataset.v;store.set('drClef',clef);KR.renderPractice()};
  $('drLvl').onclick=e=>{const b=e.target.closest('button');if(!b)return;lvl=+b.dataset.v;store.set('drLvl',lvl);KR.renderPractice()};
  $('drMode').onclick=e=>{const b=e.target.closest('button');if(!b)return;mode=b.dataset.v;store.set('drMode',mode);KR.renderPractice()};
  box.querySelectorAll('.drill').forEach(b=>b.onclick=()=>D.start(b.dataset.d))};
function heat(ps,c){const notes=NS(c==='t'?'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5':'E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4');
  return `<div class="heat"><b>${c==='t'?'Treble':'Bass'}</b><div>${notes.map(m=>{const s=ps.notes[c+m]||[0,0];const n=s[0]+s[1];const acc=n?s[0]/n:null;const col=acc==null?'var(--panel2)':acc>.9?'#2f9e44':acc>.75?'#94d82d':acc>.5?'#fab005':'#f03e3e';return `<span style="background:${col}" title="${n} tries"><i>${KR.spell(m,0).full}</i>${n?Math.round(acc*100)+'%':'–'}</span>`}).join('')}</div></div>`}

/* ---------- drill engine ---------- */
D.start=function(id){IO.ctx();D.id=id;D.score=0;D.tries=0;D.right=0;D.combo=0;D.best=0;D.lives=3;D.q=null;D.ps=PS();D.running=true;D.end=mode==='sprint'?performance.now()+60000:0;D.lastM=null;
  KR.show('drill');$('drTitle').textContent=DRILLS.find(d=>d.id===id).title;D.next();D.tick()};
D.tick=function(){if(!D.running)return;let top='';
  if(mode==='sprint'){const left=Math.max(0,(D.end-performance.now())/1000);top=`<b class="${left<10?'hot':''}">${Math.ceil(left)}s</b>`;$('drTimeBar').style.width=(left/60*100)+'%';if(left<=0)return D.finish()}
  else if(mode==='lives'){top=`<b>${'♥'.repeat(D.lives)}<span class="lost">${'♥'.repeat(3-D.lives)}</span></b>`;$('drTimeBar').style.width='0'}
  else{top='<b>Relaxed</b>';$('drTimeBar').style.width='0'}
  $('drTop').innerHTML=`${top}<span>Score <b>${D.score}</b></span>${D.combo>=3?`<span class="cmb">${D.combo}🔥</span>`:''}`;
  requestAnimationFrame(D.tick)};
function pickNote(pool,c){const ns=D.ps.notes;let tot=0;const w=pool.map(m=>{const s=ns[c+m]||[0,0];const n=s[0]+s[1];let x=1+(n?3*s[1]/n:1.2);if(m===D.lastM)x=0;tot+=x;return x});let r=Math.random()*tot;for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0)return pool[i]}return pool[0]}
D.next=function(){const id=D.id;const body=$('drBody');let h='';const q={};D.q=q;D.locked=false;
  if(id==='name'||id==='find'){const L=LEVELS[clef][lvl];let pool,sf=0;
    if(L[1]==='KEYS'){sf=Math.floor(Math.random()*11)-5;const sc=KR.scalePcs(sf,0);pool=NS(LEVELS[clef][1][1]).flatMap(m=>[m-1,m,m+1]).filter(m=>sc.includes(m%12));pool=[...new Set(pool)]}else pool=NS(L[1]);
    q.pool=pool;const m=pickNote(pool,clef==='g'?(Math.random()<.5?'t':'b'):clef);q.m=m;q.sf=sf;q.c=clef==='g'?(m<60?'b':'t'):clef;D.lastM=m;
    h=`<svg id="drSvg" class="drstaff"></svg>`;
    if(id==='name'){const sp=KR.spell(m,sf);q.ans=sp.name;
      if(sf===0)h+=`<div class="letters">${'CDEFGAB'.split('').map(l=>`<button class="opt" data-a="${l}">${l}</button>`).join('')}</div>`;
      else{const opts=new Set([sp.name]);opts.add(sp.l);[1,-1].forEach(a=>opts.add(sp.l+(a>0?'♯':'♭')));const nb=KR.spell(m+(Math.random()<.5?1:-1),sf).name;if(opts.size<4)opts.add(nb);q.opts=[...opts].slice(0,4).sort(()=>Math.random()-.5);h+=`<div class="opts g2">${q.opts.map(o=>`<button class="opt" data-a="${esc(o)}">${esc(o)}</button>`).join('')}</div>`}}
    else h+=`<div id="drKb" class="kbd"></div><p class="hint">Tap the exact key: octave matters. Check the C labels.</p>`;
    body.innerHTML=h;KR.drawStaff($('drSvg'),[{notes:[{midi:m,hand:q.c==='b'?'lh':'rh',q:1}],bar:0}],{cur:-1,sf,clef:clef==='g'?'g':q.c,W:$('drSvg').clientWidth||320,H:clef==='g'?220:170,count:1,per:80,barNums:false,h:7.5});
    if(id==='find'){/* two octaves only, so keys stay wide; the note lands in either octave so you still have to read it */const base=Math.floor(m/12)*12;let lo=base-(Math.random()<.5?12:0);if(m-lo<2&&lo>24)lo-=12;if(lo+23-m<2)lo+=0;lo=Math.max(21,Math.min(lo,96));D.kb=new KR.Keyboard($('drKb'),x=>D.answer(x));D.kb.setRange(lo,Math.min(108,lo+23));D.kb.render({},{})}}
  if(id==='keysig'){const sf=Math.floor(Math.random()*15)-7;const mi=Math.random()<.25?1:0;const right=KR.keyName(sf,mi);const opts=new Set([right]);while(opts.size<4){const s2=Math.max(-7,Math.min(7,sf+Math.floor(Math.random()*7)-3));opts.add(KR.keyName(s2,mi))}
    q.ans=right;q.opts=[...opts].sort(()=>Math.random()-.5);body.innerHTML=`<p class="hint">Which ${mi?'minor':'major'} key?</p><svg id="drSvg" class="drstaff"></svg><div class="opts g2">${q.opts.map(o=>`<button class="opt" data-a="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    KR.drawStaff($('drSvg'),[],{cur:-1,sf,clef:'g',W:$('drSvg').clientWidth||320,H:220,count:1,barNums:false,h:7.5})}
  if(id==='interval'){const NAMES=[['2nd',1],['3rd',2],['4th',3],['5th',4],['6th',5],['7th',6],['Octave',7]];const pool=NS('C4 D4 E4 F4 G4 A4 B4 C5');const a=pool[Math.floor(Math.random()*pool.length)];const [nm,steps]=NAMES[Math.floor(Math.random()*NAMES.length)];
    const LET='CDEFGAB';const sp=KR.spell(a,0);const tl=LET[(LET.indexOf(sp.l)+steps)%7];const oct=sp.oct+Math.floor((LET.indexOf(sp.l)+steps)/7);const b=N(tl+oct);q.ans=nm;q.pair=[a,b];
    body.innerHTML=`<p class="hint">Count the letters from bottom to top, including both.</p><svg id="drSvg" class="drstaff"></svg><div class="opts g3">${NAMES.map(([n])=>`<button class="opt" data-a="${n}">${n}</button>`).join('')}</div>`;
    KR.drawStaff($('drSvg'),[{notes:[{midi:a,hand:'rh',q:2}],bar:0},{notes:[{midi:b,hand:'rh',q:2}],bar:0}],{cur:-1,clef:'t',W:$('drSvg').clientWidth||320,H:170,count:2,per:80,barNums:false,h:7.5})}
  if(id==='chord'){const types=lvl>=2?['maj','min','dim','7','maj7','m7']:['maj','min','dim','aug'];const id2=types[Math.floor(Math.random()*types.length)];const root=[0,2,4,5,7,9,11,10,3,8][Math.floor(Math.random()*(lvl>=1?10:7))];
    const sf=[10,3,8].includes(root)||root===5?-1:root===0?0:1;const v=KR.chordById(id2).iv.map(i=>60+root+i).map(m=>m>79?m-12:m).sort((a,b)=>a-b);const right=KR.chordSym(root,id2,sf);
    const opts=new Set([right]);const alt=['maj','min','dim','7','maj7','m7','aug'];while(opts.size<4){const r2=Math.random()<.5?root:(root+[2,5,7,9][Math.floor(Math.random()*4)])%12;opts.add(KR.chordSym(r2,alt[Math.floor(Math.random()*alt.length)],sf))}
    q.ans=right;q.opts=[...opts].sort(()=>Math.random()-.5);q.notes=v;
    body.innerHTML=`<p class="hint">Bottom note = root. Then check the 3rd and 5th.</p><svg id="drSvg" class="drstaff"></svg><div class="opts g2">${q.opts.map(o=>`<button class="opt" data-a="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    KR.drawStaff($('drSvg'),[{notes:v.map(m=>({midi:m,hand:'rh',q:4})),bar:0}],{cur:-1,sf:0,clef:'t',W:$('drSvg').clientWidth||320,H:170,count:1,per:90,barNums:false,h:7.5})}
  body.querySelectorAll('.opt[data-a]').forEach(b=>b.onclick=()=>D.answer(b.dataset.a,b));
  body.classList.remove('pop');void body.offsetWidth;body.classList.add('pop')};
D.answer=function(a,btn){if(D.locked||!D.running)return;const q=D.q;let ok;
  if(D.id==='find'){ok=a===q.m;D.kb.flash(a,ok?'k-ok':'k-bad');IO.noteOn(a,.5);setTimeout(()=>IO.noteOff(a),300);if(!ok)setTimeout(()=>D.kb&&D.kb.flash(q.m,'k-ok'),150)}
  else{ok=a===q.ans;if(btn)btn.classList.add(ok?'right':'wrong');if(!ok){const r=[...document.querySelectorAll('#drBody .opt')].find(b=>b.dataset.a===q.ans);r&&r.classList.add('right')}}
  D.tries++;if(q.m!=null){const k=q.c+q.m;const s=D.ps.notes[k]||[0,0];s[ok?0:1]++;D.ps.notes[k]=s}
  if(ok){D.right++;D.combo++;D.best=Math.max(D.best,D.combo);D.score+=1+(D.combo>=10?2:D.combo>=5?1:0);IO.fx('ok',D.combo);$('drBody').classList.add('ok')}
  else{D.combo=0;IO.fx('bad');$('drBody').classList.add('no');if(mode==='lives')D.lives--;if(mode==='sprint')D.end-=2000;
    if(q.m!=null)$('drFb').textContent=`That's ${KR.spell(q.m,q.sf||0).full}`;else $('drFb').textContent=`Answer: ${q.ans}`}
  if(D.id==='interval'||D.id==='chord')IO.play(D.id==='chord'?q.notes:[q.pair[0]],.6,.4),D.id==='interval'&&IO.play([q.pair[1]],.6,.4,.35);
  D.locked=true;setTimeout(()=>{$('drBody').classList.remove('ok','no');$('drFb').textContent='';if(mode==='lives'&&D.lives<=0)return D.finish();D.next()},ok?280:1100)};
D.finish=function(){if(!D.running)return;D.running=false;const key=`${D.id}:${D.id==='name'||D.id==='find'?clef+lvl:''}:${mode}`;const ps=D.ps;const old=ps.best[key]||0;const isBest=mode!=='zen'&&D.score>old;if(isBest)ps.best[key]=D.score;
  const xp=Math.min(60,5+D.right+Math.floor(D.best/5)*2);ps.xp=(ps.xp||0)+xp;store.set('practice',ps);G.addXp(xp,'practice');
  const acc=D.tries?Math.round(100*D.right/D.tries):0;
  KR.celebrate({title:isBest?'New personal best!':mode==='sprint'?'Time!':'Nice work!',acc,stars:acc>=95?3:acc>=80?2:1,combo:D.best,xp,again:()=>D.start(D.id),next:()=>{KR.show('home');KR.setTab('practice')},nextLabel:'Done'})};
D.quit=function(){if(D.running&&D.tries>=5)return D.finish();D.running=false;if(D.tries)store.set('practice',D.ps);KR.show('home');KR.setTab('practice')};
KR.initPractice=function(){$('drClose').onclick=D.quit;
  /* a piano or MIDI keyboard also works in "Find the key" */
  IO.on((m,src)=>{if(KR.screen==='drill'&&D.id==='find'&&src!=='tap')D.answer(m)})};
})();
