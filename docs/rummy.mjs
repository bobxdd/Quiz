import {range,next,pack,rank,deal,take,finish} from './game-kit.mjs';
import {select,remove} from './stages.mjs';
const ranks=['A','2','3','4','5','6','7','8','9','10','B','D','K','A'];
export function meld(cards){
 const solid=cards.filter(x=>x!=='✦★'),n=cards.length;
 if(n<3||solid.length<2)return 0;
 const r=rank(solid[0]);
 if(n<=4&&solid.every(x=>rank(x)===r)&&new Set(solid).size===solid.length)return n*(r==='A'?11:Math.min(10,ranks.indexOf(r)+1));
 if(n>13||!solid.every(x=>x[0]===solid[0][0])||new Set(solid).size!==solid.length)return 0;
 for(let i=14-n;i>=0;i--){
  const seq=ranks.slice(i,i+n);
  if(solid.every(x=>seq.includes(rank(x))))return seq.reduce((a,x,j)=>a+(i+j===13?11:Math.min(i+j+1,10)),0);
 }
 return 0;
}
export const rummy={
 info:['Rommé',[2,3,4,5,6],'Sätze, Folgen und 40 Augen',
 '13 Karten, zwei französische Blätter und sechs Joker. Ziehe und wähle Karten für einen Satz verschiedener Farben oder eine einfarbige Folge ab drei Karten mit mindestens zwei echten Karten. Ass hoch oder niedrig. Für die Erstmeldung mehrere Gruppen vormerken, zusammen mindestens 40 Augen, optional 31. Danach darfst du anlegen und Joker durch passende Karten ersetzen. Eine Karte muss zum Abwerfen bleiben.'],
 rules:{low:'Erstmeldung ab 31 statt 40 Augen'},art:['♣B','♣D','♣K'],
 start(s){const deck=pack(ranks.slice(0,-1));deal(s,[...deck,...deck,...Array(6).fill('✦★')],13);s.pile.push(s.deck.pop());s.groups=[];s.pending=[];s.selected=[];s.open=[]},
 show(s,p){
  const threshold=s.rules.low?31:40,hand=s.hands[p],o=[],selected=p===s.turn?s.selected:[],a=selected.map(i=>hand[i]),sum=s.pending.reduce((n,g)=>n+meld(g),0);
  if(s.turn===p){
   if(!s.draw){if(s.deck.length||s.pile.length>1)o.push(['draw','Ziehen']);o.push(['open','Ablage nehmen'])}
   else{
    hand.forEach((c,i)=>o.push(['c'+i,c]));
    if(s.pending.length)o.push(['undo','Vormerkung zurücknehmen']);
    if(a.length===1&&!s.pending.length)o.push(['discard','Abwerfen']);
    if(a.length<hand.length&&meld(a))o.push(['meld',s.open[p]||sum+meld(a)>=threshold?'Auslegen':'Vormerken']);
    if(s.open[p]&&a.length)s.groups.forEach((g,j)=>{
     if(a.length<hand.length&&meld(g.concat(a)))o.push(['add'+j,'An Gruppe '+(j+1)]);
     if(a.length===1&&a[0]!=='✦★'&&g.includes('✦★')&&meld(g.filter((_,k)=>k!==g.indexOf('✦★')).concat(a)))o.push(['get'+j,'Joker aus '+(j+1)]);
    });
   }
  }
  return {o,hand,selected,top:s.pile.at(-1),deck:s.deck.length,caption:s.open[p]?'Erstmeldung geschafft':(p===s.turn?sum:0)+' / '+threshold+' Augen',lines:[...s.groups,...(p===s.turn?s.pending:[])].map((g,j)=>(j+1)+' · '+g.join(' '))};
 },
 act(s,p,k){
  if(k==='draw'||k==='open'){if(k==='draw')take(s,p);else s.hands[p].push(s.pile.pop());s.draw=true;return}
  if(k[0]==='c')return select(s,+k.slice(1));
  if(k==='undo'){s.hands[p].push(...s.pending.flat());s.selected=[];s.pending=[];return}
  const a=s.selected.map(i=>s.hands[p][i]);remove(s,p);
  if(k==='discard'){
   s.pile.push(...a);s.draw=false;s.turn=next(s);
   if(!s.hands[p].length)finish(s,p,'Rommé!');
  }else if(k==='meld'){
   s.pending.push(a);
   if(s.open[p]||s.pending.reduce((n,g)=>n+meld(g),0)>=(s.rules.low?31:40)){
    s.groups.push(...s.pending);s.pending=[];s.open[p]=true;
   }
  }else{
   const group=s.groups[+k.slice(3)];
   if(k.startsWith('get'))s.hands[p].push(...group.splice(group.indexOf('✦★'),1));
   group.push(...a);
  }
 }
};