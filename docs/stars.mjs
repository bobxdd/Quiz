import {range,shuffle,suits,pack,rank,next,highest,note} from './game-kit.mjs';
function round(s){
 s.turn=s.round++%s.n;s.bid=Array(s.n).fill(null);s.trick=[];s.taken=s.points.map(()=>0);
 const d=shuffle([...pack(range(12).map(i=>String(i+1))),...Array(4).fill('✦+'),...Array(4).fill('☾−')]);
 s.hands=s.points.map(()=>d.splice(-s.round));s.picker=s.rules.pick&&d.at(-1)==='✦+';if(s.picker)s.turn=(s.turn+s.n-1)%s.n;
 s.trump=suits.includes(d.at(-1)?.[0])?d.at(-1)[0]:null;
}
const suit=c=>suits.includes(c[0])?c[0]:null;
function lead(s){
 const first=s.trick.find(([,card])=>card!=='☾−');
 return first?suit(first[1]):null;
}
function value(s,c){
 if(c==='✦+')return 80;if(c==='☾−')return 0;
 return +rank(c)+(suit(c)===s.trump?40:suit(c)===lead(s)?20:0);
}
export const stars={
 info:['Sternstich',[3,4,5,6,7,8],'Stiche ansagen und punktgenau treffen','Jede Runde eine Karte mehr, bis das Blatt nicht mehr reicht. Erst Stiche ansagen, dann die erste normale Farbe bedienen, falls vorhanden. Sterne und Monde sind immer erlaubt. Ist die erste Karte nach etwaigen Monden ein Stern, entfällt die Bedienpflicht für den ganzen Stich. Erster Stern gewinnt vor Trumpf und angespielter Farbe. Monde verlieren, unter Monden gewinnt der erste. Exakt getroffen bringt 15 plus 10 je Stich, sonst 10 Abzug je Abweichung.'],
 presets:{Standard:['pick'],Turnier:['pick','strict']},rules:{strict:'Letzte Ansage darf die Stichsumme ab Runde zwei nicht treffen',pick:'Bei offenem Stern wählt der Geber Trumpf'},art:['✦+','☾−','♠8'],start(s){s.round=0;round(s)},
 show(s,p){
  const hand=s.hands[p],o=[],f=lead(s);
  if(p===s.turn){
   if(s.picker)suits.forEach(c=>o.push(['s'+c,c+' als Trumpf']));
   else if(s.bid.includes(null))range(s.round+1).forEach(i=>{
    if(!s.rules.strict||s.round===1||s.bid.filter(b=>b===null).length>1||s.bid.reduce((n,b)=>n+b,i)!==s.round)o.push(['b'+i,i+' Stiche']);
   });
   else hand.forEach((c,i)=>{if(!f||!suit(c)||suit(c)===f||!hand.some(x=>suit(x)===f))o.push(['c'+i,c])});
  }
  return {o,hand,center:s.trick.map(x=>x[1]),caption:'Runde '+s.round+' / '+Math.floor(56/s.n)+' · Trumpf '+(s.trump||'–')+(s.picker?' · Geber wählt Trumpf':s.bid.includes(null)?' · Ansagen':''),lines:s.names.map((n,i)=>n+' · '+s.taken[i]+' / '+(s.bid[i]??'–'))};
 },
 act(s,p,k){
  const i=+k.slice(1);s.turn=next(s);
  if(s.picker){s.trump=k.slice(1);s.picker=false;return}
  if(k.startsWith('b')){s.bid[p]=i;return}
  s.trick.push([p,s.hands[p].splice(i,1)[0]]);if(s.trick.length<s.n)return;
  s.turn=s.trick.reduce((a,b)=>value(s,a[1])>=value(s,b[1])?a:b)[0];s.taken[s.turn]++;note(s,s.turn,'Stich · '+s.trick.map(x=>x[1]).join(' '));s.trick=[];
  if(s.hands[p].length)return;
  s.bid.forEach((b,j)=>s.points[j]+=b===s.taken[j]?15+10*b:-10*Math.abs(b-s.taken[j]));
  if(s.round===Math.floor(56/s.n))highest(s,'Letzter Stich');else round(s);
 }
};