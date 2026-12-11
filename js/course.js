/* Keyreader: the course — content, lesson engine, XP / levels / streaks */
(function(){
const KR=window.KR=window.KR||{};const IO=KR.IO,store=KR.store,esc=KR.esc;const $=id=>document.getElementById(id);
const N=s=>KR.parseNote(s);const NS=s=>s.split(' ').map(N);

/* =================== GAME STATE =================== */
const G=KR.Game={st:store.get('game',{xp:0,today:0,day:'',last:'',streak:0,best:0,goal:40,done:{},lessons:0})};
const dayStr=d=>{d=d||new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
G.save=()=>{G.st.at=Date.now();store.set('game',G.st)};
G.touch=function(){const t=dayStr();if(G.st.day!==t){const y=new Date();y.setDate(y.getDate()-1);G.st.today=0;G.st.day=t;if(G.st.last!==dayStr(y)&&G.st.last!==t)G.st.streakBroken=G.st.streak>0;if(G.st.last!==dayStr(y)&&G.st.last!==t)G.st.streak=0}G.save()};
G.need=l=>80+l*45;
G.levelOf=xp=>{let l=1,x=xp;while(x>=G.need(l)){x-=G.need(l);l++}return {l,into:x,need:G.need(l)}};
G.TITLES=['Curious Beginner','Key Finder','Note Spotter','Staff Reader','Rhythm Keeper','Two-Hand Player','Ledger Climber','Sharp Shooter','Key Signature Sage','Chord Builder','Expressive Player','Harmony Hunter','Sight Reader','Virtuoso in Training','Maestro'];
G.title=l=>G.TITLES[Math.min(G.TITLES.length-1,l-1)];
G.addXp=function(n,why){G.touch();const before=G.levelOf(G.st.xp).l;const goalBefore=G.st.today>=G.st.goal;
  G.st.xp+=n;G.st.today+=n;const t=dayStr();if(G.st.last!==t){G.st.streak=(G.st.streak||0)+1;G.st.last=t;G.st.best=Math.max(G.st.best||0,G.st.streak);G._streakUp=true}
  G.save();const after=G.levelOf(G.st.xp).l;if(after>before)G._levelUp=after;if(!goalBefore&&G.st.today>=G.st.goal)G._goalHit=true;KR.renderStats&&KR.renderStats()};

/* =================== CONTENT =================== */
const C4=60;const range=(a,b)=>{const r=[];for(let m=N(a);m<=N(b);m++)r.push(m);return r};const whites=(a,b)=>range(a,b).filter(m=>!KR.isBlack(m));
const SONGS={
 ode:{title:'Ode to Joy',sub:'Beethoven · right hand',num:4,bpm:96,sf:0,rh:'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4/1.5 D4/.5 D4/2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4/1.5 C4/.5 C4/2'},
 mary:{title:'Mary Had a Little Lamb',sub:'Traditional · right hand',num:4,bpm:100,sf:0,rh:'E4 D4 C4 D4 E4 E4 E4/2 D4 D4 D4/2 E4 G4 G4/2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4/4'},
 twinkle:{title:'Twinkle, Twinkle, Little Star',sub:'Mozart variations theme · right hand',num:4,bpm:92,sf:0,rh:'C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2 G4 G4 F4 F4 E4 E4 D4/2 G4 G4 F4 F4 E4 E4 D4/2 C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2'},
 odeL:{title:'Ode to Joy (left hand)',sub:'Beethoven · left hand in bass clef',num:4,bpm:92,sf:0,lh:'E3 E3 F3 G3 G3 F3 E3 D3 C3 C3 D3 E3 E3/1.5 D3/.5 D3/2 E3 E3 F3 G3 G3 F3 E3 D3 C3 C3 D3 E3 D3/1.5 C3/.5 C3/2'},
 odeB:{title:'Ode to Joy (hands together)',sub:'Beethoven · both hands',num:4,bpm:88,sf:0,rh:'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4/1.5 D4/.5 D4/2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4/1.5 C4/.5 C4/2',lh:'C3/4 G2/4 C3/4 G2/4 C3/4 G2/4 C3/2 G2/2 C3/4'},
 canon:{title:'Canon (melody & bass)',sub:'Pachelbel · arranged in C',num:4,bpm:72,sf:0,rh:'E5/2 D5/2 C5/2 B4/2 A4/2 G4/2 A4/2 B4/2 C5/2 B4/2 A4/2 G4/2 F4/2 E4/2 F4/2 D4/2',lh:'C3/2 G2/2 A2/2 E2/2 F2/2 C3/2 F2/2 G2/2 C3/2 G2/2 A2/2 E2/2 F2/2 C3/2 F2/2 G2/2'},
 elise:{title:'Für Elise (opening)',sub:'Beethoven · right hand',num:3,den:8,bpm:66,sf:0,mi:1,pick:.5,rh:'E5/.25 D#5/.25 E5/.25 D#5/.25 E5/.25 B4/.25 D5/.25 C5/.25 A4/.5 r/.25 C4/.25 E4/.25 A4/.25 B4/.5 r/.25 E4/.25 G#4/.25 B4/.25 C5/.5 r/.25 E4/.25 E5/.25 D#5/.25 E5/.25 D#5/.25 E5/.25 B4/.25 D5/.25 C5/.25 A4/.5 r/.25 C4/.25 E4/.25 A4/.25 B4/.5 r/.25 E4/.25 C5/.25 B4/.25 A4/1.5'},
 minuet:{title:'Minuet in G',sub:'Petzold (Bach notebook) · simplified left hand',num:3,bpm:112,sf:1,rh:'D5 G4/.5 A4/.5 B4/.5 C5/.5 D5 G4 G4 E5 C5/.5 D5/.5 E5/.5 F#5/.5 G5 G4 G4 C5 D5/.5 C5/.5 B4/.5 A4/.5 B4 C5/.5 B4/.5 A4/.5 G4/.5 F#4 G4/.5 A4/.5 B4/.5 G4/.5 A4/3',lh:'G3/3 B3/3 C4/3 B3/3 A3/3 G3/3 D4/3 D3/3'},
 jingle:{title:'Jingle Bells',sub:'Pierpont · both hands',num:4,bpm:104,sf:0,rh:'E4 E4 E4/2 E4 E4 E4/2 E4 G4 C4/1.5 D4/.5 E4/4 F4 F4 F4/1.5 F4/.5 F4 E4 E4 E4/.5 E4/.5 E4 D4 D4 E4 D4/2 G4/2 E4 E4 E4/2 E4 E4 E4/2 E4 G4 C4/1.5 D4/.5 E4/4 F4 F4 F4 F4 F4 E4 E4 E4/.5 E4/.5 G4 G4 F4 D4 C4/4',lh:'C3/4 C3/4 C3/4 C3/4 F2/4 C3/4 G2/4 G2/4 C3/4 C3/4 C3/4 C3/4 F2/4 C3/4 G2/4 C3/4'},
 saints:{title:'When the Saints Go Marching In',sub:'Traditional · both hands',num:4,bpm:112,sf:0,rh:'r/1 C4 E4 F4 G4/4 r/1 C4 E4 F4 G4/4 r/1 C4 E4 F4 G4/2 E4/2 C4/2 E4/2 D4/4 r/1 E4 E4 D4 C4/3 C4 E4/2 G4/2 G4 F4/3 r/1 E4 F4 G4 E4/2 C4/2 D4/2 D4/2 C4/4',lh:'r/4 C3/4 C3/4 C3/4 C3/4 C3/4 C3/4 G2/4 C3/4 C3/4 C3/4 F2/4 C3/4 C3/4 G2/4 C3/4'},
 greensleeves:{title:'Greensleeves',sub:'Traditional English · both hands',num:3,bpm:96,sf:0,mi:1,pick:1,rh:'A4/1 C5/2 D5/1 E5/1.5 F5/.5 E5/1 D5/2 B4/1 G4/1.5 A4/.5 B4/1 C5/2 A4/1 A4/1.5 G#4/.5 A4/1 B4/2 G#4/1 E4/2 A4/1 C5/2 D5/1 E5/1.5 F5/.5 E5/1 D5/2 B4/1 G4/1.5 A4/.5 B4/1 C5/1.5 B4/.5 A4/1 G#4/1.5 F#4/.5 G#4/1 A4/2',lh:'r/1 A2/3 A2/3 G2/3 E2/3 A2/3 F2/3 E2/3 E2/3 A2/3 C3/3 G2/3 E2/3 A2/3 E2/3 A2/2'},
 scaleC:{title:'C major scale',sub:'Up and down',num:4,bpm:90,sf:0,rh:'C4 D4 E4 F4 G4 A4 B4 C5 C5 B4 A4 G4 F4 E4 D4 C4/4'},
 scaleG:{title:'G major scale',sub:'Watch the F♯',num:4,bpm:90,sf:1,rh:'G4 A4 B4 C5 D5 E5 F#5 G5 G5 F#5 E5 D5 C5 B4 A4 G4/4'},
 i_iv_v:{title:'I – IV – V – I in C',sub:'Your first chord progression',num:4,bpm:70,sf:0,rh:'C4+E4+G4/4 C4+F4+A4/4 B3+D4+G4/4 C4+E4+G4/4',lh:'C3/4 F2/4 G2/4 C3/4'},
 pop:{title:'The Four-Chord Song',sub:'I – V – vi – IV in C',num:4,bpm:80,sf:0,rh:'C4+E4+G4/4 B3+D4+G4/4 C4+E4+A4/4 C4+F4+A4/4 C4+E4+G4/4 B3+D4+G4/4 C4+E4+A4/4 C4+F4+A4/4',lh:'C3/4 G2/4 A2/4 F2/4 C3/4 G2/4 A2/4 F2/4'},
};
/* library pieces used as milestones: [id, bars] */
const LIB={elise:['BeethovenLv_WoO59_fur_Elise_WoO59_fur_Elise_WoO59',[1,9]],gymno:['SatieE_gymnopedie_1_gymnopedie_1',[1,21]],moon:['BeethovenLv_O27_moonlight_moonlight-lys_moonlight1-a4',[1,5]],clair:['DebussyC_L75_debussy_Ste_Bergamesq_Clair_debussy_Ste_Bergamesq_Clair',[1,8]],clairFull:['DebussyC_L75_debussy_Ste_Bergamesq_Clair_debussy_Ste_Bergamesq_Clair',null],entertainer:['JoplinS_entertainer_entertainer',[1,12]],prelude:['BachJS_BWV846_wtk1-prelude1_wtk1-prelude1',[1,8]],minuet:['BachJS_BWVAnh114_anna-magdalena-04_anna-magdalena-04',[1,16]],turca:['MozartWA_KV331_KV331_3_RondoAllaTurca_KV331_3_RondoAllaTurca-lys_KV331_3_RondoAllaTurca',[1,8]],nocturne:['ChopinFF_O9_chopin_nocturne_op9_n2_chopin_nocturne_op9_n2',[1,4]]};

const kbFig=(lo,hi,marks,labels)=>({kb:[N(lo),N(hi)],marks:marks||{},labels:labels||{}});
const mk=(list,cls)=>{const o={};list.forEach(m=>o[typeof m==='string'?N(m):m]=cls);return o};
const lab=(list)=>{const o={};list.forEach(s=>o[N(s)]=KR.spell(N(s),0).name);return o};
const allPc=(pc,lo,hi)=>range(lo,hi).filter(m=>m%12===pc);

KR.COURSE=[
{id:'u1',title:'Meet the keyboard',sub:'Find any note in seconds',color:'#ff5a36',lessons:[
 {id:'u1l1',title:'Twos and threes',steps:[
  {t:'info',h:'The secret map',p:'The black keys come in a repeating pattern: <b>groups of two</b> and <b>groups of three</b>. This pattern is your map. Every note on the piano is found by looking at the black keys first.',fig:kbFig('C3','B4',Object.assign(mk(['C#3','D#3','C#4','D#4'],'k-rh'),mk(['F#3','G#3','A#3','F#4','G#4','A#4'],'k-lh')))},
  {t:'mc',q:'Rose keys are groups of <b>two</b>. Blue keys are groups of…',fig:kbFig('C4','B4',Object.assign(mk(['C#4','D#4'],'k-rh'),mk(['F#4','G#4','A#4'],'k-lh'))),opts:['Two','Three','Four'],a:1,why:'Black keys always alternate: two, three, two, three…'},
  {t:'info',h:'C lives next to the twos',p:'The white key just <b>left of every group of two</b> black keys is <b>C</b>. Find the twos, step left, and you have C.',fig:kbFig('C3','B4',mk(['C3','C4'],'k-ok'),lab(['C3','C4']))},
  {t:'find',q:'Tap a <b>C</b>.',range:['C3','B4'],pc:0,need:'one'},
  {t:'find',q:'Now tap <b>every</b> C.',range:['C3','B5'],pc:0,need:'all'},
  {t:'info',h:'F lives next to the threes',p:'The white key just <b>left of every group of three</b> is <b>F</b>. With C and F you can find anything.',fig:kbFig('C3','B4',mk(['F3','F4'],'k-ok'),lab(['F3','F4']))},
  {t:'find',q:'Tap <b>every</b> F.',range:['C3','B5'],pc:5,need:'all'},
 ]},
 {id:'u1l2',title:'The musical alphabet',steps:[
  {t:'info',h:'Only seven letters',p:'Music uses just <b>A B C D E F G</b>, then starts again. Going right (up), the letters go forward. Going left (down), they go backward.',fig:kbFig('C4','B4',{},lab(['C4','D4','E4','F4','G4','A4','B4']))},
  {t:'mc',q:'What comes after <b>G</b>?',opts:['H','A','C'],a:1,why:'After G the alphabet loops back to A.'},
  {t:'mc',q:'What comes before <b>C</b>?',opts:['B','D','A'],a:0,why:'Going down from C you reach B.'},
  {t:'info',h:'Neighbours',p:'<b>D</b> sits between the two black keys. <b>E</b> is right after them. <b>G</b> and <b>A</b> sit inside the group of three, and <b>B</b> is at its right edge.',fig:kbFig('C4','B4',mk(['D4','G4','A4'],'k-rh'),lab(['D4','E4','G4','A4','B4']))},
  {t:'find',q:'Tap every <b>D</b>.',range:['C3','B4'],pc:2,need:'all'},
  {t:'find',q:'Tap every <b>E</b>.',range:['C3','B4'],pc:4,need:'all'},
  {t:'find',q:'Tap every <b>G</b>.',range:['C3','B4'],pc:7,need:'all'},
  {t:'find',q:'Tap every <b>A</b>.',range:['C3','B4'],pc:9,need:'all'},
  {t:'find',q:'Tap every <b>B</b>.',range:['C3','B4'],pc:11,need:'all'},
 ]},
 {id:'u1l3',title:'Middle C & finger numbers',steps:[
  {t:'info',h:'Middle C',p:'The C closest to the middle of the piano is <b>middle C</b>, also called <b>C4</b>. The number is the octave. The C above it is C5, the one below is C3.',fig:kbFig('C3','B5',mk(['C4'],'k-ok'),{[C4]:'C4',[48]:'C3',[72]:'C5'})},
  {t:'find',q:'Tap <b>middle C</b> (C4).',range:['C3','B5'],ans:[C4],need:'one'},
  {t:'info',h:'Finger numbers',p:'Pianists number fingers <b>1 to 5</b> starting at the thumb, on both hands. In <b>C position</b>, your right thumb (1) sits on middle C and each finger covers the next white key: C D E F G.',fig:kbFig('C4','B4',mk(['C4','D4','E4','F4','G4'],'k-rh'),{[60]:'1',[62]:'2',[64]:'3',[65]:'4',[67]:'5'})},
  {t:'find',q:'Right-hand finger <b>3</b> in C position plays which key? Tap it.',range:['C4','B4'],ans:[N('E4')],need:'one'},
  {t:'find',q:'Finger <b>5</b>? Tap it.',range:['C4','B4'],ans:[N('G4')],need:'one'},
  {t:'seq',q:'Play C D E F G (thumb to pinky).',notes:'C4 D4 E4 F4 G4',clef:'t',names:true,showKb:'labels'},
  {t:'seq',q:'And back down: G F E D C.',notes:'G4 F4 E4 D4 C4',clef:'t',names:true,showKb:'labels'},
 ]},
 {id:'u1s',title:'Mary Had a Little Lamb',song:'mary',kind:'song',help:0},
]},
{id:'u2',title:'Reading the treble staff',sub:'Your right hand learns to read',color:'#d6336c',lessons:[
 {id:'u2l1',title:'Lines and spaces',steps:[
  {t:'info',h:'The staff',p:'Music is written on a <b>staff</b>: 5 lines and the 4 spaces between them. Notes sit <b>on a line</b> (the line goes through the middle) or <b>in a space</b>. Higher on the staff = higher on the piano.',fig:{staff:'E4 F4 G4 A4 B4 C5 D5 E5 F5',clef:'t',names:true}},
  {t:'info',h:'The treble clef',p:'The curly 𝄞 is the <b>treble clef</b>, also called the G clef. Its spiral wraps around the <b>second line</b>, which is <b>G4</b>. The right hand usually reads from this staff.',fig:{staff:'G4/4',clef:'t',names:true}},
  {t:'mc',q:'Which note is higher on the piano?',fig:{staff:'D4/2 A4/2',clef:'t'},opts:['The first','The second'],a:1,why:'The second note sits higher on the staff, so it sounds higher.'},
  {t:'mc',q:'Is this note on a line or in a space?',fig:{staff:'B4/4',clef:'t'},opts:['Line','Space'],a:0,why:'The middle line goes straight through it: B4 sits on the third line.'},
  {t:'mc',q:'And this one?',fig:{staff:'A4/4',clef:'t'},opts:['Line','Space'],a:1,why:'It sits between two lines, in a space.'},
 ]},
 {id:'u2l2',title:'C, D and E',steps:[
  {t:'info',h:'Middle C on paper',p:'Middle C sits <b>below</b> the treble staff on its own little line, called a <b>ledger line</b>. D hangs just under the staff. E sits on the bottom line.',fig:{staff:'C4 D4 E4',clef:'t',names:true}},
  {t:'name',pool:'C4 D4 E4',clef:'t',n:6},
  {t:'play',pool:'C4 D4 E4',clef:'t',n:5,kb:['C4','B4']},
 ]},
 {id:'u2l3',title:'F and G',steps:[
  {t:'info',h:'Climbing up',p:'Each step from line to space is the <b>next letter</b>. F is in the first space, G is on the second line (the treble clef\'s line!).',fig:{staff:'C4 D4 E4 F4 G4',clef:'t',names:true}},
  {t:'name',pool:'F4 G4',clef:'t',n:4},
  {t:'name',pool:'C4 D4 E4 F4 G4',clef:'t',n:8},
  {t:'play',pool:'C4 D4 E4 F4 G4',clef:'t',n:6,kb:['C4','B4']},
 ]},
 {id:'u2l4',title:'Read a melody',steps:[
  {t:'info',h:'Read, then play',p:'Now you read notes <b>in a row</b>, like words in a sentence. Look for <b>steps</b> (next line or space) and <b>skips</b> (jumping one).',fig:{staff:'C4 E4 D4 F4 E4 G4',clef:'t',names:true}},
  {t:'seq',notes:'C4 D4 E4 C4',clef:'t'},
  {t:'seq',notes:'E4 F4 G4 E4 D4 C4',clef:'t'},
  {t:'seq',gen:'C4 D4 E4 F4 G4',len:6,clef:'t',n:3},
 ]},
 {id:'u2s',title:'Ode to Joy',song:'ode',kind:'song',help:0},
]},
{id:'u3',title:'Rhythm',sub:'How long each note lasts',color:'#f08c00',lessons:[
 {id:'u3l1',title:'The beat & quarter notes',steps:[
  {t:'info',h:'Feel the beat',p:'Music has a steady pulse, the <b>beat</b>, like a heartbeat. A <b>quarter note</b> ♩ (filled head + stem) lasts <b>one beat</b>.',fig:{rhythm:[1,1,1,1]}},
  {t:'rhythm',pat:[1,1,1,1],bpm:80},
  {t:'rhythm',pat:[1,1,1,1,1,1,1,1],bpm:90},
 ]},
 {id:'u3l2',title:'Half & whole notes',steps:[
  {t:'info',h:'Longer notes',p:'A <b>half note</b> (hollow head + stem) lasts <b>2 beats</b>. A <b>whole note</b> (hollow, no stem) lasts <b>4 beats</b>. Tap once and keep counting.',fig:{rhythm:[2,2,4]}},
  {t:'mc',q:'How many beats does this note last?',fig:{rhythm:[2]},opts:['1','2','4'],a:1,why:'A hollow note with a stem is a half note: 2 beats.'},
  {t:'mc',q:'And this one?',fig:{rhythm:[4]},opts:['2','3','4'],a:2,why:'A hollow note with no stem is a whole note: 4 beats.'},
  {t:'rhythm',pat:[1,1,2,1,1,2],bpm:80},
  {t:'rhythm',pat:[2,2,1,1,2,4],bpm:84},
 ]},
 {id:'u3l3',title:'Bars & time signatures',steps:[
  {t:'info',h:'Bars',p:'<b>Bar lines</b> split music into <b>bars</b> (measures). The <b>time signature</b> at the start tells you how many beats are in each bar: <b>4/4</b> means 4 beats, <b>3/4</b> means 3 (a waltz).',fig:{staff:'C4 D4 E4 F4 G4/2 G4/2',clef:'t',time:[4,4]}},
  {t:'mc',q:'In <b>3/4</b> time, how many beats are in a bar?',opts:['2','3','4'],a:1,why:'The top number is the beats per bar.'},
  {t:'mc',q:'Which pair fills one bar of 4/4?',opts:['Half + half','Half + quarter','Whole + quarter'],a:0,why:'2 + 2 = 4 beats.'},
  {t:'rhythm',pat:[2,1,2,1],bpm:96,num:3},
 ]},
 {id:'u3l4',title:'Rests',steps:[
  {t:'info',h:'Silence counts too',p:'A <b>rest</b> is a beat of silence. 𝄽 is a <b>quarter rest</b> (1 beat), 𝄼 a <b>half rest</b> (2 beats, sits on a line like a hat), 𝄻 a <b>whole rest</b> (a whole bar, hangs like a hole).',fig:{rhythm:[1,-1,1,-1]}},
  {t:'rhythm',pat:[1,-1,1,-1,1,1,-2],bpm:80},
  {t:'rhythm',pat:[1,1,-1,1,2,-2],bpm:84},
 ]},
 {id:'u3s',title:'Twinkle, Twinkle',song:'twinkle',kind:'song',help:0,intro:'One new note: <b>A4</b>, in the second space. It is the next white key after G.'},
]},
{id:'u4',title:'Bass clef & left hand',sub:'Read the low notes',color:'#1c7ed6',lessons:[
 {id:'u4l1',title:'The bass clef',steps:[
  {t:'info',h:'The F clef',p:'The 𝄢 is the <b>bass clef</b> (F clef). Its two dots surround the <b>fourth line</b>, which is <b>F3</b>. The left hand usually reads this staff.',fig:{staff:'F3/4',clef:'b',names:true}},
  {t:'info',h:'Middle C again',p:'Middle C sits on a ledger line <b>above</b> the bass staff. Below it: B3, A3 (top line), G3 (top space)…',fig:{staff:'C4 B3 A3 G3 F3',clef:'b',names:true}},
  {t:'name',pool:'C4 B3 A3 G3 F3',clef:'b',n:6},
 ]},
 {id:'u4l2',title:'Bass C position',steps:[
  {t:'info',h:'Left-hand C position',p:'Put your left pinky (5) on <b>C3</b> (second space) and your thumb (1) on <b>G3</b>. Read C D E F G going up.',fig:{staff:'C3 D3 E3 F3 G3',clef:'b',names:true}},
  {t:'name',pool:'C3 D3 E3 F3 G3',clef:'b',n:8},
  {t:'play',pool:'C3 D3 E3 F3 G3',clef:'b',n:6,kb:['C3','B3'],hand:'lh'},
 ]},
 {id:'u4l3',title:'Left-hand melodies',steps:[
  {t:'seq',notes:'C3 D3 E3 F3 G3',clef:'b',hand:'lh'},
  {t:'seq',notes:'G3 E3 C3 D3 E3 C3',clef:'b',hand:'lh'},
  {t:'seq',gen:'C3 D3 E3 F3 G3',len:6,clef:'b',n:3,hand:'lh'},
 ]},
 {id:'u4s',title:'Ode to Joy, left hand',song:'odeL',kind:'song',help:1},
]},
{id:'u5',title:'The grand staff',sub:'Both hands, both staves',color:'#0ca678',lessons:[
 {id:'u5l1',title:'Two staves, one piano',steps:[
  {t:'info',h:'The grand staff',p:'Piano music joins the treble and bass staves with a brace: the <b>grand staff</b>. Middle C is shared, sitting between them. Right hand on top, left hand below.',fig:{staff:'C3 G3 C4 G4 C5',clef:'g',names:true}},
  {t:'name',pool:'C3 D3 E3 F3 G3 C4 D4 E4 F4 G4',clef:'g',n:10},
 ]},
 {id:'u5l2',title:'Hands together',steps:[
  {t:'info',h:'Read vertically',p:'Notes stacked on top of each other are played <b>at the same time</b>. Read the bass note, then the treble note, then play them together.',fig:{staff:'C3+E4 G3+D4 C3+C4',clef:'g',names:true}},
  {t:'seq',notes:'C3+E4 D3+F4 E3+G4 C3+C4',clef:'g'},
  {t:'seq',notes:'C3+C4 G3+D4 C3+E4 G3+D4 C3+C4',clef:'g'},
 ]},
 {id:'u5s',title:'Ode to Joy, hands together',song:'odeB',kind:'song',help:1},
]},
{id:'u6',title:'Landmarks & ledger lines',sub:'Read any note fast',color:'#7048e8',lessons:[
 {id:'u6l1',title:'Treble landmarks',steps:[
  {t:'info',h:'Every Good Boy Does Fine',p:'The treble <b>lines</b> from bottom to top: <b>E G B D F</b>. The <b>spaces</b> spell <b>F A C E</b>.',fig:{staff:'E4 G4 B4 D5 F5',clef:'t',names:true}},
  {t:'info',h:'F A C E',p:'Spaces from the bottom: F, A, C, E. Like the word "face".',fig:{staff:'F4 A4 C5 E5',clef:'t',names:true}},
  {t:'name',pool:'E4 F4 G4 A4 B4 C5 D5 E5 F5',clef:'t',n:10},
 ]},
 {id:'u6l2',title:'Bass landmarks',steps:[
  {t:'info',h:'Good Boys Do Fine Always',p:'Bass <b>lines</b>: <b>G B D F A</b>. Bass <b>spaces</b>: <b>A C E G</b> (All Cows Eat Grass).',fig:{staff:'G2 B2 D3 F3 A3',clef:'b',names:true}},
  {t:'name',pool:'G2 A2 B2 C3 D3 E3 F3 G3 A3',clef:'b',n:10},
 ]},
 {id:'u6l3',title:'Ledger lines',steps:[
  {t:'info',h:'Above and below',p:'Notes beyond the staff get short <b>ledger lines</b>. Count lines and spaces just like on the staff: above the treble staff come G5, A5 (one ledger line), B5, C6 (two lines).',fig:{staff:'G5 A5 B5 C6',clef:'t',names:true}},
  {t:'name',pool:'A3 B3 C4 G5 A5 B5 C6',clef:'t',n:8},
  {t:'name',pool:'C2 D2 E2 F2 B3 C4 D4',clef:'b',n:8},
 ]},
 {id:'u6l4',title:'Speed round',steps:[
  {t:'info',h:'Beat the clock',p:'Name as many notes as you can in <b>45 seconds</b>. Wrong answers cost time. Ready?'},
  {t:'speed',pool:'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5',clef:'t',secs:45},
 ]},
 {id:'u6s',title:'Pachelbel\'s Canon',song:'canon',kind:'song',help:1},
]},
{id:'u7',title:'Sharps, flats & naturals',sub:'The black keys get names',color:'#e64980',lessons:[
 {id:'u7l1',title:'Half steps & whole steps',steps:[
  {t:'info',h:'The smallest step',p:'A <b>half step</b> is from one key to the very next key, black or white. A <b>whole step</b> is two half steps. E→F and B→C are half steps with no black key between.',fig:kbFig('C4','B4',Object.assign(mk(['E4','F4'],'k-rh'),mk(['B4','C5'],'k-rh')),lab(['E4','F4','B4']))},
  {t:'mc',q:'C to D is a…',opts:['Half step','Whole step'],a:1,why:'There is a black key between them, so it is two half steps.'},
  {t:'mc',q:'E to F is a…',opts:['Half step','Whole step'],a:0,why:'No black key between E and F: a half step.'},
  {t:'find',q:'Tap the key a <b>half step above E4</b>.',range:['C4','B4'],ans:[N('F4')],need:'one'},
  {t:'find',q:'Tap the key a <b>whole step above F4</b>.',range:['C4','B4'],ans:[N('G4')],need:'one'},
 ]},
 {id:'u7l2',title:'Sharps and flats',steps:[
  {t:'info',h:'♯ and ♭',p:'A <b>sharp ♯</b> raises a note one half step. A <b>flat ♭</b> lowers it one half step. So the black key between F and G is both <b>F♯</b> and <b>G♭</b>: same key, two names.',fig:kbFig('C4','B4',mk(['F#4'],'k-ok'),{[66]:'F♯/G♭'})},
  {t:'info',h:'On the staff',p:'The sign goes <b>before</b> the note, on the same line or space.',fig:{staff:'F#4 Bb4 C#5 Eb4',clef:'t',names:true}},
  {t:'name',pool:'F#4 C#4 G#4 Bb4 Eb4 F4 G4 C4',clef:'t',n:8,full:true},
  {t:'play',pool:'F#4 Bb4 C#4 Eb4 G#4',clef:'t',n:5,kb:['C4','B4']},
 ]},
 {id:'u7l3',title:'Naturals',steps:[
  {t:'info',h:'Cancel it',p:'A <b>natural ♮</b> cancels a sharp or flat. An accidental lasts until the <b>end of the bar</b>. In the next bar the note is back to normal.',fig:{html:'<p class="big">F♯ … F♯ … F♮ = plain F</p>'}},
  {t:'mc',q:'In one bar you see F♯, then later a plain F with no sign. What do you play?',opts:['F♯ (still sharp)','F natural'],a:0,why:'An accidental lasts for the rest of the bar.'},
  {t:'seq',notes:'E4 F#4 G4 F#4 E4',clef:'t'},
 ]},
 {id:'u7s',title:'Für Elise (opening)',song:'elise',kind:'song',help:0,intro:'Watch the D♯ and G♯! This famous opening rocks between E and D♯.'},
 {id:'u7b',title:'Für Elise · real score',lib:'elise',kind:'bonus',help:1,hand:'rh'},
]},
{id:'u8',title:'Key signatures & scales',sub:'Why some pieces are full of sharps',color:'#12b886',lessons:[
 {id:'u8l1',title:'The major scale',steps:[
  {t:'info',h:'The recipe',p:'Every major scale follows the same steps: <b>whole, whole, half, whole, whole, whole, half</b>. Starting on C it uses only white keys.',fig:kbFig('C4','C5',mk(['C4','D4','E4','F4','G4','A4','B4','C5'],'k-rh'),lab(['C4','D4','E4','F4','G4','A4','B4']))},
  {t:'info',h:'G major needs F♯',p:'Start on G and follow the recipe. To keep the last step a half step you need <b>F♯</b> instead of F.',fig:kbFig('G4','G5',mk(['G4','A4','B4','C5','D5','E5','F#5','G5'],'k-rh'),{[78]:'F♯'})},
  {t:'seq',notes:'C4 D4 E4 F4 G4 A4 B4 C5',clef:'t'},
  {t:'seq',notes:'G4 A4 B4 C5 D5 E5 F#5 G5',clef:'t'},
 ]},
 {id:'u8l2',title:'Key signatures',steps:[
  {t:'info',h:'A shortcut',p:'Instead of writing F♯ every time, the sharp is put at the start of every line: the <b>key signature</b>. One sharp (F♯) means <b>G major</b>: every F is played as F♯.',fig:{staff:'G4 A4 B4 F5',clef:'t',sf:1,names:true}},
  {t:'info',h:'Order of sharps & flats',p:'Sharps are always added in the order <b>F C G D A E B</b> (Father Charles Goes Down And Ends Battle). Flats go backwards: <b>B E A D G C F</b>.',fig:{staff:'',clef:'t',sf:4}},
  {t:'keysig',keys:[0,1,2,-1,-2],mi:0,n:5},
  {t:'name',pool:'F5 F4 C5 G4',clef:'t',sf:2,n:5,full:true,why:'Remember the key signature!'},
 ]},
 {id:'u8l3',title:'Circle of fifths',steps:[
  {t:'info',h:'The circle',p:'Each new sharp key starts a <b>5th higher</b>: C → G → D → A → E. Each new flat key starts a <b>5th lower</b> (a 4th up): C → F → B♭ → E♭ → A♭. Trick: in sharp keys the key is a half step above the last sharp; in flat keys it is the second-to-last flat.',fig:{circle:true}},
  {t:'keysig',keys:[3,4,-3,-4,-5,2,-2],mi:0,n:6},
 ]},
 {id:'u8s',title:'Minuet in G',song:'minuet',lib:'minuet',kind:'song',help:1},
]},
{id:'u9',title:'Chords',sub:'Harmony: notes together',color:'#7048e8',lessons:[
 {id:'u9l1',title:'Intervals',steps:[
  {t:'info',h:'Distance between notes',p:'An <b>interval</b> is the distance between two notes. Count letters, including both: C to E is a <b>3rd</b> (C D E). C to G is a <b>5th</b>. On the staff a 3rd is line→line or space→space.',fig:{staff:'C4+E4 C4+G4 C4+C5',clef:'t',names:true}},
  {t:'interval',pool:[['C4','E4','3rd'],['C4','G4','5th'],['D4','F4','3rd'],['E4','B4','5th'],['C4','D4','2nd'],['C4','F4','4th'],['C4','C5','Octave'],['G4','E5','6th']],opts:['2nd','3rd','4th','5th','6th','Octave'],n:6},
 ]},
 {id:'u9l2',title:'Major & minor triads',steps:[
  {t:'info',h:'Stack two 3rds',p:'A <b>triad</b> = root + 3rd + 5th. <b>Major</b>: 4 half steps then 3 (bright). <b>Minor</b>: 3 then 4 (dark). C major = C E G. A minor = A C E.',fig:{chords:[[0,'maj'],[9,'min']]}},
  {t:'chord',items:[[0,'maj'],[7,'maj'],[5,'maj']],hint:true},
  {t:'chord',items:[[9,'min'],[2,'min'],[4,'min']],hint:true},
  {t:'chord',items:[[2,'maj'],[0,'min']],hint:false},
 ]},
 {id:'u9l3',title:'Chords on the staff',steps:[
  {t:'info',h:'Snowmen',p:'A root-position triad looks like a <b>snowman</b>: three notes all on lines or all on spaces. The bottom note names it.',fig:{staff:'C4+E4+G4 F4+A4+C5 G4+B4+D5',clef:'t',names:true}},
  {t:'mc',q:'Name this chord.',fig:{staff:'F4+A4+C5/4',clef:'t'},opts:['C major','F major','A minor'],a:1,why:'Bottom note F, stacked in 3rds: F A C = F major.'},
  {t:'mc',q:'And this one?',fig:{staff:'A4+C5+E5/4',clef:'t'},opts:['A minor','C major','E minor'],a:0,why:'A C E: root A, minor 3rd on the bottom.'},
  {t:'mc',q:'And this?',fig:{staff:'G4+B4+D5/4',clef:'t'},opts:['B minor','D major','G major'],a:2,why:'G B D = G major.'},
 ]},
 {id:'u9l4',title:'I, IV, V and friends',steps:[
  {t:'info',h:'Roman numerals',p:'Build a triad on each note of a scale and number them: <b>I ii iii IV V vi vii°</b>. Capitals are major, small letters minor. In C: <b>C Dm Em F G Am B°</b>. I = home, IV = away, V = tension that pulls home.',fig:{chords:[[0,'maj'],[2,'min'],[4,'min'],[5,'maj'],[7,'maj'],[9,'min'],[11,'dim']]}},
  {t:'mc',q:'In C major, which chord is <b>V</b>?',opts:['F','G','Am'],a:1,why:'Count up the scale: C(1) D(2) E(3) F(4) G(5).'},
  {t:'mc',q:'Which numeral is <b>Am</b> in C major?',opts:['vi','iv','ii'],a:0,why:'A is the 6th note of C major, and the chord is minor: vi.'},
  {t:'chord',items:[[7,'7'],[2,'m7'],[0,'maj7']],hint:true},
 ]},
 {id:'u9s',title:'I–IV–V–I',song:'i_iv_v',kind:'song',help:1},
 {id:'u9s2',title:'Bach · Prelude in C',lib:'prelude',kind:'song',help:1},
 {id:'u9b',title:'The Four-Chord Song',song:'pop',kind:'bonus',help:1},
]},
{id:'u10',title:'Eighths, dots & expression',sub:'Make it sound like music',color:'#f76707',lessons:[
 {id:'u10l1',title:'Eighth notes',steps:[
  {t:'info',h:'Half a beat',p:'An <b>eighth note</b> ♪ has a flag (or a beam when two are joined) and lasts <b>half a beat</b>. Count "1 and 2 and".',fig:{rhythm:[.5,.5,.5,.5,1,1]}},
  {t:'rhythm',pat:[.5,.5,1,.5,.5,1],bpm:72},
  {t:'rhythm',pat:[1,.5,.5,1,.5,.5,2],bpm:76},
 ]},
 {id:'u10l2',title:'Dots & ties',steps:[
  {t:'info',h:'Add half',p:'A <b>dot</b> adds half the note\'s value: a dotted half = 3 beats, a dotted quarter = 1½. A <b>tie</b> (curve joining two same notes) means hold them as one.',fig:{rhythm:[3,1,1.5,.5,2]}},
  {t:'mc',q:'How long is a dotted half note?',opts:['2 beats','3 beats','4 beats'],a:1,why:'2 + half of 2 = 3.'},
  {t:'rhythm',pat:[1.5,.5,1,1,3,1],bpm:72},
 ]},
 {id:'u10l3',title:'Dynamics & tempo',steps:[
  {t:'info',h:'Loud and soft',p:'Italian words tell you how loud: <b>pp</b> very soft, <b>p</b> soft, <b>mp</b> medium soft, <b>mf</b> medium loud, <b>f</b> loud, <b>ff</b> very loud. <b>Crescendo</b> (&lt;) = get louder, <b>diminuendo</b> (&gt;) = get softer.',fig:{html:'<p class="big dyn">pp · p · mp · mf · f · ff</p>'}},
  {t:'info',h:'Tempo words',p:'<b>Adagio</b> slow · <b>Andante</b> walking · <b>Moderato</b> medium · <b>Allegro</b> fast · <b>Presto</b> very fast. <b>Rit.</b> means slow down, <b>a tempo</b> back to speed.'},
  {t:'mc',q:'Clair de Lune begins <b>pp</b>. How do you play?',opts:['Very softly','Very loudly','Medium'],a:0,why:'pp = pianissimo, very soft.'},
  {t:'mc',q:'Which is faster?',opts:['Adagio','Allegro'],a:1,why:'Allegro is fast and lively; adagio is slow.'},
 ]},
 {id:'u10l4',title:'The sustain pedal',steps:[
  {t:'info',h:'The right pedal',p:'The <b>sustain pedal</b> lets notes ring after you lift your fingers. Change it when the harmony changes: <b>lift and press again right after</b> the new chord (a "legato pedal"). Written as <b>Ped.</b> and <b>*</b>, or a line under the bass staff.'},
  {t:'mc',q:'When do you usually change the pedal?',opts:['Every note','When the chord changes','Never'],a:1,why:'Changing with the harmony keeps it ringing without getting muddy.'},
 ]},
]},
{id:'u11',title:'Minor keys & 7th chords',sub:'Darker colours',color:'#5c7cfa',lessons:[
 {id:'u11l1',title:'Relative minor',steps:[
  {t:'info',h:'Same signature, different home',p:'Every major key has a <b>relative minor</b> that shares its key signature, starting 3 half steps lower. C major ↔ A minor. G major ↔ E minor. The music\'s home note tells you which.',fig:{chords:[[0,'maj'],[9,'min']]}},
  {t:'keysig',keys:[0,1,-1,4],mi:1,n:4},
 ]},
 {id:'u11l2',title:'Seventh chords',steps:[
  {t:'info',h:'Add another 3rd',p:'Stack one more 3rd on a triad to get a <b>7th chord</b>. <b>maj7</b> (dreamy), <b>7</b> (bluesy tension), <b>m7</b> (smooth), <b>m7♭5</b> (moody).',fig:{chords:[[0,'maj7'],[7,'7'],[2,'m7'],[11,'m7b5']]}},
  {t:'chord',items:[[0,'maj7'],[7,'7'],[9,'m7'],[5,'maj7']],hint:true},
 ]},
 {id:'u11l3',title:'Reading four sharps',steps:[
  {t:'info',h:'C♯ minor',p:'The Moonlight Sonata is in <b>C♯ minor</b>: four sharps (F♯ C♯ G♯ D♯). Every F, C, G and D is sharp unless a natural says otherwise.',fig:{staff:'C#4 E4 G#4',clef:'t',sf:4,names:true}},
  {t:'name',pool:'C#4 E4 G#4 F#4 D#4 B3 A3',clef:'t',sf:4,n:7,full:true},
 ]},
]},
];
KR.COURSE.forEach(u=>u.grade=0);
const U12=[
 {id:'u12l1',title:'D♭ major',steps:[
  {t:'info',h:'Five flats',p:'Clair de Lune is in <b>D♭ major</b>: B♭ E♭ A♭ D♭ G♭. Almost every black key! Good news: D♭ major sits beautifully under the hand.',fig:{staff:'Db4 F4 Ab4 Db5',clef:'t',sf:-5,names:true}},
  {t:'keysig',keys:[-5,-4,-3,-2],mi:0,n:4},
  {t:'name',pool:'Db4 Eb4 F4 Gb4 Ab4 Bb4 C5 Db5',clef:'t',sf:-5,n:8,full:true},
 ]},
 {id:'u12l2',title:'Compound time: 9/8',steps:[
  {t:'info',h:'Beats in threes',p:'<b>9/8</b> has 9 eighth notes per bar, grouped in threes: three big beats, each divided into three. Count "<b>1</b>-2-3 <b>2</b>-2-3 <b>3</b>-2-3". It gives Clair de Lune its gentle sway.'},
  {t:'rhythm',pat:[1.5,1.5,1.5],bpm:100,num:3},
  {t:'rhythm',pat:[.5,.5,.5,1.5,.5,.5,.5],bpm:100,num:3},
 ]},
 {id:'u12l3',title:'Arpeggios',steps:[
  {t:'info',h:'Broken chords',p:'An <b>arpeggio</b> plays a chord\'s notes one after another. Clair de Lune\'s famous middle section flows on arpeggios shared between the hands.',fig:{staff:'Db4 F4 Ab4 Db5 F5',clef:'t',sf:-5,names:true}},
  {t:'seq',notes:'Db4 F4 Ab4 Db5 Ab4 F4',clef:'t',sf:-5},
  {t:'seq',notes:'Gb3 Bb3 Db4 Gb4 Db4 Bb3',clef:'b',sf:-5},
 ]},
 {id:'u12s',title:'Clair de Lune · bars 1–8',lib:'clair',kind:'boss',help:1},
 {id:'u12f',title:'Clair de Lune · complete',lib:'clairFull',kind:'boss',help:2},
 {id:'u12b',title:'Nocturne Op. 9 No. 2 · opening',lib:'nocturne',kind:'song',help:1},
];
const EXTRA={
 1:[{at:0,l:{id:'g1jb',title:'Jingle Bells',song:'jingle',kind:'song',help:0}},{at:1,l:{id:'g1ws',title:'When the Saints Go Marching In',song:'saints',kind:'song',help:0}}],
 2:[{at:0,l:{id:'g2gs',title:'Greensleeves',song:'greensleeves',kind:'song',help:1}}],
 4:[{at:0,l:{id:'u10s',title:'Gymnopédie No. 1 · opening',lib:'gymno',kind:'song',help:1,sub:'Satie'}},{at:1,l:{id:'g4gym',title:'Gymnopédie No. 1 (complete)',lib2:'SatieE_gymnopedie_1_gymnopedie_1',bars:null,help:2,pass:75,kind:'song',sub:'Satie'}}],
 6:[{at:0,l:{id:'u11s',title:'Moonlight Sonata · opening',lib:'moon',kind:'song',help:1,sub:'Beethoven'}},{at:1,l:{id:'u10b',title:'The Entertainer · bars 1–12',lib:'entertainer',kind:'song',help:1,sub:'Joplin'}},{at:2,l:{id:'u11b',title:'Rondo alla Turca · bars 1–8',lib:'turca',kind:'song',help:1,sub:'Mozart'}}],
 7:U12.map((l,i)=>({at:i,l}))};
KR.COURSE=KR.COURSE.concat(KR.buildGrades(EXTRA));
/* drop lessons whose library piece is missing */
const have=new Set((KR.LIBRARY||[]).map(x=>x[0]));
KR.COURSE.forEach(u=>{u.free=/u1$|u4$|u5$/.test(u.id)&&u.grade>0;u.lessons=u.lessons.filter(l=>(!l.lib||have.has(LIB[l.lib][0])||l.song)&&(!l.lib2||have.has(l.lib2)))});
const ALL=[];KR.COURSE.forEach((u,ui)=>u.lessons.forEach(l=>{l.unit=u;ALL.push(l)}));

/* =================== MAP =================== */
const nb=l=>l.kind!=='bonus';
G.ratio=ls=>{ls=ls.filter(nb);return ls.length?ls.filter(l=>G.st.done[l.id]).length/ls.length:1};
G.gradeLessons=g=>ALL.filter(l=>l.unit.grade===g);
G.gradeOpen=g=>{if(g<=0||store.get('unlockAll',false))return true;const certs=G.st.certs||{};if(certs[g-1]||certs[g])return true;return G.gradeOpen(g-1)&&G.ratio(G.gradeLessons(g-1))>=.8};
G.unlocked=function(l){if(store.get('unlockAll',false))return true;const g=l.unit.grade;
  if(l.kind==='exam')return G.gradeOpen(g-1);
  if(!G.gradeOpen(g))return false;
  if(g===0){const fl=G.gradeLessons(0);const i=fl.indexOf(l);for(let j=i-1;j>=0;j--){if(!nb(fl[j]))continue;return !!G.st.done[fl[j].id]}return true}
  const units=KR.COURSE.filter(u=>u.grade===g&&u.lessons[0]&&u.lessons[0].kind!=='exam');const ui=units.indexOf(l.unit);
  if(ui>0&&G.ratio(units[ui-1].lessons)<.5)return false;
  if(l.unit.free)return true;
  const ls=l.unit.lessons;const i=ls.indexOf(l);for(let j=i-1;j>=0;j--){if(!nb(ls[j]))continue;return !!G.st.done[ls[j].id]}return true};
const GNAME=g=>g===0?'Foundations':'Grade '+g;
KR.renderCourse=function(){const box=$('courseMap');const next=KR.nextLesson();
  let g=KR.courseGrade!=null?KR.courseGrade:(next?next.unit.grade:0);KR.courseGrade=g;
  const certs=G.st.certs||{};let h='<div class="gchips" id="gchips">';
  for(let k=0;k<=8;k++){const r=G.ratio(G.gradeLessons(k));const open=G.gradeOpen(k);h+=`<button class="gchip ${k===g?'on':''} ${open?'':'lk'}" data-g="${k}"><b>${k===0?'Basics':'G'+k}</b><span>${certs[k]?'🏅':open?Math.round(r*100)+'%':'🔒'}</span></button>`}
  h+='</div>';
  const gu=KR.COURSE.filter(u=>u.grade===g);
  if(g>0){const u0=gu[0];const r=G.ratio(G.gradeLessons(g));h+=`<div class="gbanner" style="--uc:${u0.color}"><small>${certs[g]?'Certificate earned 🏅':G.gradeOpen(g)?Math.round(r*100)+'% complete':'Locked'}</small><b>${esc(u0.gradeTitle)}</b><span>${esc(u0.gradeSub)}</span><p>${esc(u0.gradeDesc)}</p><p class="gb2">${G.gradeOpen(g)?`Finish 80% of this grade or pass its exam to unlock ${g<8?'Grade '+(g+1):'the diploma pieces'}.`:`Finish 80% of ${GNAME(g-1)}, or pass the Grade ${g} exam at the bottom to skip ahead.`}</p></div>`}
  else h+=`<div class="gbanner" style="--uc:#ff5a36"><small>${Math.round(G.ratio(G.gradeLessons(0))*100)}% complete</small><b>Foundations</b><span>Read music from your first note to two-hand pieces</span><p>Finish 80% of Foundations to unlock Grade 1. Grades 1–8 follow the ladder used by graded exams like ABRSM and RCM.</p></div>`;
  let firstOpen=null;
  gu.forEach((u,ui)=>{const done=u.lessons.filter(l=>G.st.done[l.id]).length;
    h+=`<div class="unit" style="--uc:${u.color}"><div class="uhead"><small>${g?'Grade '+g+' · ':''}Unit ${ui+1}</small><b>${esc(u.title)}</b><span>${esc(u.sub)}</span><div class="ubar"><i style="width:${100*done/Math.max(1,u.lessons.length)}%"></i></div></div><div class="path">`;
    u.lessons.forEach((l,li)=>{const d=G.st.done[l.id],open=G.unlocked(l);const isNext=open&&!d&&!firstOpen&&nb(l);if(isNext)firstOpen=l;
      const off=Math.round(Math.sin(li*1.15)*28);const kind=l.kind||'lesson';const kcls=kind==='song'?'nsong':kind;
      const icon=kind==='lesson'?(l.gen?{tech:'♯',sight:'👁',etude:'✋',improv:'∿',chrom:'♯'}[l.gen.type]||String(li+1):String(li+1)):kind==='bonus'?'★':kind==='boss'?'♛':kind==='exam'?'🎓':'♪';
      h+=`<div class="node-wrap" style="transform:translateX(${off}%)"><button class="node ${kcls} ${d?'done':''} ${open?'':'locked'} ${isNext?'next':''}" data-l="${l.id}" aria-label="${esc(l.title)}"><span class="ni">${open?icon:'🔒'}</span></button>${isNext?'<div class="bubble">Start</div>':''}<div class="nlabel">${esc(l.title)}${l.sub&&kind!=='lesson'?`<i>${esc(l.sub)}</i>`:''}${d?`<em>${'★'.repeat(d.stars||1)}${'☆'.repeat(3-(d.stars||1))}</em>`:''}</div></div>`});
    h+='</div></div>'});
  box.innerHTML=h;
  $('gchips').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;KR.courseGrade=+b.dataset.g;KR._scrolledCourse=false;KR.renderCourse();window.scrollTo(0,0)};
  const on=box.querySelector('.gchip.on');if(on)on.scrollIntoView({inline:'center',block:'nearest'});
  box.querySelectorAll('.node').forEach(b=>b.onclick=()=>{const l=ALL.find(x=>x.id===b.dataset.l);if(!G.unlocked(l)){IO.fx('bad');KR.toast(G.gradeOpen(l.unit.grade)?'Finish the lessons before this one to unlock it':'This grade is locked. Finish the one before, or pass this grade\'s exam.');return}KR.startLesson(l)});
  const nx=box.querySelector('.node.next');if(nx&&!KR._scrolledCourse){KR._scrolledCourse=true;setTimeout(()=>nx.scrollIntoView({block:'center'}),60)}
  const nextL=next;$('continueBtn').innerHTML=nextL?`<small>Continue · ${esc(GNAME(nextL.unit.grade))}</small><b>${esc(nextL.title)}</b>`:'<small>Course</small><b>All done! 🎉</b>';
  $('continueBtn').onclick=()=>nextL&&KR.startLesson(nextL)};
KR.nextAfter=function(l){const i=ALL.indexOf(l);for(let j=i+1;j<ALL.length;j++){const x=ALL[j];if(nb(x)&&!G.st.done[x.id]&&G.unlocked(x))return x}return KR.nextLesson()};
KR.nextLesson=()=>ALL.find(l=>G.unlocked(l)&&!G.st.done[l.id]&&l.kind!=='bonus');

/* =================== LESSON ENGINE =================== */
const L=KR.Lesson={};
KR.startLesson=function(l){IO.ctx();
  if(l.gen)return KR.startGenLesson(l);
  if(l.song||l.lib||l.lib2){return KR.startSongLesson(l)}
  L.l=l;L.cards=[];l.steps.forEach(s=>L.cards.push(...expand(s)));L.total=L.cards.length;L.i=0;L.right=0;L.first=0;L.asked=0;L.combo=0;L.best=0;L.retry=[];
  KR.show('lesson');$('lsTitle').textContent=l.title;L.render()};
function expand(s){if(s.t==='name'||s.t==='play'){const pool=NS(s.pool);const out=[];let last=-1;for(let i=0;i<s.n;i++){let m;do{m=pool[Math.floor(Math.random()*pool.length)]}while(pool.length>1&&m===last);last=m;out.push({...s,m})}return out}
  if(s.t==='seq'&&s.gen){const pool=NS(s.gen);const out=[];for(let k=0;k<(s.n||1);k++){const ns=[];for(let i=0;i<s.len;i++){let m;do{m=pool[Math.floor(Math.random()*pool.length)]}while(ns.length&&m===ns[ns.length-1]);ns.push(m)}out.push({...s,seq:ns.map(m=>[m])})}return out}
  if(s.t==='seq'){return [{...s,seq:s.notes.split(' ').map(t=>t.split('+').map(N))}]}
  if(s.t==='chord')return s.items.map(([r,id])=>({...s,root:r,id}));
  if(s.t==='keysig'){const ks=s.keys.slice().sort(()=>Math.random()-.5).slice(0,s.n||s.keys.length);return ks.map(sf=>({...s,sf}))}
  if(s.t==='interval'){const p=s.pool.slice().sort(()=>Math.random()-.5).slice(0,s.n||s.pool.length);return p.map(x=>({...s,pair:x}))}
  return [s]}
L.render=function(){const c=L.cards[L.i];if(!c){L.finish();return}L.c=c;L.answered=false;L.wrongHere=0;IO.setTargets([]);
  $('lsProg').style.width=(100*L.i/L.cards.length)+'%';$('lsCombo').textContent=L.combo>=3?L.combo+'🔥':'';
  $('lsFoot').className='lsfoot';$('lsFootMsg').innerHTML='';$('lsCheck').classList.add('hide');$('lsKbWrap').classList.add('hide');
  const body=$('lsBody');body.className='lsbody t-'+c.t;let h='';
  const fig=f=>{if(!f)return '';if(f.kb)return `<div class="fig"><div class="figkb" data-fig='${JSON.stringify(f)}'></div></div>`;
    if(f.staff!=null)return `<div class="fig"><svg class="figstaff" data-fig='${esc(JSON.stringify(f))}'></svg></div>`;
    if(f.rhythm)return `<div class="fig">${rhythmHtml(f.rhythm)}</div>`;
    if(f.chords)return `<div class="fig chords">${f.chords.map(([r,id])=>`<div><b>${esc(KR.chordSym(r,id,0))}</b>${KR.miniKeys(KR.voicing(r,id),{names:true})}</div>`).join('')}</div>`;
    if(f.html!=null)return `<div class="fig">${f.html}</div>`;if(f.circle)return `<div class="fig">${KR.circleSvg()}</div>`;return ''};
  if(c.t==='info'){h=`<h2>${esc(c.h)}</h2><p>${c.p}</p>${fig(c.fig)}`;L.foot('','Got it',()=>L.next(true),'info')}
  else if(c.t==='mc'){h=`<h2 class="q">${c.q}</h2>${fig(c.fig)}<div class="opts">${c.opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`}
  else if(c.t==='name'){const sp=KR.spell(c.m,c.sf||0);h=`<h2 class="q">Name this note</h2><div class="fig"><svg class="figstaff big" data-fig='${esc(JSON.stringify({staff:KR.noteName(c.m,c.sf||0)+'/1',clef:c.clef,sf:c.sf||0}))}'></svg></div>`;
    if(c.full){const right=sp.name;const cands=new Set([right]);const pool=NS(c.pool).map(m=>KR.spell(m,c.sf||0).name);pool.forEach(x=>cands.size<4&&cands.add(x));['C','D','E','F','G','A','B','F♯','B♭','C♯','E♭'].forEach(x=>cands.size<4&&cands.add(x));const opts=[...cands].sort(()=>Math.random()-.5);c.opts=opts;c.a=opts.indexOf(right);h+=`<div class="opts">${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`}
    else{c.opts=['C','D','E','F','G','A','B'];c.a=c.opts.indexOf(sp.l);h+=`<div class="letters">${c.opts.map((o,i)=>`<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>`}}
  else if(c.t==='play'){h=`<h2 class="q">Play this note</h2><div class="fig"><svg class="figstaff big" data-fig='${esc(JSON.stringify({staff:KR.noteName(c.m,c.sf||0)+'/1',clef:c.clef,sf:c.sf||0}))}'></svg></div><p class="hint" id="lsHint">${IO.micOn?'Play it on your piano':'Tap it below or play it on your piano'}</p>`;L.kb(c.kb?N(c.kb[0]):48,c.kb?N(c.kb[1]):83,{});IO.setTargets([c.m])}
  else if(c.t==='seq'){L.pos=0;h=`<h2 class="q">${c.q||'Read and play'}</h2><div class="fig"><svg class="figstaff seq" id="seqSvg"></svg></div><p class="hint">${c.names?'Note names are shown. Read the staff!':'Play each note in order'}</p>`;
    const ms=c.seq.flat();L.kb(Math.min(...ms),Math.max(...ms),{});IO.setTargets(c.seq[0])}
  else if(c.t==='find'){L.found=new Set();const ans=c.ans||allPc(c.pc,c.range[0],c.range[1]);c._ans=ans;h=`<h2 class="q">${c.q}</h2><p class="hint" id="lsHint">${c.need==='all'?`0 / ${ans.length} found`:''}</p>`;L.kb(N(c.range[0]),N(c.range[1]),{},true)}
  else if(c.t==='chord'){L.sel=new Set();const sym=KR.chordSym(c.root,c.id,0);h=`<h2 class="q">Play <b class="sym">${esc(sym)}</b></h2><p class="hint">${esc(KR.chordById(c.id).name)} · ${esc(KR.formula(c.id))}${c.hint?` · notes: ${KR.chordNotes(c.root,c.id).map(p=>KR.pcName(p,0)).join(' ')}`:''}</p><p class="hint">Tap the keys (any octave), then Check. On a MIDI keyboard just hold the chord.</p>`;L.kb(48,83,{},true);$('lsCheck').classList.remove('hide')}
  else if(c.t==='rhythm'){h=`<h2 class="q">Tap the rhythm</h2><p class="hint">Listen to 4 clicks, then tap the big pad on every note. Count along!</p><div class="fig">${rhythmHtml(c.pat,true)}</div><button class="pad" id="pad">Start</button>`}
  else if(c.t==='keysig'){const right=KR.keyName(c.sf,c.mi);const cands=new Set([right]);while(cands.size<4){const sf=Math.floor(Math.random()*13)-6;cands.add(KR.keyName(sf,c.mi))}const opts=[...cands].sort(()=>Math.random()-.5);c.opts=opts;c.a=opts.indexOf(right);
    h=`<h2 class="q">Which ${c.mi?'minor':'major'} key has this signature?</h2><div class="fig"><svg class="figstaff big" data-fig='${esc(JSON.stringify({staff:'',clef:'t',sf:c.sf}))}'></svg></div><div class="opts">${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`}
  else if(c.t==='interval'){const [a,b,ans]=c.pair;c.opts=c.opts||[];c.a=c.opts.indexOf(ans);h=`<h2 class="q">What interval is this?</h2><div class="fig"><svg class="figstaff big" data-fig='${esc(JSON.stringify({staff:a+'/2 '+b+'/2',clef:'t'}))}'></svg></div><button class="ghost" id="hearInt">▶ Hear it</button><div class="opts">${c.opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`}
  else if(c.t==='speed'){L.sp={score:0,end:0};h=`<h2 class="q">Speed round</h2><div class="speedtop"><b id="spTime">${c.secs}</b><span>seconds</span><b id="spScore">0</b><span>correct</span></div><div class="fig"><svg class="figstaff big" id="spSvg"></svg></div><div class="letters">${['C','D','E','F','G','A','B'].map(o=>`<button class="opt" data-l="${o}">${o}</button>`).join('')}</div><button class="pad" id="spGo">Go!</button>`}
  body.innerHTML=h;body.classList.remove('enter');void body.offsetWidth;body.classList.add('enter');
  body.querySelectorAll('.figstaff[data-fig]').forEach(drawFig);body.querySelectorAll('.figkb').forEach(el=>{const f=JSON.parse(el.dataset.fig);const k=new KR.Keyboard(el,m=>IO.noteOn(m,.5));k.setRange(f.kb[0],f.kb[1]);k.render(f.marks,f.labels)});
  body.querySelectorAll('.opt[data-i]').forEach(b=>b.onclick=()=>L.choose(+b.dataset.i,b));
  if(c.t==='seq')L.drawSeq();
  if(c.t==='rhythm')$('pad').onpointerdown=e=>{e.preventDefault();L.rhythmTap()};
  if(c.t==='interval'){$('hearInt').onclick=()=>{IO.play([N(c.pair[0])],.6,.5);IO.play([N(c.pair[1])],.8,.5,.6)}}
  if(c.t==='speed')L.speedInit();
  if(c.t==='name'||c.t==='keysig'||c.t==='interval')if(c.t==='interval')setTimeout(()=>{IO.play([N(c.pair[0])],.6,.45);IO.play([N(c.pair[1])],.8,.45,.6)},300);
};
function drawFig(svg){const f=JSON.parse(svg.dataset.fig);const steps=stepsFrom(f.staff||'',f.clef);const W=svg.clientWidth||320,H=svg.classList.contains('big')?170:(f.clef==='g'?190:140);svg.style.height=H+'px';
  KR.drawStaff(svg,steps,{cur:-1,sf:f.sf||0,names:f.names?0:1,clef:f.clef||'t',W,H,count:Math.max(1,steps.length),per:steps.length?Math.min(70,(W-90)/Math.max(1,steps.length)):60,timeSig:f.time,barNums:false,octaves:true,h:svg.classList.contains('big')?7:6})}
function stepsFrom(str,clef){if(!str.trim())return [];let beat=0;return str.trim().split(/\s+/).map(tok=>{const [p,d]=tok.split('/');const q=d?+d:1;const notes=p.split('+').map(s=>{const m=N(s);return {midi:m,hand:clef==='b'?'lh':(clef==='g'&&m<60?'lh':'rh'),q}});const st={notes,bar:Math.floor(beat/4)};beat+=q;return st})}
function rhythmHtml(pat,ids){const glyph=q=>{const r=q<0;q=Math.abs(q);if(r)return {4:'𝄻',2:'𝄼',1:'𝄽',.5:'𝄾'}[q]||'𝄽';return {4:'𝅝',3:'𝅗𝅥.',2:'𝅗𝅥',1.5:'𝅘𝅥.',1:'𝅘𝅥',.5:'𝅘𝅥𝅮'}[q]||'𝅘𝅥'};
  return `<div class="rhythm">${pat.map((q,i)=>`<span class="rn ${q<0?'rest':''}" ${ids?`id="rn${i}"`:''} style="flex:${Math.abs(q)}">${glyph(q)}</span>`).join('')}</div>`}
L.kb=function(lo,hi,marks,big){$('lsKbWrap').classList.remove('hide');lo=lo-((lo%12)+12)%12;hi=hi+(11-((hi%12)+12)%12);if(KR.Keyboard.prototype.whites(lo,hi)<14&&!big){hi=Math.min(108,hi+12)}L.k.setRange(lo,hi);L.k.render(marks||{},L.c&&L.c.showKb==='labels'?Object.fromEntries(range(KR.noteName(lo,0),KR.noteName(hi,0)).filter(m=>!KR.isBlack(m)).map(m=>[m,KR.spell(m,0).name])):{})};
L.foot=function(msg,btn,fn,cls){L.footAt=performance.now();$('lsFootMsg').innerHTML=msg;$('lsGo').textContent=btn;$('lsGo').onclick=fn;$('lsFoot').className='lsfoot show '+(cls||'')};
L.good=function(msg){if(L.answered)return;L.answered=true;L.asked++;if(L.wrongHere===0){L.first++;L.combo++;L.best=Math.max(L.best,L.combo)}L.right++;IO.fx('ok',L.combo);
  const praise=['Nice!','Great!','Perfect!','You got it!','Excellent!','Brilliant!','Spot on!'];const p=L.combo>=5?`${L.combo} in a row!`:praise[Math.floor(Math.random()*praise.length)];
  $('lsCombo').textContent=L.combo>=3?L.combo+'🔥':'';L.foot(`<b>${p}</b>${msg?' '+msg:''}`,'Continue',()=>L.next(true),'ok');const cc=L.c;clearTimeout(L.autoT);L.autoT=setTimeout(()=>{if(L.c===cc&&KR.screen==='lesson')L.next()},1000);if(L.combo>=3)$('lsCombo').classList.add('pulse');setTimeout(()=>$('lsCombo').classList.remove('pulse'),400)};
L.bad=function(msg,retryable){L.wrongHere++;L.combo=0;$('lsCombo').textContent='';IO.fx('bad');$('lsBody').classList.remove('shake');void $('lsBody').offsetWidth;$('lsBody').classList.add('shake');
  if(retryable){$('lsFootMsg').innerHTML=msg;$('lsFoot').className='lsfoot show bad soft';$('lsGo').textContent='OK';$('lsGo').onclick=()=>{$('lsFoot').className='lsfoot'};return}
  L.answered=true;L.asked++;L.cards.push({...L.c});L.foot(`<b>Not quite.</b> ${msg||''}`,'Continue',()=>L.next(false),'bad')};
L.next=function(){clearTimeout(L.autoT);L.i++;L.render()};
L.choose=function(i,btn){if(L.answered)return;const c=L.c;document.querySelectorAll('#lsBody .opt').forEach(b=>b.disabled=true);
  if(i===c.a){btn.classList.add('right');L.good(c.why&&c.t==='mc'?'':'')}
  else{btn.classList.add('wrong');const r=document.querySelector(`#lsBody .opt[data-i="${c.a}"]`);r&&r.classList.add('right');
    let why=c.why||'';if(c.t==='name'){const sp=KR.spell(c.m,c.sf||0);why=`That was <b>${sp.name}${sp.oct}</b>.`+(c.why?' '+c.why:'')}if(c.t==='keysig')why=`${Math.abs(c.sf)} ${c.sf<0?'flats':'sharps'} = <b>${KR.keyName(c.sf,c.mi)}</b>.`;L.bad(why)}};
/* note input during lessons */
L.input=function(m,src){const c=L.c;if(!c)return;
  const foot=$('lsFoot');if(src!=='tap'&&foot.classList.contains('show')){if(foot.classList.contains('soft'))foot.className='lsfoot';else{if(performance.now()-(L.footAt||0)>350)$('lsGo').click();return}}
  if(L.answered&&c.t!=='find')return;
  if(c.t==='play'){const ok=m===c.m||(src==='mic'&&m%12===c.m%12);if(ok){L.k.flash(m,'k-ok');L.good(`That's <b>${KR.noteName(c.m,c.sf||0)}</b>.`)}else if(src!=='mic'){L.k.flash(m,'k-bad');L.bad(`You played ${KR.noteName(m,c.sf||0)}. Count lines and spaces from a landmark.`,true)}else if(src==='mic-wrong'){L.k.flash(m,'k-bad');$('lsHint').textContent=`Heard ${KR.noteName(m,c.sf||0)}. Try again!`}}
  if(c.t==='seq'){const want=c.seq[L.pos];if(!L.got)L.got=new Set();
    if(want.includes(m)||(src==='mic'&&want.some(w=>w%12===m%12))){L.got.add(want.find(w=>w===m||w%12===m%12));L.k.flash(m,'k-ok');
      if(want.every(w=>L.got.has(w))||(src==='mic')){L.got=new Set();L.pos++;IO.fx('ok',L.pos);if(L.pos>=c.seq.length){L.drawSeq();L.good('Smooth reading!');return}IO.setTargets(c.seq[L.pos]);L.drawSeq()}}
    else if(src!=='mic'){L.k.flash(m,'k-bad');L.wrongHere++;L.combo=0;IO.fx('bad');$('lsCombo').textContent=''}}
  if(c.t==='find'){if(c._ans.includes(m)){if(L.found.has(m))return;L.found.add(m);L.k.flash(m,'k-ok');const marks={};L.found.forEach(x=>marks[x]='k-ok');L.k.render(marks,{});IO.fx('ok',L.found.size);
      if(c.need==='one'||L.found.size>=c._ans.length){L.answered=false;L.good('')}else $('lsHint').textContent=`${L.found.size} / ${c._ans.length} found`}
    else{L.k.flash(m,'k-bad');L.wrongHere++;L.combo=0;IO.fx('bad');$('lsHint').textContent=`That's ${KR.spell(m,0).name}. Look at the black keys.`}}
  if(c.t==='chord'){if(src==='midi'){const held=[...IO.held].map(x=>x%12);const want=KR.chordNotes(c.root,c.id);if(want.every(p=>held.includes(p))&&held.every(p=>want.includes(p)))L.checkChord(true)}
    else{if(L.sel.has(m))L.sel.delete(m);else L.sel.add(m);const marks={};L.sel.forEach(x=>marks[x]='k-sel');L.k.render(marks,{})}}};
L.checkChord=function(force){const c=L.c;const want=KR.chordNotes(c.root,c.id);const got=[...new Set([...L.sel].map(x=>x%12))];
  const ok=force||(want.every(p=>got.includes(p))&&got.every(p=>want.includes(p)));
  if(ok){IO.play(KR.voicing(c.root,c.id),1.2,.5);L.good(`${KR.chordSym(c.root,c.id,0)} = ${want.map(p=>KR.pcName(p,0)).join(' ')}.`)}
  else{const missing=want.filter(p=>!got.includes(p)).map(p=>KR.pcName(p,0)),extra=got.filter(p=>!want.includes(p)).map(p=>KR.pcName(p,0));L.bad(`${missing.length?'Missing: '+missing.join(' ')+'. ':''}${extra.length?'Not in the chord: '+extra.join(' ')+'.':''}`,true)}};
L.drawSeq=function(){const c=L.c;const svg=$('seqSvg');const clef=c.clef;const steps=c.seq.map((ns,i)=>({notes:ns.map(m=>({midi:m,hand:clef==='b'||(clef==='g'&&m<60)?'lh':'rh',q:1})),bar:Math.floor(i/4)}));const W=svg.clientWidth||320;const H=clef==='g'?210:160;svg.style.height=H+'px';
  KR.drawStaff(svg,steps,{cur:Math.min(L.pos,steps.length-1),sf:c.sf||0,names:c.names?0:1,clef,W,H,count:steps.length,per:Math.min(64,(W-80)/steps.length),hl:Object.fromEntries([]),barNums:false,done:new Set(),curFill:'#fff1c9'});
  if(L.pos>=steps.length)svg.querySelectorAll('ellipse').forEach(e=>e.setAttribute('fill','#2f9e44'))};
/* rhythm */
L.rhythmTap=function(){const c=L.c;if(!L.rh||L.rh.state==='done'){const bpm=c.bpm||80,beat=60/bpm;const a=IO.ctx();L.rh={state:'count',t0:performance.now()+beat*4*1000,beat,taps:[]};
    for(let i=0;i<4;i++)setTimeout(()=>IO.fx(i===0?'tick':'tock'),i*beat*1000);
    let t=0;L.rh.exp=[];c.pat.forEach((q,i)=>{if(q>0)L.rh.exp.push({t:t*beat*1000,i});t+=Math.abs(q)});L.rh.len=t*beat*1000;
    /* metronome during */
    for(let i=0;i<t;i++)setTimeout(()=>{if(L.rh&&L.rh.state!=='done')IO.fx('tock')},(4+i)*beat*1000);
    $('pad').textContent='Tap!';$('pad').classList.add('live');
    const anim=()=>{if(!L.rh||L.rh.state==='done')return;const el=performance.now()-L.rh.t0;let acc=0;c.pat.forEach((q,i)=>{const e=document.getElementById('rn'+i);if(!e)return;const s=acc*L.rh.beat*1000,en=(acc+Math.abs(q))*L.rh.beat*1000;e.classList.toggle('now',el>=s&&el<en);acc+=Math.abs(q)});if(el>L.rh.len+L.rh.beat*600){L.rhythmEnd();return}requestAnimationFrame(anim)};requestAnimationFrame(anim);return}
  const el=performance.now()-L.rh.t0;L.rh.taps.push(el);$('pad').classList.remove('hit');void $('pad').offsetWidth;$('pad').classList.add('hit')};
L.rhythmEnd=function(){const r=L.rh;r.state='done';$('pad').classList.remove('live');const tol=Math.max(140,r.beat*1000*.28);let hit=0;const used=new Set();
  r.exp.forEach(e=>{let best=-1,bd=1e9;r.taps.forEach((t,j)=>{if(used.has(j))return;const d=Math.abs(t-e.t);if(d<bd){bd=d;best=j}});const el=document.getElementById('rn'+e.i);if(best>=0&&bd<=tol){hit++;used.add(best);el&&el.classList.add('ok')}else el&&el.classList.add('miss')});
  const extra=r.taps.length-used.size;const score=Math.max(0,(hit-extra*.5)/r.exp.length);$('pad').textContent='Try again';
  if(score>=.75)L.good(`${Math.round(score*100)}% on the beat.`);else L.bad(`${hit} of ${r.exp.length} taps on time${extra?`, ${extra} extra`:''}. Count out loud and try again!`,true)};
/* speed round */
L.speedInit=function(){const c=L.c;const pool=NS(c.pool);let cur=null;const draw=()=>{let m;do{m=pool[Math.floor(Math.random()*pool.length)]}while(m===cur);cur=m;KR.drawStaff($('spSvg'),stepsFrom(KR.noteName(m,0)+'/4',c.clef),{cur:-1,clef:c.clef,W:$('spSvg').clientWidth||300,H:170,count:1,per:60,barNums:false,h:7})};
  $('spSvg').style.height='170px';draw();
  document.querySelectorAll('#lsBody .letters .opt').forEach(b=>b.onclick=()=>{if(!L.sp.end)return;const ok=KR.spell(cur,0).l===b.dataset.l;if(ok){L.sp.score++;IO.fx('ok',L.sp.score);$('spScore').textContent=L.sp.score;b.classList.add('right');setTimeout(()=>b.classList.remove('right'),150);draw()}else{IO.fx('bad');L.sp.end-=3000;b.classList.add('wrong');setTimeout(()=>b.classList.remove('wrong'),200)}});
  $('spGo').onclick=()=>{if(L.sp.end)return;L.sp.end=performance.now()+c.secs*1000;$('spGo').classList.add('hide');const tick=()=>{const left=Math.max(0,(L.sp.end-performance.now())/1000);$('spTime').textContent=Math.ceil(left);if(left<=0){L.sp.end=0;const s=L.sp.score;const best=store.get('speedBest',0);if(s>best)store.set('speedBest',s);L.answered=false;L.good(`<b>${s}</b> notes!${s>best?' New personal best!':` Best: ${best}`}`);return}requestAnimationFrame(tick)};tick()}};
L.finish=function(){const l=L.l;const acc=L.asked?L.first/Math.max(1,L.asked):1;const stars=acc>=.9?3:acc>=.7?2:1;const perfect=L.first===L.asked;
  const xp=15+L.first*2+(perfect?10:0)+Math.min(10,L.best);const prev=G.st.done[l.id];G.st.done[l.id]={stars:Math.max(stars,prev?prev.stars:0)};G.st.lessons=(G.st.lessons||0)+1;G.addXp(xp,'lesson');
  const nx=KR.nextAfter(l);KR.celebrate({title:perfect?'Perfect lesson!':'Lesson complete!',acc:Math.round(acc*100),stars,combo:L.best,xp,again:()=>KR.startLesson(l),map:()=>{KR.show('home');KR.renderCourse()},next:()=>{if(nx)KR.startLesson(nx);else{KR.show('home');KR.renderCourse()}},nextLabel:nx?'Next lesson':'Continue'})};
function courseDone(l,r){const pass=l.pass||60;if(r.acc<pass)return false;const prev=G.st.done[l.id];G.st.done[l.id]={stars:Math.max(r.stars,prev?prev.stars:0)};
  if(l.kind==='exam'){G.st.certs=G.st.certs||{};const g=l.unit.grade;if(!G.st.certs[g]){G.st.certs[g]=Date.now();KR._pendingCert=g}}G.save();return true}
function courseMeta(l,extra){const nx=()=>KR.nextAfter(l);return {id:'course:'+l.id,title:l.title,helpStart:l.help,fresh:true,noSave:true,passAcc:l.pass||60,
  onDone:r=>courseDone(l,r),onClose:()=>{KR.show('home');KR.renderCourse()},onNext:()=>{const n=nx();if(n)KR.startLesson(n);else{KR.show('home');KR.renderCourse()}},hasNext:!!nx(),...extra}}
KR.startSongLesson=function(l){const open=(song,bars)=>{KR.Player.open(song,courseMeta(l,{sub:l.sub||song.sub||l.unit.title,bars}));if(l.hand){KR.Player.hand=l.hand;$('plHands').value=l.hand;KR.Player.go(KR.Player.cur,true)}};
  const go=()=>{if(l.lib2){KR.loadLib(l.lib2).then(s=>open(s,l.bars)).catch(()=>KR.toast('Could not load that piece'));return}
    if(l.lib&&have.has(LIB[l.lib][0])){KR.loadLib(LIB[l.lib][0]).then(s=>open(s,LIB[l.lib][1])).catch(()=>{if(l.song)open(KR.songFromText({...SONGS[l.song],trustKey:true}),null);else KR.toast('Could not load that piece')})}else open(KR.songFromText({...SONGS[l.song],trustKey:true}),null)};
  if(l.intro){KR.modal(`<h2>${esc(l.title)}</h2><p>${l.intro}</p>`,[['Let\'s play',go]])}else go()};
KR.startGenLesson=function(l){const g=l.gen;let song;
  try{if(g.type==='sight')song=KR.Gen.sight(g.grade,g.opt);else if(g.type==='etude')song=KR.Gen.etude(g.grade,g.style);else if(g.type==='tech')song=KR.Gen.tech(g.grade,g.sf,g.mi);else if(g.type==='chrom')song=KR.Gen.chromatic();else if(g.type==='improv')song=KR.Gen.improv(g.grade,g.idx,g.sf,g.mi)}
  catch(e){console.error(e);KR.toast('Could not build that exercise');return}
  const fresh=g.type==='sight'||g.type==='etude';
  KR.Player.open(song,courseMeta(l,{title:(g.type==='sight'&&l.kind!=='exam'?'Sight-reading · ':'')+l.title,sub:song.sub,view:l.view,tab:l.tab,impGoal:l.goal,backing:l.tab==='imp'?'full':null,again:fresh?()=>KR.startGenLesson(l):null,againLabel:fresh?'New piece':null}))};
KR.SONGS=SONGS;

/* lesson bindings */
KR.initLesson=function(){L.k=new KR.Keyboard($('lsKb'),m=>{IO.noteOn(m,.55);setTimeout(()=>IO.noteOff(m),350);IO.emit(m,'tap')});
  $('lsClose').onclick=()=>{KR.modal('<h2>Leave this lesson?</h2><p>Your progress in this lesson will be lost.</p>',[['Keep going',()=>{}],['Leave',()=>{IO.setTargets([]);KR.show('home');KR.renderCourse()}]])};
  $('lsCheck').onclick=()=>L.checkChord(false);
  IO.on((m,src)=>{if(KR.screen==='lesson'&&!$('modal').classList.contains('on'))L.input(m,src)})};

/* circle of fifths figure */
KR.circleSvg=function(){const maj=['C','G','D','A','E','B','F♯/G♭','D♭','A♭','E♭','B♭','F'],min=['Am','Em','Bm','F♯m','C♯m','G♯m','E♭m','B♭m','Fm','Cm','Gm','Dm'];let s='<svg viewBox="-150 -150 300 300" class="circle">';
  maj.forEach((k,i)=>{const a=(i*30-90)*Math.PI/180;s+=`<text x="${Math.cos(a)*118}" y="${Math.sin(a)*118+5}" text-anchor="middle" font-weight="800" font-size="15" fill="currentColor">${k}</text><text x="${Math.cos(a)*78}" y="${Math.sin(a)*78+4}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">${min[i]}</text>`});
  return s+'<circle r="98" fill="none" stroke="currentColor" opacity=".2"/><text y="5" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">♯ clockwise · ♭ anti</text></svg>'};
})();
