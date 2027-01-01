import {layout} from './table-art.mjs';
import {trackInfo,trackCell} from './table-rules.mjs';
import {effect} from './table-sounds.mjs';

// Animation is a view of one accepted move. It never advances game state.
export function racePath(before,after){
 if(before?.type!=='race'||after?.type!=='race'||before.track!==after.track||!before.die)return;
 const p=before.turn,team=before.board[p],i=team.findIndex((d,k)=>after.board[p][k]>d);
 if(i<0)return;
 const from=team[i],to=after.board[p][i];
 if(from<0?to!==0:to-from!==before.die)return;
 const {unit,loop,arms}=layout(before),{total}=trackInfo(before);
 const arm=owner=>arms.find(a=>a.p===owner);
 const path=[];
 if(from<0)path.push(arm(p).yard[i]);
 for(let d=Math.max(0,from);d<=to;d++)path.push(d<total?loop[trackCell(before,p,d)]:arm(p).lane[d-total]);
 let victim;
 before.board.forEach((figures,owner)=>figures.forEach((d,k)=>{
  if(owner!==p&&d>=0&&after.board[owner][k]===-1)victim={key:owner+'-'+k,home:arm(owner).yard[k]};
 }));
 return {unit,key:p+'-'+i,path,victim,enter:from<0,goal:to>=total};
}

const transform=(x,y,lift,angle,zoom,squash=1)=>
 'translate3d('+x+'cqw,'+(y-lift)+'cqw,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+zoom/squash+','+zoom*squash+')';
function flyer(board,key,unit){
 const pawn=board.querySelector('[data-pawn="'+key+'"]');
 const actor=document.createElement('span');
 actor.className='flight';
 actor.style.width=unit*.91+'%';actor.style.setProperty('--hop-unit',unit+'cqw');
 actor.setAttribute('aria-hidden','true');
 actor.append(pawn.cloneNode(true));
 pawn.style.visibility='hidden';
 const shade=document.createElement('span');
 shade.className='flight-shadow';shade.style.width=unit*.74+'%';
 board.append(shade,actor);
 return {actor,shade};
}
function jump({actor,shade},a,b,unit,kind,animate){
 const out=kind==='out',high=out||kind==='enter';
 const duration=out?465:high?300:kind==='goal'?226:157;
 const height=unit*(out?1.62:high?.92:kind==='goal'?.68:.49);
 const frames=[],shadows=[];
 for(const t of [0,.09,.19,.3,.4,.5,.6,.7,.81,.91,1]){
  const u=Math.max(0,Math.min(1,(t-.09)/.82)),arc=4*u*(1-u);
  const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;
  const tilt=out?(b[0]<a[0]?-360:360)*u:Math.sign(b[0]-a[0])*8*arc;
  const squash=t===.09||t===.91?.89:1+.055*arc;
  const zoom=1+arc*(out?.27:.115);
  frames.push({offset:t,transform:transform(x,y,Math.min(height,y*.66)*arc,tilt,zoom,squash)});
  shadows.push({offset:t,transform:transform(x,y+unit*.25,0,0,1-.42*arc),opacity:.65-.44*arc});
 }
 animate(shade,shadows,duration);
 return animate(actor,frames,duration);
}
function sparkle(board,[x,y],unit,animate){
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,mark=document.createElement('i');
  mark.className='landing-spark';mark.style.left=x+'%';mark.style.top=y+'%';
  board.append(mark);
  const d=unit*(i%2?.74:1.04);
  animate(mark,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translate('+Math.sin(a)*d+'cqw,'+Math.cos(a)*d+'cqw) scale(.25)'}],240);
 }
}
async function run(board,move,sound,animate,signal){
 const {path,unit,enter,goal,victim}=move;
 const hero=flyer(board,move.key,unit);
 board.classList.add('moving');
 for(let i=1;i<path.length;i++){
  if(signal.aborted)return;
  const last=i===path.length-1;
  await jump(hero,path[i-1],path[i],unit,enter?'enter':last&&goal?'goal':'hop',animate);
  if(signal.aborted)return;
  effect(last?sound:'step');
 }
 const end=path.at(-1);
 if(victim){
  sparkle(board,end,unit,animate);
  await jump(flyer(board,victim.key,unit),end,victim.home,unit,'out',animate);
  if(!signal.aborted)effect('step');
 }else if(goal){
  sparkle(board,end,unit,animate);
  await animate(hero.actor.firstChild,[{scale:1},{scale:1.22},{scale:1}],250);
 }
}
async function react(seat,reply,animate){
 const yes=reply!=='no',solved=reply==='solved';
 seat.style.zIndex='100';
 seat.classList.add('reacting');
 const bubble=document.createElement('span');
 bubble.className='reply-pop '+(yes?'cheer':'sigh');bubble.textContent=reply==='solved'?'Erraten!':yes?'Ja!':'Nein!';
 seat.append(bubble);
 const duration=solved?940:560;
 if(solved){
  for(let i=0;i<8;i++){
   const star=document.createElement('i'),a=i*Math.PI/4;
   star.className='cheer-star';seat.append(star);
   const end='translate('+Math.sin(a)*8+'cqw,'+(Math.cos(a)*6-3)+'cqw) rotate(90deg)';
   animate(star,[{opacity:0,transform:'scale(0)',offset:.13},
    {opacity:1,transform:'scale(1.25)',offset:.26},
    {opacity:1,transform:end,offset:.71},{opacity:0,transform:end+' scale(.2)'}],duration);
  }
 }
 animate(bubble,[{opacity:0,transform:'translate(-50%,25%) scale(.65)'},{opacity:1,offset:.21,transform:'translate(-50%,-15%) scale(1.09)'},{offset:.78,opacity:1,transform:'translate(-50%,-26%)'},{opacity:0,transform:'translate(-50%,-45%)'}],duration);
 const poses=solved?['none','scale(1.13,.8)','translateY(-36%) rotate(-12deg)',
  'translateY(-44%) rotate(5deg) scale(1.1)','translateY(-28%) rotate(12deg)',
  'scale(1.14,.81)','translateY(-22%) rotate(7deg)','translateY(-26%) rotate(-9deg)',
  'translateY(-16%) rotate(-6deg)','scale(1.09,.9)','none']:yes?['none','scale(1.12,.84)','translateY(-28%) rotate(-9deg) scale(1.08)','translateY(-18%) rotate(9deg)','scale(1.1,.9)','translateY(-8%)','none']:
 ['none','translateX(-11%) rotate(-12deg)','translateX(10%) rotate(10deg)','translateX(-7%) rotate(-8deg)','translateX(4%) rotate(5deg)','translateY(6%) scale(1.04,.92)','none'];
 await animate(seat.querySelector('.mascot'),poses.map(transform=>({transform})),duration);
}

// Cancel everything together if a newer snapshot arrives or the tab is hidden.
export async function playMotion(root,prior,current,sound,signal){
 const board=root.querySelector('.play .race');
 const move=board&&racePath(prior,current);
 const seat=prior?.type==='who'&&prior.ready.every(Boolean)&&root.querySelector('[data-seat="'+prior.turn+'"]');
 const reply=seat&&current.lastReply;
 if(!move)effect(sound);
 if(!move&&!['yes','no','solved'].includes(reply))return;
 if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate){
  if(move)effect(sound);
  return;
 }
 const animations=new Set();
 const cancel=()=>animations.forEach(a=>a.cancel());
 function animate(el,frames,duration){
  const a=el.animate(frames,{duration,fill:'forwards'});
  animations.add(a);
  const finished=a.finished;
  finished.catch(()=>{}); // Parallel shadows and sparks also reject on cancellation.
  return finished;
 }
 signal.addEventListener('abort',cancel,{once:true});
 document.addEventListener('visibilitychange',cancel,{once:true});
 try{
  if(move)await run(board,move,sound,animate,signal);
  else await react(seat,reply,animate);
 }catch(e){if(e.name!=='AbortError')throw e}
 finally{
  signal.removeEventListener('abort',cancel);
  document.removeEventListener('visibilitychange',cancel);cancel();
 }
}
