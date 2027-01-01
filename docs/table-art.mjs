import {Chess,SQUARES} from './chess-engine.mjs';
import {star,goal,millLines,trackInfo,trackCell,safeCell,coord,create} from './table-rules.mjs';
export const colors=['#eee3c7','#e48172','#82cbb5','#efbd56','#bd99eb','#80bfdb','#ff98be','#a6da64'];
export const paint=(s,p)=>s.type==='chess'&&p===1?'#abb5ba':colors[p];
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
  html=star.map(([q,r],i)=>spot(i,b[i]>=0?token(colors[b[i]]):'',pos(50+(q+r/2)*7.65,50+r*5.77,5.75)+(end.includes(i)?';--goal:'+colors[s.turn]:''),'Feld '+(i+1)+(b[i]>=0?' · Farbe '+(b[i]+1):''),'hole'+(end.includes(i)?' goal':''))).join('');
 }else if(s.type==='race'){
  const {step,stations,total,starts}=trackInfo(s),rad=a=>2*Math.PI*a/total-Math.PI/2;
  const xy=(a,r)=>[50+r*Math.cos(rad(a)),50+r*Math.sin(rad(a))];
  const w=Math.min(8,(s.track===2?242:260)/total);
  const position=a=>{
   const theta=rad(a),c=Math.cos(theta),d=Math.sin(theta);
   const edge=Math.PI/4;
   if(s.track===3)return xy(a,43/Math.cos(((theta+Math.PI*2)%edge)-edge/2));
   const r=s.track===1?44/Math.pow(Math.pow(c,6)+Math.pow(d,6),1/6):s.track===2?43-3*Math.cos(stations*(theta+Math.PI/2)):45;
   return xy(a,r);
  };
  const at=new Map();
  b.forEach((team,p)=>team.forEach((d,i)=>{if(d>=0){const id=trackCell(s,p,d);at.set(id,[...(at.get(id)||[]),[p,i]])}}));
  const draw=(id,point,width,piece,home=-1,base='')=>{
   const stack=piece||[],[p,i]=stack.find(x=>x[0]===s.turn)||stack[0]||[],m=legal.find(([idx])=>idx===i&&p===s.turn);
   const dst=legal.find(([,d])=>trackCell(s,s.turn,d)===id);
   const pick=m||dst,content=stack.length>1?'<span class="stack">'+stack.map(([owner,num])=>token(colors[owner],num+1)).join('')+'</span>':piece?token(colors[p],String(i+1),'runner'):base;
   return '<'+tag+' class="spot track '+(home>=0?'tint ':'')+(safeCell(s,id)?'safe ':'')+(m?'pick ':dst?'target ':'')+'" style="'+pos(...point,width)+';--goal:'+colors[home]+'" '+(pick?'data-run="'+pick[0]+'"':'')+' aria-label="'+(piece?'Spieler '+(p+1)+' · Figur '+(i+1):'Feld '+(id+1))+'">'+content+'</'+tag+'>';
  };
  html='<div class="heart">'+(s.rolled?die(s.rolled):'<b>↻</b>')+'</div>';
  html+=series(total,i=>draw(i,position(i),w,at.get(i),starts.indexOf(i),safeCell(s,i)?'★':starts.includes(i)?'▲':''));
  html+=series(s.n,p=>series(4,i=>{
   const k=total+p*4+i,[x,y]=xy(starts[p]+step/2,stations>=7?29:27),size=stations>=7?5.55:stations===4?7.6:6.4;
   return draw(k,xy(starts[p],(s.track===2?33:34.5)-i*6.95),6.5,at.get(k),p,'·')+
    draw(-100-p*4-i,[x+(i%2-.5)*size,y+((i>>1)-.5)*size],size-.45,b[p][i]===-1?[[p,i]]:null,p);
  }));
 }
 return '<div class="board '+s.type+(s.type==='race'&&s.n>=7?' large':'')+'">'+html+'</div>';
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
export function preview(type,track=1,n=2,safe=false){
 if(type==='who')return '<span class="who-art">'+['?','Pirat','Eule'].map((word,i)=>'<span><b>'+word+'</b>'+mascot(i+1)+'</span>').join('')+'</span>';
 if(type==='ships')return ocean([[20,21,22,23],[6,16,26],[63,64,65,66,67],[80,81]],[9,16,41,64,65],[16,64,65]);
 const s=create(type,type==='halma'?6:type==='race'?n:2,track,safe);
 if(type==='mill'){[0,2,9,13,16,22].forEach(i=>s.board[i]=0);[1,3,7,10,14,18,21].forEach(i=>s.board[i]=1)}
 if(type==='race'){s.rolled=5;s.board[0][0]=4;s.board[1][0]=7}
 return board(s,{preview:true});
}
