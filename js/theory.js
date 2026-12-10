/* Keyreader music theory: spelling, keys, chords, detection, roman numerals */
(function(){
const KR=window.KR=window.KR||{};
const SH=[['C',0],['C',1],['D',0],['D',1],['E',0],['F',0],['F',1],['G',0],['G',1],['A',0],['A',1],['B',0]];
const FL=[['C',0],['D',-1],['D',0],['E',-1],['E',0],['F',0],['G',-1],['G',0],['A',-1],['A',0],['B',-1],['B',0]];
const LET='CDEFGAB';
const accSym=a=>a>0?'♯':a<0?'♭':'';
KR.accSym=accSym;
KR.spell=function(midi,sf){const [l,a]=(sf<0?FL:SH)[((midi%12)+12)%12];const oct=Math.floor(midi/12)-1;return {l,a,oct,dia:oct*7+LET.indexOf(l),name:l+accSym(a),full:l+accSym(a)+oct}};
KR.keyMap=function(sf){const m={};if(sf>0)'FCGDAEB'.slice(0,sf).split('').forEach(l=>m[l]=1);if(sf<0)'BEADGCF'.slice(0,-sf).split('').forEach(l=>m[l]=-1);return m};
KR.pcName=(pc,sf)=>{const [l,a]=(sf<0?FL:SH)[((pc%12)+12)%12];return l+accSym(a)};
KR.noteName=(m,sf)=>KR.spell(m,sf||0).full;
const MAJ=['C♭','G♭','D♭','A♭','E♭','B♭','F','C','G','D','A','E','B','F♯','C♯'];
const MIN=['A♭','E♭','B♭','F','C','G','D','A','E','B','F♯','C♯','G♯','D♯','A♯'];
KR.keyName=(sf,mi)=>(mi?MIN:MAJ)[sf+7]+(mi?' minor':' major');
KR.keyShort=(sf,mi)=>(mi?MIN:MAJ)[sf+7]+(mi?'m':'');
KR.tonicPc=(sf,mi)=>(((sf*7)%12+12)%12+(mi?9:0))%12;
/* all 24 keys in circle-of-fifths order (sf -6..6) */
KR.ALL_KEYS=[];for(let sf=-6;sf<=6;sf++){KR.ALL_KEYS.push({sf,mi:0});}for(let sf=-6;sf<=6;sf++){KR.ALL_KEYS.push({sf,mi:1});}
KR.keyForTonic=(pc,mi)=>{let best=null;for(let sf=-6;sf<=6;sf++)if(KR.tonicPc(sf,mi)===pc&&(best==null||Math.abs(sf)<Math.abs(best)))best=sf;return best==null?0:best};
KR.INT_NAMES={0:'R',1:'♭2',2:'2',3:'♭3',4:'3',5:'4',6:'♭5',7:'5',8:'♯5',9:'6',10:'♭7',11:'7',13:'♭9',14:'9',15:'♯9',17:'11',18:'♯11',21:'13'};
KR.INTERVALS=[['Unison',0],['Minor 2nd',1],['Major 2nd',2],['Minor 3rd',3],['Major 3rd',4],['Perfect 4th',5],['Tritone',6],['Perfect 5th',7],['Minor 6th',8],['Major 6th',9],['Minor 7th',10],['Major 7th',11],['Octave',12]];

/* ---------- chord dictionary ---------- */
KR.CHORDS=[
 {id:'maj',sym:'',name:'Major',iv:[0,4,7],det:1,fam:'Triads',
  feel:'Bright, stable and happy. The "home" sound of most music.',
  use:'Your landing chord. In any major key, the I, IV and V chords are major. Play it in your left hand and noodle on its notes with your right.'},
 {id:'min',sym:'m',name:'Minor',iv:[0,3,7],det:1,fam:'Triads',
  feel:'Darker, sad or thoughtful. Only one note (the 3rd) differs from major.',
  use:'The ii, iii and vi chords of a major key are minor. Swap a major chord for its minor version to make a moment suddenly melancholy.'},
 {id:'dim',sym:'dim',name:'Diminished',iv:[0,3,6],det:1,fam:'Triads',
  feel:'Tense and unstable, like a question that needs an answer.',
  use:'Built on the 7th note of a major key. It wants to move up a half step: Bdim → C. Great as a quick passing chord.'},
 {id:'aug',sym:'aug',name:'Augmented',iv:[0,4,8],det:1,fam:'Triads',
  feel:'Dreamy, floating, suspenseful. Sounds like a question in a fairy tale.',
  use:'Use between a major chord and the next one to add motion: C → Caug → F or C → Caug → Am.'},
 {id:'sus2',sym:'sus2',name:'Suspended 2nd',iv:[0,2,7],det:1,fam:'Triads',
  feel:'Open and airy. Neither happy nor sad because it has no 3rd.',
  use:'Swap it in for any major or minor chord for a modern, spacious sound. Lovely in ambient and pop.'},
 {id:'sus4',sym:'sus4',name:'Suspended 4th',iv:[0,5,7],det:1,fam:'Triads',
  feel:'Hanging, waiting to resolve. The 4th wants to fall to the 3rd.',
  use:'Play Gsus4 → G before going home to C. That little "ahh-men" resolution is in countless hymns and songs.'},
 {id:'five',sym:'5',name:'Power chord',iv:[0,7],det:0,fam:'Triads',
  feel:'Strong and neutral. Just root and fifth, no 3rd.',
  use:'Huge-sounding in the left hand, especially in octaves. Works under major or minor melodies.'},
 {id:'6',sym:'6',name:'Major 6th',iv:[0,4,7,9],det:1,fam:'Sixths',
  feel:'Sweet, nostalgic, vintage. Think old movies and swing.',
  use:'Use it instead of a plain major chord when that chord is the home chord: C6 to end a song sounds warm and classy.'},
 {id:'m6',sym:'m6',name:'Minor 6th',iv:[0,3,7,9],det:1,fam:'Sixths',
  feel:'Bittersweet and mysterious, a film-noir or gypsy-jazz colour.',
  use:'Great as the home chord of a minor key (Am6), or as the iv chord in minor (Dm6 in A minor) for a cinematic sound. Dm6 contains the same notes as Bm7♭5, so they swap easily.'},
 {id:'69',sym:'6/9',name:'Six-nine',iv:[0,4,7,9,14],det:0,fam:'Sixths',
  feel:'Rich, sunny and finished. A favourite jazz ending chord.',
  use:'End a piece in C with C6/9 instead of C. Very pianistic: try LH C–G, RH A–D–E.'},
 {id:'7',sym:'7',name:'Dominant 7th',iv:[0,4,7,10],det:1,fam:'Sevenths',
  feel:'Bluesy tension that strongly pulls toward home.',
  use:'The V7 chord (G7 in C major) leads home to I. Put a 7 on any chord to make it lead to the chord a fifth below: A7 → Dm, E7 → Am.'},
 {id:'maj7',sym:'maj7',name:'Major 7th',iv:[0,4,7,11],det:1,fam:'Sevenths',
  feel:'Lush, dreamy, romantic. Debussy, jazz and lo-fi live here.',
  use:'Swap the I or IV chord for its maj7 version. Cmaj7 → Fmaj7 back and forth is an instant mood.'},
 {id:'m7',sym:'m7',name:'Minor 7th',iv:[0,3,7,10],det:1,fam:'Sevenths',
  feel:'Smooth and mellow, softer than a plain minor chord.',
  use:'The ii chord of the famous ii–V–I: Dm7 → G7 → Cmaj7. Also great for funky one-chord vamps.'},
 {id:'mmaj7',sym:'m(maj7)',name:'Minor-major 7th',iv:[0,3,7,11],det:0,fam:'Sevenths',
  feel:'Dark and dramatic, a spy-movie / suspense sound.',
  use:'In a minor key, slide the top note down: Am → Am(maj7) → Am7 → Am6. A classic descending line.'},
 {id:'m7b5',sym:'m7♭5',name:'Half-diminished',iv:[0,3,6,10],det:1,fam:'Sevenths',
  feel:'Moody and unresolved, like a sigh.',
  use:'The ii chord in a minor key: Bm7♭5 → E7 → Am. Also the 7th chord on the 7th degree of a major key.'},
 {id:'dim7',sym:'dim7',name:'Diminished 7th',iv:[0,3,6,9],det:1,fam:'Sevenths',
  feel:'Maximum tension, the villain-enters chord.',
  use:'Symmetrical: every note can be its root. Use it as a passing chord between two chords a whole step apart: C → C♯dim7 → Dm7.'},
 {id:'7sus4',sym:'7sus4',name:'Dominant 7 sus4',iv:[0,5,7,10],det:1,fam:'Sevenths',
  feel:'Floaty and modern, tension without bite.',
  use:'Play G7sus4 then G7 then C. Or just vamp on it: very common in gospel and modern jazz.'},
 {id:'add9',sym:'add9',name:'Add 9',iv:[0,4,7,14],det:1,fam:'Ninths & beyond',
  feel:'Sparkly and emotional. The pop-ballad piano sound.',
  use:'Add the 2nd/9th to any major chord. Try LH C, RH E–G–D. Same idea in minor: Am(add9).'},
 {id:'madd9',sym:'m(add9)',name:'Minor add 9',iv:[0,3,7,14],det:0,fam:'Ninths & beyond',
  feel:'Yearning and cinematic.',
  use:'Film-score favourite. LH A, RH C–E–B. Rock it back and forth with the plain minor chord.'},
 {id:'9',sym:'9',name:'Dominant 9th',iv:[0,4,7,10,14],det:0,fam:'Ninths & beyond',
  feel:'Funky, soulful, jazzy.',
  use:'A richer V chord: G9 → C. Also the funk vamp chord.'},
 {id:'maj9',sym:'maj9',name:'Major 9th',iv:[0,4,7,11,14],det:0,fam:'Ninths & beyond',
  feel:'Glowing, sophisticated, neo-soul.',
  use:'Swap any maj7 for maj9. A rootless voicing in the right hand (E–G–B–D over C) sounds very pro.'},
 {id:'m9',sym:'m9',name:'Minor 9th',iv:[0,3,7,10,14],det:0,fam:'Ninths & beyond',
  feel:'Smoky and rich, R&B and lo-fi.',
  use:'Replace any m7 with m9. Dm9 → G13 → Cmaj9 is a gorgeous ii–V–I.'},
 {id:'11',sym:'m11',name:'Minor 11th',iv:[0,3,7,10,14,17],det:0,fam:'Ninths & beyond',
  feel:'Open, modal, modern jazz.',
  use:'Stack 4ths in the right hand over a minor root. Great one-chord improvisation sound (Dorian).'},
 {id:'13',sym:'13',name:'Dominant 13th',iv:[0,4,7,10,14,21],det:0,fam:'Ninths & beyond',
  feel:'Big-band brightness with bluesy tension.',
  use:'Pianists usually play the 3rd, 7th and 13th: for G13 play LH G, RH F–B–E.'},
 {id:'7b9',sym:'7♭9',name:'Dominant 7 flat 9',iv:[0,4,7,10,13],det:0,fam:'Altered',
  feel:'Dark, Spanish or classical drama.',
  use:'The V chord in a minor key: E7♭9 → Am. Instantly sounds like flamenco or a tango.'},
 {id:'7s9',sym:'7♯9',name:'Dominant 7 sharp 9',iv:[0,4,7,10,15],det:0,fam:'Altered',
  feel:'Gritty and bluesy, the "Hendrix chord".',
  use:'Use on the I chord of a blues or rock tune for a nasty, cool sound.'},
 {id:'aug7',sym:'7♯5',name:'Augmented 7th',iv:[0,4,8,10],det:0,fam:'Altered',
  feel:'Stretched tension that pushes forward.',
  use:'A V chord with extra pull: G7♯5 → C. The raised 5th leads up to the 3rd of the next chord.'},
 {id:'7b5',sym:'7♭5',name:'Dominant 7 flat 5',iv:[0,4,6,10],det:0,fam:'Altered',
  feel:'Slippery and jazzy.',
  use:'Same notes as the 7♭5 a tritone away, so it is the classic tritone-substitution sound: D♭7♭5 → C.'},
];
KR.chordById=id=>KR.CHORDS.find(c=>c.id===id);
KR.chordSym=(root,id,sf,bass)=>{const c=KR.chordById(id);let s=KR.pcName(root,sf)+c.sym;if(bass!=null&&bass!==root)s+='/'+KR.pcName(bass,sf);return s};
KR.chordNotes=(root,id)=>KR.chordById(id).iv.map(i=>(root+i)%12);
/* a playable voicing: LH root + RH upper notes for big chords, close position otherwise */
KR.voicing=function(root,id,inv){const c=KR.chordById(id);inv=inv||0;
  if(c.iv.length>4){const up=c.iv.slice(1).map(i=>60+((root+i)%12)).sort((a,b)=>a-b);return [48+root].concat(up)}
  let n=c.iv.map(i=>60+root+i);if(n[0]>66)n=n.map(m=>m-12);
  for(let k=0;k<inv;k++){const f=n.shift();n.push(f+12)}
  return n};
KR.formula=id=>KR.chordById(id).iv.map(i=>KR.INT_NAMES[i]||i).join(' – ');

/* ---------- detection ---------- */
const DET=KR.CHORDS.filter(c=>c.det||c.id==='9'||c.id==='m9'||c.id==='maj9');
KR.detectChord=function(w,bass){
  const tot=w.reduce((a,b)=>a+b,0);if(tot<=0)return null;
  const present=w.filter(v=>v>tot*.04).length;let best=null,bs=-1e9;
  for(let r=0;r<12;r++){if(w[r]<=tot*.02&&bass!==r)continue;
    for(const c of DET){const set=c.iv.map(i=>(r+i)%12);let s=0;
      set.forEach((pc,j)=>{const v=w[pc];if(v>tot*.03)s+=v;else{const core=c.iv[j]===0||c.iv[j]===3||c.iv[j]===4||(j===3);s-=tot*(core?.28:.08)}});
      for(let pc=0;pc<12;pc++)if(!set.includes(pc))s-=w[pc]*.75;
      if(bass===r)s+=tot*.18;else if(set.includes(bass))s+=tot*.03;
      s-=Math.max(0,c.iv.length-3)*tot*.045;if(!c.det)s-=tot*.06;if(c.id==='sus2'||c.id==='sus4'||c.id==='7sus4')s-=tot*.07;
      if(present<=2&&c.iv.length>3)s-=tot*.5;
      if(s>bs){bs=s;best={root:r,id:c.id,bass:(bass!=null&&set.includes(bass)&&bass!==r)?bass:null}}}}
  return best};

/* ---------- key detection (Krumhansl) ---------- */
const PMAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],PMIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
function corr(a,b){const ma=a.reduce((x,y)=>x+y)/12,mb=b.reduce((x,y)=>x+y)/12;let n=0,da=0,db=0;for(let i=0;i<12;i++){n+=(a[i]-ma)*(b[i]-mb);da+=(a[i]-ma)**2;db+=(b[i]-mb)**2}return n/Math.sqrt(da*db||1)}
KR.detectKey=function(w,hintSf,endPc){let best=null,bs=-9;for(let t=0;t<12;t++)for(const mi of [0,1]){const prof=(mi?PMIN:PMAJ).map((_,i)=>(mi?PMIN:PMAJ)[(i-t+12)%12]);let c=corr(w,prof);const sf=KR.keyForTonic(t,mi);if(hintSf!=null&&sf===hintSf)c+=.08;if(endPc===t)c+=.12;if(c>bs){bs=c;best={sf,mi}}}return best};

/* ---------- roman numerals & key chords ---------- */
const MAJ_SCALE=[0,2,4,5,7,9,11],NMIN=[0,2,3,5,7,8,10];
KR.scalePcs=(sf,mi)=>{const t=KR.tonicPc(sf,mi);return (mi?NMIN:MAJ_SCALE).map(i=>(t+i)%12)};
KR.pentatonic=(sf,mi)=>{const t=KR.tonicPc(sf,mi);return (mi?[0,3,5,7,10]:[0,2,4,7,9]).map(i=>(t+i)%12)};
KR.blues=(sf,mi)=>{const t=KR.tonicPc(sf,mi);return (mi?[0,3,5,6,7,10]:[0,2,3,4,7,9]).map(i=>(t+i)%12)};
const RN=['I','♭II','II','♭III','III','IV','♯IV','V','♭VI','VI','♭VII','VII'];
const MINORISH=new Set(['min','m6','m7','dim','m7b5','dim7','mmaj7','m9','madd9','11']);
KR.roman=function(root,id,sf,mi){const t=KR.tonicPc(sf,mi);let iv=(root-t+12)%12;let r=RN[iv];
  if(mi){const MR={0:'I',2:'II',3:'III',5:'IV',7:'V',8:'VI',10:'VII',11:'VII'};r=MR[iv]||RN[iv];if(iv===1)r='♭II';if(iv===4)r='♯III';if(iv===9)r='♯VI';if(iv===6)r='♯IV'}
  if(MINORISH.has(id))r=r.toLowerCase().replace('♭i','♭i');
  const c=KR.chordById(id);let suf={dim:'°',aug:'+',m7b5:'ø7',dim7:'°7',min:'',maj:'',m6:'6',m7:'7',mmaj7:'(maj7)',m9:'9',madd9:'(add9)','11':'11',five:'5'}[id];
  if(suf==null)suf=c.sym;return r+suf};
const FUNC={0:['Home (tonic)','The resting place. Everything wants to come back here.'],
 2:['Pre-dominant','Moves the music away from home and sets up the V chord.'],
 4:['Tonic colour','A softer cousin of the home chord, often leads to vi or IV.'],
 5:['Pre-dominant (subdominant)','Feels like taking a step away from home. IV → I is the "amen" sound.'],
 7:['Dominant','Maximum pull back home. V → I is the strongest move in music.'],
 9:['Relative minor','The sad twin of the home chord. Shares two of its notes.'],
 11:['Leading-tone chord','Acts like a V chord and pulls hard toward home.']};
const FUNC_MIN={0:['Home (tonic)','The minor home chord. Everything resolves here.'],2:['Pre-dominant','Dark and unstable; usually goes to V.'],3:['Relative major','A bright escape from the minor key.'],5:['Pre-dominant (subdominant)','A heavy, sad step away from home.'],7:['Dominant','In minor keys it is usually made major (V or V7) so it pulls home harder.'],8:['Submediant','Warm and epic. ♭VI → ♭VII → i is the movie-trailer climb.'],10:['Subtonic','A strong, folky chord that often leads to III or i.'],11:['Leading-tone chord','Diminished tension that resolves to i.']};
KR.functionOf=(root,sf,mi,id)=>{if(id==='dim7'||(id==='dim'&&(root-KR.tonicPc(sf,mi)+12)%12!==11))return ['Passing chord','A diminished chord that slides the music smoothly into the next chord, usually a half step away.'];if(id==='aug')return ['Passing chord','An augmented chord that adds a moment of suspense before the next chord.'];const iv=(root-KR.tonicPc(sf,mi)+12)%12;return (mi?FUNC_MIN:FUNC)[iv]||['Colour chord','Borrowed from outside the key for extra flavour.']};
function triadType(a,b,c){const t1=(b-a+12)%12,t2=(c-a+12)%12;if(t1===4&&t2===7)return 'maj';if(t1===3&&t2===7)return 'min';if(t1===3&&t2===6)return 'dim';return 'aug'}
function seventhType(a,b,c,d){const x=[(b-a+12)%12,(c-a+12)%12,(d-a+12)%12].join();return {'4,7,11':'maj7','4,7,10':'7','3,7,10':'m7','3,6,10':'m7b5','3,6,9':'dim7','3,7,11':'mmaj7','4,8,11':'maj7'}[x]||'7'}
KR.diatonic=function(sf,mi,sevenths){const sc=KR.scalePcs(sf,mi);let scale=sc.slice();
  const out=[];for(let d=0;d<7;d++){let s=scale;
    if(mi&&d===4){s=sc.slice();s[6]=(s[6]+1)%12}
    if(mi&&d===6){s=sc.slice();s[6]=(s[6]+1)%12}
    const n=[s[d],s[(d+2)%7],s[(d+4)%7],s[(d+6)%7]];
    const root=mi&&d===6?s[6]:n[0];
    const id=sevenths?seventhType(n[0],n[1],n[2],n[3]):triadType(n[0],n[1],n[2]);
    out.push({root:mi&&d===6?(sc[6]+1)%12:n[0],id:(mi&&d===6)?(sevenths?'dim7':'dim'):id,deg:d})}
  return out};
KR.spiceChords=function(sf,mi){const t=KR.tonicPc(sf,mi),p=i=>(t+i)%12;
  if(!mi)return [
    {root:p(5),id:'min',why:'Borrowed minor iv: the "sad IV". Play IV then iv before going home. Instant goosebumps.'},
    {root:p(10),id:'maj',why:'Borrowed ♭VII: the rock and film chord. ♭VII → I is a triumphant ending.'},
    {root:p(8),id:'maj',why:'Borrowed ♭VI: epic and heroic. ♭VI → ♭VII → I is the movie-trailer climb.'},
    {root:p(2),id:'7',why:'Secondary dominant V/V: leads to the V chord with extra push.'},
    {root:p(4),id:'7',why:'Secondary dominant V/vi: leads to the vi chord, like a door to sadness.'},
    {root:p(0),id:'7',why:'I7 (V/IV): turns home into a launch pad to the IV chord. Bluesy.'},
    {root:p(1),id:'maj',why:'Neapolitan ♭II: a dramatic classical chord that goes to V.'}];
  return [
    {root:p(5),id:'maj',why:'Dorian IV: a hopeful major IV inside a minor key (think Santana or "Scarborough Fair").'},
    {root:p(7),id:'7b9',why:'V7♭9: the flamenco / tango dominant. Pulls to i very hard.'},
    {root:p(1),id:'maj',why:'Neapolitan ♭II: classical drama. Use it before V.'},
    {root:p(0),id:'m6',why:'i6 (minor 6th): the film-noir home chord.'},
    {root:p(2),id:'7',why:'V/V: a major II chord that leads to V.'},
    {root:p(0),id:'maj',why:'Picardy third: end a minor piece on a MAJOR home chord, like Bach did.'}]};

/* ---------- common progressions ---------- */
KR.PROGRESSIONS=[
 {name:'Pop / "Axis"',deg:[[0,'maj'],[7,'maj'],[9,'min'],[5,'maj']],note:'I – V – vi – IV. Hundreds of hit songs use only these four chords.'},
 {name:'Canon (Pachelbel)',deg:[[0,'maj'],[7,'maj'],[9,'min'],[4,'min'],[5,'maj'],[0,'maj'],[5,'maj'],[7,'maj']],note:'The 1680 progression still used in pop today.'},
 {name:'Jazz ii–V–I',deg:[[2,'m7'],[7,'7'],[0,'maj7']],note:'The building block of jazz. Learn it in every key.'},
 {name:'50s doo-wop',deg:[[0,'maj'],[9,'min'],[5,'maj'],[7,'maj']],note:'I – vi – IV – V. Sweet and nostalgic.'},
 {name:'12-bar blues',deg:[[0,'7'],[0,'7'],[0,'7'],[0,'7'],[5,'7'],[5,'7'],[0,'7'],[0,'7'],[7,'7'],[5,'7'],[0,'7'],[7,'7']],note:'Every chord is a dominant 7th. Improvise with the blues scale.'},
 {name:'Andalusian (minor)',deg:[[9,'min'],[7,'maj'],[5,'maj'],[4,'maj']],note:'vi – V – IV – III: the flamenco walk-down. Played in the relative minor.'},
 {name:'Dreamy maj7',deg:[[0,'maj7'],[5,'maj7']],note:'Imaj7 ↔ IVmaj7. The lo-fi / Debussy float.'},
 {name:'Emotional ballad',deg:[[9,'min'],[5,'maj'],[0,'maj'],[7,'maj']],note:'vi – IV – I – V. The "sensitive" version of the pop progression.'},
];
})();
