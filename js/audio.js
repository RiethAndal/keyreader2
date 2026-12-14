/* Keyreader: sound out (synth / MIDI out), sound effects, input (tap / mic / MIDI in) */
(function(){
const KR=window.KR=window.KR||{};
const store=KR.store={get(k,d){try{const v=localStorage.getItem('kr2:'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('kr2:'+k,JSON.stringify(v))}catch(e){}}};
KR.S={help:store.get('help','auto'),check:store.get('check','top')};
const IO=KR.IO={listeners:new Set(),targets:[],armed:{},silentUntil:0,micOn:false,midiAccess:null,inId:store.get('midiIn',''),outId:store.get('midiOut',''),held:new Set()};
IO.on=fn=>{IO.listeners.add(fn);return ()=>IO.listeners.delete(fn)};
IO.emit=(m,src,vel)=>{IO.listeners.forEach(fn=>{try{fn(m,src,vel)}catch(e){console.error(e)}})};

/* ---------- audio context + piano-ish synth ---------- */
let ac=null,master=null;
IO.ctx=function(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;ac=new C();master=ac.createDynamicsCompressor();master.threshold.value=-14;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume();return ac};
function synthNote(m,t,len,vol){const a=ac,f=440*2**((m-69)/12);const g=a.createGain(),lp=a.createBiquadFilter();lp.type='lowpass';
  lp.frequency.setValueAtTime(Math.min(9000,f*9),t);lp.frequency.exponentialRampToValueAtTime(Math.max(300,f*2),t+Math.min(len,1.6));
  const v=vol*(m<48?1.15:m>84?.7:1);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setTargetAtTime(v*.35,t+.02,.25);g.gain.setTargetAtTime(0,t+len,.12);
  [[1,'triangle',1],[2,'sine',.28],[3,'sine',.08],[1.003,'sine',.35]].forEach(([mul,type,amp])=>{const o=a.createOscillator(),og=a.createGain();o.type=type;o.frequency.value=f*mul;og.gain.value=amp;o.connect(og).connect(lp);o.start(t);o.stop(t+len+.8)});
  lp.connect(g).connect(master)}
function midiOut(){if(!IO.midiAccess||!IO.outId)return null;return IO.midiAccess.outputs.get(IO.outId)||null}
/* play notes through the chosen output; len seconds */
IO.play=function(ms,len,vol,delay){len=len||1;vol=vol==null?.5:vol;delay=delay||0;const out=midiOut();
  IO.silentUntil=Math.max(IO.silentUntil,performance.now()+(delay+len)*1000+300);
  if(out){const now=performance.now()+delay*1000;ms.forEach(m=>{out.send([0x90,m,Math.round(30+vol*90)],now);out.send([0x80,m,0],now+len*1000)});return}
  const a=IO.ctx(),t=a.currentTime+delay;ms.forEach(m=>synthNote(m,t,len,vol*.22/Math.sqrt(Math.max(1,ms.length*.6))))};
IO.noteOn=function(m,vol){const out=midiOut();if(out){out.send([0x90,m,Math.round(30+(vol||.6)*90)]);return}IO.play([m],.9,vol||.6)};
IO.noteOff=function(m){const out=midiOut();if(out)out.send([0x80,m,0])};
IO.allOff=function(){const out=midiOut();if(out)for(let c=0;c<16;c++)out.send([0xB0+c,123,0])};

/* ---------- sound effects (always built-in) ---------- */
IO.fxOn=store.get('fx',true);
IO.fx=function(kind,n){if(!IO.fxOn)return;const a=IO.ctx(),t=a.currentTime;IO.silentUntil=Math.max(IO.silentUntil,performance.now()+450);
  const tone=(f,st,d,v,type)=>{const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(0,t+st);g.gain.linearRampToValueAtTime(v,t+st+.008);g.gain.exponentialRampToValueAtTime(.0001,t+st+d);o.connect(g).connect(master);o.start(t+st);o.stop(t+st+d+.05)};
  const PENT=[0,2,4,7,9,12,14,16,19,21,24];
  if(kind==='ok'){const k=PENT[Math.min(PENT.length-1,(n||0)%11)];const f=1046.5*2**(k/12);tone(f,0,.18,.05,'triangle');tone(f*2,0,.12,.015)}
  if(kind==='bad'){tone(196,0,.16,.06,'sine');tone(185,.02,.14,.03,'triangle')}
  if(kind==='tick'){tone(1500,0,.04,.04,'square')}
  if(kind==='tock'){tone(900,0,.04,.03,'square')}
  if(kind==='step'){[523.25,659.25,783.99].forEach((f,i)=>tone(f,i*.06,.25,.04,'triangle'))}
  if(kind==='done'){[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,i*.09,.5,.05,'triangle'));[523.25,659.25,783.99,1046.5].forEach(f=>tone(f,.4,1.1,.03,'sine'))}
  if(kind==='level'){[392,523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>tone(f,i*.08,.6,.05,'triangle'));[1046.5,1318.5,1568].forEach(f=>tone(f,.55,1.4,.035,'sine'))}
  if(kind==='combo'){[1568,2093].forEach((f,i)=>tone(f,i*.05,.2,.03,'sine'))}};

/* ---------- Web MIDI ---------- */
IO.midiSupported=!!navigator.requestMIDIAccess;
IO.initMidi=async function(){if(IO.midiAccess)return IO.midiAccess;if(!navigator.requestMIDIAccess)throw new Error('unsupported');
  IO.midiAccess=await navigator.requestMIDIAccess({sysex:false});IO.midiAccess.onstatechange=()=>{bindInputs();IO.onDevices&&IO.onDevices()};bindInputs();return IO.midiAccess};
function bindInputs(){if(!IO.midiAccess)return;IO.midiAccess.inputs.forEach(inp=>{inp.onmidimessage=(e)=>{
  if(IO.inId&&IO.inId!=='all'&&inp.id!==IO.inId)return;const [st,a,b]=e.data;const ty=st&0xF0;
  if(ty===0x90&&b>0){IO.held.add(a);IO.midiActive=true;IO.link&&IO.link(1,a,b/127);IO.emit(a,'midi',b/127);if(IO.thru){const o=midiOut();if(o)o.send([0x90,a,b])}}
  else if(ty===0x80||(ty===0x90&&b===0)){IO.held.delete(a);IO.link&&IO.link(0,a);IO.onRelease&&IO.onRelease(a);if(IO.thru){const o=midiOut();if(o)o.send([0x80,a,0])}}}})}
IO.devices=()=>{const r={inputs:[],outputs:[]};if(!IO.midiAccess)return r;IO.midiAccess.inputs.forEach(x=>r.inputs.push({id:x.id,name:x.name}));IO.midiAccess.outputs.forEach(x=>r.outputs.push({id:x.id,name:x.name}));return r};
IO.setIn=id=>{IO.inId=id;store.set('midiIn',id)};IO.setOut=id=>{IO.outId=id;store.set('midiOut',id)};
IO.thru=false;
if(IO.inId||IO.outId)IO.initMidi().catch(()=>{});

/* ---------- microphone pitch detection ---------- */
let stream=null,an=null,fbuf=null,tbuf=null,rmsAvg=0,onsetAt=0,timer=0,stable={},wrongCand=-1,wrongN=0,lastEmit={};
IO.sens=store.get('sens',5);IO.level=0;
IO.setTargets=function(ms){IO.targets=ms||[];IO.targetsAt=performance.now();IO.armed={};IO.targets.forEach(m=>IO.armed[m]=!(IO._sal&&IO._sal[m]))};
IO.startMic=async function(){if(stream)return true;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('nomic');
  const a=IO.ctx();stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  const src=a.createMediaStreamSource(stream);an=a.createAnalyser();an.fftSize=16384;an.smoothingTimeConstant=0;src.connect(an);
  fbuf=new Float32Array(an.frequencyBinCount);tbuf=new Float32Array(2048);IO.micOn=true;IO._sal={};loop();return true};
IO.stopMic=function(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}IO.micOn=false;clearTimeout(timer);IO.level=0};
function loop(){if(!stream)return;
  an.getFloatFrequencyData(fbuf);an.getFloatTimeDomainData(tbuf);
  let r=0;for(let i=0;i<tbuf.length;i++)r+=tbuf[i]*tbuf[i];r=Math.sqrt(r/tbuf.length);
  const now=performance.now();if(r>rmsAvg*1.7+.004)onsetAt=now;rmsAvg=rmsAvg*.88+r*.12;IO.level=Math.min(1,r*8);
  const sr=ac.sampleRate,bw=sr/an.fftSize,mag=i=>i>0&&i<fbuf.length?10**(fbuf[i]/20):0;
  const peak=f=>{const c=Math.round(f/bw),sp=Math.max(1,Math.round(f*.014/bw));let m=0;for(let i=c-sp;i<=c+sp;i++){const v=mag(i);if(v>m)m=v}return m};
  const samp=[];for(let i=Math.round(60/bw);i<Math.round(4000/bw);i+=7)samp.push(mag(i));samp.sort((x,y)=>x-y);const floor=samp[samp.length>>1]||1e-9;
  const cache={};const S=m=>{if(cache[m]!=null)return cache[m];const f=440*2**((m-69)/12);return cache[m]=peak(f)+.7*peak(2*f)+.45*peak(3*f)+(f<220?.4*peak(4*f)+.3*peak(5*f):0)};
  const thr=floor*(26-IO.sens*2.2);
  const salient=m=>S(m)>thr&&S(m)>1.22*Math.max(S(m-1),S(m+1))&&r>.0035;
  if(now<IO.silentUntil){timer=setTimeout(loop,40);return}
  const T=IO.targets;
  if(T.length){
    for(const m of T){const on=salient(m);IO._sal[m]=on;
      if(!IO.armed[m]&&(!on||onsetAt>IO.targetsAt))IO.armed[m]=true;
      stable[m]=on?(stable[m]||0)+1:0;
      if(IO.armed[m]&&stable[m]>=3&&(!lastEmit[m]||now-lastEmit[m]>250)){stable[m]=0;IO.armed[m]=false;lastEmit[m]=now;IO.emit(m,'mic')}}
    if(onsetAt>now-220&&!T.some(m=>stable[m]>0)){let best=0,bm=0;for(let m=36;m<=96;m++){const v=S(m);if(v>best){best=v;bm=m}}
      if(best>thr*1.6&&salient(bm)&&!T.includes(bm)&&!T.some(t=>t%12===bm%12&&IO._sal[t])){if(wrongCand===bm&&++wrongN>=3){wrongN=0;wrongCand=-1;IO.emit(bm,'mic-wrong')}else if(wrongCand!==bm){wrongCand=bm;wrongN=1}}}}
  else{if(onsetAt>now-160){let best=0,bm=0;for(let m=36;m<=96;m++){const v=S(m);if(v>best){best=v;bm=m}}
      if(salient(bm)&&(!lastEmit[bm]||now-lastEmit[bm]>300)){lastEmit[bm]=now;IO.emit(bm,'mic')}}}
  timer=setTimeout(loop,40)}
})();
