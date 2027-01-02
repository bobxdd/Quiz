import {range,next,pack,rank,note,finish,shuffle} from './game-kit.mjs';
const val=c=>['7','8','9','10','B','D','K','A','2'].indexOf(rank(c));
function round(s){
 s.hands=range(s.n).map(()=>[]);
 shuffle(pack()).forEach((c,i)=>s.hands[i%s.n].push(c));
 for(const h of s.hands)h.sort((a,b)=>val(a)-val(b));
 s.gifts=[];
 if(s.order){
  for(let i=0;i<(s.n>=5?2:1);i++){
   const h=s.hands[s.order[i]],l=s.hands[s.order.at(-1-i)],n=i?1:2;
   if(s.rules.choose){s.gifts.push({from:s.order[i],to:s.order.at(-1-i),n,given:[]});continue}
   const gift=h.splice(0,n);h.push(...l.splice(-n));l.unshift(...gift);
  }
  s.leader=s.order.at(-1);s.turn=s.gifts[0]?.from??s.leader;
 }
 Object.assign(s,{order:[],passed:[],center:[],last:null});
}
export const president={
 info:['Präsident · Arschloch',[3,4,5,6,7,8],'Steige auf und kassiere den Tribut',
 'Spiele eine Karte oder mehrere gleiche. Überbiete mit derselben Anzahl. Wer passt, setzt bis zum nächsten Stich aus. Nach dem letzten Überbieten darfst du neu aufspielen. Sieben ist niedrig, Ass hoch. Nach jeder Runde gibt der Letzte dem Präsidenten seine zwei besten Karten und bekommt dessen zwei niedrigste. Ab fünf tauschen auch Zweiter und Vorletzter eine Karte. Der Letzte beginnt. Ein erster Platz bringt zwei Punkte, der zweite einen. Wer sechs erreicht, gewinnt.'],
 rules:{choose:'Rückgabe an den Letzten selbst wählen'},art:['♣7','♥K','♠A'],start:round,
 show(s,p){
  const hand=s.hands[p],o=[];
  if(s.gifts.length){
   const g=s.gifts[0];if(p===g.from)hand.forEach((c,i)=>o.push(['c'+i,c]));
   return {hand,o,caption:'Tribut · '+(g.n-g.given.length)+' Karten für '+s.names[g.to]+' auswählen'};
  }
  if(s.turn===p){
   for(const c of new Set(hand.map(rank))){
    const group=hand.filter(x=>rank(x)===c);
    for(let n=1;n<=group.length;n++)if(!s.center.length||n===s.center.length&&val(group[0])>val(s.center[0]))o.push([c+'-'+n,n+' × '+c]);
   }
   if(s.center.length)o.push(['pass','Passen']);
  }
  return {o,hand,center:s.center,caption:s.center.length?'Gleiche Anzahl höher bieten':'Freies Aufspiel',lines:s.order.map((j,i)=>(i+1)+'. '+s.names[j])};
 },
 act(s,p,k){
  if(s.gifts.length){
   const g=s.gifts[0];g.given.push(...s.hands[p].splice(+k.slice(1),1));
   if(g.given.length===g.n){
    s.hands[p].push(...s.hands[g.to].splice(-g.n));s.hands[g.to].push(...g.given);
    s.gifts.shift();s.turn=s.gifts[0]?.from??s.leader;
   }
   return;
  }
  if(k==='pass'){s.passed.push(p);note(s,p,'Passt')}
  else{
   const [r,n]=k.split('-'),h=s.hands[p];s.center=[];
   for(let i=0;i<+n;i++)s.center.push(...h.splice(h.findIndex(c=>rank(c)===r),1));
   s.last=p;note(s,p,s.center.join(' '));
   if(!h.length)s.order.push(p);
  }
  if(s.order.length===s.n-1){
   s.order.push(s.hands.findIndex(h=>h.length));
   s.points[s.order[0]]+=2;s.points[s.order[1]]++;
   note(s,s.order[0],'Präsident · Letzter: '+s.names[s.order.at(-1)]);
   const winner=s.order.find(i=>s.points[i]>=6);
   if(winner!=null)return finish(s,winner,'Sechs Punkte erreicht');
   return round(s);
  }
  const eligible=i=>s.hands[i].length&&!s.passed.includes(i);
  if(!range(s.n).some(i=>i!==s.last&&eligible(i))){
   s.turn=s.last;s.center=[];s.passed=[];
   while(!eligible(s.turn))s.turn=next(s);
  }else do{s.turn=next(s)}while(!eligible(s.turn));
 }
};