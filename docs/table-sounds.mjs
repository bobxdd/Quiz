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
 tap:[790,.045,.58,.94],piece:[440,.11,.44,.95],die:[1050,.085,.55,.93],
 hit:[315,.17,.72,.56],lost:[195,.245,.35,.32],splash:[630,.19,.95,.42],
 card:[245,.105,.94,.87],slide:[980,.11,.92,.72],win:[620,.25,.21,1.04]
};
const cache=new Map();
function sample(kind){
 if(cache.has(kind))return cache.get(kind);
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
  out[i]=attack*(1-x)*(.62*(1-noise)*wood*Math.exp(-4*x)+noise*strike*Math.exp(-(kind==='die'?15:5)*x));
 }
 cache.set(kind,b);return b;
}
function knock(kind,volume,delay=0,pitch=1){
 const src=ctx.createBufferSource(),gain=ctx.createGain();
 src.buffer=sample(kind);src.playbackRate.value=pitch*(.955+Math.random()*.09);
 gain.gain.value=volume;src.connect(gain);gain.connect(master);
 src.start(ctx.currentTime+delay);
}
export function effect(kind,strength=1){
 if(!enabled||!master||ctx.state!=='running'||document.hidden)return;
 try{
  switch(kind){
   case 'capture':knock('piece',.78);knock('hit',.8,.055);knock('piece',.38,.13,1.36);break;
   case 'lost':knock('hit',.54);knock('lost',.92,.045);knock('piece',.25,.18,.65);break;
   case 'die':knock('die',strength);knock('piece',.36*strength,0,.72);break;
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
