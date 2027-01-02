import {range,finish,note} from './game-kit.mjs';
function advance(s,[from,to,d]){
 const {board,bar,turn:p}=s,sign=p?-1:1;
 if(from===24)bar[p]--;else board[from]-=sign;
 if(to===25)s.off[p]++;
 else{
  if(board[to]===-sign){board[to]=0;bar[1-p]++}
  board[to]+=sign;
 }
 s.dice.splice(s.dice.indexOf(d),1);
}
function options(s){
 const {board,bar,turn:p}=s,sign=p?-1:1,dist=i=>p?24-i:i+1;
 const sources=bar[p]?[24]:range(24).filter(i=>board[i]*sign>0);
 const far=bar[p]?25:Math.max(...sources.map(dist)),out=[];
 for(const d of new Set(s.dice))for(const i of sources){
  const to=(i===24?(p?-1:24):i)-sign*d;
  if(to<0||to>23){
   if(far<=6&&(dist(i)===d||dist(i)===far))out.push([i,25,d]);
  }else if(board[to]*sign>=-1)out.push([i,to,d]);
 }
 return out;
}
function best(s){
 let len=0,moves=[];
 for(const m of options(s)){
  const copy={board:s.board.slice(),bar:s.bar.slice(),off:s.off.slice(),dice:s.dice.slice(),turn:s.turn};
  advance(copy,m);
  const score=1+(copy.dice.length?best(copy).len:0);
  if(score>len){len=score;moves=[]}
  if(score===len)moves.push(m);
 }
 if(len===1){const high=Math.max(...moves.map(m=>m[2]));moves=moves.filter(m=>m[2]===high)}
 return {len,moves};
}
export const legalSteps=s=>best(s).moves.sort((a,b)=>b[2]-a[2]);
const point=i=>i===24?'Bar':i===25?'Aus':String(i+1);
function update(s){
 s.from=null;s.moves=legalSteps(s);
 if(!s.moves.length){
  if(s.dice.length)note(s,s.turn,'Keine weiteren Züge · '+s.dice.join(' / '));
  s.dice=[];s.history=[];s.turn=1-s.turn;
 }else if(s.bar[s.turn])s.from=24;
}
export const backgammon={
 info:['Backgammon',[2],'Fünfzehn Steine, zwei Würfel','Weiß zieht von 24 nach 1, Schwarz umgekehrt. Je ein Würfel für den Start, der höhere beginnt mit beiden. Erst die Quelle, dann das Ziel wählen. Einzelsteine werden geschlagen und müssen zuerst von der Bar zurück. Möglichst viele Würfel nutzen, bei nur einem den höheren, falls möglich. Pasch zählt vierfach. Sind alle im letzten Viertel, würfle sie hinaus. Verdoppeln vor dem Wurf, bei Ablehnung zählt der bisherige Wert.'],
 rules:{undo:'Teilzüge vor Zugende korrigieren',noCube:'Ohne Verdopplung'},art:['☀⚄','◆×2','☾⚂'],public:true,
 start(s){
  s.board=range(24).map(()=>0);for(const [i,n] of [[23,2],[12,5],[7,3],[5,5]]){s.board[i]=n;s.board[23-i]=-n}
  s.history=[];s.off=[0,0];s.bar=[0,0];s.moves=[];s.dice=[];s.from=null;s.cube=1;s.owner=null;s.starting=true;
 },
 show(s,p){
  const o=[],grid=range(24).map(j=>{
   const i=j<12?12+j:23-j,v=s.board[i],n=Math.abs(v);
   const stones=n?'\n'+Array(Math.min(n,5)).fill('●').join('\n')+(n>5?'\n×'+n:''):'';
   return ['p'+i,point(i)+stones,'pip '+(v>0?'white':v<0?'black':'')+(s.from===i?' selected':'')];
  });
  if(p===s.turn){
   if(s.offer)o.push(['yes','Annehmen'],['no','Aufgeben']);
   else if(!s.dice.length){
    o.push(['roll',s.starting?'Eröffnungswurf':'Würfeln']);
    if(!s.rules.noCube&&!s.starting&&(s.owner===null||p===s.owner)&&s.cube<64)o.push(['double','Verdoppeln']);
   }else{
    const ids=s.from===null?s.moves.map(m=>m[0]):s.moves.filter(m=>m[0]===s.from).map(m=>m[1]);
    for(const i of new Set(ids)){
     const dice=i===25?s.moves.filter(m=>m[0]===s.from&&m[1]===25).map(m=>m[2]):[];
     if(dice.length>1)for(const d of dice)o.push(['off'+d,'Aus mit '+d]);
     else o.push(['p'+i,point(i)]);
    }
    if(s.rules.undo&&s.history.length)o.push(['undo','Letzten Teilzug zurück']);
    if(s.from!==null&&s.from!==24)o.push(['cancel','Andere Quelle']);
   }
  }
  return {o,grid,columns:12,caption:s.offer?'Auf '+s.cube*2+' verdoppeln?':s.starting?'Eröffnungswurf · Weiß / Schwarz':(s.turn?'Schwarz':'Weiß')+' · '+s.dice.join(' / ')+(s.from!==null?' · Von '+point(s.from):''),lines:['Einsatz ×'+s.cube,...s.names.map((n,i)=>n+' · '+(i?'Schwarz':'Weiß')+' · Bar '+s.bar[i]+' · Aus '+s.off[i])]};
 },
 act(s,p,k,a,roll){
  if(k==='double'){s.offer=true;s.turn=1-p;return}
  if(k==='no'){s.points[1-p]=s.cube;finish(s,1-p,'Aufgabe · '+s.cube);return}
  if(k==='yes'){s.cube*=2;s.owner=p;s.offer=false;s.turn=1-p;return}
  if(k==='roll'){
   const [x,y]=roll(2);
   if(s.starting){
    if(x===y){note(s,p,'Gleichstand · erneut würfeln');return}
    s.turn=x>y?0:1;s.starting=false;
   }
   s.dice=x===y?[x,x,x,x]:[x,y];update(s);return;
  }
  if(k==='undo'){Object.assign(s,s.history.pop());update(s);return}
  if(k==='cancel'){s.from=null;return}
  const die=k.startsWith('off')?+k.slice(3):null,i=die?25:+k.slice(1);if(s.from===null){s.from=i;return}
  const move=s.moves.find(m=>m[0]===s.from&&m[1]===i&&(!die||m[2]===die));
  if(s.rules.undo)s.history.push(structuredClone({board:s.board,bar:s.bar,off:s.off,dice:s.dice,log:s.log}));
  advance(s,move);note(s,p,point(s.from)+' → '+point(i)+' · '+move[2]);
  if(s.off[p]===15){
   const deep=s.bar[1-p]||range(6).some(j=>p?s.board[23-j]>0:s.board[j]<0);
   const mult=s.off[1-p]?1:deep?3:2;
   s.points[p]=s.cube*mult;finish(s,p,['','Sieg','Gammon','Backgammon'][mult]+' · '+s.points[p]);return;
  }
  update(s);
 }
};