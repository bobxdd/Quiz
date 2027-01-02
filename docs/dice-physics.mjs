import C from './cannon-0.6.2.mjs';

// Simulation units: one edge = 25 mm. +Z points away from the table.
export const tray={width:14,height:9};
const hz=240, stride=4;
export const sides=[2,3,1,5,4,6];
export function topFace([x,y,z,w]){
 const up=[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)];
 const i=up.map(Math.abs).indexOf(Math.max(...up.map(Math.abs)));
 return Math.abs(up[i])>.995?sides[i+(up[i]<0?3:0)]:null;
}
function orientation(q,rand){
 // Uniform rotations on SO(3), with no preferred initial face.
 const u=rand(),a=rand()*2*Math.PI,b=rand()*2*Math.PI;
 q.set(Math.sqrt(1-u)*Math.sin(a),Math.sqrt(1-u)*Math.cos(a),
       Math.sqrt(u)*Math.sin(b),Math.sqrt(u)*Math.cos(b));
}
function launch(count,rand,drop){
 const world=new C.World();
 world.gravity.set(0,0,-9.81/.025);
 world.solver.iterations=18;
 const sideThrow=drop&&count<=2;
 world.defaultContactMaterial.friction=sideThrow?.245:.31;
 world.defaultContactMaterial.restitution=sideThrow?.57:.38;
 const {width:w,height:h}=tray;
 function wall(x,y,dx,dy,dz,z=0){
  const body=new C.Body({mass:0,shape:new C.Box(new C.Vec3(dx,dy,dz))});
  body.position.set(x,y,z);
  world.addBody(body);
 }
 wall(0,0,w,h,1,-1);
 for(const sign of [-1,1]){
  wall(sign*(w/2+1),0,1,h,16);
  wall(0,sign*(h/2+1),w,1,16);
 }
 const offset=(rand()-.5)*1.25,angle=rand()*2*Math.PI;
 // One or two dice leave the hand near a short edge, travelling across
 // the table. The other release modes retain their larger starting grid.
 const direction=Math.cos(angle)<0?-1:1;
 const slope=Math.sin(angle)*.35-offset*.16;
 const impacts=[];
 let tick=0;
 function contact({contact}){
  const speed=Math.abs(contact.getImpactVelocityAlongNormal());
  if(speed<2.8)return;
  // Merge near-simultaneous corner and die contacts into one audible knock.
  const prior=impacts.at(-1),time=tick/hz;
  const pan=this.position.x/(w/2);
  if(prior&&time-prior.time<.024){
   if(speed>prior.speed)Object.assign(prior,{speed,pan});
  }else impacts.push({time,speed,pan});
 }
 const bodies=Array.from({length:count},(_,i)=>{
  const body=new C.Body({mass:1,shape:new C.Box(new C.Vec3(.5,.5,.5))});
  const row=Math.floor(i/3),cols=Math.min(3,count-row*3);
  const lateral=(i%3-(cols-1)/2)*1.78;
  if(sideThrow){
   const speed=24+rand()*11;
   body.position.set(-direction*(4.75+rand()*.65),offset+lateral,5.1+rand()*1.45);
   body.velocity.set(direction*speed,speed*slope+(rand()-.5)*6,rand()*8-3);
  }else if(drop){
   const dx=count<=3?0:(row-.5)*1.78;
   body.position.set(dx*Math.cos(angle)-lateral*Math.sin(angle)+offset,
    dx*Math.sin(angle)+lateral*Math.cos(angle),5.5+rand()*3.5);
   body.velocity.set((rand()-.5)*21,(rand()-.5)*16,-rand()*5);
  }else{
   body.position.set(-4.3-row*1.78,offset+lateral,2.4+rand()*1.25);
   body.velocity.set(17+rand()*14,(rand()-.5)*16,rand()*13-1);
  }
  body.addEventListener('collide',contact);
  orientation(body.quaternion,rand);
  for(const k of ['x','y','z'])body.angularVelocity[k]=(rand()-.5)*75;
  if(sideThrow){
   // Bias the spin toward forward tumbling while preserving random orientation.
   body.angularVelocity.y=direction*(29+rand()*26);
   body.angularVelocity.x-=slope*26;
  }
  body.angularDamping=.25;body.linearDamping=.12;
  world.addBody(body);
  return body;
 });
 const frames=[];
 let quiet=0;
 for(;tick<=hz*3;tick++){
  if(tick%stride===0){
   const frame=bodies.map(({position:p,quaternion:q})=>[p.x,p.y,p.z,q.x,q.y,q.z,q.w].map(x=>+x.toFixed(5)));
   frames.push(frame);
   if(quiet>=hz*.1){
    const values=frame.map(p=>topFace(p.slice(3)));
    // A cocked or stacked die is not a result. Repeat the throw from scratch.
    if(values.includes(null)||frame.some(([x,y,z])=>Math.abs(z-.5)>.03||Math.abs(x)>w/2-.45||Math.abs(y)>h/2-.45))return null;
    return {frames,values,fps:hz/stride,impacts,drop};
   }
  }
  world.step(1/hz);
  quiet=bodies.every(b=>b.velocity.lengthSquared()<.04&&b.angularVelocity.lengthSquared()<.09)?quiet+1:0;
 }
 return null;
}
export function simulateThrow(count=1,{drop=true}={}){
 if(!Number.isInteger(count)||count<1||count>6)throw RangeError('Bitte 1 bis 6 Würfel auswählen.');
 for(let attempt=0;attempt<6;attempt++){
  const bytes=crypto.getRandomValues(new Uint32Array(2+count*12));
  let i=0;
  const shot=launch(count,()=>bytes[i++]/4294967296,drop);
  if(shot)return shot;
 }
 throw Error('Würfel liegen schräg. Bitte noch einmal würfeln.');
}
