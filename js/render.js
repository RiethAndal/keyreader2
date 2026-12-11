/* Keyreader: keyboard, staff notation, falling notes, mini chord diagrams */
(function(){
const KR=window.KR=window.KR||{};
const isBlack=m=>[1,3,6,8,10].includes(((m%12)+12)%12);KR.isBlack=isBlack;
const esc=KR.esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- keyboard ---------- */
KR.Keyboard=function(el,onPress){this.el=el;this.lo=48;this.hi=83;this.onPress=onPress;
  el.classList.add('kbd');
  el.addEventListener('pointerdown',e=>{const k=e.target.closest('[data-m]');if(!k)return;e.preventDefault();const m=+k.dataset.m;k.classList.add('down');setTimeout(()=>k.classList.remove('down'),160);this.onPress&&this.onPress(m)});};
KR.Keyboard.prototype.whites=function(lo,hi){let n=0;for(let m=lo;m<=hi;m++)if(!isBlack(m))n++;return n};
KR.Keyboard.prototype.setRange=function(lo,hi){this.lo=lo;this.hi=hi;this.wc=this.whites(lo,hi)};
/* fractional x (0..1) and width of key m */
KR.Keyboard.prototype.xOf=function(m){let w=0;for(let k=this.lo;k<m;k++)if(!isBlack(k))w++;const ww=1/this.wc;return isBlack(m)?[(w-.32)*ww,ww*.64]:[w*ww,ww]};
KR.Keyboard.prototype.render=function(marks,labels,opt){opt=opt||{};const lo=this.lo,hi=this.hi;this.wc=this.whites(lo,hi);const ww=100/this.wc;let w=0,h='';
  for(let m=lo;m<=hi;m++){const cls=(marks&&marks[m])||'';let lab=(labels&&labels[m])||'';if(!lab&&m%12===0&&opt.cLabels!==false)lab='<i>C'+(m/12-1)+'</i>';
    if(!isBlack(m)){h+=`<div class="wk ${cls}" data-m="${m}" style="left:${w*ww}%;width:${ww}%"><span>${lab}</span></div>`;w++}
    else h+=`<div class="bk ${cls}" data-m="${m}" style="left:${(w-.32)*ww}%;width:${ww*.64}%"><span>${lab}</span></div>`}
  this.el.innerHTML=h};
KR.Keyboard.prototype.flash=function(m,cls){const k=this.el.querySelector(`[data-m="${m}"]`);if(!k)return;k.classList.add(cls);setTimeout(()=>k.classList.remove(cls),420)};
/* pick a range containing notes, sized for a width in px */
KR.fitRange=function(ms,px,minWhites){minWhites=minWhites||14;let lo=Math.min(...ms),hi=Math.max(...ms);if(!isFinite(lo)){lo=60;hi=71}
  lo=Math.max(21,lo-((lo%12)+12)%12);hi=Math.min(108,hi+(11-((hi%12)+12)%12));
  const maxW=Math.max(minWhites,Math.floor(px/20));let wc=KR.Keyboard.prototype.whites(lo,hi);
  while(wc<minWhites&&(lo>21||hi<108)){if(lo>21){lo-=12;wc+=7}if(wc<minWhites&&hi<108){hi+=12;wc+=7}}
  while(wc>maxW+7&&hi-lo>23){hi-=12;wc-=7}
  return [Math.max(21,lo),Math.min(108,hi)]};

/* ---------- staff notation ----------
 steps: [{notes:[{midi,hand,q}],bar}], opts: {cur, first, sf, names:0/1/2(0 all,1 none), hand, done:Set, clef:'g'|'t'|'b', W,H, hl:{midi:color} } */
KR.drawStaff=function(svg,steps,o){
  const W=o.W||svg.clientWidth||360,Ht=o.H||svg.clientHeight||240,sf=o.sf||0,km=KR.keyMap(sf),clef=o.clef||'g';
  const showT0=clef!=='b',showB0=clef!=='t';const H=o.h||Math.max(3.4,Math.min(6.5,(Ht-(o.names===0?58:22))/(showT0&&showB0?25:8+8)));
  const showT=clef!=='b',showB=clef!=='t';
  const staffH=8*H,gap=H*9;const total=(showT?staffH:0)+(showT&&showB?gap:0)+(showB?staffH:0);
  const T=Math.round((Ht-total)/2+(o.shift||0)),B=showT?T+staffH+gap:T;
  const y=(d,st)=>st==='t'?T+(38-d)*H:B+(26-d)*H;
  const ink=o.ink||'#1f2024';let g='';
  const sx0=6,sx1=W-6;
  if(showT)for(let i=0;i<5;i++)g+=`<line x1="${sx0}" x2="${sx1}" y1="${T+i*2*H}" y2="${T+i*2*H}" stroke="#6d6b66" stroke-width="1"/>`;
  if(showB)for(let i=0;i<5;i++)g+=`<line x1="${sx0}" x2="${sx1}" y1="${B+i*2*H}" y2="${B+i*2*H}" stroke="#6d6b66" stroke-width="1"/>`;
  g+=`<line x1="${sx0}" x2="${sx0}" y1="${showT?T:B}" y2="${(showB?B:T)+8*H}" stroke="#6d6b66" stroke-width="${showT&&showB?2:1}"/>`;
  if(showT)g+=`<text x="${sx0+4}" y="${T+6*H}" font-family="'Noto Music',serif" font-size="${H*6.6}" fill="${ink}">𝄞</text>`;
  if(showB)g+=`<text x="${sx0+5}" y="${B+2*H}" font-family="'Noto Music',serif" font-size="${H*6.4}" fill="${ink}">𝄢</text>`;
  const ks=sf>0?[38,35,39,36,33,37,34]:[34,37,33,36,32,35,31];let kx=sx0+H*6.6;
  for(let i=0;i<Math.abs(sf);i++){const c=sf>0?'♯':'♭';const fy=sf>0?H*.95:H*.6;
    if(showT)g+=`<text x="${kx+i*H*1.45}" y="${y(ks[i],'t')+fy}" font-family="'Noto Music',serif" font-size="${H*3}" fill="${ink}">${c}</text>`;
    if(showB)g+=`<text x="${kx+i*H*1.45}" y="${y(ks[i]-14,'b')+fy}" font-family="'Noto Music',serif" font-size="${H*3}" fill="${ink}">${c}</text>`}
  let x0=kx+Math.abs(sf)*H*1.45+H*1.6;
  if(o.timeSig){const [n,d]=o.timeSig;[['t',T],['b',B]].forEach(([s,yy])=>{if(s==='t'&&!showT||s==='b'&&!showB)return;g+=`<text x="${x0}" y="${yy+3.6*H}" font-size="${H*4.2}" font-weight="800" fill="${ink}" text-anchor="middle">${n}</text><text x="${x0}" y="${yy+7.7*H}" font-size="${H*4.2}" font-weight="800" fill="${ink}" text-anchor="middle">${d}</text>`});x0+=H*3.5}
  const per=o.per||Math.max(H*7.5,Math.min(H*12,(W-x0-8)/Math.max(1,(o.count||7)))),count=o.count||Math.max(1,Math.floor((W-x0-4)/per));
  const first=o.first||0;let prevBar=steps[first]?steps[first].bar:0;const cur=o.cur==null?-1:o.cur;
  const labelsTop=[],labelsBot=[];
  for(let k=0;k<count&&first+k<steps.length;k++){const idx=first+k,s=steps[idx],x=x0+k*per+per/2,isCur=idx===cur;
    if(s.bar!==prevBar&&k>0){const bx=x-per/2;if(showT)g+=`<line x1="${bx}" x2="${bx}" y1="${T}" y2="${T+8*H}" stroke="#8a877f"/>`;if(showB)g+=`<line x1="${bx}" x2="${bx}" y1="${B}" y2="${B+8*H}" stroke="#8a877f"/>`;if(o.barNums!==false)g+=`<text x="${bx+3}" y="${showT&&showB?T+8*H+gap/2+4:(showT?T:B)-5}" font-size="10" fill="#8a877f">${s.bar+1}</text>`;prevBar=s.bar}
    if(isCur)g+=`<rect x="${x-per/2+2}" y="${(showT?T:B)-H*4}" width="${per-4}" height="${(showB?B:T)+8*H-(showT?T:B)+H*8}" rx="${H*1.5}" fill="${o.curFill||'#efe6d0'}"/>`;
    const groups={t:[],b:[]};
    for(const n of s.notes){const st=clef==='t'?'t':clef==='b'?'b':(n.hand==='lh'?(n.midi>=64?'t':'b'):(n.midi<=55?'b':'t'));groups[st].push(n)}
    for(const st of ['t','b']){const grp=groups[st];if(!grp.length)continue;
      const top=st==='t'?38:26,bot=st==='t'?30:18,mid=st==='t'?34:22;let lastD=-99,flip=0;const heads=[];
      const sp=grp.map(n=>({n,s:KR.spell(n.midi,sf)})).sort((a,b)=>a.s.dia-b.s.dia);
      const q=Math.max(...grp.map(n=>n.q||1));const hollow=q>=2,dotted=[3,1.5,.75,.375].includes(q),flags=q<=.125?3:q<=.375?2:q<=.75?1:0;
      const avg=sp.reduce((a,b)=>a+b.s.dia,0)/sp.length;const up=avg<mid;
      for(const {n,s:p} of sp){const ny=y(p.dia,st);
        for(let d=top+2;d<=p.dia;d+=2)g+=`<line x1="${x-H*1.9}" x2="${x+H*1.9}" y1="${y(d,st)}" y2="${y(d,st)}" stroke="#6d6b66"/>`;
        for(let d=bot-2;d>=p.dia;d-=2)g+=`<line x1="${x-H*1.9}" x2="${x+H*1.9}" y1="${y(d,st)}" y2="${y(d,st)}" stroke="#6d6b66"/>`;
        const off=(p.dia-lastD===1)?((flip^=1)?(up?H*2.1:-H*2.1):0):(flip=0);lastD=p.dia;
        const dim=o.hand&&o.hand!=='both'&&n.hand&&n.hand!==o.hand;
        let col=ink;if(o.hl&&o.hl[n.midi])col=o.hl[n.midi];else if(isCur)col=dim?'#b0ada6':(o.done&&o.done.has(n.midi))?'#2f9e44':(n.hand==='lh'?'#1c7ed6':'#d6336c');else if(idx<cur)col='#b9b5ad';else if(dim)col='#b9b5ad';
        heads.push({x:x+off,y:ny,col});
        g+=hollow?`<ellipse cx="${x+off}" cy="${ny}" rx="${H*1.15}" ry="${H*.78}" transform="rotate(-22 ${x+off} ${ny})" fill="none" stroke="${col}" stroke-width="${H*.42}"/>`:`<ellipse cx="${x+off}" cy="${ny}" rx="${H*1.18}" ry="${H*.82}" transform="rotate(-22 ${x+off} ${ny})" fill="${col}"/>`;
        if(dotted)g+=`<circle cx="${x+off+H*2}" cy="${ny-(p.dia%2===0?H*.9:0)}" r="${H*.32}" fill="${col}"/>`;
        const ka=km[p.l]||0;if(p.a!==ka)g+=`<text x="${x-H*3.3}" y="${ny+H*.9}" font-family="'Noto Music',serif" font-size="${H*2.7}" fill="${col}">${p.a>0?'♯':p.a<0?'♭':'♮'}</text>`;
        if(o.names===0&&!dim&&(idx>=cur||cur<0)&&idx<=(cur<0?1e9:cur+3)){const txt=p.name+(o.octaves===false?'':p.oct);(st==='t'?labelsTop:labelsBot).push({x,txt,col,dia:p.dia})}}
      if(q<4){const ext=up?sp[sp.length-1]:sp[0];const sxp=up?x+H*1.05:x-H*1.05;const y1=up?y(sp[0].s.dia,st):y(sp[sp.length-1].s.dia,st),y2=up?y(ext.s.dia,st)-H*7:y(ext.s.dia,st)+H*7;
        const col=heads[0].col;g+=`<line x1="${sxp}" x2="${sxp}" y1="${y1}" y2="${y2}" stroke="${col}" stroke-width="${H*.22}"/>`;
        for(let f=0;f<flags;f++){const fy=y2+(up?f*H*1.6:-f*H*1.6);g+=`<path d="M${sxp} ${fy} q ${H*1.8} ${up?H*2.2:-H*2.2} ${H*1.4} ${up?H*4.6:-H*4.6}" fill="none" stroke="${col}" stroke-width="${H*.4}"/>`}}}
  }
  /* note-name labels above/below */
  const lay=(arr,top)=>{const byX={};arr.forEach(l=>(byX[l.x]=byX[l.x]||[]).push(l));for(const x in byX){const L=byX[x].sort((a,b)=>b.dia-a.dia);const y0=top?Math.max(12,(showT?T:B)-H*5-(L.length-1)*12.5):Math.min(Ht-6-(L.length-1)*12.5,(showB?B:T)+8*H+H*6.2);L.forEach((l,i)=>{g+=`<text x="${x}" y="${y0+i*12.5}" font-size="11.5" font-weight="700" text-anchor="middle" fill="${l.col}">${esc(l.txt)}</text>`})}};
  if(labelsTop.length)lay(labelsTop,true);
  if(labelsBot.length)lay(labelsBot,false);
  svg.setAttribute('viewBox',`0 0 ${W} ${Ht}`);svg.innerHTML=g;
  return {per,x0,count}};

/* ---------- mini keyboard for chord diagrams (SVG string) ---------- */
KR.miniKeys=function(notes,o){o=o||{};const sf=o.sf||0;let lo=Math.min(...notes),hi=Math.max(...notes);lo=lo-((lo%12)+12)%12;hi=hi+(11-((hi%12)+12)%12);
  if(o.lo!=null){lo=o.lo;hi=o.hi}else if(o.span){hi=Math.max(hi,lo+o.span-1)}
  const whites=[];for(let m=lo;m<=hi;m++)if(!isBlack(m))whites.push(m);const ww=14,W=whites.length*ww,Hh=o.h||58;const set=new Set(notes);const light=new Set(o.light||[]);const col=o.col||'#7048e8';const lc='#c5b6f5';
  let s=`<svg class="mini" viewBox="0 0 ${W} ${Hh+(o.names?28:0)}" width="${o.width||W}" role="img" aria-label="${esc(notes.map(m=>KR.noteName(m,sf)).join(' '))}">`;
  whites.forEach((m,i)=>{const on=set.has(m)&&!light.has(m),li=light.has(m);s+=`<rect x="${i*ww+.5}" y=".5" width="${ww-1}" height="${Hh-1}" rx="2.5" fill="${on?col:li?lc:'#fdfcf8'}" stroke="#8c8a84"/>`;if(on&&o.dots!==false)s+=`<circle cx="${i*ww+ww/2}" cy="${Hh-9}" r="3" fill="#fff"/>`});
  let w=0;for(let m=lo;m<=hi;m++){if(!isBlack(m)){w++;continue}const on=set.has(m)&&!light.has(m),li=light.has(m);const x=(w-.32)*ww;s+=`<rect x="${x}" y=".5" width="${ww*.64}" height="${Hh*.6}" rx="1.8" fill="${on?col:li?'#9b84ee':'#1b1c20'}"/>`;if(on&&o.dots!==false)s+=`<circle cx="${x+ww*.32}" cy="${Hh*.6-7}" r="2.6" fill="#fff"/>`}
  if(o.names){const ordered=[...new Set(notes.concat(o.light||[]))].sort((a,b)=>a-b);ordered.forEach(m=>{let x,yy;if(isBlack(m)){let c=0;for(let k=lo;k<m;k++)if(!isBlack(k))c++;x=c*ww;yy=Hh+24}else{x=whites.indexOf(m)*ww+ww/2;yy=Hh+11}s+=`<text x="${x}" y="${yy}" font-size="9.5" font-weight="700" text-anchor="middle" fill="currentColor" opacity="${light.has(m)?.6:1}">${esc(KR.spell(m,sf).name)}</text>`})}
  return s+'</svg>'};

/* ---------- falling notes ---------- */
KR.Falling=function(canvas){this.c=canvas;this.parts=[];this.flashes=[]};
KR.Falling.prototype.burst=function(xf,col){for(let i=0;i<16;i++)this.parts.push({x:xf,y:0,vx:(Math.random()-.5)*.012,vy:-Math.random()*5-2,life:1,col})};
KR.Falling.prototype.draw=function(song,vt,kb,o){const c=this.c,dpr=window.devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
  const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  const pps=o.pps||110,hit=H-4,dark=o.dark;
  /* lanes */
  for(let m=kb.lo;m<=kb.hi;m++){if(m%12===0||m%12===5){const [fx]=kb.xOf(m);x.fillStyle=dark?'rgba(255,255,255,.07)':'rgba(0,0,0,.07)';x.fillRect(fx*W,0,1,H)}}
  /* bar lines */
  for(const b of song.bars){const bt=song.sec(b.tick);const yy=hit-(bt-vt)*pps;if(yy<0||yy>H)continue;x.fillStyle=dark?'rgba(255,255,255,.12)':'rgba(0,0,0,.1)';x.fillRect(0,yy,W,1)}
  const t0=vt-.3,t1=vt+H/pps;const curSet=o.curSet||new Set();
  for(const n of song.notes){if(n.end<t0||n.t>t1)continue;if(n.midi<kb.lo||n.midi>kb.hi)continue;if(o.only&&((n.hand?n.hand==='lh':n.midi<60)!==(o.only==='lh')))continue;
    const [fx,fw]=kb.xOf(n.midi);const nx=fx*W+1,nw=Math.max(3,fw*W-2);const yb=hit-(n.t-vt)*pps,yt=hit-(n.end-vt)*pps;
    const dim=o.hand&&o.hand!=='both'&&n.hand!==o.hand;const isC=curSet.has(n);
    let col=n.hand==='lh'?'#1c7ed6':'#d6336c';if(dim)col=dark?'#4a4d55':'#c9c5bc';if(o.done&&isC&&o.done.has(n.midi))col='#2f9e44';
    x.globalAlpha=n.end<vt?.25:1;x.fillStyle=col;const r=Math.min(6,nw/2);const hh=Math.max(6,yb-yt-1);
    x.beginPath();x.roundRect?x.roundRect(nx,yb-hh,nw,hh,r):x.rect(nx,yb-hh,nw,hh);x.fill();
    if(isC&&!dim){x.strokeStyle='#fff';x.lineWidth=2;x.stroke();x.shadowBlur=0}
    if(o.names&&!dim&&n.t>=vt-.05&&nw>=11){x.fillStyle='#fff';x.font='700 10px Figtree,system-ui';x.textAlign='center';x.fillText(KR.spell(n.midi,o.sf||0).name,nx+nw/2,yb-5)}}
  x.globalAlpha=1;
  /* hit line */
  const pulse=o.waiting?(.5+.5*Math.sin(performance.now()/180)):0;x.fillStyle=o.waiting?`rgba(240,140,0,${.55+.45*pulse})`:(dark?'rgba(255,255,255,.5)':'rgba(0,0,0,.35)');x.fillRect(0,hit-1,W,3);
  /* particles */
  this.parts=this.parts.filter(p=>p.life>0);for(const p of this.parts){p.x+=p.vx;p.y+=p.vy;p.vy+=.25;p.life-=.03;x.globalAlpha=Math.max(0,p.life);x.fillStyle=p.col;x.beginPath();x.arc(p.x*W,hit+p.y,3,0,7);x.fill()}
  x.globalAlpha=1};
})();
