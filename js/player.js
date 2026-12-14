/* Keyreader: song player — Learn (sheet / falling), Chords, Improvise */
(function(){
const KR=window.KR=window.KR||{};const IO=KR.IO,store=KR.store,esc=KR.esc;
const $=id=>document.getElementById(id);
const P=KR.Player={song:null,meta:null,tab:'learn',cur:0,view:store.get('view','both'),hand:'both',done:new Set(),combo:0,maxCombo:0,hits:0,miss:0,stepMiss:0,helpLvl:0,vt:0,region:null,listening:false};
const S=KR.S;/* shared settings */

/* ---------- open / close ---------- */
P.open=function(song,meta){P.song=song;P.cp.t=0;P.cp.playing=false;P.meta=meta||{};P.region=null;
  if(meta&&meta.bars){const a=meta.bars[0]-1,b=meta.bars[1]-1;const st=song.steps.filter(s=>s.bar>=a&&s.bar<=b);if(st.length)P.region=[st[0].i,st[st.length-1].i]}
  const prog=store.get('songProg',{})[P.meta.id];
  P.cur=P.region?P.region[0]:(prog&&!meta.fresh?Math.min(prog.step,song.steps.length-1):0);
  P.resetStats();P.helpLvl=S.help==='auto'?(meta&&meta.helpStart!=null?meta.helpStart:(store.get('helpLvl',0))):+S.help;
  $('plTitle').textContent=P.meta.title||'Untitled';$('plSub').textContent=(P.meta.sub||'')+(song.key?' · '+KR.keyName(song.key.sf,song.key.mi):'');
  $('plPos').max=song.steps.length-1;P.kbRange=null;
  P.restore={view:P.view,backing:P.backing,impScale:P.impScale,hand:P.hand};P.hand='both';$('plHands').value='both';
  if(P.meta.view)P.view=P.meta.view;if(P.meta.backing)P.backing=P.meta.backing;
  P.impGoal=P.meta.impGoal?{...P.meta.impGoal,hist:[]}:null;if(P.impGoal&&P.impGoal.scale)P.impScale=P.impGoal.scale;P.impStats={inn:0,tot:0};P.impT=0;
  P.splitR=P.handRanges(song);
  KR.show('player');P.setTab(meta&&meta.tab||'learn');P.go(P.cur,true);P.vt=song.steps[P.cur].t-1.2;
  P.loop();KR.recent(P.meta);
};
P.resetStats=function(){P.combo=0;P.maxCombo=0;P.hits=0;P.miss=0;P.stepMiss=0;P.startedAt=performance.now()};
P.close=function(){P.stopListen();P.stopImp();P.stopCp();P.cp.t=0;if(P.restore){P.view=P.restore.view;P.backing=P.restore.backing;P.impScale=P.restore.impScale;P.restore=null}P.impGoal=null;P.save();cancelAnimationFrame(P.raf);P.song=null;IO.setTargets([]);IO.allOff();
  if(P.meta&&P.meta.onClose)P.meta.onClose();else KR.show('home')};
P.save=function(){if(!P.song||!P.meta||!P.meta.id||P.meta.noSave)return;const p=store.get('songProg',{});const n=P.song.steps.length;
  const old=p[P.meta.id]||{};p[P.meta.id]={step:P.cur,pct:Math.max(old.pct||0,Math.round(100*P.cur/Math.max(1,n-1))),title:P.meta.title,at:Date.now()};store.set('songProg',p)};

/* ---------- tabs ---------- */
P.setTab=function(t){P.tab=t;document.querySelectorAll('#plTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  ['learn','chords','imp'].forEach(x=>$('pl-'+x).classList.toggle('hide',x!==t));
  P.stopListen();if(t!=='imp')P.stopImp();if(t!=='chords')P.stopCp();
  if(t==='chords')P.renderChordsTab();if(t==='imp'){P.impT=P.song.steps[P.cur].t;P.renderImp()}
  if(t==='learn')P.go(P.cur,true);IO.setTargets(t==='learn'?P.targets():[]);};

/* ---------- learn: targets & progress ---------- */
P.inHand=n=>P.hand==='both'||n.hand===P.hand;
P.targets=function(){const s=P.song&&P.song.steps[P.cur];if(!s)return [];let n=s.notes.filter(P.inHand);if(!n.length)return [];
  if(IO.micOn&&S.check==='top'&&!IO.midiActive){const rh=n.filter(x=>x.hand!=='lh');const g=rh.length?rh:n;return [g[g.length-1].midi]}
  return n.map(x=>x.midi)};
P.go=function(i,quiet){const song=P.song,N=song.steps.length;const lo=P.region?P.region[0]:0,hi=P.region?P.region[1]:N-1;
  i=Math.max(lo,Math.min(hi,i));
  if(P.hand!=='both'){let j=i;while(j<hi&&!song.steps[j].notes.some(P.inHand))j++;i=j}
  P.cur=i;P.done=new Set();P.stepMiss=0;$('plPos').value=i;IO.setTargets(P.tab==='learn'?P.targets():[]);
  const s=song.steps[i];$('plBar').textContent='Bar '+(s.bar+1);
  const c=KR.chordAt(song,s.t);$('plChord').innerHTML=c?`<b>${esc(c.sym)}</b><span>${esc(c.rn)}</span>`:'';
  P.renderLearn();if(!quiet)P.save()};
P.lvl=()=>performance.now()<(P.hintUntil||0)?0:(S.help==='auto'?P.helpLvl:+S.help);

/* ---------- input ---------- */
IO.on(function(m,src){if(!P.song||KR.screen!=='player'||$('modal').classList.contains('on')||$('sheet').classList.contains('on'))return;
  if(P.tab==='imp')return P.impNote(m);
  if(P.tab!=='learn'||P.listening)return;
  const s=P.song.steps[P.cur],T=P.targets();
  if(T.includes(m)){
    /* notes of one chord must land together: a note only counts while the others are pressed within a short window (or still held) */
    const now=performance.now(),win=src==='mic'?1600:450;P.pt=P.pt||{};
    if(T.length>1){let lost=false;[...P.done].forEach(x=>{if(x!==m&&!(IO.held.has(x)||now-(P.pt[x]||0)<win)){P.done.delete(x);lost=true}});
      if(lost&&P.done.size===0&&T.length>1)P.say('Press them together: '+T.map(x=>KR.noteName(x,s.key.sf)).join(' + '),'bad')}
    if(P.done.has(m)&&T.length===1)return;
    P.done.add(m);P.pt[m]=now;P.flash(m,'k-ok');
    P.burstAt(m,'#40c057');
    if(T.every(x=>P.done.has(x)))P.stepOk();else{P.renderLearn();clearTimeout(P._pt);P._pt=setTimeout(()=>{if(P.song&&P.tab==='learn'&&P.targets().length>1){const t=performance.now();let ch=false;[...P.done].forEach(x=>{if(!(IO.held.has(x)||t-(P.pt[x]||0)<win)){P.done.delete(x);ch=true}});if(ch)P.renderLearn()}},win+60)}return}
  if(s.notes.some(n=>n.midi===m))return;/* other hand / non-target chord tone */
  if(src==='tap'||src==='midi'||src==='mic-wrong'){P.wrong(m)}});
P.stepOk=function(){const clean=P.stepMiss===0;P.hits++;if(clean){P.combo++;P.maxCombo=Math.max(P.maxCombo,P.combo)}
  IO.fx('ok',P.combo);P.pop(clean?(P.combo>=5?P.combo+'×':'✓'):'✓',clean);
  if(clean&&[10,25,50,100,200].includes(P.combo)){IO.fx('combo');KR.toast(P.combo+' in a row! 🔥')}
  P.autoHelp(clean);
  const end=P.region?P.region[1]:P.song.steps.length-1;
  if(P.cur>=end){P.finish();return}
  P.go(P.cur+1)};
P.wrong=function(m){P.stepMiss++;P.miss++;if(P.combo>=10)KR.toast('Combo lost at '+P.combo);P.combo=0;IO.fx('bad');P.flash(m,'k-bad');
  const s=P.song.steps[P.cur];const want=P.targets().filter(x=>!P.done.has(x)).map(x=>KR.noteName(x,s.key.sf));
  P.say(`You played ${KR.noteName(m,s.key.sf)} — look for ${want.join(' + ')}`,'bad');
  if(P.stepMiss>=3&&P.lvl()>0){P.hintUntil=performance.now()+2500;P.renderLearn();setTimeout(()=>P.renderLearn(),2600)}};
P.say=function(t,cls){const e=$('plMsg');e.textContent=t;e.className='plmsg '+(cls||'');clearTimeout(P._sayT);P._sayT=setTimeout(()=>{e.textContent='';e.className='plmsg'},2400)};
P.pop=function(txt,big){const e=$('plPop');e.textContent=txt;e.classList.remove('go');void e.offsetWidth;e.classList.add('go');e.classList.toggle('big',!!big)};
P.autoHelp=function(clean){if(S.help!=='auto')return;P._win=(P._win||[]).concat([clean]).slice(-24);const r=P._win;
  if(r.length>=24&&r.filter(Boolean).length/r.length>=.9&&P.helpLvl<2){P.helpLvl++;P._win=[];store.set('helpLvl',P.helpLvl);KR.toast(P.helpLvl===1?'Level up! Note names are hidden. Read them from the score.':'Reading pro! Keyboard hints hidden. Score only.');IO.fx('level')}
  else if(r.length>=12&&r.filter(Boolean).length/r.length<.5&&P.helpLvl>0){P.helpLvl--;P._win=[];store.set('helpLvl',P.helpLvl);KR.toast('Bringing a helper back for a moment.')}};
P.finish=function(){const acc=Math.round(100*P.hits/Math.max(1,P.hits+P.miss));const stars=acc>=95?3:acc>=80?2:1;P.save();
  const pass=P.meta.passAcc||0;const passed=acc>=pass;
  const xp=Math.round((passed?10:4)+P.hits*.5+(passed?stars*10:0));KR.Game&&KR.Game.addXp(xp,'song');
  if(P.meta&&P.meta.onDone)P.meta.onDone({acc,stars,maxCombo:P.maxCombo,xp});
  P.celebrate(acc,passed?stars:0,xp,passed?(P.region?'Section complete!':'Piece complete!'):`${acc}%: you need ${pass}% to pass`)};
P.celebrate=function(acc,stars,xp,title){const m=P.meta;const again=m.again?()=>{P.close0();m.again()}:()=>{P.resetStats();if(P.impGoal){P.impGoal.hist=[];P.impStats={inn:0,tot:0}}P.go(P.region?P.region[0]:0)};
  KR.celebrate({title,acc,stars,combo:P.maxCombo,xp,again,againLabel:m.againLabel,map:m.onNext?()=>P.close():null,next:m.onNext&&stars>0&&m.hasNext!==false?()=>{P.close0();m.onNext()}:()=>P.close(),nextLabel:m.onNext&&stars>0?'Next lesson':'Continue'})};
/* close without returning to the map */
P.close0=function(){const oc=P.meta.onClose;P.meta.onClose=()=>{};P.close();P.meta.onClose=oc};

/* ---------- split keyboard: right hand on top, left hand below, each sized to every note that hand plays ---------- */
P.split=store.get('split',false);
P.isLH=n=>n.hand?n.hand==='lh':n.midi<60;
P.handRanges=function(song){const ms=song.notes.map(n=>n.midi);const lo=Math.max(21,Math.floor(Math.min(...ms)/12)*12),hi=Math.min(108,Math.ceil((Math.max(...ms)+1)/12)*12-1);const oct=Math.max(2,Math.round((hi-lo+1)/12));const sp=lo+12*Math.max(1,Math.floor(oct/2));return {rh:[sp,Math.max(hi,sp+11)],lh:[lo,sp-1],split:sp}};
P.flash=function(m,cls){P.kb.flash(m,cls);if(P.split)P.kb2.flash(m,cls)};
P.burstAt=function(m,col){const s=P.song&&P.song.steps[P.cur];const n=s&&s.notes.find(x=>x.midi===m);
  if(P.split&&P.splitR&&m<P.splitR.split){const [fx,fw]=P.kb2.xOf(m);P.fall2.burst(fx+fw/2,col)}else{const [fx,fw]=P.kb.xOf(m);P.fall.burst(fx+fw/2,col)}};

/* ---------- learn rendering ---------- */
P.renderLearn=function(){if(!P.song||P.tab!=='learn')return;const song=P.song,s=song.steps[P.cur],lvl=P.lvl();
  const v=P.view;$('pl-learn').classList.remove('v-sheet','v-both','v-fall');$('pl-learn').classList.add('v-'+v);$('plScore').classList.toggle('hide',v==='fall');$('plFall').classList.toggle('hide',v==='sheet');
  document.querySelectorAll('#plView button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  const split=P.split&&P.splitR&&(P.splitR.rh||P.splitR.lh);
  $('plKb2').classList.toggle('hide',!split||!P.splitR.lh||!P.splitR.rh);$('plFall2').classList.toggle('hide',!split||v==='sheet'||!P.splitR.lh||!P.splitR.rh);
  $('plKb').classList.toggle('kb-split',!!split);$('plKb2').classList.toggle('kb-split',!!split);$('plSplit').classList.toggle('on',!!P.split);
  const marks={},labels={},marks2={},labels2={};
  if(split){const both=P.splitR.rh&&P.splitR.lh;P.kb.setRange(...(P.splitR.rh||P.splitR.lh));if(both)P.kb2.setRange(...P.splitR.lh);
    if(lvl<2&&!P.listening)s.notes.forEach(n=>{if(!P.inHand(n))return;const lh=both&&n.midi<P.splitR.split;const mk=lh?marks2:marks,lb=lh?labels2:labels;mk[n.midi]=P.done.has(n.midi)?'k-ok':(n.hand==='lh'?'k-lh':'k-rh');if(lvl===0)lb[n.midi]=KR.spell(n.midi,s.key.sf).name});
    P.kb.render(marks,labels);if(both)P.kb2.render(marks2,labels2)}
  else{/* keyboard range */
  const need=s.notes.map(n=>n.midi);const kbw=$('plKb').clientWidth||360;
  if(!P.kbRange||need.some(m=>m<P.kbRange[0]||m>P.kbRange[1])){const ahead=[];for(let i=P.cur;i<Math.min(song.steps.length,P.cur+40);i++)song.steps[i].notes.forEach(n=>ahead.push(n.midi));P.kbRange=KR.fitRange(ahead.concat(need),kbw,15);
    if(need.some(m=>m<P.kbRange[0]||m>P.kbRange[1]))P.kbRange=KR.fitRange(need,kbw,15)}
  P.kb.setRange(P.kbRange[0],P.kbRange[1]);
  if(lvl<2&&!P.listening)s.notes.forEach(n=>{if(!P.inHand(n))return;marks[n.midi]=P.done.has(n.midi)?'k-ok':(n.hand==='lh'?'k-lh':'k-rh');if(lvl===0)labels[n.midi]=KR.spell(n.midi,s.key.sf).name});
  P.kb.render(marks,labels)}
  if(v!=='fall'){const svg=$('plSvg');const first=Math.max(P.region?P.region[0]:0,P.cur-1);
    KR.drawStaff(svg,song.steps,{cur:P.cur,first,sf:s.key.sf,names:lvl===0?0:1,hand:P.hand,done:P.done,W:svg.clientWidth,H:svg.clientHeight})}
  $('plAcc').textContent=(P.hits+P.miss)?Math.round(100*P.hits/(P.hits+P.miss))+'%':'';
  $('plCombo').textContent=P.combo>=3?P.combo+'× combo':'';
  const lo=P.region?P.region[0]:0,hi=P.region?P.region[1]:song.steps.length-1;$('plProg').style.width=(100*(P.cur-lo)/Math.max(1,hi-lo))+'%';
  $('plHelp').textContent=['Names on','Keys only','Score only'][lvl];
};
/* animation loop for falling notes + listen */
P.loop=function(){cancelAnimationFrame(P.raf);let last=performance.now();
  const f=now=>{if(!P.song)return;const dt=Math.min(.1,(now-last)/1000);last=now;
    if(P.tab==='learn'&&P.view!=='sheet'){const target=P.song.steps[P.cur].t;
      if(P.listening){P.vt+=dt*P.speed}else{const gap=target-P.vt;P.vt=gap>0?P.vt+Math.min(gap,dt*P.speed*(gap>3?3:1)):target}
      const s=P.song.steps[P.cur];const cs=new Set(s.notes);
      {const fo={hand:P.hand,curSet:cs,done:P.done,names:P.lvl()===0,sf:s.key.sf,waiting:!P.listening&&Math.abs(P.vt-target)<.01,dark:KR.dark(),pps:Math.max(70,130/Math.sqrt(P.speed))};const sp2=P.split&&P.splitR&&P.splitR.rh&&P.splitR.lh;P.fall.draw(P.song,P.vt,P.kb,fo);if(sp2)P.fall2.draw(P.song,P.vt,P.kb2,{...fo,pps:fo.pps*.7})}}
    if(P.listening)P.listenTick(now);
    if(P.tab==='imp'&&P.impPlaying)P.impTick(dt);
    if(P.tab==='chords'&&P.cp.playing)P.cpTick(dt);
    P.raf=requestAnimationFrame(f)};P.raf=requestAnimationFrame(f)};
P.speed=store.get('speed',1);

/* ---------- listen (demo) ---------- */
P.listen=function(){if(P.listening)return P.stopListen();IO.ctx();P.listening=true;$('plListen').textContent='Stop';P.lt=P.song.steps[P.cur].t;P.vt=P.lt;P.li=P.cur;P.lLast=performance.now();IO.setTargets([]);P.renderLearn()};
P.stopListen=function(){if(!P.listening)return;P.listening=false;$('plListen').textContent='Listen';IO.allOff();IO.setTargets(P.targets());P.renderLearn()};
P.listenTick=function(now){const dt=(now-P.lLast)/1000;P.lLast=now;P.lt+=dt*P.speed;const song=P.song;const end=P.region?P.region[1]:song.steps.length-1;
  while(P.li<=end&&song.steps[P.li].t<=P.lt){const s=song.steps[P.li];const ns=s.notes.filter(P.inHand);if(ns.length)IO.play(ns.map(n=>n.midi),Math.min(3,(ns[0].end-ns[0].t)/P.speed+.1),.55);P.cur=P.li;$('plPos').value=P.li;P.li++;if(P.view!=='fall')P.renderLearn();else{const st=song.steps[P.cur];$('plBar').textContent='Bar '+(st.bar+1)}}
  if(P.view==='sheet')P.vt=P.lt;else P.vt=P.lt;
  if(P.li>end&&P.lt>song.steps[end].t+2)P.stopListen()};

/* ---------- chords tab ---------- */
P.keyView=null;
P.renderChordsTab=function(){const song=P.song,k=P.keyView||song.key;const box=$('pl-chords');
  const ch=song.chords;const curC=KR.chordAt(song,song.steps[P.cur].t);
  const uniq=[];ch.forEach(c=>{if(!uniq.some(u=>u.sym===c.sym))uniq.push(c)});
  const counts={};ch.forEach(c=>counts[c.sym]=(counts[c.sym]||0)+1);
  let bars='';let lastBar=-1;
  ch.forEach((c,i)=>{const nb=c.bar!==lastBar;lastBar=c.bar;bars+=`<button class="pchip ${c===curC?'on':''}" data-ci="${i}">${nb?`<i>${c.bar+1}</i>`:''}<b>${esc(c.sym)}</b><span>${esc(c.rn)}</span></button>`});
  const dia=KR.diatonic(k.sf,k.mi,P.sev);
  const keyOpts=KR.ALL_KEYS.map(x=>`<option value="${x.sf},${x.mi}" ${x.sf===k.sf&&x.mi===k.mi?'selected':''}>${KR.keyName(x.sf,x.mi)}</option>`).join('');
  box.innerHTML=`
  <div class="cp" id="cpPanel">
    <div class="cpnow" id="cpNow"></div>
    <div class="cpbar"><i id="cpBarFill"></i></div>
    <div class="cpnext" id="cpNext"></div>
    <div class="row cprow"><button id="cpPlay" class="primary">${P.cp.playing?'Pause':'Play along'}</button>
      <select id="cpSpeed" aria-label="Speed"><option value="0.5">50%</option><option value="0.75">75%</option><option value="1">100%</option></select>
      <select id="cpSound" aria-label="Sound"><option value="chords">Chord sound</option><option value="full">Full piece</option><option value="off">Silent</option></select></div>
    <input id="cpPos" type="range" min="0" max="${Math.ceil(song.dur)}" step=".1" value="${P.cp.t}" aria-label="Position">
  </div>
  <div class="keyhead"><div><small>This piece is in</small><h3>${esc(KR.keyName(song.key.sf,song.key.mi))}</h3><p>${Math.abs(song.key.sf)} ${song.key.sf<0?'flat':'sharp'}${Math.abs(song.key.sf)===1?'':'s'} · ${uniq.length} different chords · tap any chord to learn it</p></div></div>
  <h4>The song's chords, in order</h4>
  <div class="lane" id="lane">${bars||'<p class="mute">No chords found.</p>'}</div>
  <h4>Most used</h4>
  <div class="cgrid">${uniq.sort((a,b)=>counts[b.sym]-counts[a.sym]).slice(0,8).map(c=>P.chordCard(c.root,c.id,c.key.sf,song.key,counts[c.sym]+'×',c.bass)).join('')}</div>
  <div class="row between"><h4>Chords in ${esc(KR.keyName(k.sf,k.mi))}</h4><div class="seg sm" id="sevSeg"><button class="${P.sev?'':'on'}" data-s="0">Triads</button><button class="${P.sev?'on':''}" data-s="1">7ths</button></div></div>
  <label class="keysel">See them in another key <select id="keyPick">${keyOpts}</select></label>
  <div class="cgrid">${dia.map(c=>P.chordCard(c.root,c.id,k.sf,k)).join('')}</div>
  <h4>Spice chords for ${esc(KR.keyShort(k.sf,k.mi))}</h4><p class="mute">Borrowed from outside the key. These make improvising sound "pro".</p>
  <div class="cgrid">${KR.spiceChords(k.sf,k.mi).map(c=>P.chordCard(c.root,c.id,k.sf,k,null,null,c.why)).join('')}</div>
  <h4>Progressions to practise in ${esc(KR.keyShort(k.sf,k.mi))}</h4>
  <div class="progs">${KR.PROGRESSIONS.map((p,i)=>{const t=KR.tonicPc(k.sf,k.mi)+(k.mi?3:0);const chs=p.deg.map(([iv,id])=>({root:(t+iv)%12,id}));return `<button class="prog" data-pi="${i}"><b>${esc(p.name)}</b><span>${chs.map(c=>esc(KR.chordSym(c.root,c.id,k.sf))).join(' → ')}</span><small>${esc(p.note)}</small></button>`}).join('')}</div>`;
  const lane=$('lane');const on=lane.querySelector('.on');if(on)lane.scrollLeft=on.offsetLeft-lane.clientWidth/2;
  lane.onclick=e=>{const b=e.target.closest('[data-ci]');if(!b)return;const c=ch[+b.dataset.ci];P.cpSeek(c.t+.001)};
  $('cpPlay').onclick=P.cpToggle;$('cpSpeed').value=String(P.cp.speed);$('cpSpeed').onchange=e=>{P.cp.speed=+e.target.value;store.set('cpSpeed',P.cp.speed)};
  $('cpSound').value=P.cp.sound;$('cpSound').onchange=e=>{P.cp.sound=e.target.value;store.set('cpSound',P.cp.sound);IO.allOff()};
  $('cpPos').oninput=e=>P.cpSeek(+e.target.value);
  $('cpNow').onclick=()=>{const c=KR.chordAt(song,P.cp.t)||song.chords[0];if(c)KR.chordSheet(c.root,c.id,{key:song.key,bass:c.bass,sf:c.key.sf,where:`Bar ${c.bar+1}`,jump:()=>{const st=song.steps.find(s=>s.t>=c.t-1e-3);if(st){P.setTab('learn');P.go(st.i)}}})};
  P.cp.last=undefined;P.renderCp();
  box.querySelectorAll('.ccard').forEach(b=>b.onclick=()=>KR.chordSheet(+b.dataset.r,b.dataset.id,{key:JSON.parse(b.dataset.k),sf:+b.dataset.sf,why:b.dataset.why||''}));
  $('sevSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;P.sev=b.dataset.s==='1';P.renderChordsTab()};
  $('keyPick').onchange=e=>{const [sf,mi]=e.target.value.split(',').map(Number);P.keyView={sf,mi};P.renderChordsTab()};
  box.querySelectorAll('.prog').forEach(b=>b.onclick=()=>{const p=KR.PROGRESSIONS[+b.dataset.pi];const t=KR.tonicPc(k.sf,k.mi)+(k.mi?3:0);let d=0;p.deg.forEach(([iv,id])=>{IO.play(KR.voicing((t+iv)%12,id),.95,.5,d);d+=1})});
};
P.chordCard=function(root,id,sf,key,badge,bass,why){const v=KR.voicing(root,id);const sym=KR.chordSym(root,id,sf,bass);const rn=key?KR.roman(root,id,key.sf,key.mi):'';
  return `<button class="ccard" data-r="${root}" data-id="${id}" data-sf="${sf}" data-k='${JSON.stringify(key||{sf,mi:0})}' ${why?`data-why="${esc(why)}"`:''}><div class="ct"><b>${esc(sym)}</b><span>${esc(rn)}</span>${badge?`<em>${esc(badge)}</em>`:''}</div>${KR.miniKeys(v,{sf,width:'100%',span:24})}<small>${esc(KR.chordById(id).name)}</small></button>`};

/* ---------- chord play-along ---------- */
P.cp={t:0,playing:false,speed:store.get('cpSpeed',.75),sound:store.get('cpSound','chords'),last:undefined,si:0};
P.twoHand=c=>{const lh=36+c.root+(c.root<5?12:0);return [lh].concat(KR.voicing(c.root,c.id))};
P.renderCp=function(){const song=P.song;if(!song||!$('cpNow'))return;const t=P.cp.t;const c=KR.chordAt(song,t)||song.chords[0];if(!c)return;
  P.cp.last=c;const i=song.chords.indexOf(c),nx=song.chords[i+1],nx2=song.chords[i+2];
  $('cpNow').innerHTML=`<div class="cph"><small>Bar ${c.bar+1} · now</small><b>${esc(c.sym)}</b><span>${esc(c.rn)} · ${esc(KR.chordById(c.id).name)}</span></div>${KR.miniKeys(P.twoHand(c),{sf:c.key.sf,names:true,width:'100%',lo:36,hi:83})}`;
  $('cpNext').innerHTML=nx?`<small>Next</small><b>${esc(nx.sym)}</b>${KR.miniKeys(P.twoHand(nx),{sf:nx.key.sf,width:'100%',lo:36,hi:83,h:40})}${nx2?`<em>then ${esc(nx2.sym)}</em>`:''}`:'<small>Last chord</small>';
  document.querySelectorAll('#lane .pchip').forEach(b=>b.classList.toggle('on',+b.dataset.ci===i));
  const on=document.querySelector('#lane .pchip.on');const lane=$('lane');if(on&&lane)lane.scrollTo({left:on.offsetLeft-lane.clientWidth/2+on.clientWidth/2,behavior:'smooth'})};
P.cpSeek=function(t){P.cp.t=t;P.cp.si=P.song.steps.findIndex(s=>s.t>=t);if(P.cp.si<0)P.cp.si=P.song.steps.length;IO.allOff();P.cp.last=undefined;P.renderCp();if(P.cp.playing&&P.cp.sound==='chords'){const c=KR.chordAt(P.song,t);if(c)IO.play(P.twoHand(c),Math.min(4,(c.end-t)/P.cp.speed),.45)}};
P.cpToggle=function(){if(P.cp.playing)return P.stopCp();IO.ctx();P.cp.playing=true;if(P.cp.t>=P.song.dur)P.cp.t=0;P.cpSeek(P.cp.t);$('cpPlay').textContent='Pause'};
P.stopCp=function(){if(!P.cp.playing)return;P.cp.playing=false;IO.allOff();if($('cpPlay'))$('cpPlay').textContent='Play along'};
P.cpTick=function(dt){const song=P.song,sp=P.cp.speed;P.cp.t+=dt*sp;
  if(P.cp.sound==='full'){while(P.cp.si<song.steps.length&&song.steps[P.cp.si].t<=P.cp.t){const s=song.steps[P.cp.si];IO.play(s.notes.map(n=>n.midi),Math.min(3,(s.notes[0].end-s.notes[0].t)/sp+.1),.5);P.cp.si++}}
  const c=KR.chordAt(song,P.cp.t);
  if(c&&c!==P.cp.last){if(P.cp.sound==='chords')IO.play(P.twoHand(c),Math.min(4,(c.end-c.t)/sp),.45);P.renderCp()}
  if(c){const f=Math.min(1,(P.cp.t-c.t)/Math.max(.01,c.end-c.t));$('cpBarFill').style.width=(f*100)+'%'}
  if(Math.random()<.1&&$('cpPos'))$('cpPos').value=P.cp.t;
  if(P.cp.t>song.dur+.5){P.stopCp();P.cp.t=0}};

/* ---------- improvise ---------- */
P.impPlaying=false;P.impScale=store.get('impScale','key');P.backing=store.get('backing','chords');P.impStats={inn:0,tot:0};
P.renderImp=function(){const song=P.song;const t=P.impT;const c=KR.chordAt(song,t);const idx=c?song.chords.indexOf(c):-1;const nx=song.chords[idx+1];const k=c?c.key:song.key;
  const kkey=song.key;
  $('impNow').innerHTML=c?`<small>Now</small><b>${esc(c.sym)}</b><span>${esc(c.rn)} · ${esc(KR.chordById(c.id).name)}</span>`:'<small>Now</small><b>—</b>';
  $('impNext').innerHTML=nx?`<small>Next</small><b>${esc(nx.sym)}</b><span>${esc(nx.rn)}</span>`:'';
  $('impKey').textContent='Key: '+KR.keyName(kkey.sf,kkey.mi);
  const scale=P.impScale==='pent'?KR.pentatonic(kkey.sf,kkey.mi):P.impScale==='blues'?KR.blues(kkey.sf,kkey.mi):P.impScale==='chord'?[]:KR.scalePcs(kkey.sf,kkey.mi);
  const tones=c?KR.chordNotes(c.root,c.id):[];
  P.impSets={scale,tones};
  const kbw=$('impKb').clientWidth||360;const r=KR.fitRange([55,79],kbw,15);P.ikb.setRange(r[0],r[1]);
  const marks={},labels={};for(let m=r[0];m<=r[1];m++){const pc=m%12;if(tones.includes(pc)){marks[m]='k-fit';labels[m]=KR.pcName(pc,k.sf)}else if(scale.includes(pc))marks[m]='k-scale'}
  if(c){const rootM=[...Array(r[1]-r[0]+1)].map((_,i)=>r[0]+i).filter(m=>m%12===c.root);rootM.forEach(m=>marks[m]='k-fit k-root')}
  P.ikb.render(marks,labels);
  $('impTip').textContent=c?(P.impScale==='chord'?'Only chord tones are lit. Target these on strong beats.':'Dark purple = notes of '+c.sym+' (safest). Light purple = '+({key:'the key scale',pent:'the pentatonic scale (can\'t-miss notes)',blues:'the blues scale'}[P.impScale]||'')+'.'):'';
  const st=P.impStats;if(P.impGoal){if(!P.impGoal.hist.length)$('impScore').textContent=`Goal: play ${P.impGoal.n} notes where ${Math.round(P.impGoal.fit*100)}% fit the music. Press Play and go!`}else $('impScore').textContent=st.tot?`${Math.round(100*st.inn/st.tot)}% of your notes fit`:'';
  /* mini progression strip */
  const strip=song.chords.slice(Math.max(0,idx-1),idx+6).map(x=>`<span class="${x===c?'on':''}">${esc(x.sym)}</span>`).join('');$('impStrip').innerHTML=strip;
  $('impPos').max=Math.ceil(song.dur);$('impPos').value=t;$('impPlay').textContent=P.impPlaying?'Pause':'Play';
  document.querySelectorAll('#impScaleSeg button').forEach(b=>b.classList.toggle('on',b.dataset.s===P.impScale));
  document.querySelectorAll('#impBackSeg button').forEach(b=>b.classList.toggle('on',b.dataset.b===P.backing));};
P.impNote=function(m){const s=P.impSets||{scale:[],tones:[]};const pc=m%12;const fit=s.tones.includes(pc)||s.scale.includes(pc);P.impStats.tot++;if(fit)P.impStats.inn++;
  P.ikb.flash(m,fit?'k-ok':'k-bad');
  if(P.impGoal){const G=P.impGoal;G.hist.push(fit);if(G.hist.length>G.n)G.hist.shift();const r=G.hist.filter(Boolean).length/G.hist.length;
    $('impScore').textContent=`Goal: ${Math.min(G.hist.length,G.n)}/${G.n} notes · ${Math.round(r*100)}% fit (need ${Math.round(G.fit*100)}%)`;
    if(G.hist.length>=G.n&&r>=G.fit&&!G.done){G.done=true;P.stopImp();const acc=Math.round(r*100);const stars=acc>=95?3:acc>=85?2:1;const xp=20+Math.round(G.n/2);KR.Game.addXp(xp,'improv');
      if(P.meta.onDone)P.meta.onDone({acc:100,stars,xp});P.celebrate(acc,stars,xp,'Great improvising!')}return}
  $('impScore').textContent=`${Math.round(100*P.impStats.inn/P.impStats.tot)}% of your notes fit`};
P.impPlay=function(){if(P.impPlaying)return P.stopImp();IO.ctx();P.impPlaying=true;P.impLastChord=null;P.impSi=P.song.steps.findIndex(s=>s.t>=P.impT);if(P.impSi<0)P.impSi=0;P.renderImp()};
P.stopImp=function(){if(!P.impPlaying)return;P.impPlaying=false;IO.allOff();$('impPlay')&&($('impPlay').textContent='Play')};
P.impTick=function(dt){const sp=+$('impSpeed').value;P.impT+=dt*sp;const song=P.song;
  if(P.backing==='full'){while(P.impSi<song.steps.length&&song.steps[P.impSi].t<=P.impT){const s=song.steps[P.impSi];IO.play(s.notes.map(n=>n.midi),Math.min(3,(s.notes[0].end-s.notes[0].t)/sp+.1),.5);P.impSi++}}
  const c=KR.chordAt(song,P.impT);
  if(c!==P.impLastChord){P.impLastChord=c;if(c&&P.backing==='chords'){const v=KR.voicing(c.root,c.id);IO.play([36+c.root+(c.root>7?0:12)].concat(v),Math.min(4,(c.end-c.t)/sp),.42)}P.renderImp()}
  else if(Math.random()<.05)$('impPos').value=P.impT;
  if(P.impT>song.dur+1){P.stopImp();P.impT=0}};

/* ---------- build DOM bindings ---------- */
P.init=function(){
  P.kb=new KR.Keyboard($('plKb'),m=>{IO.noteOn(m,.6);setTimeout(()=>IO.noteOff(m),400);IO.emit(m,'tap')});
  P.ikb=new KR.Keyboard($('impKb'),m=>{IO.noteOn(m,.6);setTimeout(()=>IO.noteOff(m),400);IO.emit(m,'tap')});
  P.fall=new KR.Falling($('plFall'));P.fall2=new KR.Falling($('plFall2'));
  P.kb2=new KR.Keyboard($('plKb2'),m=>{IO.noteOn(m,.6);setTimeout(()=>IO.noteOff(m),400);IO.emit(m,'tap')});
  $('player').classList.toggle('side-min',store.get('sideMin',false));
  $('plSide').onclick=()=>{const on=!$('player').classList.contains('side-min');$('player').classList.toggle('side-min',on);store.set('sideMin',on);$('plSide').setAttribute('aria-label',on?'Show side panel':'Hide side panel');P.kbRange=null;setTimeout(()=>P.renderLearn(),30)};
  $('plRot').onclick=async()=>{const d=document;try{if(screen.orientation&&String(screen.orientation.type).startsWith('landscape')&&d.fullscreenElement){try{screen.orientation.unlock()}catch(e){}await d.exitFullscreen();return}
      if(!d.fullscreenElement&&d.documentElement.requestFullscreen)await d.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}
    catch(e){KR.toast('Turn your phone sideways: the layout switches to landscape automatically')}};
  $('plSplit').onclick=()=>{P.split=!P.split;store.set('split',P.split);P.kbRange=null;P.renderLearn();KR.toast(P.split?'Split keys: high notes on top, low notes below':'Single keyboard')};
  $('plBack').onclick=P.close;
  $('plTabs').onclick=e=>{const b=e.target.closest('button');if(b)P.setTab(b.dataset.t)};
  $('plView').onclick=e=>{const b=e.target.closest('button');if(!b)return;P.view=b.dataset.v;store.set('view',P.view);P.renderLearn()};
  $('plPrev').onclick=()=>{P.stopListen();P.go(P.cur-1);P.vt=P.song.steps[P.cur].t};
  $('plNext').onclick=()=>{P.stopListen();P.miss++;P.combo=0;P.go(P.cur+1)};
  $('plListen').onclick=P.listen;
  $('plHint').onclick=()=>{P.hintUntil=performance.now()+3000;const s=P.song.steps[P.cur];IO.play(s.notes.filter(P.inHand).map(n=>n.midi),1,.5);P.renderLearn();setTimeout(()=>P.renderLearn(),3100)};
  $('plPos').oninput=e=>{P.stopListen();P.go(+e.target.value);P.vt=P.song.steps[P.cur].t-1};
  $('plHands').onchange=e=>{P.hand=e.target.value;P.go(P.cur)};
  $('plSpeed').value=String(P.speed);$('plSpeed').onchange=e=>{P.speed=+e.target.value;store.set('speed',P.speed)};
  $('plLoop').onclick=()=>{if(P.region&&!P.meta.bars){P.region=null;$('plLoop').classList.remove('on');KR.toast('Loop off');return}
    const b=P.song.steps[P.cur].bar;const st=P.song.steps.filter(s=>s.bar>=b&&s.bar<=b+3);if(!st.length)return;P.region=[st[0].i,st[st.length-1].i];$('plLoop').classList.add('on');KR.toast(`Looping bars ${b+1}–${b+4}`);P.resetStats();P.go(P.region[0])};
  $('plHelp').onclick=()=>{if(S.help==='auto'){P.helpLvl=(P.helpLvl+1)%3;store.set('helpLvl',P.helpLvl)}else{S.help=String((+S.help+1)%3);store.set('help',S.help)}P.renderLearn()};
  $('impPlay').onclick=P.impPlay;
  $('impPos').oninput=e=>{P.impT=+e.target.value;P.impLastChord=null;P.impSi=P.song.steps.findIndex(s=>s.t>=P.impT);P.renderImp()};
  $('impScaleSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;P.impScale=b.dataset.s;store.set('impScale',P.impScale);P.renderImp()};
  $('impBackSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;P.backing=b.dataset.b;store.set('backing',P.backing);IO.allOff();P.renderImp()};
  $('impNow').onclick=()=>{const c=KR.chordAt(P.song,P.impT);if(c)KR.chordSheet(c.root,c.id,{key:P.song.key,sf:c.key.sf,bass:c.bass})};
  $('impNext').onclick=()=>{const c=KR.chordAt(P.song,P.impT);const i=P.song.chords.indexOf(c);const n=P.song.chords[i+1];if(n)KR.chordSheet(n.root,n.id,{key:P.song.key,sf:n.key.sf,bass:n.bass})};
  new ResizeObserver(()=>{if(P.song&&KR.screen==='player'){P.kbRange=null;if(P.tab==='learn')P.renderLearn();if(P.tab==='imp')P.renderImp()}}).observe($('player'));
};
})();
