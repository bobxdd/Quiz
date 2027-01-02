import {range,next,deal,note,finish,pack,rank} from './game-kit.mjs';
const ranks=['6','7','8','9','10','B','D','K','A'];
const strength=c=>ranks.indexOf(rank(c));
function begin(s){
 const left=range(s.n).filter(i=>s.hands[i].length);
 if(left.length<=1)return finish(s,-1,left.length?'Durak · '+s.names[left[0]]:'Alle Hände leer');
 while(!s.hands[s.turn].length)s.turn=next(s);
 s.attack=s.turn;s.def=next(s);
 while(!s.hands[s.def].length)s.def=next(s,s.def);
 s.helper=next(s,s.def);
 while(!s.hands[s.helper].length)s.helper=next(s,s.helper);
 s.limit=Math.min(s.rules.firstFive&&!s.round?5:6,s.hands[s.def].length);s.center=[];s.pass=[];s.taking=false;
}
function advance(s){
 const def=s.def;
 let i=(s.attack+s.n-1)%s.n;
 if(s.center.length<(s.taking?s.limit:s.limit*2)){
  for(let n=0;n<s.n;n++){
   i=next(s,i);
   if((!s.rules.neighbors||s.n<5||i===s.attack||i===s.helper)&&i!==def&&s.hands[i].length&&!s.pass.includes(i)){s.turn=i;return}
  }
 }
 if(s.taking)s.hands[def].push(...s.center);
 note(s,def,s.taking?'Nimmt auf':'Abgewehrt');
 for(let j=0;j<=s.n;j++){
  const p=j===s.n?def:(s.attack+j)%s.n;
  if(j<s.n&&p===def)continue;
  while(s.deck.length&&s.hands[p].length<6){
   const c=s.deck.pop();s.hands[p].push(c);if(c===s.trump+'6')s.exchange=p;
  }
 }
 s.round=1;s.turn=s.taking?next(s,def):def;begin(s);
}
export const durak={
 info:['Durak',[2,3,4,5,6],'Trumpf, Abwehr und Nachwerfen',
 '36 Karten ab Sechs. Der kleinste ausgeteilte Trumpf beginnt. Schlage höher in Farbe oder mit Trumpf. Die anderen dürfen reihum sichtbare Ränge nachwerfen, insgesamt höchstens sechs Angriffe und höchstens so viele wie anfängliche Verteidigerkarten. Wer aufnimmt, verliert den nächsten Angriff. Auf sechs nachziehen, Verteidiger zuletzt. Die letzte volle Hand verliert.'],
 presets:{Runde:['neighbors'],Offen:[]},rules:{neighbors:'Ab fünf Spielern nur die beiden Nachbarn als Angreifer',six:'Gezogene Trumpfsechs im eigenen Zug gegen die offene Karte tauschen',firstFive:'Erster Angriff höchstens fünf Karten'},art:['♠6','♣A','♥K'],
 start(s){
  deal(s,pack(ranks),6);s.trump=(s.deck[0]||s.hands.at(-1).at(-1))[0];
  s.exchange=s.hands.findIndex(h=>h.includes(s.trump+'6'));let low=10;s.hands.forEach((h,p)=>h.forEach(c=>{if(c[0]===s.trump&&strength(c)<low){low=strength(c);s.turn=p}}));begin(s);
 },
 show(s,p){
  const o=[],hand=s.hands[p],last=s.center.at(-1);
  if(p===s.turn){
   if(s.rules.six&&s.exchange===p&&s.deck.length)o.push(['swap','Trumpfsechs tauschen']);
   hand.forEach((c,i)=>{
    if(p===s.def?(last[0]===c[0]?strength(c)>strength(last):c[0]===s.trump):!last||s.center.some(x=>rank(c)===rank(x)))o.push(['c'+i,c]);
   });
   if(p===s.def)o.push(['take','Aufnehmen']);
   else if(last)o.push(['pass','Fertig']);
  }
  return {o,hand,center:s.center,caption:'Trumpf '+(s.deck[0]||s.trump)+' · Rest '+s.deck.length+' · '+(s.turn===s.def?'Abwehren':s.taking?'Noch nachwerfen':'Angreifen')};
 },
 act(s,p,k){
  if(k==='swap'){
   const i=s.hands[p].indexOf(s.trump+'6');s.hands[p][i]=s.deck[0];s.deck[0]=s.trump+'6';s.exchange=-1;
   note(s,p,'Trumpfsechs getauscht');return;
  }
  if(k==='pass'){s.pass.push(p);advance(s);return}
  if(k==='take'){s.taking=true;s.limit+=Math.floor(s.center.length/2);advance(s);return}
  s.center.push(s.hands[p].splice(+k.slice(1),1)[0]);s.pass=[];if(s.center.at(-1)===s.trump+'6')s.exchange=-1;
  if(p===s.def||s.taking)advance(s);else s.turn=s.def;
 }
};