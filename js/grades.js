/* Keyreader: Grades 1–8 — generators (sight-reading, technique, coordination, improvisation) and the graded units */
(function(){
const KR=window.KR;
/* ---------- seeded random ---------- */
function rng(seed){let s=(seed>>>0)||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const Gen=KR.Gen={};

/* ---------- grade parameters ---------- */
const NEWKEYS={1:[[0,0],[1,0],[-1,0],[0,1],[-1,1]],2:[[2,0],[-2,0],[1,1],[-2,1]],3:[[3,0],[-3,0],[2,1],[-3,1]],4:[[4,0],[-4,0],[3,1],[-4,1]],5:[[5,0],[-5,0],[4,1],[-5,1]],6:[[6,0],[-6,0],[5,1],[-6,1]],7:[[-5,0],[4,0],[3,1],[5,1]],8:[[6,0],[-6,0],[-6,1],[6,1]]};
const keysUpTo=g=>{const o=[];for(let i=1;i<=Math.min(6,g);i++)o.push(...NEWKEYS[i]);return o};
const GP={
 1:{bars:4,meters:[[4,4],[3,4]],rh:[60,69],lh:[48,55],step:.82,leap:2,lvl:1,bpm:72,chrom:0},
 2:{bars:6,meters:[[4,4],[3,4],[2,4]],rh:[60,72],lh:[45,57],step:.72,leap:3,lvl:2,bpm:80,chrom:0},
 3:{bars:8,meters:[[4,4],[3,4],[6,8]],rh:[57,76],lh:[41,60],step:.66,leap:4,lvl:3,bpm:84,chrom:.03},
 4:{bars:8,meters:[[4,4],[3,4],[6,8],[2,4]],rh:[55,79],lh:[38,60],step:.6,leap:5,lvl:4,bpm:88,chrom:.06},
 5:{bars:12,meters:[[4,4],[3,4],[6,8],[3,8]],rh:[55,84],lh:[36,62],step:.56,leap:6,lvl:5,bpm:92,chrom:.08},
 6:{bars:12,meters:[[4,4],[3,4],[6,8],[9,8],[2,4]],rh:[53,88],lh:[33,64],step:.52,leap:7,lvl:6,bpm:96,chrom:.1},
 7:{bars:16,meters:[[4,4],[3,4],[6,8],[9,8],[5,4]],rh:[52,91],lh:[31,65],step:.5,leap:7,lvl:6,bpm:100,chrom:.12},
 8:{bars:16,meters:[[4,4],[3,4],[6,8],[9,8],[12,8],[5,4]],rh:[50,93],lh:[29,67],step:.48,leap:8,lvl:6,bpm:104,chrom:.14}};
/* rhythm patterns per bar length (quarters), [min level, pattern] */
const PATS={
 4:[[1,[4]],[1,[2,2]],[1,[1,1,2]],[1,[2,1,1]],[1,[1,1,1,1]],[1,[3,1]],[1,[1,2,1]],[2,[.5,.5,1,1,1]],[2,[1,.5,.5,2]],[2,[1.5,.5,1,1]],[2,[1,1,.5,.5,1]],[2,[1.5,.5,2]],
    [3,[.5,.5,.5,.5,1,1]],[3,[1,.5,.5,.5,.5,1]],[3,[.75,.25,1,2]],[4,[.25,.25,.5,1,2]],[4,[.25,.25,.25,.25,1,1,1]],[4,[.5,1,.5,2]],[4,[.75,.25,.75,.25,2]],[5,[.5,.5,.25,.25,.25,.25,1,1]],[5,[1,.25,.25,.5,1,1]],[6,[.25,.25,.25,.25,.25,.25,.25,.25,2]],[6,[.5,1,1,.5,1]],[6,[.25,.5,.25,1,.5,.5,1]]],
 3:[[1,[3]],[1,[2,1]],[1,[1,1,1]],[1,[1,2]],[2,[1,.5,.5,1]],[2,[1.5,.5,1]],[2,[.5,.5,1,1]],[3,[.75,.25,1,1]],[3,[.5,.5,.5,.5,1]],[4,[.25,.25,.5,1,1]],[5,[.25,.25,.25,.25,.5,.5,1]],[6,[.5,1,.5,1]]],
 2:[[1,[2]],[1,[1,1]],[2,[.5,.5,1]],[2,[1.5,.5]],[3,[.25,.25,.5,1]],[4,[.75,.25,1]],[5,[.25,.25,.25,.25,.5,.5]]],
 c3:[[1,[3]],[1,[1.5,1.5]],[2,[1,.5,1.5]],[2,[1,.5,1,.5]],[3,[.5,.5,.5,1.5]],[3,[.5,.5,.5,1,.5]],[4,[.75,.25,.5,1.5]],[5,[.5,.5,.5,.5,.5,.5]],[6,[.25,.25,.5,.5,1.5]]],
 c1_5:[[1,[1.5]],[2,[1,.5]],[3,[.5,.5,.5]],[4,[.75,.25,.5]],[5,[.25,.25,.5,.5]]],
 c4_5:[[1,[1.5,1.5,1.5]],[2,[1,.5,1.5,1.5]],[3,[.5,.5,.5,1.5,1.5]],[4,[1,.5,1,.5,1.5]],[5,[.5,.5,.5,.5,.5,.5,1.5]]],
 c6:[[1,[3,3]],[2,[1.5,1.5,3]],[3,[1,.5,1.5,1,.5,1.5]],[5,[.5,.5,.5,1.5,.5,.5,.5,1.5]]],
 5:[[1,[3,2]],[2,[1,1,1,2]],[3,[.5,.5,1,1,2]],[5,[1,.5,.5,1,1,1]]]};
const patKey=(num,den)=>{if(den===8){return num===3?'c1_5':num===6?'c3':num===9?'c4_5':'c6'}return String(num)};
const barLen=(num,den)=>num*4/den;

/* ---------- harmony ---------- */
const TEMPL={4:[[0,3,4,0],[0,4,4,0],[0,0,4,0],[0,5,4,0],[0,3,0,4,0]],6:[[0,3,4,0,4,0],[0,5,3,4,4,0],[0,0,3,4,4,0]],8:[[0,3,4,0,0,3,4,0],[0,5,1,4,0,3,4,0],[0,0,3,3,4,4,0,0],[0,4,5,3,0,3,4,0],[0,5,3,4,0,5,4,0]]};
function progression(r,bars){if(TEMPL[bars])return pick(r,TEMPL[bars]).slice(0,bars);const o=[];while(o.length<bars-4)o.push(...pick(r,TEMPL[8]).slice(0,4));const end=pick(r,TEMPL[4]);while(o.length+end.length>bars)o.pop();while(o.length+end.length<bars)o.push(0);return o.concat(end)}
function scaleOf(sf,mi){const t=KR.tonicPc(sf,mi);return (mi?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).map(i=>(t+i)%12)}
function chordPcs(sc,deg,mi){const pcs=[sc[deg%7],sc[(deg+2)%7],sc[(deg+4)%7]];if(mi&&deg===4)pcs[1]=(sc[6]+1)%12;return pcs}
const near=(pc,target,lo,hi)=>{let m=pc+12*Math.round((target-pc)/12);while(m<lo)m+=12;while(m>hi)m-=12;return m};

/* ---------- melody ---------- */
function melody(r,o){/* o: sc,mi,prog,num,den,range,step,leap,lvl,chrom */
  const [lo,hi]=o.range;const L=barLen(o.num,o.den);const pk=patKey(o.num,o.den);const pool=(PATS[pk]||PATS['4']).filter(p=>p[0]<=o.lvl).map(p=>p[1]).filter(p=>Math.abs(p.reduce((a,b)=>a+b,0)-L)<1e-6);
  const raised=o.mi?(o.sc[6]+1)%12:-1;
  const allowFor=deg=>{const pcs=o.sc.slice();if(o.mi&&deg===4)pcs[6]=raised;const a=[];for(let m=lo;m<=hi;m++)if(pcs.includes(m%12))a.push(m);return a};
  const notes=[];let t=0,prev=near(o.sc[0],(lo+hi)/2+2,lo,hi),dir=r()<.5?1:-1;
  o.prog.forEach((deg,bi)=>{const last=bi===o.prog.length-1;const allow=allowFor(deg);const ct=chordPcs(o.sc,deg,o.mi);
    let pat=last?(L%1===0&&L>=2?(r()<.5?[L]:[L-L/2,L/2].map(x=>x)):[L]):pick(r,pool.length?pool:[[L]]);if(last&&pat.length>1)pat=[L/2,L/2];
    pat.forEach((q,ni)=>{let m;
      if(last&&ni===pat.length-1)m=near(o.sc[0],prev,lo,hi);
      else if(ni===0){const cands=allow.filter(x=>ct.includes(x%12)&&Math.abs(x-prev)<=Math.max(5,o.leap*2));m=cands.length?cands.reduce((a,b)=>Math.abs(b-prev)<Math.abs(a-prev)||(Math.abs(b-prev)===Math.abs(a-prev)&&r()<.5)?b:a):near(ct[0],prev,lo,hi)}
      else{const i=allow.indexOf(prev);const x=r();
        if(i<0)m=allow.reduce((a,b)=>Math.abs(b-prev)<Math.abs(a-prev)?b:a);
        else if(x<o.step){if(r()>.68)dir=-dir;let j=i+dir;if(j<0||j>=allow.length){dir=-dir;j=i+dir}m=allow[Math.max(0,Math.min(allow.length-1,j))]}
        else if(x<o.step+.1)m=prev;
        else{const leaps=allow.filter(y=>ct.includes(y%12)&&y!==prev&&Math.abs(allow.indexOf(y)-i)<=o.leap);m=leaps.length?pick(r,leaps):allow[Math.max(0,Math.min(allow.length-1,i+dir))]}
        if(o.chrom&&r()<o.chrom&&!last){const c=m-1;if(!o.sc.includes(((c%12)+12)%12)&&c>=lo)m=c}}
      notes.push({midi:m,t,q});prev=m;t+=q})});
  /* step into the final tonic */
  if(notes.length>2){const f=notes[notes.length-1];const pen=notes[notes.length-2];const cand=[f.midi+(o.mi?1:1),f.midi+2,f.midi-1,f.midi-2].filter(x=>x>=lo&&x<=hi&&(o.sc.includes(x%12)||x%12===raised));if(cand.length&&Math.abs(pen.midi-f.midi)>2)pen.midi=pick(r,cand)}
  return notes}

/* ---------- left-hand accompaniment ---------- */
function accomp(r,o,style){const [lo,hi]=o.lh;const L=barLen(o.num,o.den);const compound=o.den===8;const out=[];const ctr=(lo+hi)/2-3;
  o.prog.forEach((deg,bi)=>{const t0=bi*L;const pcs=chordPcs(o.sc,deg,o.mi);const root=near(pcs[0],ctr,lo,hi-7>lo?hi-7:hi);const third=near(pcs[1],root+4,root,root+12),fifth=near(pcs[2],root+7,root,root+12);
    const add=(m,t,q)=>{if(m>=lo-5&&m<=hi+5)out.push({midi:m,t:t0+t,q})};
    const last=bi===o.prog.length-1;let s=style;if(last&&s!=='none')s='long';
    if(s==='long')add(root,0,L);
    else if(s==='root5'){add(root,0,L);add(fifth,0,L)}
    else if(s==='halves'){if(compound){add(root,0,L/2);add(fifth,L/2,L/2)}else if(o.num===3){add(root,0,2);add(fifth,2,1)}else{for(let b=0;b<L;b+=2)add(b%4===0?root:fifth,b,Math.min(2,L-b))}}
    else if(s==='broken'){const seq=[root,third,fifth,third];const step=compound?1.5:1;let k=0;for(let b=0;b<L-1e-6;b+=step)add(seq[k++%4],b,step)}
    else if(s==='waltz'&&o.num===3&&!compound){add(root,0,1);add(third,1,1);add(fifth,1,1);add(third,2,1);add(fifth,2,1)}
    else if(s==='waltz'){add(root,0,L/2);add(third,L/2,L/2);add(fifth,L/2,L/2)}
    else if(s==='alberti'){const seq=compound?[root,fifth,third,fifth,third,fifth]:[root,fifth,third,fifth];let k=0;for(let b=0;b<L-1e-6;b+=.5)add(seq[k++%seq.length],b,.5)}
    else if(s==='arp'){const seq=[root,fifth,root+12,third+12,root+12,fifth];let k=0;for(let b=0;b<L-1e-6;b+=.5)add(seq[k++%6],b,.5)}
    else if(s==='stride'){const beat=compound?1.5:1;for(let b=0,k=0;b<L-1e-6;b+=beat,k++){if(k%2===0)add(root-12>=lo-5?root-12:root,b,beat);else{add(third+12>hi?third:third+12-12,b,beat);add(fifth,b,beat);add(root+12,b,beat)}}}
    else if(s==='octaves'){const h=compound?L/2:Math.min(2,L);for(let b=0;b<L-1e-6;b+=h){add(root,b,h);add(root-12,b,h)}}
    else if(s==='counter'){const seq=[root,third,fifth,root+12];const h=compound?1.5:1;let k=Math.floor(r()*4),d=r()<.5?1:-1;for(let b=0;b<L-1e-6;b+=h){add(seq[(k+4)%4],b,h);k+=d;if(r()<.3)d=-d}}});
  return out}

/* ---------- build a song from note lists ---------- */
function toSong(def,parts){const ppq=480,notes=[];
  parts.forEach(([hand,list])=>list.forEach(n=>notes.push({midi:n.midi,tick:Math.round((n.t+(def.pickT||0))*ppq),dur:Math.max(1,Math.round(n.q*ppq)-10),hand})));
  return KR.finishSong({ppq,notes,tempos:[{tick:0,us:Math.round(6e7/(def.bpm||80))}],sigs:[{tick:0,num:def.num||4,den:def.den||4}],keys:[{tick:0,sf:def.sf,mi:def.mi}],title:def.title,sub:def.sub,id:def.id,trustKey:true})}

/* ---------- public generators ---------- */
Gen.sight=function(grade,opt){opt=opt||{};const P=GP[grade];const seed=opt.seed||(Date.now()^Math.floor(Math.random()*1e9));const r=rng(seed);
  const keys=opt.newKeys?NEWKEYS[grade]:keysUpTo(grade);const [sf,mi]=opt.key||pick(r,keys);const [num,den]=opt.meter||pick(r,P.meters);
  const bars=opt.bars||P.bars;const sc=scaleOf(sf,mi);const prog=progression(r,bars);
  const hands=opt.hands||'ht';const lhStyle=opt.lh||(grade<=1?'long':grade===2?pick(r,['long','root5','halves']):grade===3?pick(r,['halves','broken','waltz']):grade===4?pick(r,['broken','waltz','alberti']):pick(r,['alberti','arp','counter','waltz','stride']));
  const base={sc,mi,prog,num,den,step:P.step,leap:P.leap,lvl:P.lvl,chrom:P.chrom};
  let rh=[],lh=[];
  if(hands==='lh')lh=melody(r,{...base,range:P.lh});
  else{rh=melody(r,{...base,range:P.rh});if(hands==='ht')lh=accomp(r,{...base,lh:P.lh},lhStyle)}
  const title=opt.title||'Sight-reading';
  return toSong({sf,mi,num,den,bpm:P.bpm,title,sub:`${KR.keyName(sf,mi)} · ${num}/${den}`,id:'gen'},[['rh',rh],['lh',lh]])};

Gen.etude=function(grade,style,opt){opt=opt||{};const P=GP[grade];const r=rng(opt.seed||Date.now());const [sf,mi]=pick(r,keysUpTo(grade));
  const meters=style==='waltz'?[[3,4]]:P.meters.filter(m=>!(style==='alberti'&&m[1]===8&&m[0]===3));const [num,den]=pick(r,meters);const bars=Math.max(8,P.bars);const sc=scaleOf(sf,mi);const prog=progression(r,bars);
  const base={sc,mi,prog,num,den,step:Math.min(.85,P.step+.1),leap:Math.max(2,P.leap-1),lvl:Math.max(1,P.lvl-1),chrom:P.chrom/2};
  const rh=melody(r,{...base,range:P.rh}),lh=accomp(r,{...base,lh:P.lh},style);
  return toSong({sf,mi,num,den,bpm:P.bpm-8,title:'Coordination étude',sub:`${KR.keyName(sf,mi)} · ${STYLE_NAMES[style]||style}`},[['rh',rh],['lh',lh]])};
const STYLE_NAMES={long:'held bass notes',root5:'open fifths',halves:'root & fifth',broken:'broken chords',waltz:'waltz bass',alberti:'Alberti bass',arp:'flowing arpeggios',stride:'stride bass',octaves:'bass octaves',counter:'two independent lines'};

/* technique warm-up: scale, arpeggio, broken chords / cadence in one key */
Gen.tech=function(grade,sf,mi){const t=KR.tonicPc(sf,mi);const sc=mi?[0,2,3,5,7,8,11]:[0,2,4,5,7,9,11];
  const octs=grade<=1?1:2;const q=grade<=2?1:.5;const ht=grade>=3;const contrary=grade>=4;const rhBase=near(t,62,57,67),lhBase=rhBase-12;
  const up=(base,n)=>{const a=[];for(let o=0;o<n;o++)sc.forEach(i=>a.push(base+12*o+i));a.push(base+12*n);return a};
  const scaleRun=(base,n)=>{const u=up(base,n);return u.concat(u.slice(0,-1).reverse())};
  const rh=[],lh=[];let T=0;const put=(arr,list,start,qq)=>{list.forEach((m,i)=>arr.push({midi:m,t:start+i*qq,q:qq}));return start+list.length*qq};
  const rest=q===1?1:1;
  /* scale */
  if(!ht){T=put(rh,scaleRun(rhBase,octs),T,q)+rest;T=put(lh,scaleRun(lhBase,octs),T,q)+rest}
  else{const s=scaleRun(rhBase,octs);put(rh,s,T,q);T=put(lh,scaleRun(lhBase-12,octs),T,q)+rest;
    if(contrary){const u=up(rhBase,1);const d=u.map(m=>2*rhBase-m-12);const run=u.concat(u.slice(0,-1).reverse()),run2=d.concat(d.slice(0,-1).reverse());put(rh,run,T,q);T=put(lh,run2,T,q)+rest}}
  /* arpeggio */
  if(grade>=2){const tri=mi?[0,3,7]:[0,4,7];const arpUp=b=>{const a=[];for(let o=0;o<octs;o++)tri.forEach(i=>a.push(b+12*o+i));a.push(b+12*octs);return a};const arp=b=>{const u=arpUp(b);return u.concat(u.slice(0,-1).reverse())};
    if(grade>=4){put(rh,arp(rhBase),T,q);T=put(lh,arp(lhBase-12),T,q)+rest}else{T=put(rh,arp(rhBase),T,q)+rest;T=put(lh,arp(lhBase),T,q)+rest}}
  /* broken chords (early grades) */
  if(grade<=3){const degs=[0,3,4,0];degs.forEach(d=>{const pcs=chordPcs(scaleOf(sf,mi),d,mi);const root=near(pcs[0],rhBase,rhBase-5,rhBase+6);const tri=[root,near(pcs[1],root+4,root,root+11),near(pcs[2],root+7,root,root+11)];T=put(rh,[tri[0],tri[1],tri[2],tri[1]],T,q)});T+=rest}
  /* cadence: I IV V7 I, both hands */
  const scP=scaleOf(sf,mi);[[0,2],[3,2],[4,2],[0,4]].forEach(([d,len])=>{const pcs=chordPcs(scP,d,mi);const root=near(pcs[0],lhBase,lhBase-6,lhBase+5);lh.push({midi:root,t:T,q:len});
    let v=[near(pcs[0],rhBase+4,rhBase-2,rhBase+12),near(pcs[1],rhBase+4,rhBase-2,rhBase+12),near(pcs[2],rhBase+4,rhBase-2,rhBase+12)];if(d===4&&grade>=3)v.push(near((pcs[0]+10)%12,rhBase+4,rhBase-2,rhBase+12));v=[...new Set(v)].sort((a,b)=>a-b);v.forEach(m=>rh.push({midi:m,t:T,q:len}));T+=len});
  return toSong({sf,mi,num:4,den:4,bpm:grade<=2?80:96,title:`${KR.keyName(sf,mi)} warm-up`,sub:`Scale${grade>=2?', arpeggio':''}${grade<=3?', broken chords':''} and cadence`},[['rh',rh],['lh',lh]])};
Gen.chromatic=function(){const rh=[],lh=[];let T=0;const run=b=>{const u=[];for(let i=0;i<=12;i++)u.push(b+i);return u.concat(u.slice(0,-1).reverse())};
  run(62).forEach((m,i)=>rh.push({midi:m,t:T+i*.5,q:.5}));T+=13;run(50).forEach((m,i)=>lh.push({midi:m,t:T+i*.5,q:.5}));T+=13;run(62).forEach((m,i)=>{rh.push({midi:m,t:T+i*.5,q:.5});lh.push({midi:m-12,t:T+i*.5,q:.5})});
  return toSong({sf:0,mi:0,num:4,den:4,bpm:88,title:'Chromatic scale',sub:'Every key, one octave, starting on D'},[['rh',rh],['lh',lh]])};

/* improvisation backing: block chords over a progression, looped */
const IMPROV={1:[['I – IV – V – I',[[0,'maj'],[5,'maj'],[7,'maj'],[0,'maj']]],['I – V – I – V',[[0,'maj'],[7,'maj'],[0,'maj'],[7,'maj']]]],
 2:[['Pop: I – V – vi – IV',[[0,'maj'],[7,'maj'],[9,'min'],[5,'maj']]],['Doo-wop: I – vi – IV – V',[[0,'maj'],[9,'min'],[5,'maj'],[7,'maj']]]],
 3:[['Minor: i – iv – V – i',[[0,'min'],[5,'min'],[7,'maj'],[0,'min']]],['Ballad: vi – IV – I – V',[[9,'min'],[5,'maj'],[0,'maj'],[7,'maj']]]],
 4:[['12-bar blues',[[0,'7'],[0,'7'],[0,'7'],[0,'7'],[5,'7'],[5,'7'],[0,'7'],[0,'7'],[7,'7'],[5,'7'],[0,'7'],[7,'7']]],['Andalusian: i – ♭VII – ♭VI – V',[[0,'min'],[10,'maj'],[8,'maj'],[7,'maj']]]],
 5:[['Jazz ii – V – I',[[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7']]],['Canon',[[0,'maj'],[7,'maj'],[9,'min'],[4,'min'],[5,'maj'],[0,'maj'],[5,'maj'],[7,'maj']]]],
 6:[['Dreamy maj7: Imaj7 – IVmaj7',[[0,'maj7'],[5,'maj7']]],['Minor ii – V – i',[[2,'m7b5'],[7,'7b9'],[0,'m6'],[0,'m6']]]],
 7:[['Dorian vamp: i7 – IV7',[[0,'m7'],[5,'7']]],['Circle of 5ths',[[9,'m7'],[2,'m7'],[7,'7'],[0,'maj7'],[5,'maj7'],[11,'m7b5'],[4,'7'],[9,'m7']]]],
 8:[['Rhythm changes A',[[0,'maj7'],[9,'m7'],[2,'m7'],[7,'7'],[4,'m7'],[9,'7'],[2,'m7'],[7,'7']]],['Coltrane-style: ii–V in two keys',[[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7'],[5,'m7'],[10,'7'],[3,'maj7'],[3,'maj7']]]]};
Gen.improv=function(grade,idx,sf,mi){const [name,prog]=IMPROV[grade][idx%IMPROV[grade].length];const t=KR.tonicPc(sf,mi);const rh=[],lh=[];let T=0;const loops=prog.length>8?2:prog.length>4?3:4;
  for(let l=0;l<loops;l++)prog.forEach(([iv,id])=>{const root=(t+iv)%12;lh.push({midi:36+root+(root<5?12:0),t:T,q:4});KR.voicing(root,id).forEach(m=>rh.push({midi:m,t:T,q:4}));T+=4});
  return toSong({sf,mi,num:4,den:4,bpm:grade<=2?84:96,title:'Improvise: '+name,sub:KR.keyName(sf,mi)},[['rh',rh],['lh',lh]])};

/* ---------- graded units ---------- */
const SIGHT=[['Right hand',{hands:'rh'}],['Left hand',{hands:'lh'}],['Hands together',{hands:'ht'}],['New keys',{hands:'ht',newKeys:true}],['Hands together II',{hands:'ht'}],['Exam-style',{hands:'ht'}]];
const ETUDES={1:['long','long','root5'],2:['root5','halves','broken'],3:['halves','broken','waltz'],4:['broken','waltz','alberti'],5:['alberti','arp','counter'],6:['arp','stride','counter','octaves'],7:['stride','alberti','counter','arp'],8:['octaves','stride','counter','arp']};
const GTEXT={1:['Grade 1','First real pieces, both clefs, five keys','Keys: C, G, F major · A, D minor. Pieces by Mozart (written at age 6), Schumann and Bach.'],
 2:['Grade 2','Wider range, eighth notes, two-octave scales','New keys: D, B♭ major · E, G minor. Minuets and polonaises from Bach\'s notebook.'],
 3:['Grade 3','Hands together scales, 6/8, waltz bass','New keys: A, E♭ major · B, C minor. Schumann, Burgmüller, Handel.'],
 4:['Grade 4','Sixteenths, Alberti bass, sonatinas','New keys: E, A♭ major · F♯, F minor. Clementi, Burgmüller, your first Bach Invention.'],
 5:['Grade 5','Five-sharp and five-flat keys, Für Elise, Träumerei','New keys: B, D♭ major · C♯, B♭ minor. Kuhlau, Schumann, Satie, Beethoven.'],
 6:['Grade 6','Moonlight Sonata, Chopin preludes, Inventions','New keys: F♯, G♭ major · G♯, E♭ minor. Beethoven, Chopin, Mozart, Joplin.'],
 7:['Grade 7','Clair de Lune, nocturnes, the Pathétique','All keys. Debussy, Chopin, Liszt, Beethoven, Scarlatti.'],
 8:['Grade 8','Concert repertoire','All keys. Fantaisie-Impromptu, Rachmaninoff, Schubert Impromptus, the full Pathétique.']};
KR.buildGrades=function(extra){const units=[];
  for(let g=1;g<=8;g++){const [title,sub,desc]=GTEXT[g];const color=['#e8590c','#d6336c','#ae3ec9','#7048e8','#4263eb','#1c7ed6','#0c8599','#2b8a3e'][g-1];
    const U=(id,t,s,lessons)=>units.push({id:`g${g}${id}`,grade:g,title:t,sub:s,color,lessons:lessons.filter(Boolean)});
    const tech=NEWKEYS[g].map(([sf,mi],i)=>({id:`g${g}t${i}`,title:`${KR.keyShort(sf,mi)} ${mi?'minor':'major'} warm-up`,gen:{type:'tech',grade:g,sf,mi},help:g<=2?0:1,pass:70}));
    if(g===4)tech.push({id:'g4tc',title:'Chromatic scale',gen:{type:'chrom'},help:1,pass:70});
    U('u1','Technique: keys & scales',`Scales, arpeggios and cadences for Grade ${g}`,tech);
    U('u2','Sight-reading','A new piece every time. Read it, don\'t memorise it.',SIGHT.map(([t,o],i)=>({id:`g${g}s${i}`,title:t,gen:{type:'sight',grade:g,opt:{...o,bars:i===5?GP[g].bars+4:GP[g].bars}},help:2,view:'sheet',pass:i===5?80:70})));
    U('u3','Hand coordination','Left-hand patterns under a right-hand tune',ETUDES[g].map((st,i)=>({id:`g${g}e${i}`,title:STYLE_NAMES[st][0].toUpperCase()+STYLE_NAMES[st].slice(1),gen:{type:'etude',grade:g,style:st},help:1,pass:70})));
    const rep=[];(KR.REP[g]||[]).forEach(([id,t,c,bars],k)=>{const base=`g${g}p${k}`;const sub=c;
      if(bars>24){rep.push({id:base+'a',title:`${t} · bars 1–8`,lib2:id,bars:[1,8],sub,help:1,pass:70,kind:'nsong'});rep.push({id:base+'b',title:`${t} · bars 9–16`,lib2:id,bars:[9,16],sub,help:2,pass:70,kind:'nsong'})}
      rep.push({id:base,title:t,lib2:id,bars:null,sub,help:2,pass:75,kind:'song'})});
    (extra&&extra[g]||[]).forEach(x=>rep.splice(x.at||0,0,x.l));
    U('u4','Repertoire',`${(KR.REP[g]||[]).length} pieces, learned section by section`,rep);
    const imp=[];NEWKEYS[g].slice(0,3).forEach(([sf,mi],i)=>{const useMi=mi&&g===3?1:mi;imp.push({id:`g${g}i${i}`,title:IMPROV[g][i%IMPROV[g].length][0]+' · '+KR.keyShort(sf,useMi),gen:{type:'improv',grade:g,idx:i,sf,mi:useMi},help:1,tab:'imp',goal:{n:24+g*8,fit:Math.min(.9,.68+g*.025),scale:g>=6&&i===2?'chord':g>=4?'key':'pent'}})});
    U('u5','Improvise','Make up your own music over real chord progressions',imp);
    U('x','Grade '+g+' exam','Pass with 80% to earn your certificate and unlock the next grade',[{id:`g${g}x`,title:`Grade ${g} exam`,gen:{type:'sight',grade:g,opt:{hands:'ht',bars:GP[g].bars+4,title:`Grade ${g} exam`}},help:2,view:'sheet',pass:80,kind:'exam'}]);
    units.forEach(u=>{if(u.grade===g){u.gradeTitle=title;u.gradeSub=sub;u.gradeDesc=desc}})}
  return units};
KR.GP=GP;
})();
