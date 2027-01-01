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
export function layout(s){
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
  const {step,stations,total,starts}=trackInfo(s),{unit,loop,arms}=layout(s);
  const at=new Map();
  b.forEach((team,p)=>team.forEach((d,i)=>{if(d>=0){const id=trackCell(s,p,d);at.set(id,[...(at.get(id)||[]),[p,i]])}}));
  const draw=(id,point,pieces,home=-1,base='',cls='')=>{
   const stack=pieces||[],[p,i]=stack.find(x=>x[0]===s.turn)||stack[0]||[];
   const m=legal.find(([idx])=>idx===i&&p===s.turn);
   const dst=legal.find(([,d])=>trackCell(s,s.turn,d)===id);
   const pick=m||dst,content=stack.length>1?'<span class="stack">'+stack.map(([owner,num])=>token(lacquer[owner],num+1)).join('')+'</span>':pieces?token(lacquer[p],String(i+1),'runner'):base;
   const safe=safeCell(s,id),label=stack.map(([a,j])=>'Spieler '+(a+1)+' · Figur '+(j+1)).join(', ');
   const style=pos(...point,unit*.85)+';--goal:'+(lacquer[home]||'#88948e');
   return '<'+tag+' class="spot track '+cls+(home>=0?' tint':'')+(safe?' safe':'')+(m?' pick':dst?' target':'')+'" style="'+style+'" '+(pick?'data-run="'+pick[0]+'"':'')+' aria-label="'+(label||base||'Feld '+(id+1))+(safe?' Schutzfeld':'')+'">'+content+'</'+tag+'>';
  };
  html=svg('<polygon points="'+path(loop)+'" style="stroke-width:'+unit*.37+'"/>'+arms.map(({p,lane,yard,gate})=>{
   const c=lacquer[p]||'#657069';
   return '<g style="stroke:'+c+'"><polyline points="'+path([gate,...lane])+'" stroke-width="'+unit*.24+'"/>'+
    '<polygon points="'+path([yard[0],yard[1],yard[3],yard[2]])+'" style="stroke-width:'+unit*1.12+';fill:'+c+';opacity:.34"/></g>';
  }).join(''));
  html+='<div class="heart" style="width:'+Math.min(16,unit*1.3)+'%">'+(s.rolled?die(s.rolled):'<b>↻</b>')+'</div>';
  html+=loop.map((pt,i)=>{
   const p=starts.indexOf(i);
   return draw(i,pt,at.get(i),p,safeCell(s,i)?'★':p>=0?'A':'',p>=0?'launch':'');
  }).join('');
  html+=arms.map(({lane,yard,p},k)=>{
   const arrow=p<0?'':'<span class="direction" style="'+pos(...loop[k*step],unit*.72)+';color:'+lacquer[p]+';transform:translate(-50%,-50%) rotate('+k*360/stations+'deg) '+(stations===4?'translateX(114%)':'translateY(-'+unit*.91+'cqw)')+'">↓</span>';
   return arrow+series(4,i=>{
    const id=p<0?-1:total+p*4+i;
    return draw(id,lane[i],at.get(id),p,p<0?'':'abcd'[i],'lane')+
     draw(-1,yard[i],b[p]?.[i]===-1?[[p,i]]:null,p,'','yard');
   });
  }).join('');

 }
 return '<div class="board '+s.type+(s.type==='race'&&s.track>0?' large':'')+'">'+html+'</div>';
}
export function ocean(fleet,shots=[],hits=[],sunk=[],action=''){
 return '<div class="ocean">'+series(121,k=>{
  if(k<11||k%11===0)return '<small>'+(k===0?'':k<11?String.fromCharCode(64+k):k/11)+'</small>';
  const i=k-11-Math.floor(k/11),hit=hits.includes(i),shot=shots.includes(i),ship=fleet.some(x=>x.includes(i)),dead=sunk.some(x=>x.includes(i));
  const style=(ship?' hull':'')+(dead?' sunk':hit?' hit':shot?' water':'');
  const tag=action?'button':'span';
  return '<'+tag+' class="sea'+style+'" '+(action?'data-'+action+'="'+i+'"':'')+(shot?' disabled':'')+' aria-label="'+coord(i)+(hit?' Treffer':shot?' Wasser':ship?' Schiff':'')+'">'+(hit?'×':shot?'•':'')+'</'+tag+'>';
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
