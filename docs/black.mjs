import {range,next,pack,rank,shuffle,highest,note} from './game-kit.mjs';
import {ranks} from './holdem.mjs';
export function total(h){
 let v=0,aces=0;
 for(const c of h){if(rank(c)==='A'){aces++;v+=11}else v+=+rank(c)||10}
 while(aces--&&v>21)v-=10;
 return v;
}
function pay(s){
 while(total(s.house)<17||s.rules.h17&&total(s.house)===17&&s.house.reduce((a,c)=>a+(rank(c)==='A'?1:+rank(c)||10),0)===7)s.house.push(s.deck.pop());
 const bank=total(s.house);
 s.results=s.rounds.flatMap((list,p)=>list.map(({h,stake,surrender})=>{
  const v=total(h),bj=v===21&&h.length===2&&list.length===1,bankBJ=bank===21&&s.house.length===2;
  const rate=surrender?0.5:v>21?0:bankBJ?(bj?1:0):bj?2.5:v===bank?1:bank>21||v>bank?2:0;
  s.points[p]+=rate*stake;return s.names[p]+' · '+h.join(' ')+(surrender?' · Aufgabe':' = '+v)+' · '+(rate-1)*stake;
 }));
 s.insure.forEach((v,i)=>{if(v){
  const bj=s.house.length===2&&bank===21;
  if(bj)s.points[i]+=3*v;
  s.results.push(s.names[i]+' · Versicherung '+(bj?v*2:-v));
 }});
 highest(s,'Endstand nach einer Runde');
}
function advance(s){
 while(s.turn<s.n){
  const current=s.rounds[s.turn][s.index];
  if(!current){s.turn++;s.index=0;continue}
  if(!current.closed&&total(current.h)<21)return;
  s.index++;
 }
 s.turn=0;pay(s);
}
export const black={
 info:['Blackjack',[2,3,4,5,6,7,8],'Gemeinsam gegen die Bank',
 'Eine Runde mit 100 Chips pro Platz. Blackjack zahlt 3 zu 2, die Bank steht auch auf weicher 17 und prüft vorab auf Blackjack. Gleiche Ränge einmal teilen, nach geteilten Assen nur eine Karte. Verdoppeln auf den ersten beiden Karten. Optional zieht die Bank auf weicher 17. Bei sichtbarem Ass lässt sich der halbe Einsatz gegen Blackjack versichern. Die Versicherung zahlt 2 zu 1.'],
 rules:{surrender:'Nach Bankprüfung für den halben Einsatz aufgeben',tens:'Verschiedene Zehnwerte teilen',h17:'Bank zieht bei weicher 17',insurance:'Versicherung bei Ass anbieten'},art:['♠A','♥K','♣9'],
 start(s){s.points.fill(100);s.deck=shuffle(range(6).flatMap(()=>pack(ranks)));s.rounds=range(s.n).map(()=>[]);s.house=[];s.insure=[];s.index=0},
 show(s,p){
  const o=[],current=s.rounds[p][s.turn===p?s.index:0],h=current?.h||[];
  if(s.turn===p){
   if(!s.house.length)o.push(...[2,10,20,50].map(n=>['bet'+n,n+' setzen']));
   else if(s.ask)o.push(['yes','Versichern · '+current.stake/2],['no','Ohne Versicherung']);
   else if(!s.results){
    o.push(['hit','Noch eine'],['stand','Stehen']);
    if(s.rules.surrender&&h.length===2&&s.rounds[p].length===1)o.push(['surrender','Aufgeben · halben Einsatz zurück']);
    if(h.length===2&&s.points[p]>=current.stake){
     o.push(['double','Verdoppeln']);
     if(s.rounds[p].length===1&&(rank(h[0])===rank(h[1])||s.rules.tens&&h.every(c=>total([c])===10)))o.push(['split','Teilen']);
    }
   }
  }
  return {o,hand:h,center:s.results?s.house:s.house.slice(0,1),caption:s.ask?'Versicherung gegen Blackjack?':s.results?'Bank · '+total(s.house):h.length?'Deine Hand · '+total(h)+' · Einsatz '+current.stake:'Einsatz wählen',lines:s.results||[]};
 },
 act(s,p,k){
  if(k.startsWith('bet')){
   const stake=+k.slice(3);s.points[p]-=stake;s.rounds[p].push({stake,h:[]});s.turn=next(s);
   if(!s.turn){
    s.house=s.deck.splice(0,2);for(const r of s.rounds)r[0].h=s.deck.splice(0,2);
    if(s.rules.insurance&&rank(s.house[0])==='A')s.ask=true;
    else if(total(s.house)===21)pay(s);else advance(s);
   }
   return;
  }
  if(s.ask){
   const fee=k==='yes'?s.rounds[p][0].stake/2:0;
   s.points[p]-=fee;s.insure[p]=fee;s.turn=next(s);
   if(!s.turn){s.ask=false;if(total(s.house)===21)pay(s);else advance(s)}
   return;
  }
  const c=s.rounds[p][s.index];
  if(k==='surrender'){c.surrender=c.closed=true;return advance(s)}
  if(k==='split'||k==='double')s.points[p]-=c.stake;
  if(k==='split'){
   c.closed=rank(c.h[0])==='A';s.rounds[p].push({stake:c.stake,h:[c.h.pop(),s.deck.pop()],closed:c.closed});c.h.push(s.deck.pop());
  }else{
   if(k==='double')c.stake*=2;
   if(k!=='stand')c.h.push(s.deck.pop());
   c.closed=k!=='hit';
  }
  advance(s);
 }
};