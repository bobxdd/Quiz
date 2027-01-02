// Short physical effects, generated locally. No audio files, loops or music.
let ctx,master,enabled=true;
const pref='brainquiz.tables.sound';
try{enabled=localStorage.getItem(pref)!=='off'}catch{}
export const soundOn=()=>enabled;
export function unlockSound(){
 if(!enabled)return;
 try{
  if(!ctx){
   ctx=new AudioContext({latencyHint:'interactive'});
   master=ctx.createGain();master.gain.value=.65;master.connect(ctx.destination);
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }catch{} // Gameplay remains available without Web Audio.
}
export function toggleSound(){
 enabled=!enabled;
 try{localStorage.setItem(pref,enabled?'on':'off')}catch{}
 if(master)master.gain.setTargetAtTime(enabled?.65:0,ctx.currentTime,.007);
 unlockSound();
 if(enabled)effect('tap');
 return enabled;
}
// Frequency of the main resonance, decay, impact noise and pitch decay.
const surfaces={
 tap:[790,.045,.58,.94],piece:[440,.11,.44,.95],
 hit:[315,.17,.72,.56],lost:[195,.245,.35,.32],splash:[630,.19,.95,.42],
 card:[245,.105,.94,.87],slide:[980,.11,.92,.72],win:[620,.25,.21,1.04]
};
const cache=new Map();
// A short voiced mascot chirp. Excite three changing vocal resonances with
// a pulse train: bright rising "yay" vs. nasal, descending "n-ei-n".
function voice(yes){
 const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.floor(rate*(yes?.455:.49)),rate);
 const samples=b.getChannelData(0);
 // time fraction, pitch, formants, loudness
 const keys=yes?[
  [0,275,310,2900,3580,.34],[.14,345,400,2680,3420,.65],[.36,473,775,2040,3140,1],
  [.62,441,660,2350,3190,.96],[.88,385,385,2810,3440,.68],[1,396,320,2860,3510,0]
 ]:[
  [0,316,295,1100,1880,.56],[.19,301,302,1190,1960,.61],[.30,286,900,1510,2870,1],
  [.57,211,665,1890,2880,.91],[.75,179,340,2490,3200,.69],[.85,165,280,1190,1950,.59],[1,150,260,1160,1900,0]
 ];
 const poles=[100,142,201].map(bw=>Math.exp(-Math.PI*bw/rate));
 const last=[0,0,0],older=[0,0,0];
 let phase=1,seg=0,peak=.001;
 for(let i=0;i<samples.length;i++){
  const t=i/samples.length;
  if(t>keys[seg+1][0])seg++;
  const left=keys[seg],right=keys[seg+1],u=(t-left[0])/(right[0]-left[0]);
  const interp=k=>left[k]+(right[k]-left[k])*u;
  phase+=(interp(1)+3*Math.sin(t*21))/rate;
  const pulse=phase>=1?1:0;
  phase-=pulse;
  let sum=0;
  for(let k=0;k<3;k++){
   const w=2*Math.PI*interp(k+2)/rate,r=poles[k];
   const out=pulse*Math.sin(w)+2*r*Math.cos(w)*last[k]-r*r*older[k];
   older[k]=last[k];last[k]=out;
   sum+=out*[1,.45,.17][k];
  }
  samples[i]=sum*interp(5)*Math.min(1,t*45);
  peak=Math.max(peak,Math.abs(samples[i]));
 }
 for(let i=0;i<samples.length;i++)samples[i]=.81*samples[i]/peak;
 return b;
}
// Two contact sounds: a sharp wooden edge and the lower resonance of the
// tabletop. Inharmonic modes decay independently, with a brief noisy attack.
function timber(edge){
 const rate=ctx.sampleRate,duration=edge?.078:.19;
 const b=ctx.createBuffer(1,Math.ceil(rate*duration),rate),out=b.getChannelData(0);
 // Frequency in Hz, initial amplitude, decay time in seconds.
 const modes=edge?[[1092,.29,.006],[1642,.28,.005],[2390,.19,.004],[3450,.17,.003],[4780,.09,.003]]:
  [[136,.16,.038],[244,.22,.022],[398,.18,.018],[611,.16,.013],[878,.09,.009],[1219,.065,.008]];
 let low=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate,white=Math.random()*2-1;
  low+=.32*(white-low);
  let v=(edge?.74*(white-low):.64*low)*Math.exp(-t/(edge?.0035:.012));
  for(const [hz,amp,decay] of modes)v+=amp*Math.sin(2*Math.PI*hz*t)*Math.exp(-t/decay);
  // Short, quiet reflections of the attack in the board.
  const echo=out[i-Math.round(rate*.0063)]||0;
  out[i]=(v*Math.min(1,t/.00026)+echo*.22)*(1-t/duration);
 }
 return b;
}
function sample(kind){
 if(cache.has(kind))return cache.get(kind);
 if(kind==='edge'||kind==='wood'){
  const b=timber(kind==='edge');cache.set(kind,b);return b;
 }
 if(kind==='yay'||kind==='nay'){
  const b=voice(kind==='yay');cache.set(kind,b);return b;
 }
 const [hz,length,noise,end]=surfaces[kind];
 const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(rate*length),rate),out=b.getChannelData(0);
 let phase=0,low=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate,x=t/length;
  phase+=2*Math.PI*hz*(1+(end-1)*x)/rate;
  const white=Math.random()*2-1;
  low+=.35*(white-low);
  const wood=Math.sin(phase)+.42*Math.sin(2.71*phase)+.19*Math.sin(4.23*phase);
  const strike=kind==='splash'||kind==='card'||kind==='slide'?low:white-low;
  const attack=Math.min(1,t/(kind==='slide'?.025:.001));
  out[i]=attack*(1-x)*(.62*(1-noise)*wood*Math.exp(-4*x)+noise*strike*Math.exp(-5*x));
 }
 cache.set(kind,b);return b;
}
function knock(kind,volume,delay=0,pitch=1,pan=0){
 const src=ctx.createBufferSource(),gain=ctx.createGain();
 src.buffer=sample(kind);src.playbackRate.value=pitch*(.955+Math.random()*.09);
 gain.gain.value=volume;src.connect(gain);
 if(pan&&ctx.createStereoPanner){
  const pos=ctx.createStereoPanner();pos.pan.value=Math.max(-1,Math.min(1,pan));
  gain.connect(pos);pos.connect(master);
 }else gain.connect(master);
 src.start(ctx.currentTime+delay);
}
export function effect(kind,strength=1,pan=0){
 if(!enabled||!master||ctx.state!=='running'||document.hidden)return;
 try{
  switch(kind){
   case 'yay':case 'nay':knock(kind,.71);break;
   case 'step':knock('piece',.31,0,1.32);break;
   case 'capture':knock('piece',.78);knock('hit',.8,.055);knock('piece',.38,.13,1.36);break;
   case 'lost':knock('hit',.54);knock('lost',.92,.045);knock('piece',.25,.18,.65);break;
   case 'die':
    knock('wood',.94*strength,0,1,pan*.36);
    knock('edge',.64*strength,.0008,.86+.22*strength,pan*.68);
    break;
   case 'win':knock('piece',.7);knock('win',.62,.12);break;
   case 'hit':knock('hit',.85);knock('splash',.74,.06);break;
   case 'tap':knock(kind,.28);break;
   default:if(Object.hasOwn(surfaces,kind))knock(kind,.75);
  }
 }catch{} // A closed device must never interrupt a game.
}

// Compare public snapshots, never private hands or unplayed ship placements.
export function moveSound(before,after,self,shared=false){
 if(!before||!after||before.type!==after.type)return 'card';
 if(after.type==='race'){
  const victim=after.board.findIndex((team,i)=>team.some((v,j)=>v===-1&&before.board[i][j]>=0));
  if(victim>=0)return !shared&&victim===self?'lost':'capture';
 }
 if(after.type==='who'&&before.ready.every(Boolean)){
  if(after.lastReply==='yes'||after.lastReply==='solved')return 'yay';
  if(after.lastReply==='no')return 'nay';
 }
 if(after.winner!==null)return 'win';
 switch(after.type){
  case 'ships':{
   const i=before.turn;
   if(after.shots[i].length===before.shots[i].length)return 'piece';
   return after.hits[i].length>before.hits[i].length?'hit':'splash';
  }
  case 'who':return 'card';
  case 'chess':
  case 'mill':
  case 'draughts':{
   const capture=after.type==='chess'?after.log[0]?.[1].includes('x'):
    after.type==='mill'?before.take:after.board.filter(v=>v>=0).length<before.board.filter(v=>v>=0).length;
   if(capture)return !shared&&self!==before.turn?'lost':'capture';
  }
 }
 return 'piece';
}
