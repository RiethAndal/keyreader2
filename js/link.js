/* Link: send MIDI notes from the computer (which has the keyboard) to a phone (which shows the keys). Direct device-to-device via WebRTC (PeerJS only helps the two find each other). */
(function(){const KR=window.KR,IO=KR.IO,store=KR.store;
const L=KR.Link={role:null,code:'',state:'off',msg:'',conn:null,peer:null,onChange:null};
const CH='abcdefghjkmnpqrstuvwxyz23456789';
function set(state,msg){L.state=state;L.msg=msg||'';L.onChange&&L.onChange()}
function load(){return new Promise((res,rej)=>{if(window.Peer)return res();const s=document.createElement('script');s.src='js/vendor/peerjs.min.js';s.onload=()=>res();s.onerror=()=>rej(new Error('Could not load the linking library. Are you online?'));document.head.appendChild(s)})}
/* sending side: called from audio.js for every key on the MIDI keyboard */
IO.link=(on,n,v)=>{const c=L.conn;if(c&&c.open&&L.role==='host')try{c.send({t:on?'on':'off',n,v})}catch(e){}};
/* receiving side */
function recv(m){if(!m||typeof m.n!=='number')return;
 if(m.t==='on'){IO.held.add(m.n);IO.midiActive=true;IO.emit(m.n,'midi',m.v==null?.7:m.v);if(IO.thru&&IO.noteOn)IO.noteOn(m.n,m.v)}
 else if(m.t==='off'){IO.held.delete(m.n);IO.onRelease&&IO.onRelease(m.n)}}
L.stop=function(){try{L.conn&&L.conn.close()}catch(e){}try{L.peer&&L.peer.destroy()}catch(e){}L.conn=null;L.peer=null;L.role=null;L.code='';IO.held.clear();set('off')};
/* computer: show a code */
L.host=async function(){L.stop();try{await load()}catch(e){return set('err',e.message)}
 let code='';for(let i=0;i<5;i++)code+=CH[Math.floor(Math.random()*CH.length)];
 L.role='host';L.code=code;set('wait','Waiting for your phone…');
 const p=L.peer=new Peer('kr2-'+code);
 p.on('error',e=>{if(e.type==='unavailable-id'){L.host();return}set('err','Link problem: '+(e.type||e.message))});
 p.on('connection',c=>{try{L.conn&&L.conn.close()}catch(e){}L.conn=c;
  c.on('open',()=>{set('on','Phone connected. Play your keyboard.');if(!IO.midiAccess&&IO.initMidi)IO.initMidi().catch(()=>{})});
  c.on('close',()=>{if(L.conn===c){L.conn=null;set('wait','Phone disconnected. Waiting…')}});
  c.on('error',()=>{})});
 p.on('disconnected',()=>{try{p.reconnect()}catch(e){}})};
/* phone: type the code */
L.join=async function(code){code=(code||'').toLowerCase().replace(/[^a-z0-9]/g,'');if(code.length<4)return set('err','Type the 5-letter code shown on your computer.');
 L.stop();try{await load()}catch(e){return set('err',e.message)}
 L.role='guest';L.code=code;set('wait','Connecting…');store.set('linkCode',code);
 const p=L.peer=new Peer();
 let tries=0;
 const go=()=>{const c=p.connect('kr2-'+code,{reliable:true});L.conn=c;
  const to=setTimeout(()=>{if(!c.open){try{c.close()}catch(e){}if(++tries<3)go();else set('err','Could not reach your computer. Check the code and that Keyreader is open there on Settings → Link.')}},8000);
  c.on('open',()=>{clearTimeout(to);set('on','Linked. Keys from your computer will show here.')});
  c.on('data',recv);
  c.on('close',()=>{clearTimeout(to);if(L.conn===c&&L.role==='guest'){set('err','Link closed. Tap Connect to rejoin.')}});
  c.on('error',()=>{})};
 p.on('open',go);
 p.on('error',e=>{set('err',e.type==='peer-unavailable'?'No computer found with that code. Check it and try again.':'Link problem: '+(e.type||e.message))})};
})();
