import {range,next,rank,pack,suits,note,finish,shuffle} from './game-kit.mjs';
function value(h,s){
 if(new Set(h.map(rank)).size===1)return rank(h[0])==='A'&&!s.rules.noFire?33:30.5;
 return Math.max(...suits.map(c=>h.filter(x=>x[0]===c).reduce((a,x)=>a+(rank(x)==='A'?11:Number(rank(x))||10),0)));
}
const active=s=>range(s.n).filter(i=>s.points[i]>=0);
function step(s){do{s.turn=next(s)}while(s.points[s.turn]<0)}
function round(s){
 s.deck=shuffle(pack());s.hands=s.points.map(v=>v<0?[]:s.deck.splice(0,3));
 s.center=s.deck.splice(0,3);s.knock=null;s.pass=0;s.deal=true;s.turn=s.dealer;
}
function settle(s){
 const players=active(s),scores=players.map(p=>value(s.hands[p],s)),min=Math.min(...scores),max=Math.max(...scores);
 s.results=players.map((p,i)=>{
  const loss=max===33?scores[i]!==33:max!==min&&scores[i]===min;
  if(loss)s.points[p]--;
  return s.names[p]+' · '+s.hands[p].join(' ')+' · '+scores[i]+(loss?' −1 Leben':'');
 });
 const left=active(s);
 if(left.length===1)return finish(s,left[0],'Letzte Person im Spiel');
 s.turn=s.dealer;step(s);s.dealer=s.turn;
}
export const swim={
 info:['Schwimmen · 31',[2,3,4,5,6,7,8],'Tauschen, schieben und klopfen',
 'Der Geber darf seine Hand gegen das verdeckte Paket tauschen. Danach eine oder alle Karten tauschen, schieben oder klopfen. Schieben alle, wird die Mitte erneuert. Nach Klopfen haben die anderen einen letzten Zug. Pro Farbe zählt die beste Summe, Ass 11, Bilder 10. Drilling 30½, 31 beendet sofort, drei Asse kosten alle anderen ein Leben. Sonst verlieren die Schwächsten ein Leben, außer bei komplettem Gleichstand. Bei null schwimmst du, der nächste Verlust scheidet dich aus.'],
 rules:{close:'Alle drei tauschen beendet den eigenen Durchgang wie Klopfen',noFire:'Drei Asse als normaler Drilling'},art:['♣10','♣A','♣K'],
 start(s){s.points.fill(3);s.dealer=0;round(s)},
 show(s,p){
  const o=[],hand=s.hands[p];
  if(s.turn===p){
   if(s.results)o.push(['new','Nächste Runde']);
   else if(s.deal)o.push(['keep','Behalten'],['swap','Blind tauschen']);
   else{
    hand.forEach((c,i)=>o.push(['c'+i,c]));o.push(['all','Alle tauschen'],['pass','Schieben']);
    if(s.knock===null)o.push(['knock','Klopfen']);
   }
  }
  return {o,hand,center:s.deal?[]:s.center,lines:s.results||[],caption:s.deal?'Der Geber wählt':(hand.length?'Handwert '+value(hand,s):'Ausgeschieden')+(s.knock!==null?' · Letzte Runde':'')};
 },
 choose:s=>s.center,
 act(s,p,k,a){
  if(k==='new'){s.results=null;round(s);return}
  if(s.deal){
   if(k==='swap')[s.hands[p],s.center]=[s.center,s.hands[p]];
   s.deal=false;step(s);
   if(active(s).some(i=>value(s.hands[i],s)>=31))settle(s);return;
  }
  if(k==='all')[s.hands[p],s.center]=[s.center,s.hands[p]];
  if(k[0]==='c'){const i=+k.slice(1),j=a.choice,h=s.hands[p];[h[i],s.center[j]]=[s.center[j],h[i]]}
  if(k==='knock'||k==='all'&&s.rules.close&&s.knock===null)s.knock=p;
  s.pass=k==='pass'?s.pass+1:0;
  note(s,p,k==='knock'?'Klopft':k==='pass'?'Schiebt':'Tauscht');
  step(s);
  if(s.knock===s.turn||value(s.hands[p],s)>=31)return settle(s);
  if(s.pass===active(s).length){s.pass=0;if(s.deck.length<3)return settle(s);s.center=s.deck.splice(0,3)}
 }
};