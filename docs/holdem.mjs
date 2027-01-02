import {range,next,deal,note,finish,pack,rank,random} from './game-kit.mjs';
export const ranks=['2','3','4','5','6','7','8','9','10','B','D','K','A'];
const kinds=['Hohe Karte','Paar','Zwei Paare','Drilling','Straße','Flush','Full House','Vierling','Straight Flush'];
export function evaluate(cards){
 if(cards.length>5)return Math.max(...cards.map((_,i)=>evaluate(cards.filter((_,j)=>i!==j))));
 const freq=Array(15).fill(0);
 cards.forEach(c=>freq[ranks.indexOf(rank(c))+2]++);
 const v=range(15).filter(i=>freq[i]).sort((a,b)=>freq[b]-freq[a]||b-a);
 const flush=cards.every(c=>c[0]===cards[0][0]);
 const wheel=v.join()==='14,5,4,3,2';
 const straight=v.length===5&&(v[0]-v[4]===4||wheel);
 const type=straight&&flush?8:freq[v[0]]===4?7:freq[v[0]]===3&&freq[v[1]]===2?6:flush?5:straight?4:freq[v[0]]===3?3:freq[v[1]]===2?2:freq[v[0]]===2?1:0;
 return range(5).reduce((a,i)=>a*15+((wheel?[5]:v)[i]||0),type);
}
function pay(s,p,n){s.points[p]-=n;s.bets[p]+=n;s.pot+=n}
function resolve(s,live){
 const ratings=live.map(i=>live.length===1?0:evaluate(s.hands[i].concat(s.center)));
 const wins=live.filter((_,i)=>ratings[i]===Math.max(...ratings));
 const first=next(s,s.button);
 wins.sort((a,b)=>(a-first+s.n)%s.n-(b-first+s.n)%s.n);
 wins.forEach((i,j)=>s.points[i]+=Math.floor(s.pot/wins.length)+(j<s.pot%wins.length?1:0));
 s.results=live.length===1?[]:live.map((i,j)=>s.names[i]+' · '+s.hands[i].join(' ')+' · '+kinds[Math.floor(ratings[j]/15**5)]);
 finish(s,wins.length===1?wins[0]:-1,'Pot '+s.pot+' · '+wins.map(i=>s.names[i]).join(', '));
}
export const holdem={
 info:['Texas Hold’em',[2,3,4,5,6,7,8],'Fixed Limit mit virtuellen Chips',
 'Eine Hand pro Partie. 100 Spielchips, Blinds 1/2, Setzstufen 2/2/4/4 mit höchstens vier Einsätzen pro Straße. Button zufällig, im Heads-up setzt der Button den kleinen Blind. Beste fünf aus sieben gewinnen. Bei Gleichstand wird geteilt, Restchips gehen links vom Button reihum.'],
 art:['♠A','♥A','♠K'],
 start(s){
  deal(s,pack(ranks),2);s.points.fill(100);s.bets=s.points.map(()=>0);s.pot=0;s.center=[];s.out=[];s.done=[];s.button=random(s.n);
  const small=s.n===2?s.button:next(s,s.button);s.big=next(s,small);
  pay(s,small,1);pay(s,s.big,2);s.turn=next(s,s.big);
 },
 show(s,p){
  const max=Math.max(...s.bets),step=s.center.length>=4?4:2,cost=max-s.bets[p],o=[];
  if(s.turn===p){
   o.push(['fold','Passen'],['call',cost?'Mitgehen · '+cost:'Check']);
   if(max<4*step)o.push(['raise','Setzen auf '+(max+step)]);
  }
  return {o,hand:s.hands[p],center:s.center,caption:'Pot '+s.pot+' · Button '+s.names[s.button],lines:s.results||s.names.map((n,i)=>n+' · '+(s.out.includes(i)?'gepasst':s.bets[i]+' gesetzt'))};
 },
 act(s,p,k){
  if(k==='fold')s.out.push(p);
  else{
   if(k==='raise')s.done=[];
   pay(s,p,Math.max(...s.bets)-s.bets[p]+(k==='raise'?(s.center.length>=4?4:2):0));
  }
  note(s,p,k==='fold'?'Passt':'Einsatz '+s.bets[p]);s.done.push(p);
  const live=range(s.n).filter(i=>!s.out.includes(i));
  if(live.length===1)return resolve(s,live);
  if(live.every(i=>s.done.includes(i))){
   if(s.center.length===5)return resolve(s,live);
   s.deck.pop();s.center.push(...s.deck.splice(0,s.center.length?1:3));s.turn=s.button;s.done=[];s.bets.fill(0);
  }
  do{s.turn=next(s)}while(!live.includes(s.turn)||s.done.includes(s.turn));
 }
};