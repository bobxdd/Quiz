import {range,next,highest,note} from './game-kit.mjs';
import {select} from './stages.mjs';
export function worth(d,r={}){
 const counts=range(6).map(i=>d.filter(v=>v===i+1).length);
 if(counts.every(x=>x===1))return 1500;
 if(!r.pairs&&counts.filter(n=>n===2).length===3)return 1500;
 let total=0;
 for(const [i,n] of counts.entries()){
  if(n>=3)total+=(i===0?1000:(i+1)*100)*2**(n-3);
  else if(i===0||i===4)total+=n*(i?50:100);
  else if(n)return 0;
 }
 return total;
}
function end(s,p,bank){
 if(bank){s.points[p]+=s.pot;if(s.points[p]>=10000&&s.final==null)s.final=p}
 note(s,p,bank?'Gesichert · '+s.pot:'Fehlwurf · '+s.pot+' verloren');
 s.turn=next(s);s.pot=0;s.dice=[];s.selected=[];
 if(s.final===s.turn)highest(s,'Letzte Runde');
}
export const tenk={
 info:['Zehntausend',[2,3,4,5,6,7,8],'Sichern oder weiterwürfeln?',
 'Einsen zählen 100, Fünfen 50. Drei gleiche zählen das Hundertfache, drei Einsen 1000. Weitere gleiche verdoppeln. Straße und drei Paare ergeben 1500. Pro Wurf eine gültige Auswahl sichern oder mit dem Rest weiterwürfeln. Sind alle gewertet, gibt es wieder sechs Würfel. Fehlwurf verliert den Zugwert. Ab 10.000 haben alle anderen einen letzten Zug.'],
 rules:{entry:'Mindestens 500 für den Einstieg',pairs:'Drei Paare zählen nicht'},art:['♣⚀','◆⚄','☀⚅'],public:true,
 start(s){s.dice=[];s.selected=[];s.pot=0},
 show(s,p){
  const o=[],selected=s.selected,hand=s.dice.map(x=>'☘'+'⚀⚁⚂⚃⚄⚅'[x-1]),v=worth(selected.map(i=>s.dice[i]),s.rules);
  if(s.turn===p){
   hand.forEach((_,i)=>o.push(['c'+i,'Behalten']));
   if(v||!hand.length)o.push(['roll','Würfeln']);
   if(v&&(!s.rules.entry||s.points[p]||s.pot+v>=500))o.push(['bank','Sichern · '+(s.pot+v)]);
  }
  return {o,selected,hand,caption:'Im Topf '+s.pot+' · Auswahl '+v+(s.final!=null?' · Letzte Runde':'')};
 },
 act(s,p,k,a,roll){
  if(k[0]==='c')return select(s,+k.slice(1));
  s.pot+=worth(s.selected.map(i=>s.dice[i]),s.rules);
  if(k==='bank')return end(s,p,true);
  s.dice=roll(s.dice.length-s.selected.length||6);s.selected=[];
  if(!s.dice.some(x=>x===1||x===5||s.dice.filter(v=>v===x).length>=3)&&!worth(s.dice,s.rules))end(s,p,false);
 }
};