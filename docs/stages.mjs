import {range,next,note,finish,deal,take,pack,rank} from './game-kit.mjs';
const plans=['S3','F4','G5','S4','F5','G6','S5','F6','G7','F8'];
const describe=t=>t[1]+' '+({S:'gleiche Zahlen',F:'in Folge',G:'gleicher Farbe'})[t[0]];
export function valid(cards,t){
 const c=cards.filter(x=>x!=='✦★'),nums=c.map(x=>+rank(x));
 if(cards.includes('✦⊘')||!c.length||cards.length<+t[1])return false;
 if(t[0]==='G')return c.every(x=>x[0]===c[0][0]);
 if(t[0]==='S')return new Set(nums).size===1;
 return new Set(nums).size===nums.length&&Math.max(...nums)-Math.min(...nums)<cards.length&&cards.length<=12;
}
function round(s){
 s.penalty??=range(s.n).map(()=>0);
 const deck=pack(range(12).map(i=>String(i+1)));
 deal(s,[...deck,...deck,...Array(8).fill('✦★'),...Array(4).fill('✦⊘')],10);
 s.pile.push(...s.deck.splice(s.deck.findIndex(c=>c!=='✦⊘'),1));s.groups=range(s.n).map(()=>[]);s.selected=[];s.draw=false;s.skip=[];
}
export function select(s,i){const j=s.selected.indexOf(i);if(j<0)s.selected.push(i);else s.selected.splice(j,1)}
export function remove(s,p){s.hands[p]=s.hands[p].filter((_,i)=>!s.selected.includes(i));s.selected=[]}
export const stages={
 info:['Runenpfad',[2,3,4,5,6],'Zehn eigene Etappen aus Sätzen, Folgen und Farben',
 'Ziehe verdeckt oder von der Ablage. Wähle die Karten deiner Aufgabe und lege sie gemeinsam aus. Folgen dürfen bunt sein, Sterne ersetzen jede Karte. Nach deiner Meldung darfst du auch an fremde Gruppen anlegen. ⊘ lässt eine Person deiner Wahl aussetzen und darf nicht von der Ablage genommen werden. Eine einzelne Karte abwerfen beendet den Zug. Die erste leere Hand beendet die Runde. Alle mit Meldung steigen auf. Bei gleichzeitigem Abschluss entscheidet die Summe der Strafpunkte aus allen Runden. Zahlen zählen ihren Wert, Aussetzen 15 und Sterne 25. Bei Gleichstand wird der Sieg geteilt.'],
 art:['♣3','♥4','♠5'],start:round,
 show(s,p){
  const o=[],hand=s.hands[p],selected=s.turn===p?s.selected:[],cards=selected.map(i=>hand[i]);
  if(p===s.turn){
   if(!s.draw){if(s.deck.length||s.pile.length>1)o.push(['draw','Ziehen']);if(s.pile.length&&s.pile.at(-1)!=='✦⊘')o.push(['open','Ablage nehmen'])}
   else{
    hand.forEach((c,i)=>o.push(['c'+i,c]));
    if(cards.length===1){
     if(cards[0]==='✦⊘')s.names.forEach((name,j)=>{if(j!==p&&!s.skip[j])o.push(['skip'+j,'Aussetzen · '+name])});
     if(!o.some(([k])=>k.startsWith('skip')))o.push(['discard','Abwerfen']);
    }
    if(cards.length)s.groups.forEach((g,j)=>{
     if((s.groups[p].length?g.length:p===j)&&valid([...g,...cards],plans[s.points[j]]))o.push(['meld'+j,g.length?'An '+s.names[j]:'Auslegen']);
    });
   }
  }
  return {o,hand,selected,deck:s.deck.length,top:s.pile.at(-1),caption:s.points[p]>=10?'Ziel erreicht':'Etappe '+(s.points[p]+1)+' · '+describe(plans[s.points[p]]),lines:['Strafpunkte · '+s.names.map((n,j)=>n+' '+s.penalty[j]).join(' · ')].concat(s.groups.map((g,i)=>g.length?s.names[i]+' · '+g.join(' '):'').filter(Boolean))};
 },
 act(s,p,k){
  if(k==='draw'||k==='open'){if(k==='draw')take(s,p);else s.hands[p].push(s.pile.pop());s.draw=true;return}
  if(k[0]==='c')return select(s,+k.slice(1));
  const cards=s.selected.map(i=>s.hands[p][i]);remove(s,p);
  if(k==='discard'||k.startsWith('skip')){
   s.pile.push(...cards);if(k.startsWith('skip'))s.skip[+k.slice(4)]=true;
   s.turn=next(s);s.draw=false;
   while(s.skip[s.turn]){note(s,s.turn,'Setzt aus');s.skip[s.turn]=false;s.turn=next(s)}
  }
  else s.groups[+k.slice(4)].push(...cards);
  if(!s.hands[p].length){
   s.groups.forEach((g,i)=>{if(g.length)s.points[i]++});
   s.hands.forEach((h,i)=>{for(const c of h)s.penalty[i]+=c==='✦★'?25:c==='✦⊘'?15:Number(rank(c))});
   const finalists=range(s.n).filter(i=>s.points[i]===10);
   if(finalists.length){
    const best=Math.min(...finalists.map(i=>s.penalty[i])),wins=finalists.filter(i=>s.penalty[i]===best);
    return finish(s,wins.length===1?wins[0]:-1,'Zehn Etappen · '+wins.map(i=>s.names[i]).join(', ')+' · '+best+' Strafpunkte');
   }
   note(s,p,'Runde beendet');round(s);s.turn=next(s,p);
  }
 }
};