import {unlockSound,effect,soundOn} from './table-sounds.mjs';
import {simulateThrow,tray,sides} from './dice-physics.mjs';
export {simulateThrow};

const tau=2*Math.PI;
const pips=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],
 [[-1,-1],[-1,1],[1,-1],[1,1]]];
pips.push([...pips[4],[0,0]],[...pips[4],[-1,0],[1,0]]);
function gradient(g,x,y,x1,y1,colors){
 const grad=g.createLinearGradient(x,y,x1,y1);
 colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
 return grad;
}
function ellipse(g,x,y,a,b,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,0,0,tau);g.fill();
}
function trayBase(g){
 const {width:w,height:h}=tray;
 const felt=g.createRadialGradient(-1,-1,.3,0,0,8.6);
 felt.addColorStop(0,'#2a6054');felt.addColorStop(.7,'#153f39');felt.addColorStop(1,'#0b2123');
 g.fillStyle=felt;g.fillRect(-w/2,-h/2,w,h);
 // Brushed felt, drawn once at the start of a throw.
 for(let i=1;i<9500;i++){
  g.fillStyle=i%2?'#ffffff0d':'#00161426';
  g.fillRect((i*.618034%1-.5)*w,(i*i*.414214%1-.5)*h,.034,.016);
 }
 for(const inset of [.1,.18]){
  g.strokeStyle=inset===.1?'#e7c68b99':'#ddc69b42';g.lineWidth=.019;
  g.beginPath();g.roundRect(-w/2+inset,-h/2+inset,w-2*inset,h-2*inset,.34);g.stroke();
 }
}
function cup(g,t,y,count){
 // t=0 is the release frame. The mouth follows the initial dice positions.
 const enter=Math.min(1,(t+430)/160),exit=Math.max(0,t/230);
 g.save();g.translate(-4.3-5*exit-4*(1-enter),y+Math.sin(t*.046)*.23*(1-exit));
 g.rotate(Math.sin(t*.037)*.14-.35*exit);g.scale(1,1+Math.min(2,count-1)*.26);
 g.shadowColor='#080c11a8';g.shadowBlur=14;g.shadowOffsetY=12;
 g.fillStyle=gradient(g,0,-1.45,0,1.45,['#321813','#99553a','#673323','#441d17','#210f0e']);
 g.beginPath();g.moveTo(-3.9,-1.03);g.lineTo(0,-1.44);g.lineTo(0,1.44);g.lineTo(-3.9,1.03);
 g.bezierCurveTo(-4.28,.6,-4.28,-.6,-3.9,-1.03);g.fill();
 g.shadowColor='transparent';
 const gold=gradient(g,0,-1.4,0,1.4,['#704226','#ffdfa0','#a76c36','#603018','#cc9355']);
 for(const x of [-3.6,-.46]){
  const h=1.44+x*.104;g.fillStyle=gold;g.fillRect(x,-h,.1,h*2);
  g.strokeStyle='#ffcf8899';g.lineWidth=.026;g.setLineDash([.07,.06]);
  g.beginPath();g.moveTo(x+.19,-h+.09);g.lineTo(x+.19,h-.09);g.stroke();
 }
 g.setLineDash([]);g.fillStyle=gold;g.beginPath();
 for(let i=0;i<16;i++){
  const r=i%2?.2:i%4?.44:.68,a=tau*i/16;
  g.lineTo(-1.95+r*Math.cos(a),r*Math.sin(a));
 }
 g.closePath();g.fill();ellipse(g,-1.95,0,.115,.115,'#4e2416');
 ellipse(g,0,0,.65,1.46,gold);ellipse(g,.02,0,.565,1.35,'#542d21');ellipse(g,.06,0,.51,1.29,'#170f10');g.restore();
}
function cube(g,[x,y,z,a,b,c,d],color){
 // Quaternion basis, projected from above. Each face has the same local axes
 // and number as its corresponding outward normal in the physics module.
 const axes=[[1-2*(b*b+c*c),2*(a*b+c*d),2*(a*c-b*d)],
             [2*(a*b-c*d),1-2*(a*a+c*c),2*(b*c+a*d)],
             [2*(a*c+b*d),2*(b*c-a*d),1-2*(a*a+b*b)]];
 const scale=1+(z-.5)*.105;
 g.save();g.translate(x,-y);g.scale(scale,scale);
 const faces=[];
 axes.forEach(([nx,ny,nz],i)=>{
  const sign=nz>0?1:-1;
  if(Math.abs(nz)<.001)return;
  faces.push({i,sign,depth:Math.abs(nz),x:nx*sign,y:ny*sign});
 });
 faces.sort((u,v)=>u.depth-v.depth);
 for(const face of faces){
  const {i,sign,x,y,depth}=face,u=axes[(i+1)%3],v=axes[(i+2)%3];
  const n=sides[i+(sign<0?3:0)];
  g.save();g.transform(u[0],-u[1],v[0],-v[1],x*.5,-y*.5);
  const light=Math.max(0,Math.min(1,.24+.73*depth-.25*x+.23*y));
  g.fillStyle=gradient(g,-.45,-.5,.4,.48,color?[color,'#ffffff',color]:['#fffdf2','#f9eed1','#e2c99e']);
  g.strokeStyle=color||'#b89c75';g.lineWidth=.035;g.lineJoin='round';
  g.beginPath();g.roundRect(-.496,-.496,.992,.992,.088);g.stroke();g.fill();
  if(color){
   g.fillStyle=color;g.globalAlpha=.78;g.fill();g.globalAlpha=1;
   g.strokeStyle='#ffffff99';g.lineWidth=.014;
   g.beginPath();g.roundRect(-.46,-.46,.92,.92,.063);g.stroke();
   g.beginPath();g.roundRect(-.496,-.496,.992,.992,.088);
  }
  g.fillStyle='rgba(59,38,27,'+(.56*(1-light))+')';g.fill();
  for(const [a,b] of pips[n]){
   const X=a*.277,Y=b*.277,r=n===1?.148:.088;
   ellipse(g,X,Y+.012,r+.009,r+.008,'#fff5dc');
   ellipse(g,X,Y,r,r,n===1&&!color?'#ad3022':'#17191e');
   ellipse(g,X+.015,Y+.024,r*.68,r*.55,n===1&&!color?'#da4834':'#313037');
  }
  g.restore();
 }
 g.restore();
}
// Match the audio and visual clocks; the simulation itself always runs at 240 Hz.
const msPerSecond=1780;
function draw(g,shot,t,color){
 const {frames,fps,values}=shot;
 const f=Math.max(0,t*fps/msPerSecond),i=Math.min(Math.floor(f),frames.length-1);
 const poses=frames[i].map((p,j)=>{
  const next=frames[i+1]?.[j];
  if(!next)return p;
  const q=p.map((v,k)=>v+(next[k]-v)*(f-i)),len=Math.hypot(...q.slice(3));
  return q.map((v,k)=>k<3?v:v/len);
 });
 g.clearRect(-7,-4.5,14,9);
 if(!shot.drop&&t<230)cup(g,t,-(frames[0][0][1]+frames[0].at(-1)[1])/2,values.length);
 if(t<0)return;
 for(const [x,y,z] of poses){
  g.save();g.translate(x+z*.13,-y+z*.19);
  g.globalAlpha=.6/(z+.5);
  for(let i=0;i<7;i++)ellipse(g,0,0,.42+i*.067,.34+i*.064,'#020a0b45');
  g.restore();
 }
 poses.sort((p,q)=>p[2]-q[2]).forEach(p=>cube(g,p,color));
}
// Replay only. This never rolls again or changes the host’s result.
export async function showThrow(shot,{mount=document.body,signal,color,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
 if(signal?.aborted||document.hidden)return;
 const impacts=shot.impacts||[];
 if(reduced&&(!soundOn()||!impacts.length))return;
 const layer=document.createElement('div');
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:fixed;inset:0;z-index:20000;display:grid;place-items:center;background:#05080c66;pointer-events:none';
 const panel=document.createElement('div');
 panel.style.cssText='position:relative;width:min(95vw,139dvh,1020px);aspect-ratio:14/9;overflow:hidden;border-radius:4% / 6%;box-shadow:0 0 0 2px #c19a5f,0 0 0 7px #2b1d18,0 18px 60px #000b';
 // Team dice roll directly over the board, without a tray or result banner.
 if(color){
  panel.style.boxShadow='none';panel.style.overflow='visible';
  layer.style.background='#05080c82';
 }
 layer.append(panel);
 function canvas(){
  const el=document.createElement('canvas');
  el.width=1512;el.height=972;
  el.style.cssText='position:absolute;inset:0;width:100%;height:100%';
  panel.append(el);
  const g=el.getContext('2d');g.setTransform(108,0,0,108,756,486);return g;
 }
 if(!reduced&&!color)trayBase(canvas());
 const g=reduced?null:canvas();
 let impact=0;
 // Reduced motion keeps the contact sequence, without a canvas or a visual pause.
 const lead=reduced?-impacts[0].time*msPerSecond:shot.drop?90:430;
 const begin=performance.now()+lead,end=(shot.frames.length-1)*msPerSecond/shot.fps;
 return new Promise((resolve,reject)=>{
  let id;
  function done(){
   cancelAnimationFrame(id);document.removeEventListener('visibilitychange',done);
   signal?.removeEventListener('abort',done);layer.remove();resolve();
  }
  function tick(now){
   const t=now-begin;
   // Use actual contact times and speeds, on the same timeline as the picture.
   let hit;
   while(impact<impacts.length&&impacts[impact].time*msPerSecond<=t){
    const next=impacts[impact++];
    if(!hit||next.speed>hit.speed)hit=next;
   }
   if(hit)effect('die',Math.min(1,Math.sqrt(hit.speed/75)),hit.pan);
   if(reduced){
    if(impact===impacts.length){done();return}
   }else{
    try{draw(g,shot,t,color)}catch(err){reject(err);done();return}
    if(t>=end+490){done();return}
    layer.style.opacity=String(Math.min(1,(t+lead)/lead,(end+490-t)/150));
   }
   id=requestAnimationFrame(tick);
  }
  if(!reduced)mount.append(layer);
  signal?.addEventListener('abort',done,{once:true});
  document.addEventListener('visibilitychange',done);
  tick(performance.now());
 });
}
/** Roll 1–6 dice and return their individual values after playback.
 * Example: const [a,b] = await throwDice(2); use {drop:false} for the cup.
 * For multiplayer, call simulateThrow once and send its result to showThrow
 * on each device. A hidden tab or reduced motion skips presentation only.
 */
export async function throwDice(count=1,options={}){
 unlockSound();
 const shot=simulateThrow(count,options);
 await showThrow(shot,options);
 return shot.values;
}
