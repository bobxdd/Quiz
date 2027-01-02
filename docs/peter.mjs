import {range,next,shuffle,note,finish} from './game-kit.mjs';
function receive(h,c){
 const i=h.indexOf(c);if(i<0){h.push(c);shuffle(h)}else h.splice(i,1);
 return i>=0;
}
function target(s,p){let q=next(s,p);while(!s.hands[q].length)q=next(s,q);return q}
function advance(s){
 const left=s.hands.filter(h=>h.length);
 if(left.length===1)return finish(s,-1,s.names[s.hands.indexOf(left[0])]+' hat den Schwarzen Peter');
 if(!s.hands[s.turn].length)s.turn=target(s,s.turn);
}
export const peter={
 info:['Schwarzer Peter',[2,3,4,5,6,7,8],'Finde Paare und gib den Peter weiter',
 'Der jüngste Spieler sitzt auf Platz eins. Paare werden sofort abgelegt. Ziehe eine verdeckte Karte beim nächsten Mitspieler. Leere Hände scheiden sicher aus. Wer zuletzt den einzelnen Peter hält, verliert.'],
 rules:{short:'Kurzes Blatt mit acht Paaren'},art:['♥K','♠P','♥K'],
 start(s){
  const cards=['☀','◆','☾'].flatMap(c=>range(5).map(i=>c+(i+1)));
  s.pairs=[];s.hands=range(s.n).map(()=>[]);
  if(s.rules.short)cards.splice(8);
  shuffle([...cards,...cards,'♠P']).forEach((c,i)=>{if(receive(s.hands[i%s.n],c))s.pairs.push(c)});advance(s);
 },
 show(s,p){
  const q=target(s,p);
  return {lines:['Abgelegte Paare · '+s.pairs.join(' ')],hand:s.hands[p],o:p===s.turn?s.hands[q].map((_,i)=>['pick'+i,'🂠 '+(i+1)]):[],caption:'Noch '+((s.hands.flat().length-1)/2)+' Paare · Ziehen bei '+s.names[target(s,s.turn)]};
 },
 act(s,p,k){
  const h=s.hands[target(s,p)],card=h.splice(+k.slice(4),1)[0];
  const pair=receive(s.hands[p],card);if(pair)s.pairs.push(card);
  note(s,p,pair?'Paar abgelegt':'Gezogen');
  s.turn=next(s);advance(s);
 }
};