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
function pay(s,p,amount){
 const n=Math.min(s.points[p],amount);
 s.points[p]-=n;s.bets[p]+=n;s.paid[p]+=n;s.pot+=n;
}
const seats=s=>range(s.n).filter(i=>!s.out.includes(i));
const clockwise=(s,start,list)=>list.slice().sort((a,b)=>(a-start+s.n-1)%s.n-(b-start+s.n-1)%s.n);
function settle(s){
 const live=seats(s),rates=s.hands.map((h,i)=>live.includes(i)&&live.length>1?evaluate(h.concat(s.center)):0);
 s.results=live.length===1?[]:live.map(i=>s.names[i]+' · '+s.hands[i].join(' ')+' · '+kinds[Math.floor(rates[i]/15**5)]);
 let previous=0,main;
 for(const level of [...new Set(s.paid)].filter(Boolean).sort((a,b)=>a-b)){
  const donors=range(s.n).filter(i=>s.paid[i]>=level),amount=donors.length*(level-previous);
  const eligible=donors.filter(i=>live.includes(i));
  const top=Math.max(...eligible.map(i=>rates[i]));
  const wins=clockwise(s,s.button,eligible.length?eligible.filter(i=>rates[i]===top):donors);
  main??=wins;
  wins.forEach((i,j)=>s.points[i]+=Math.floor(amount/wins.length)+(j<amount%wins.length?1:0));
  s.results.push((donors.length===1?'Zurück':previous?'Nebenpot':'Hauptpot')+' · '+amount+' → '+wins.map(i=>s.names[i]).join(', '));
  previous=level;
 }
 const remaining=range(s.n).filter(i=>s.points[i]);
 if(s.rules.session&&remaining.length>1){s.turn=clockwise(s,s.button,remaining)[0];return}
 const wins=s.rules.session?remaining:main;
 finish(s,wins.length===1?wins[0]:-1,'Pot '+s.pot+' · '+wins.map(i=>s.names[i]).join(', '));
}
function betting(s,after){
 while(true){
  const live=seats(s);
  if(live.length<=1)return settle(s);
  const active=live.filter(i=>s.points[i]>0);
  if(active.length===1)s.price=Math.min(s.price,Math.max(...live.map(i=>s.bets[i])));
  const needed=active.filter(i=>s.bets[i]<s.price||active.length>1&&s.acted[i]==null);
  if(needed.length){s.turn=clockwise(s,after,needed)[0];return}
  if(s.center.length===5)return settle(s);
  s.deck.pop();s.center.push(...s.deck.splice(0,s.center.length?1:3));
  after=s.button;s.price=0;s.acted=[];s.bets.fill(0);s.step=s.rules.nl?2:s.center.length>=4?4:2;
 }
}
function begin(s){
 s.out=range(s.n).filter(i=>s.points[i]===0);
 deal(s,pack(ranks),0);for(const i of seats(s))s.hands[i]=s.deck.splice(0,2);
 s.acted=[];s.price=2;s.step=2;s.paid=s.points.map(()=>0);s.bets=s.paid.slice();s.pot=0;s.center=[];s.results=null;s.handNo++;
 const list=clockwise(s,s.button,seats(s)),small=list.length===2?s.button:list[0],big=list.length===2?list[0]:list[1];
 s.small=small;s.big=big;pay(s,small,1);pay(s,big,2);betting(s,big);
}
export const holdem={
 info:['Poker · Texas Hold’em',[2,3,4,5,6,7,8],'Fixed Limit oder No Limit mit Spielchips',
 '100 Chips, Blinds 1/2. Im Duell ist der Button der kleine Blind. Fixed Limit nutzt Stufen 2/2/4/4 mit höchstens vier Einsätzen pro Straße. Bei No Limit den gewünschten Gesamteinsatz dieser Straße eingeben. Ein kurzes All-in eröffnet das Erhöhen nicht automatisch neu. Beste fünf aus sieben gewinnen. Nebenpots werden separat geteilt. Restchips gehen links vom Button reihum. In einer Serie wandert der Button bis nur eine Person Chips hat.'],
 rules:{nl:'No Limit · freier Einsatz und All-in',session:'Mehrere Hände bis zum letzten Chip'},
 presets:{'Fixed Limit':[],'No Limit':['nl'],'Turnier':['nl','session']},
 art:['♠A','♥A','♠K'],
 start(s){s.points.fill(100);s.handNo=0;s.button=random(s.n);begin(s)},
 show(s,p){
  const cost=Math.min(s.points[p],s.price-s.bets[p]),cap=s.bets[p]+s.points[p],o=[];
  let inputs;
  if(s.turn===p){
   if(s.results)o.push(['new','Nächste Hand']);
   else{
    o.push(['fold','Passen'],['call',cost?'Mitgehen · '+cost:'Check']);
    if(cap>s.price&&seats(s).some(i=>i!==p&&s.points[i]>0)&&(s.acted[p]==null||s.price-s.acted[p]>=s.step)){
     if(s.rules.nl){
      const min=s.price+s.step;
      if(min<=cap){inputs=['Gesamt · '+min+'–'+cap];o.push(['raise','Erhöhen'])}
      o.push(['all','All-in · '+cap]);
     }else if(s.price<4*s.step)o.push(['raise','Setzen auf '+Math.min(cap,s.price+s.step)]);
    }
   }
  }
  return {o,inputs,hand:s.hands[p],center:s.center,caption:'Hand '+s.handNo+' · Pot '+s.pot+' · Button '+s.names[s.button]+' · SB '+s.names[s.small]+' · BB '+s.names[s.big],lines:s.results||s.names.map((n,i)=>n+' · '+(s.out.includes(i)?s.hands[i].length?'gepasst':'ausgeschieden':s.bets[i]+' gesetzt'+(!s.points[i]?' · All-in':'')))};
 },
 act(s,p,k,a){
  if(k==='new'){s.button=p;begin(s);return}
  if(k==='fold')s.out.push(p);
  else{
   let price=s.price;
   if(k==='all')price=s.points[p]+s.bets[p];
   if(k==='raise'){
    price=Math.min(s.points[p]+s.bets[p],s.price+s.step);
    if(s.rules.nl){
     const n=a.texts?.[0];
     if(typeof n!=='string'||!/^\d{1,4}$/.test(n)||+n<s.price+s.step||+n>s.points[p]+s.bets[p])throw Error('Gültigen Gesamteinsatz eingeben');
     price=+n;
    }
   }
   if(s.rules.nl&&price-s.price>=s.step)s.step=price-s.price;
   pay(s,p,price-s.bets[p]);s.price=price;s.acted[p]=price;
  }
  note(s,p,k==='fold'?'Passt':'Einsatz '+s.bets[p]);betting(s,p);
 }
};