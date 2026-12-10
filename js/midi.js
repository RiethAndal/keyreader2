/* Keyreader: MIDI parsing and song model */
(function(){
const KR=window.KR=window.KR||{};
KR.parseMidi=function(buf){
  const d=new DataView(buf);let p=0;
  const str=n=>{let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(d.getUint8(p++));return s};
  const u32=()=>{const v=d.getUint32(p);p+=4;return v},u16=()=>{const v=d.getUint16(p);p+=2;return v};
  const vlq=()=>{let v=0,b;do{b=d.getUint8(p++);v=(v<<7)|(b&127)}while(b&128);return v};
  if(str(4)!=='MThd')throw new Error('Not a MIDI file');
  const hl=u32();u16();const nt=u16();const div=u16();p=8+hl;
  const ppq=div&0x8000?480:div;
  const tracks=[],tempos=[],sigs=[],keys=[];let name='';
  for(let t=0;t<nt&&p<d.byteLength-8;t++){
    const id=str(4),len=u32(),end=Math.min(d.byteLength,p+len);if(id!=='MTrk'){p=end;continue}
    let tick=0,rs=0;const on={},notes=[];
    try{while(p<end){
      tick+=vlq();let st=d.getUint8(p);
      if(st<128)st=rs;else p++;
      if(st===0xFF){const ty=d.getUint8(p++),l=vlq(),s=p;
        if(ty===0x51&&l>=3)tempos.push({tick,us:(d.getUint8(s)<<16)|(d.getUint8(s+1)<<8)|d.getUint8(s+2)});
        if(ty===0x58&&l>=2)sigs.push({tick,num:d.getUint8(s),den:2**d.getUint8(s+1)});
        if(ty===0x59&&l>=2)keys.push({tick,sf:Math.max(-7,Math.min(7,d.getInt8(s))),mi:d.getUint8(s+1)?1:0});
        if(ty===0x03&&!name&&t<2){let x='';for(let i=0;i<l;i++)x+=String.fromCharCode(d.getUint8(s+i));name=x}
        p=s+l;continue}
      if(st===0xF0||st===0xF7){p+=vlq();continue}
      rs=st;const ty=st&0xF0,ch=st&15;
      if(ty===0xC0||ty===0xD0){p++;continue}
      const a=d.getUint8(p++),b=d.getUint8(p++);
      if(ch===9)continue;
      const k=ch*128+a;
      if(ty===0x90&&b>0){(on[k]=on[k]||[]).push([tick,b])}
      else if(ty===0x80||(ty===0x90&&b===0)){const s=on[k]&&on[k].shift();if(s)notes.push({midi:a,tick:s[0],dur:Math.max(1,tick-s[0]),vel:s[1],ch})}
    }}catch(e){}
    for(const k in on)for(const s of on[k])notes.push({midi:k%128,tick:s[0],dur:Math.max(1,tick-s[0]),vel:s[1]});
    p=end;if(notes.length)tracks.push(notes);
  }
  if(!tracks.length)throw new Error('No notes');
  return {ppq,tracks,tempos:tempos.sort((a,b)=>a.tick-b.tick),sigs:sigs.sort((a,b)=>a.tick-b.tick),keys:keys.sort((a,b)=>a.tick-b.tick),name};
};

KR.songFromMidi=function(raw,meta){
  let notes=[];const tr=raw.tracks;
  if(tr.length>=2){
    const avg=tr.map(t=>t.reduce((s,n)=>s+n.midi,0)/t.length);const hi=Math.max(...avg),lo=Math.min(...avg),mid=(hi+lo)/2;
    if(hi-lo<5){tr.forEach(t=>t.forEach(n=>notes.push({...n,hand:n.midi>=60?'rh':'lh'})))}
    else tr.forEach((t,i)=>t.forEach(n=>notes.push({...n,hand:avg[i]>=mid?'rh':'lh'})));
  }else{
    /* single track: split by a moving split point around middle C */
    tr[0].forEach(n=>notes.push({...n,hand:n.midi>=60?'rh':'lh'}));
  }
  return KR.finishSong({ppq:raw.ppq,notes,tempos:raw.tempos,sigs:raw.sigs,keys:raw.keys,...meta});
};

/* text songs for the course: "E4/1 D4/1 C4+E4/2 r/1" durations in quarter notes */
KR.songFromText=function(def){
  const ppq=480,notes=[];
  const pickT=def.pick?Math.round(((def.num||4)*4/(def.den||4)-def.pick)*ppq):0;
  for(const hand of ['rh','lh']){if(!def[hand])continue;let tick=pickT;
    for(const tok of def[hand].trim().split(/\s+/)){if(tok==='|'||!tok)continue;
      const [ps,ds]=tok.split('/');const q=ds?eval(ds):1;const dur=Math.round(q*ppq);
      if(ps!=='r')ps.split('+').forEach(nm=>{const m=KR.parseNote(nm);if(m!=null)notes.push({midi:m,tick,dur:Math.max(1,dur-8),hand})});
      tick+=dur}}
  return KR.finishSong({ppq,notes,tempos:[{tick:0,us:Math.round(6e7/(def.bpm||90))}],sigs:[{tick:0,num:def.num||4,den:def.den||4}],keys:[{tick:0,sf:def.sf||0,mi:def.mi||0}],title:def.title,sub:def.sub,id:def.id});
};
KR.parseNote=function(s){const m=/^([A-Ga-g])([#b♯♭]*)(-?\d)$/.exec(s);if(!m)return null;
  const base={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1].toUpperCase()];let a=0;for(const c of m[2])a+=(c==='#'||c==='♯')?1:-1;return (+m[3]+1)*12+base+a};

const QV=[4,3,2,1.5,1,.75,.5,.375,.25,.125];
KR.finishSong=function(s){
  const ppq=s.ppq;let notes=s.notes.slice().sort((a,b)=>a.tick-b.tick||a.midi-b.midi);
  const tempos=s.tempos&&s.tempos.length?s.tempos:[{tick:0,us:500000}];
  const sec=t=>{let acc=0,last=0,us=500000;for(const x of tempos){if(x.tick>t)break;acc+=(x.tick-last)/ppq*us/1e6;last=x.tick;us=x.us}return acc+(t-last)/ppq*us/1e6};
  const sigs=s.sigs&&s.sigs.length?s.sigs.filter((x,i,a)=>!a[i+1]||a[i+1].tick!==x.tick):[{tick:0,num:4,den:4}];
  if(sigs[0].tick>0)sigs.unshift({tick:0,num:4,den:4});
  /* bars */
  const end=notes.reduce((m,n)=>Math.max(m,n.tick+n.dur),0);const bars=[];let si=0,t=0;
  while(t<=end+1){while(si+1<sigs.length&&sigs[si+1].tick<=t)si++;const sg=sigs[si];const len=Math.round(sg.num*ppq*4/sg.den);bars.push({tick:t,len,num:sg.num,den:sg.den});t+=len;if(bars.length>4000)break}
  const barOf=tk=>{let lo=0,hi=bars.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(bars[m].tick<=tk)lo=m;else hi=m-1}return lo};
  const keys=s.keys&&s.keys.length?s.keys:[];
  const keyAt=tk=>{let k=keys[0]||{sf:0,mi:0};for(const x of keys){if(x.tick>tk)break;k=x}return k};
  notes.forEach(n=>{n.t=sec(n.tick);n.end=sec(n.tick+n.dur);const q=n.dur/ppq;let b=QV[0],bd=9;for(const v of QV){const dd=Math.abs(Math.log(q/v));if(dd<bd){bd=dd;b=v}}n.q=b});
  /* steps */
  const tol=ppq/16,steps=[];
  for(const n of notes){const st=steps[steps.length-1];
    if(st&&n.tick-st.tick<=tol){if(!st.notes.some(x=>x.midi===n.midi))st.notes.push(n)}
    else steps.push({tick:n.tick,t:n.t,notes:[n]})}
  steps.forEach((st,i)=>{st.i=i;st.bar=barOf(st.tick);st.key=keyAt(st.tick);st.notes.sort((a,b)=>a.midi-b.midi)});
  /* global key */
  const w=new Array(12).fill(0);notes.forEach(n=>w[n.midi%12]+=n.dur);
  let key=keys.length?{sf:keys[0].sf,mi:keys[0].mi}:null;
  if(!key||(!keys.some(k=>k.mi)&&!s.trustKey)){const ls=notes.filter(n=>n.tick>=notes[notes.length-1].tick-ppq);const endPc=ls.length?ls.reduce((m,n)=>n.midi<m.midi?n:m).midi%12:null;const d=KR.detectKey(w,key?key.sf:null,endPc);if(!key||d.sf===key.sf||!keys.length)key=d}
  const song={...s,ppq,notes,steps,bars,dur:notes.reduce((m,n)=>Math.max(m,n.end),0),key,keyAt,sec,barOf};
  song.barT=i=>sec(bars[Math.min(i,bars.length-1)].tick);
  song.chords=KR.analyzeChords(song);
  return song;
};

/* chord progression: per beat detection, merged */
KR.analyzeChords=function(song){
  const out=[],ppq=song.ppq,notes=song.notes;let ni=0,carry=null;
  for(let b=0;b<song.bars.length;b++){const bar=song.bars[b];
    const compound=bar.den===8&&bar.num%3===0&&bar.num>3;const beatLen=compound?ppq*1.5:ppq*4/bar.den;
    const beats=Math.max(1,Math.round(bar.len/beatLen));
    for(let k=0;k<beats;k++){const a=bar.tick+k*beatLen,z=a+beatLen;
      const w=carry?carry.w:new Array(12).fill(0);let bass=carry?carry.bass:null,bassM=carry?carry.bassM:999;const a0=carry?carry.a:a;carry=null;
      while(ni<notes.length&&notes[ni].tick+notes[ni].dur<a-ppq*8)ni++;
      for(let j=ni;j<notes.length&&notes[j].tick<z;j++){const n=notes[j];const e=n.tick+n.dur;if(e<=a)continue;
        const ov=Math.min(e,z)-Math.max(n.tick,a);if(ov<=0)continue;let wt=ov*(n.tick>=a?1.3:1);if(n.midi<55)wt*=1.15;w[n.midi%12]+=wt;
        if(n.midi<bassM&&(n.tick<=a+beatLen*.5)){bassM=n.midi;bass=n.midi%12}}
      const tot=w.reduce((x,y)=>x+y,0);const last=out[out.length-1];
      if(tot<=0){continue}
      const pres=w.map((v,i)=>v>tot*.1?i:-1).filter(i=>i>=0);
      if(pres.length<3&&!(last&&pres.every(pc=>last.pcs.includes(pc)))&&k<beats*2){carry={w,bass,bassM,a:a0};continue}
      if(last&&pres.every(pc=>last.pcs.includes(pc))&&(bass==null||last.pcs.includes(bass))&&pres.length<=3){last.endTick=z;continue}
      const c=KR.detectChord(w,bass);if(!c)continue;
      const key=song.keyAt(a);
      if(last&&last.root===c.root&&last.id===c.id){last.endTick=z;continue}
      out.push({tick:a0,endTick:z,bar:b,root:c.root,id:c.id,bass:c.bass,pcs:KR.chordNotes(c.root,c.id),key})}}
  out.forEach(c=>{c.t=song.sec(c.tick);c.end=song.sec(c.endTick);c.sym=KR.chordSym(c.root,c.id,c.key.sf,c.bass);c.rn=KR.roman(c.root,c.id,song.key.sf,song.key.mi)});
  return out;
};
KR.chordAt=(song,t)=>{let c=null;for(const x of song.chords){if(x.t>t+1e-3)break;c=x}return c};
})();
