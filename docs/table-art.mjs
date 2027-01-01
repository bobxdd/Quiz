import {realms,realmLayout,realmArt,sentinel,emblem} from './table-realms.mjs';
import {Chess,SQUARES} from './chess-engine.mjs';
import {star,goal,millLines,trackInfo,trackCell,safeCell,coord,create} from './table-rules.mjs';
export const colors=['#eee3c7','#e48172','#82cbb5','#efbd56','#bd99eb','#80bfdb','#ff98be','#a6da64'];
const lacquer=['#ff7063','#ffd156','#5cd6a0','#72b2ff','#ba94ff','#f78eb8','#ff9d42','#77e6ef'];
export const paint=(s,p)=>s.type==='race'?lacquer[p]:s.type==='chess'&&p===1?'#abb5ba':colors[p];
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export const mascot=p=>'<img alt="" class="mascot" src="./characters/'+['rogue','blades','mage','druid'][p%4]+'.webp">';
const names={k:'König',q:'Dame',r:'Turm',b:'Läufer',n:'Springer',p:'Bauer'};
const shapes={
 k:'M32 5v15M24 11h16M21 45C18 36 7 28 16 22Q22 18 32 25Q42 18 48 22C57 28 46 36 43 45Z M32 26v14',
 q:'M18 45L9 18L23 31L32 10L41 31L55 18L46 45Z M19 38H45',
 r:'M19 45L21 25L14 21V10H22V16H28V10H36V16H42V10H50V21L43 25L45 45Z M22 26H42',
 b:'M20 45L25 36C12 28 26 15 32 9C38 15 52 28 39 36L44 45Z M23 36H41M39 17L29 27',
 n:'M16 45Q17 36 31 29L30 24L16 32L9 26L21 11L17 5L31 10Q51 11 49 45Z M25 17h1',
 p:'M20 45Q27 38 27 30C14 22 22 12 32 12C42 12 50 22 37 30Q37 38 44 45Z M23 31H41'
};
export function chessman(type,black){
 return '<svg class="man" viewBox="0 0 64 64" aria-hidden="true" fill="'+(black?'#293031':'#fff1cf')+'" stroke="'+(black?'#ebe4d1':'#37312a')+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6"><path d="'+shapes[type]+'"/>'+
 (type==='q'?'<circle cx="9" cy="17" r="3"/><circle cx="55" cy="17" r="3"/><circle cx="32" cy="9" r="3"/>':'')+
 '<path d="M17 44H47L52 55H12Z M16 50H48"/></svg>';
}
export function token(c,label='',extra=''){
 return '<i class="stone '+extra+'" style="--stone:'+c+'">'+label+'</i>';
}
const pos=(x,y,w)=>'left:'+x+'%;top:'+y+'%;width:'+w+'%';
const svg=inside=>'<svg aria-hidden="true" class="under" viewBox="0 0 100 100">'+inside+'</svg>';
export function die(n){
 const dots=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1]||[];
 return '<i class="die" aria-label="Würfel '+n+'">'+series(9,i=>'<i class="'+(dots.includes(i)?'dot':'')+'"></i>')+'</i>';
}
const ring=Array.from({length:24},(_,i)=>{
 const d=45-15*Math.floor(i/8),[x,y]=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]][i%8];
 return [50+x*d,50+y*d];
});
const millSvg=svg(millLines.map(l=>'<polyline points="'+l.map(i=>ring[i].join(',')).join(' ')+'"/>').join(''));
// Each arm ends at the gate before its own start. Running distances and
// rendering share the same clockwise indices, including unused seats.
function themedLayout({stations:n,step,starts,theme}){
 const bay=theme==='bay',idx=n/2-2,angle=2*Math.PI/n;
 const point=(k,r,x=0)=>[50+r*Math.sin(k*angle)+x*Math.cos(k*angle),50-r*Math.cos(k*angle)+x*Math.sin(k*angle)];
 const unit=(bay?[7,5.4,5.4]:[7,5.65,5])[idx];
 const half=[
  [[0,44],[7.5,44],[8,36],[16,36],[23,36],[30,40],[38,38]],
  [[0,44],[6,44],[7,38],[7,32],[13,32],[18.5,32]],
  [[0,44],[5.3,44],[6,39],[6,34],[6,29],[11.5,27.8]]
 ][idx];
 const loop=[],arms=[];
 const gate=bay?[35,34,35][idx]:44;
 for(let k=0;k<n;k++){
  const lane=[],yard=[];
  for(let j=0;j<4;j++){
   const shift=[0,-.05,-.16,-.46][j];
   lane.push(bay?point(k+shift,gate-unit*[1,2,2.92,3.57][j]):point(k,gate-unit*[1,2,3,[3,3.2,4][idx]][j],[0,0,0,n===8?-.4:-1.03][j]*unit));
   const base=bay?[22,23,24][idx]:[15.5,15,14][idx];
   yard.push(point(k+.5,base+(j>>1)*unit*1.1,(j%2-.5)*unit*1.1));
  }
  arms.push({lane,yard,p:starts.indexOf(k*step)});
  for(let i=1;i<=step;i++){
   if(bay){
    const t=i/step+[.027,.016,-.001][idx]*Math.sin(i*2*Math.PI/step);
    const r=gate+[16,10,9][idx]*Math.sin(t*Math.PI)**2;
    loop.push(point(k+t,r));
   }else{
    const [x,y]=half[Math.min(i,step-i)];
    loop.push(i<=step/2?point(k,y,x):point(k+1,y,-x));
   }
  }
 }
 arms.forEach((arm,k)=>arm.gate=loop.at(k*step-1));
 return {unit,loop,arms};
}
export function layout(s){
 if(realms.includes(trackInfo(s).theme))return realmLayout(trackInfo(s));
 if(trackInfo(s).theme!=='classic')return themedLayout(trackInfo(s));
 const {step,stations,starts}=trackInfo(s);
 const angle=2*Math.PI/stations,depth=step/2-1;
 const inner=stations===8?2.82:5-depth,outer=inner+depth;
 const park=stations===8?Math.max(outer,6.65):outer;
 const unit=44/Math.max(outer,stations===6?park+1.1:(park+1.1)*Math.cos(angle/2)+.55*Math.sin(angle/2));
 const point=(k,r,t)=>[50+unit*(r*Math.sin(k*angle)+t*Math.cos(k*angle)),50+unit*(-r*Math.cos(k*angle)+t*Math.sin(k*angle))];
 const loop=[],arms=[];
 for(let k=0;k<stations;k++){
  for(let i=0;i<depth;i++)loop.push(point(k,outer-i,1));
  loop.push(point(k+.5,inner/Math.cos(angle/2),0));
  for(let i=1;i<=depth;i++)loop.push(point(k+1,inner+i,-1));
  loop.push(point(k+1,outer,0));
  const lane=[],yard=[];
  for(let j=0;j<4;j++){
   lane.push(point(k,outer-1-j,0));
   yard.push(stations===4?point(k,4.27-(j>>1)*1.25,3+(j%2)*1.25):point(k+.5,park+(j>>1)*1.1,(j%2-.5)*1.06));
  }
  arms.push({lane,yard,p:starts.indexOf(k*step)});
 }
 arms.forEach((arm,k)=>arm.gate=loop.at(k*step-1));
 return {unit,loop,arms};
}
const path=points=>points.map(pair=>pair.map(v=>+v.toFixed(3)).join(',')).join(' ');
// Decorative layers are kept behind the real clickable cells.
function scenery(theme,loop,arms,unit){
 const bay=theme==='bay',n=arms.length;
 const land=bay?'<path fill="#927245" d="M-1.6-.4Q-1.65-1.65-.25-1.5Q1.5-1.8 1.65-.1Q1.6 1.55 .35 1.47Q-1.8 1.55-1.6-.4"/><ellipse rx="1.55" ry="1.36" fill="#e1c287"/>':
  '<path fill="#393139" stroke="#ad8054" stroke-width=".08" d="M-1.38-1.2L-1-1.5H1L1.38-1.2V1.2L1 1.5H-1L-1.38 1.2Z"/>';
 const yards=arms.map(({yard,p},k)=>{
  const x=(yard[0][0]+yard[3][0])/2,y=(yard[0][1]+yard[3][1])/2;
  return '<g transform="translate('+x+' '+y+') rotate('+(k+.5)*360/n+') scale('+unit+')" stroke="none">'+land+
   '<rect x="-1.14" y="-1.14" width="2.28" height="2.28" rx=".45" fill="#272526" stroke="'+(lacquer[p]||'#888')+'" stroke-width=".09"/></g>';
 }).join('');
 const palms='<ellipse fill="#78c7ae" opacity=".5" rx="8.2" ry="4.3"/><ellipse fill="#dbac62" rx="7" ry="3.3"/><ellipse fill="#f2d394" cy="-.6" rx="6.8" ry="2.9"/><path stroke="#784733" stroke-width="1.1" d="M1 0Q-1-2 0-6"/><path fill="#49ae76" d="M0-6Q-3-10-6-5L-2-6L-4-3L0-5L3-2L2-5L6-4Q5-7 1-7Q4-8 3-10Q0-10 0-6"/><path fill="#67844a" d="M-6 0L-4-2L-4-.7L-2-2L-3 .5Z"/><circle fill="#a16b41" cx="3" cy="0" r=".7"/>';
 const keep='<path fill="#321e29" stroke="#bf8153" stroke-width=".42" d="M-6 3V-4H-4V-2H-2V-4H0V-2H2V-4H4V-2H6V3H1V1A1 1 0 0 0-1 1V3Z"/><path stroke="#d09c64" stroke-width=".38" d="M-2-4V-9"/><path fill="#eb7055" d="M-2-9L3-8L-2-6Z"/><path fill="#ffb05b" d="M-4-1h1v2h-1zm7 0h1v2H3z"/>';
 const corners=n===4?[[4.8,6],[95.2,6],[4.8,96],[95.2,96]]:[[9,12],[91,12],[9,92],[91,92]];
 const art=corners.map(([x,y])=>'<g transform="translate('+x+' '+y+') scale('+(n===4?.46:.84)+')" stroke="none">'+(bay?palms:keep)+'</g>').join('');
 const decor=series(62,i=>{
  const x=(i*37+7)%98,y=(i*i*11+i*17+2)%99;
  return bay?'<path d="M'+x+' '+y+'q1 1 2 0q1 1 2 0"/>':'<circle cx="'+x+'" cy="'+y+'" r="'+(.08+i%4*.06)+'"/>';
 });
 const road='<polygon points="'+path(loop)+'" stroke="'+(bay?'#183d42':'#231923')+'" stroke-width="'+unit*.86+'"/><polygon points="'+path(loop)+'" stroke="'+(bay?'#dca95e':'#d28449')+'" stroke-width="'+unit*.53+'"/><polygon points="'+path(loop)+'" stroke="'+(bay?'#624631':'#5f3832')+'" stroke-width="'+unit*.4+'" stroke-dasharray=".29 .65"/>';
 const radius=bay&&n===4?6.2:9.5;
 const compass='<g transform="translate(50 50) scale('+radius/10+')" stroke-width=".28" stroke="#ffe0a2" opacity=".62"><circle r="8" fill="#14171b"/><circle r="7" stroke-dasharray=".32 .62"/>'+series(8,i=>'<path transform="rotate('+45*i+')" d="M-1 7.9L0 10.1L1 7.9" fill="#f3d9a1"/>')+'</g>';
 return '<g opacity=".43" stroke="'+(bay?'#9ae7d7':'#ffc77a')+'" stroke-width=".32">'+decor+'</g>'+art+road+yards+compass;
}
const starXY=star.map(([q,r])=>[50+(q+r/2)*6.66,50+r*6.66*Math.sqrt(3)/2]);
const starLinks=svg(starXY.map((a,i)=>starXY.slice(i+1).map(b=>
 Math.hypot(a[0]-b[0],a[1]-b[1])<6.7?'<polyline points="'+path([a,b])+'"/>':'').join('')).join(''));
export function board(s,{legal=[],source=null,flip=false,preview=false}={}){
 const b=s.board,tag=preview?'span':'button',targets=legal.filter(m=>m[0]===source).map(m=>m[1]);
 function spot(i,content,style,label,cls='',active=false){
  const flags=[cls,source===i?'sel':'',targets.includes(i)?'target':'',s.last.includes(i)&&s.type!=='race'?'last':'',legal.some(m=>m[0]===i)||active?'pick':''].join(' ');
  return '<'+tag+' class="spot '+flags+'" data-cell="'+i+'" style="'+style+'" aria-label="'+label+'">'+content+'</'+tag+'>';
 }
 let html='';
 if(s.type==='chess'||s.type==='draughts'){
  const chess=s.type==='chess',pieces=chess?new Chess(s.fen).board().flat():b;
  html=series(64,k=>{
   const i=flip?63-k:k,p=pieces[i],black=chess&&p?.color==='b',name=chess?(p?(black?'Schwarz ':'Weiß ')+names[p.type]:''):(p>=0?(p%2?'Rot ':'Hell ')+(p>1?'Dame':'Stein'):'');
   const piece=chess?(p?chessman(p.type,black):''):(p>=0?token(paint(s,p%2),p>1?'♛':''):'');
   const marks=(k%8===0?'<em>'+SQUARES[i][1]+'</em>':'')+(k>=56?'<em class="file">'+SQUARES[i][0]+'</em>':'');
   return spot(i,piece+marks,'',SQUARES[i]+' '+name,((k%8+(k>>3))%2?'dark':'light')+(s.check&&p?.type==='k'&&Number(black)===s.turn?' danger':''));
  });
 }else if(s.type==='mill'){
  html=millSvg+ring.map(([x,y],i)=>spot(i,b[i]>=0?token(colors[b[i]]):'',pos(x,y,9),'Punkt '+(i+1)+(b[i]>=0?' · Seite '+(b[i]+1):''),'hole')).join('');
 }else if(s.type==='halma'){
  const end=goal(s,s.turn);
  html=starLinks+starXY.map(([x,y],i)=>spot(i,b[i]>=0?token(colors[b[i]]):'',pos(x,y,5.35)+(end.includes(i)?';--goal:'+colors[s.turn]:''),'Feld '+(i+1)+(b[i]>=0?' · Farbe '+(b[i]+1):''),'hole'+(end.includes(i)?' goal':''))).join('');
 }else if(s.type==='race'){
  const {step,stations,total,starts,theme}=trackInfo(s),{unit,loop,arms}=layout(s);
  const realm=realms.includes(theme),at=new Map();
  b.forEach((team,p)=>team.forEach((d,i)=>{if(d>=0){const id=trackCell(s,p,d);at.set(id,[...(at.get(id)||[]),[p,i]])}}));
  const draw=(id,point,pieces,home=-1,base='',cls='')=>{
   const stack=pieces||[],[p,i]=stack.find(x=>x[0]===s.turn)||stack[0]||[];
   const m=legal.find(([idx])=>idx===i&&p===s.turn);
   const dst=legal.find(([,d])=>trackCell(s,s.turn,d)===id);
   const pick=m||dst,content=stack.length>1?'<span class="stack">'+stack.map(([owner,num])=>token(lacquer[owner],num+1)).join('')+'</span>':pieces?(realm?sentinel(theme,lacquer[p],i+1):token(lacquer[p],String(i+1),'runner')):base;
   const safe=safeCell(s,id),label=stack.map(([a,j])=>'Spieler '+(a+1)+' · Figur '+(j+1)).join(', ');
   const style=pos(...point,unit*(realm?.79:.85))+';--size:'+unit+'cqw;--goal:'+(lacquer[home]||'#88948e');
   return '<'+tag+' class="spot track '+cls+(home>=0?' tint':'')+(safe?' safe':'')+(m?' pick':dst?' target':'')+'" style="'+style+'" '+(pick?'data-run="'+pick[0]+'"':'')+' aria-label="'+(label||base||'Feld '+(id+1))+(safe?' Schutzfeld':'')+'">'+(realm&&!content&&!cls&&id%step===(s.safe?2:step/2)?emblem(theme):content)+'</'+tag+'>';
  };
  html=svg((realm?realmArt(theme,loop,arms,unit,lacquer):theme==='classic'?'<polygon points="'+path(loop)+'" style="stroke-width:'+unit*.37+'"/>':scenery(theme,loop,arms,unit))+arms.map(({p,lane,yard,gate})=>{
   const c=lacquer[p]||'#657069';
   return '<g style="stroke:'+c+'"><polyline points="'+path([gate,...lane])+'" stroke-width="'+unit*.24+'"/>'+
    (theme==='classic'?'<polygon points="'+path([yard[0],yard[1],yard[3],yard[2]])+'" style="stroke-width:'+unit*1.12+';fill:'+c+';opacity:.34"/>':'')+'</g>';
  }).join(''));
  html+='<div class="heart" style="width:'+(realm?11:theme==='classic'?Math.min(16,unit*1.3):stations===4&&theme==='bay'?9:13)+'%">'+(s.rolled?die(s.rolled):'<b>↻</b>')+'</div>';
  html+=loop.map((pt,i)=>{
   const p=starts.indexOf(i);
   return draw(i,pt,at.get(i),p,safeCell(s,i)?'★':p>=0?'A':'',p>=0?'launch':'');
  }).join('');
  html+=arms.map(({lane,yard,p},k)=>{
   const [x,y]=loop[k*step],next=loop[k*step+1];
   const rotation=Math.atan2(next[1]-y,next[0]-x)*180/Math.PI;
   const arrow=p<0?'':theme!=='classic'?'<span class="direction" style="'+pos(x,y,unit*.85)+';font-size:'+unit*.55+'cqw;color:'+lacquer[p]+';transform:translate(-50%,-50%) rotate('+rotation+'deg) translateY(-'+unit*.84+'cqw)">➜</span>':'<span class="direction" style="'+pos(...loop[k*step],unit*.72)+';color:'+lacquer[p]+';transform:translate(-50%,-50%) rotate('+k*360/stations+'deg) '+(stations===4?'translateX(114%)':'translateY(-'+unit*.91+'cqw)')+'">↓</span>';
   return arrow+series(4,i=>{
    const id=p<0?-1:total+p*4+i;
    return draw(id,lane[i],at.get(id),p,p<0?'':'abcd'[i],'lane')+
     draw(-1,yard[i],b[p]?.[i]===-1?[[p,i]]:null,p,'','yard');
   });
  }).join('');

 }
 return '<div class="board '+s.type+(s.type==='race'?(realms.includes(trackInfo(s).theme)?' realm ':' ')+trackInfo(s).theme+(trackInfo(s).stations>4?' large':''):'')+'">'+html+'</div>';
}
export function ocean(fleet,shots=[],hits=[],sunk=[],action='',marked=[]){
 return '<div class="ocean">'+series(121,k=>{
  if(k<11||k%11===0)return '<small>'+(k===0?'':k<11?k:String.fromCharCode(64+k/11))+'</small>';
  const i=k-11-Math.floor(k/11),hit=hits.includes(i),shot=shots.includes(i),ship=fleet.find(x=>x.includes(i)),dead=sunk.find(x=>x.includes(i)),body=ship||dead;
  const edge=body?(body.at(-1)-body[0]===body.length-1?' across':' down')+(i===body[0]?' bow':i===body.at(-1)?' stern':''):'';
  const style=edge+(marked.includes(i)?' marked':'')+(ship?' hull':'')+(dead?' sunk':hit?' hit':shot?' water':'');
  const tag=action?'button':'span';
  return '<'+tag+' class="sea'+style+'" '+(action?'data-'+action+'="'+i+'"':'')+(shot?' disabled':'')+' aria-label="'+coord(i)+(marked.includes(i)?' ausgewählt':dead?' versenkt':hit?' Treffer':shot?' Wasser':ship?' Schiff':'')+'">'+(marked.includes(i)?'◎':hit?'×':shot?'•':'')+'</'+tag+'>';
 })+'</div>';
}
export function preview(type,track=0,n=2,safe=false){
 if(type==='who')return '<span class="who-art">'+['?','Pirat','Eule'].map((word,i)=>'<span><b>'+word+'</b>'+mascot(i+1)+'</span>').join('')+'</span>';
 if(type==='ships')return ocean([[20,21,22,23],[6,16,26],[63,64,65,66,67],[80,81]],[9,16,41,64,65],[16,64,65]);
 const s=create(type,type==='halma'?6:type==='race'?n:2,track,safe);
 if(type==='mill'){[0,2,9,13,16,22].forEach(i=>s.board[i]=0);[1,3,7,10,14,18,21].forEach(i=>s.board[i]=1)}
 if(type==='race'){s.rolled=5}
 return board(s,{preview:true});
}
