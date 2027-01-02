import {range,next,shuffle,refill,finish} from './game-kit.mjs';
function round(s){
 s.deck=shuffle(range(144).map(i=>i%12-2));s.pile=[s.deck.pop()];
 s.cards=range(s.n).map(()=>s.deck.splice(-9));s.open=range(s.n).map(()=>Array(9).fill(false));
 s.turn=s.last??0;s.round++;s.setup=true;s.last=null;s.drawn=null;s.flip=false;
}
const face=x=>'☾'+x;
function clear(s,p){
 for(let j=0;j<3;j++){
  const col=[j,j+3,j+6],v=s.cards[p][j];
  if(v!==null&&col.every(i=>s.open[p][i]&&s.cards[p][i]===v))for(const i of col){s.pile.push(v);s.cards[p][i]=null}
 }
}
function tally(s){
 const total=s.cards.map((h,p)=>{s.open[p].fill(true);clear(s,p);return h.reduce((a,b)=>a+b,0)});
 if(total[s.last]>0&&total[s.last]>=Math.min(...total.filter((_,i)=>i!==s.last)))total[s.last]*=2;
 total.forEach((v,i)=>s.points[i]+=v);
 s.summary=s.names.map((n,i)=>n+' '+total[i]).join(' · ');
 if(Math.max(...s.points)>=(s.rules.long?100:75)){
  const low=Math.min(...s.points),wins=range(s.n).filter(i=>s.points[i]===low);
  finish(s,wins.length===1?wins[0]:-1,'Wenigste Punkte · '+low);
 }else round(s);
}
export const moon={
 info:['Mondraster',[2,3,4,5,6,7,8],'Neun verdeckte Karten, möglichst wenig Punkte','Zu Beginn zwei Zahlen aufdecken. Tausche die Ablage oder eine gezogene Karte mit einem beliebigen Feld. Wer die gezogene Zahl abwirft, deckt ein Feld auf. Gleiche offene Dreierspalten verschwinden. Sobald ein Raster offen ist, haben die anderen je einen Zug. Wer abschließt und nicht allein führt, verdoppelt positive Rundenpunkte. Die abschließende Person beginnt die nächste Runde. Ab 75, optional 100, gewinnt die kleinste Summe.'],
 presets:{Standard:['high'],Lang:['high','long']},rules:{long:'Bis 100 Punkte',high:'Erste Runde mit höchster offener Summe beginnen'},art:['☾−2','☀0','◆9'],start(s){s.round=0;round(s)},
 show(s,p){
  const o=[],grid=s.cards[p].map((x,i)=>{
   const open=s.open[p][i],k='m'+i;
   if(p===s.turn&&x!==null&&(s.drawn!==null||!open&&(s.setup||s.flip)))o.push([k,'Feld '+(i+1)]);
   return [k,x===null?'–':open?String(x):'✦',open?'moon':''];
  });
  const held=s.drawn!==null;
  if(s.turn===p&&!s.setup&&!s.flip){
   if(!held)o.push(['draw','Ziehen'],['take','Ablage nehmen']);
   else if(s.discardable)o.push(['drop','Abwerfen']);
  }
  return {grid,columns:3,o,deck:s.deck.length,top:s.pile.length?face(s.pile.at(-1)):null,center:held&&(p===s.turn||!s.discardable)?[face(s.drawn)]:[],caption:'Runde '+s.round+' · '+(s.setup?'Zwei Felder öffnen':s.flip?'Aufdecken':held?'Tauschen':'Karte nehmen')+(s.last!==null?' · Letzter Zug':''),lines:(s.summary?['Letzte Wertung · '+s.summary]:[]).concat(s.cards.map((h,j)=>s.names[j]+' · '+h.map((x,i)=>x===null?'–':s.open[j][i]?x:'?').join(' ')))};
 },
 act(s,p,k){
  if(k==='draw'||k==='take'){s.discardable=k==='draw';if(s.discardable)refill(s);s.drawn=(s.discardable?s.deck:s.pile).pop();return}
  if(k==='drop'){s.pile.push(s.drawn);s.drawn=null;s.flip=true;return}
  const i=+k.slice(1);s.open[p][i]=true;
  if(s.setup){if(s.open[p].filter(Boolean).length===2){s.turn=next(s);s.setup=!s.open.every(r=>r.some(Boolean));if(!s.setup&&s.rules.high&&s.round===1){const totals=s.cards.map((h,j)=>h.reduce((a,x,k)=>a+(s.open[j][k]?x:0),0));s.turn=totals.indexOf(Math.max(...totals))}}return}
  if(s.drawn!==null){s.pile.push(s.cards[p][i]);s.cards[p][i]=s.drawn;s.drawn=null}
  s.flip=false;clear(s,p);if(s.last===null&&s.open[p].every(Boolean))s.last=p;
  s.turn=next(s);if(s.last===s.turn)tally(s);
 }
};