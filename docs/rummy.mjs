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

const joker='✦★';
const value=c=>c===joker?20:rank(c)==='A'?11:Math.min(ranks.indexOf(rank(c))+1,10);
const count=(cards,c)=>cards.filter(x=>x===c).length;

// Store joker positions so extending a run cannot silently move an existing joker.
function layouts(cards,prior){
 const n=cards.length,solid=cards.filter(c=>c!==joker),list=[];
 if(n<3||n>13||solid.length<=n/2||new Set(solid).size!==solid.length)return list;
 if(n<=4&&solid.every(c=>rank(c)===rank(solid[0]))){
  if(!prior||prior.set)list.push({set:true,cards,score:n*value(solid[0])});
  return list;
 }
 if(prior?.set||solid.some(c=>c[0]!==solid[0][0]))return list;
 for(let start=0;start<13;start++){
  const run=range(n).map(i=>solid[0][0]+ranks[(start+i)%13]);
  if(!solid.every(c=>run.includes(c)))continue;
  const ordered=run.map(c=>solid.includes(c)?c:joker);
  if(ordered.some((c,i)=>c===joker&&ordered[i-1]===joker))continue;
  if(prior){
   const offset=run.indexOf(prior.run[0]);
   if(offset<0||prior.run.some((c,i)=>run[offset+i]!==c||ordered[offset+i]!==prior.cards[i]))continue;
  }
  const score=run.reduce((a,c,i)=>a+(i===0&&rank(c)==='A'?1:value(c)),0);
  list.push({cards:ordered,run,score});
 }
 return list.sort((a,b)=>b.score-a.score);
}
function settlement(s,p){
 s.eyes=s.hands.map(h=>h.reduce((v,c)=>v+value(c),0));
 s.points=s.eyes.map((n,i)=>i===p?s.before.open?5:s.attached?6:8:s.open[i]?n<=10?3:n<=30?2:1:n>100?-1:0);
 finish(s,p,p<0?'Stapel leer':s.points[p]===5?'Rommé!':s.points[p]===6?'Hand-Rommé mit Anlegen':'Hand-Rommé!');
}
function restore(s,p){
 const b=s.before;s.groups=structuredClone(b.groups);s.open[p]=b.open;s.hands[p]=b.hand.slice();
 s.pending=[];s.selected=[];s.owed=0;s.attached=false;s.used=false;
}
function strictShow(s,p){
 const hand=s.hands[p],o=[],mine=p===s.turn,selected=mine?s.selected:[],a=selected.map(i=>hand[i]);
 const sum=s.pending.reduce((v,g)=>v+g.score,0);
 const lines=[...s.groups,...(mine?s.pending:[])].map((g,j)=>(j+1)+' · '+g.cards.map((c,i)=>c===joker&&g.run?'★('+g.run[i]+')':c).join(' '));
 if(s.eyes)lines.push(...s.names.map((n,i)=>n+' · '+s.eyes[i]+' Augen · '+s.points[i]+' Punkte'));
 if(mine&&!s.draw){
  if(s.deck.length)o.push(['draw','Ziehen']);
  if(hand.length>1&&s.pile.length)o.push(['open','Ablage nehmen']);
 }else if(mine){
  hand.forEach((c,i)=>o.push(['c'+i,c]));
  if(s.pick&&!s.used)lines.push('Offen gezogen · '+s.pick+' verwenden oder zurücklegen');
  if(s.owed)lines.push('Noch auszuspielende Joker · '+s.owed);
  if(a.length===1&&!s.pending.length&&!s.owed&&(!s.pick||s.used)&&(a[0]!==joker||hand.length===1))o.push(['discard','Abwerfen']);
  if(a.length<hand.length){
   const layoutsForHand=layouts(a);
   layoutsForHand.forEach((g,i)=>o.push(['meld'+i,(s.open[p]||sum+g.score>=40||hand.length===a.length+1?'Auslegen':'Vormerken')+' · '+g.score+(layoutsForHand.length>1?' · '+g.run.join(' '):'')]));
  }
  if(s.open[p]&&a.length)s.groups.forEach((g,j)=>{
   if(a.length<hand.length)layouts(g.cards.concat(a),g).forEach((l,i)=>o.push(['add'+j+'-'+i,'An Gruppe '+(j+1)+(l.run?' · '+l.run.join(' '):'')]));
   if(a.length===1&&a[0]!==joker&&g.cards.includes(joker)&&(g.set?g.cards.length===4&&meld(g.cards.filter(c=>c!==joker).concat(a)):g.cards[g.run.indexOf(a[0])]===joker))
    o.push(['get'+j,'Joker aus '+(j+1)]);
  });
  if(s.pick)o.push(['return','Zug zurücknehmen und offene Karte zurücklegen']);
  o.push(['reset','Auslage dieses Zuges zurücknehmen']);
  if(hand.every(c=>c===joker)&&!s.pick&&!s.pending.length&&!s.owed&&hand.length===s.before.hand.length)o.push(['pass','Nur Joker · aussetzen']);
 }
 return {o,lines,hand,selected,top:s.pile.at(-1),deck:s.deck.length,caption:s.open[p]?'Erstmeldung geschafft':(mine?sum:0)+' / 40 Augen'};
}
function strictAct(s,p,k){
 if(k==='open'||k==='draw'){
  s.pick=k==='open'?s.pile.pop():null;
  s.hands[p].push(s.pick||s.deck.pop());s.draw=true;
  s.before={hand:s.hands[p].slice(),groups:structuredClone(s.groups),open:!!s.open[p]};
  restore(s,p);return;
 }
 if(k[0]==='c')return select(s,+k.slice(1));
 if(k==='reset')return restore(s,p);
 if(['return','discard','pass'].includes(k)){
  if(k==='return'){restore(s,p);s.pile.push(s.hands[p].pop())}
  if(k==='discard')s.pile.push(s.hands[p].splice(s.selected[0],1)[0]);
  s.selected=[];s.draw=false;s.pick=null;
  if(!s.hands[p].length)settlement(s,p);
  else if(!s.deck.length)settlement(s,-1);
  else s.turn=next(s);
  delete s.before;return;
 }
 const a=s.selected.map(i=>s.hands[p][i]);remove(s,p);
 if(s.pick&&a.includes(s.pick))s.used=true;
 s.owed=Math.max(0,s.owed-count(a,joker));
 if(k.startsWith('meld')){
  s.pending.push(layouts(a)[+k.slice(4)]);
  if(s.open[p]||s.pending.reduce((n,g)=>n+g.score,0)>=40||s.hands[p].length===1){
   s.groups.push(...s.pending);s.pending=[];s.open[p]=true;
  }
 }else{
  const [j,i]=k.slice(3).split('-').map(Number),g=s.groups[j];s.attached=true;
  if(k.startsWith('get')){
   g.cards[g.set?g.cards.indexOf(joker):g.run.indexOf(a[0])]=a[0];s.hands[p].push(joker);s.owed++;
  }else s.groups[j]=layouts(g.cards.concat(a),g)[i];
 }
}
export const rummy={
 info:['Rommé',[2,3,4,5,6],'Sätze, Folgen und 40 Augen',
 '13 Karten, zwei französische Blätter und sechs Joker. Ziehe und wähle Karten für einen Satz verschiedener Farben oder eine einfarbige Folge ab drei Karten mit mindestens zwei echten Karten. Ass hoch oder niedrig. Für die Erstmeldung mehrere Gruppen vormerken, zusammen mindestens 40 Augen, optional 31. Danach darfst du anlegen und Joker durch passende Karten ersetzen. Eine Karte muss zum Abwerfen bleiben. Im Verbandsmodus gilt 40, König–Ass–Zwei ist möglich. Joker müssen in der Minderheit und getrennt sein. Tausche sie nur gegen den passenden Wert und spiele sie sofort wieder aus. Offene Karte nutzen oder zurückgeben. Hand-Rommé mit eigenen Gruppen braucht keine 40.'],
 presets:{Verbandsregeln:['strict'],Einfach:[]},rules:{strict:'Verbandswertung · 40 Augen, feste Jokerpositionen, Hand-Rommé',low:'Erstmeldung ab 31 statt 40 Augen'},art:['♣B','♣D','♣K'],
 start(s){const deck=pack(ranks.slice(0,-1));deal(s,[...deck,...deck,...Array(6).fill('✦★')],13);s.pile.push(s.deck.pop());s.groups=[];s.pending=[];s.selected=[];s.open=[]},
 show(s,p){
  if(s.rules.strict)return strictShow(s,p);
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
  if(s.rules.strict)return strictAct(s,p,k);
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