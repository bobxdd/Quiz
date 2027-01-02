import test from 'node:test';
import assert from 'node:assert/strict';
import {layout,board} from '../docs/table-art.mjs';
import {maps,navies,fits,shotCount,roll as fairRoll,firstRoll,create,play,view,moves,trackInfo,trackCell,safeCell,randomFleet,goal,star,tips} from '../docs/table-rules.mjs';
import {racePath} from '../docs/table-motion.mjs';
import {camp,places,seatFor} from '../docs/table-camp.mjs';
import {suits} from '../docs/table-mascots.mjs';
import {moveSound} from '../docs/table-sounds.mjs';
import {SQUARES} from '../docs/chess-engine.mjs';
const go=(s,from,to,promotion)=>play(s,s.turn,{kind:'move',from,to,promotion});
const roll=(s,n)=>play(s,s.turn,{kind:'roll'},()=>n);
const chess=(s,a,b,c)=>go(s,SQUARES.indexOf(a),SQUARES.indexOf(b),c);
test('tisch: Schach prüft Schachmatt, Zugrecht, verbotene Züge',()=>{
 const s=create('chess');
 assert.equal(moves(s).length,20);
 assert.throws(()=>play(s,1,{kind:'move',from:52,to:36}));
 assert.throws(()=>chess(s,'e2','e5'));
 chess(s,'f2','f3');chess(s,'e7','e5');chess(s,'g2','g4');chess(s,'d8','h4');
 assert.equal(s.winner,1);assert.equal(s.reason,'Schachmatt');
 assert.throws(()=>chess(s,'h2','h3'));
});
test('tisch: Rochade, Umwandlung, en passant und Wiederholung',()=>{
 const s=create('chess');
 s.fen='4k3/8/8/8/8/8/8/4K2R w K - 0 1';
 chess(s,'e1','g1');assert.match(s.fen,/5RK1/);
 s.fen='4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
 chess(s,'a7','a8','r');assert.match(s.fen,/^R/);
 const ep=create('chess');
 for(const m of ['e2e4','a7a6','e4e5','d7d5','e5d6'])chess(ep,m.slice(0,2),m.slice(2));
 assert.match(ep.fen,/p2P4\/8/);
 const rpt=create('chess');
 for(let i=0;i<2;i++)for(const m of ['g1f3','g8f6','f3g1','f6g8'])chess(rpt,m.slice(0,2),m.slice(2));
 assert.equal(rpt.winner,null);assert.ok(rpt.claim);
 const claim=structuredClone(rpt);
 play(claim,0,{kind:'claim'});assert.equal(claim.winner,-1);
 for(let i=0;i<2;i++)for(const m of ['g1f3','g8f6','f3g1','f6g8'])chess(rpt,m.slice(0,2),m.slice(2));
 assert.equal(rpt.reason,'Fünffache Stellung');
});
test('tisch: Schlagzwang, Folgezug, Krönung, weite Dame',()=>{
 const s=create('draughts');
 s.board.fill(-1);s.board[40]=s.board[46]=0;s.board[33]=s.board[19]=1;
 assert.throws(()=>go(s,46,37));
 go(s,40,26);assert.equal(s.chain,26);go(s,26,12);assert.equal(s.winner,0);
 const t=create('draughts');t.board.fill(-1);t.board[10]=0;t.board[42]=1;
 go(t,10,1);assert.equal(t.board[1],2);
 t.turn=0;t.board[42]=-1;t.board[28]=1;go(t,1,55);assert.equal(t.board[28],-1);
});
test('tisch: Mühlenbildung, Schutz, Fliegen, Partieende',()=>{
 const s=create('mill');
 for(const j of [0,8,1,9,2])go(s,-1,j);
 assert.equal(s.take,true);go(s,-1,8);assert.equal(s.turn,1);
 s.left=[0,0];s.board[21]=0;s.board[8]=s.board[20]=1;s.take=true;
 assert.throws(()=>go(s,-1,0));go(s,-1,21);
 go(s,0,17);assert.equal(s.board[17],0);
 s.take=true;go(s,-1,1);assert.equal(s.winner,1);
});
test('tisch: sichere Felder schützen genau auf Sternen, alle Pläne und Besetzungen',()=>{
 for(const safe of [true,false])for(const n of [2,3,4,5,6,7,8])for(const track of maps.keys()){
  const s=create('race',n,track,safe),{total,starts,step}=trackInfo(s);
  assert.equal(new Set(starts).size,n);
  const target=step/2;
  s.board[0][0]=target-1;s.board[1][0]=total-starts[1]+target;
  assert.equal(trackCell(s,1,s.board[1][0]),target);
  assert.equal(safeCell(s,target),safe);
  roll(s,1);go(s,0,target);assert.equal(s.board[1][0]>=0,safe);
  s.board[1][0]=total-starts[1]+target-1;
  roll(s,1);go(s,0,total-starts[1]+target);assert.equal(s.board[0][0]>=0,safe);
 }
});
test('tisch: Würfel, Freimachen, Ziel und Rundenende',()=>{
 const s=create('race'),{total}=trackInfo(s);
 assert.deepEqual(s.board,[[-1,-1,-1,-1],[-1,-1,-1,-1]]);
 roll(s,6);go(s,0,0);
 roll(s,2);go(s,0,2);assert.equal(s.turn,1);
 s.board[1].fill(-1);
 roll(s,6);assert.throws(()=>roll(s,6));go(s,0,0);assert.equal(s.turn,1);
 roll(s,1);go(s,0,1);assert.equal(s.turn,0);
 s.board[0]=[total-1,total+1,total+2,total+3];
 roll(s,1);go(s,0,total);assert.equal(s.winner,0);
});
test('tisch: Halma Stern, Sprungketten und Sieg',()=>{
 assert.equal(star.length,121);assert.deepEqual(tips.map(a=>a.length),[10,10,10,10,10,10]);
 assert.throws(()=>create('halma',7));
 for(const n of [2,3,4,5,6]){
  const s=create('halma',n);assert.equal(s.board.filter(x=>x>=0).length,n*10);
  assert.ok(moves(s).length);
 }
 const s=create('halma');s.board.fill(-1);
 const id=(q,r)=>star.findIndex(([a,b])=>q===a&&r===b);
 s.board[id(-2,0)]=0;s.board[id(-1,0)]=s.board[id(1,0)]=1;
 go(s,id(-2,0),id(2,0));assert.equal(s.board[id(1,0)],1);
 s.turn=0;for(const x of goal(s,0))s.board[x]=0;
 const t=goal(s,0).find(i=>star[i][1]===5);s.board[t]=-1;const a=id(star[t][0],4);s.board[a]=0;
 go(s,a,t);assert.equal(s.winner,0);
});
test('tisch: private Flotten, verbotene Doppelzüge und versenkte Schiffe',()=>{
 const s=create('ships'),f=randomFleet(),g=randomFleet();
 assert.throws(()=>play(s,0,{kind:'fleet',fleet:f.map(()=>[1,2])}));
 play(s,1,{kind:'fleet',fleet:g});play(s,0,{kind:'fleet',fleet:f});
 assert.equal(view(s,0).fleets,undefined);assert.deepEqual(view(s,0).own,f);
 assert.deepEqual(view(s,1).own,g);assert.deepEqual(view(s,0).sunk,[[],[]]);
 go(s,-1,g[0][0]);assert.throws(()=>go(s,-1,g[0][0]));
 for(const i of g.flat().slice(1))go(s,-1,i);
 assert.equal(s.winner,0);assert.equal(view(s,0).sunk[0].length,10);
});

test('acht verdeckte Karten, nur die eigene bleibt geheim, Reihenfolge und Ende',()=>{
 const s=create('who',8);
 for(let i=7;i>=0;i--){
  play(s,i,{kind:'assign',text:'Person '+(1+i)%8});
  assert.throws(()=>play(s,i,{kind:'assign',text:'nochmal'}));
 }
 for(let i=0;i<8;i++){
  const v=view(s,i);assert.equal(v.cards[i],'');
  assert.equal(v.identities,undefined);assert.ok(!JSON.stringify(v).includes('Person '+i));
  assert.equal(v.cards.filter(Boolean).length,7);
 }
 assert.throws(()=>play(s,0,{kind:'reply',reply:'solved'}));
 play(s,7,{kind:'reply',reply:'yes'});assert.equal(s.turn,0);
 play(s,7,{kind:'reply',reply:'no'});assert.equal(s.turn,1);
 for(let i=0;i<8;i++)play(s,i,{kind:'reply',reply:'solved'});
 assert.equal(s.winner,1);assert.equal(view(s,7).cards[7],'Person 7');
});
test('Zufallskarten ohne Wiederholung und große Spielpläne',()=>{
 for(const n of [6,7,8]){
  const who=create('who',n,1,false,true);
  assert.equal(new Set(who.identities).size,n);assert.ok(who.ready.every(Boolean));
  const s=create('race',n,3,true);assert.equal(trackInfo(s).total,80);
  assert.equal(s.board.flat().length,4*n);
 }
});

test('Bretter: Abstände, Reihenfolge, Einmündung und alle vier Zielfelder',()=>{
 for(let n=2;n<=8;n++)for(const t of maps.keys()){
  const s=create('race',n,t),{step,total,starts,stations}=trackInfo(s);
  const {loop,arms,unit}=layout(s);
  assert.equal(total,[40,60,80,80,40,60,80,48,60,40,60,80,40,60,80,40,60,80,40,60,80][s.track]);assert.ok(stations>=n);
  assert.equal(loop.length,total);
  const cells=loop.concat(arms.flatMap(x=>[...x.lane,...x.yard]));
  const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b)/unit;
  for(const [i,pt] of cells.entries()){
   assert.ok(pt.every(x=>x>=unit*.45&&100-x>=unit*.45));
   for(const other of cells.slice(i+1))assert.ok(distance(pt,other)>.94);
  }
  for(const [i,pt] of loop.entries())assert.ok(distance(pt,loop[(i+1)%total])<1.3);
  for(const [k,{p,gate,lane}] of arms.entries()){
   // Each goal is a single straight line from the gate towards the centre.
   for(const [j,pt] of lane.entries()){
    assert.ok(Math.abs(distance(gate,pt)-(j+1))<1e-6);
    assert.ok(Math.abs(distance(gate,[50,50])-distance(pt,[50,50])-(j+1))<1e-6);
   }
   const yard=arms[k].yard;
   assert.equal(yard[0][1],yard[1][1]);
   assert.equal(yard[0][0],yard[2][0]);
   assert.ok(distance(yard[0],[50,50])>3);
   if(p<0)continue;
   assert.equal(starts[p],k*step);
   assert.deepEqual(loop[trackCell(s,p,total-1)],gate);
   assert.ok(distance(gate,lane[0])<1.001);
   for(let j=0;j<4;j++)assert.equal(trackCell(s,p,total+j),total+p*4+j);
  }
 }
});
test('Startwurf mit Gleichstand, Räumpflicht, Sechs und genaues Ziel',()=>{
 const s=create('race',3),{total}=trackInfo(s),dice=[2,5,5,3,6];
 firstRoll(s,()=>dice.shift());assert.equal(s.turn,2);
 roll(s,6);go(s,0,0);roll(s,6);assert.deepEqual(moves(s),[[0,6]]);go(s,0,6);
 roll(s,6);assert.deepEqual(moves(s),[[1,0],[2,0],[3,0]]);go(s,1,0);roll(s,1);assert.deepEqual(moves(s),[[1,1]]);go(s,1,1);
 s.board[0]=[total-1,total,total+2,total+3];roll(s,2);go(s,0,total+1);assert.equal(s.winner,null);assert.deepEqual(s.order,[0]);assert.equal(s.turn,1);
 const t=create('race');t.board[0]=[total-1,total,total+1,total+2];roll(t,5);assert.equal(t.turn,1);
 t.board[1].fill(-1);roll(t,1);roll(t,1);roll(t,1);assert.equal(t.turn,0);
});
test('Schach: 50 und 75 Züge, Matt geht vor',()=>{
 const s=create('chess');assert.throws(()=>play(s,0,{kind:'claim'}));
 for(const half of [99,149]){
  s.fen='4k3/8/8/8/8/8/8/4K2R w - - '+half+' 1';s.turn=0;
  chess(s,'h1','h2');assert.equal(s.winner,half===99?null:-1);
  assert.equal(s.claim,'50-Züge-Regel');
 }
 const m=create('chess');m.fen='7k/8/5KQ1/8/8/8/8/8 w - - 149 1';chess(m,'g6','g7');assert.equal(m.winner,0);
});
test('Sternhalma: Gegner zählt nicht zum Sieg, Tausch bei voller Spitze',()=>{
 const s=create('halma'),end=goal(s,0);s.board.fill(-1);
 const [a,t]=end.filter(i=>star[i][1]===5);
 const before=i=>star.findIndex(([q,r])=>q===star[i][0]&&r===4);
 end.forEach(i=>s.board[i]=0);s.board[t]=1;s.board[a]=-1;s.board[before(a)]=s.board[before(t)]=0;
 go(s,before(a),a);assert.equal(s.winner,null);
 s.turn=0;go(s,before(t),t);assert.equal(s.winner,0);assert.equal(s.board[before(t)],1);
});
test('Feldzahlen und Material aller Duellbretter',()=>{
 for(const [name,n] of [['chess',64],['draughts',64],['mill',24],['halma',121]]){
  const s=create(name);assert.equal(board(s).match(/data-cell=/g).length,n);
  if(name==='draughts')for(const p of [0,1])assert.equal(s.board.filter(v=>v===p).length,12);
  if(name==='mill')assert.deepEqual(s.left,[9,9]);
  if(name==='chess')assert.equal(s.fen.split(' ')[0].match(/[a-z]/gi).length,32);
 }
 assert.equal(randomFleet().flat().length,30);
});

test('Sieben verschiedene Pläne je Größe, alle bis ins Ziel spielbar',()=>{
 for(const seats of [4,6,8]){
  const plans=maps.filter(m=>m.seats===seats);
  assert.equal(plans.length,7);assert.equal(new Set(plans.map(m=>m.theme)).size,7);
 }
 let seed=565;
 const dice=()=>1+((seed=(seed*16807)%2147483647)%6);
 for(const [i,{seats,theme}] of maps.entries())for(const safe of [false,true]){
  const s=create('race',seats,i,safe);
  assert.equal(trackInfo(s).theme,theme);
  for(let turn=0;turn<4000&&s.winner===null;turn++){
   roll(s,dice());
   if(s.die)go(s,...moves(s)[0]);
  }
  assert.ok(s.winner>=0&&s.winner!==null);
  const total=trackInfo(s).total;
  assert.equal(s.winner,s.order[0]);
  assert.equal(s.order.length,seats);
  assert.equal(new Set(s.order).size,seats);
  for(const p of s.order.slice(0,-1)){
   assert.deepEqual([...s.board[p]].sort((a,b)=>a-b),[total,total+1,total+2,total+3]);
  }
 }
});
const battle=mode=>{
 const s=create('ships',2,0,false,false,mode);
 for(const p of [0,1])play(s,p,{kind:'fleet',fleet:randomFleet(mode)});
 return s;
};
test('Schiffe: Überlappung, Seitenabstand und diagonaler Kontakt je Variante',()=>{
 for(const [i,v] of navies.entries()){
  assert.equal(fits([[11,12]],[12,13],i),false);
  assert.equal(fits([[11,12]],[21,22],i),i>=2);
  assert.equal(fits([[11,12]],[23,24],i),i!==0);
  assert.ok(fits([[11,12]],[14,15],i));
  const s=battle(i);
  assert.deepEqual(s.fleets[0].map(x=>x.length),v.sizes);
  assert.equal(s.fleets[1].flat().length,[30,24,17,17][i]);
  assert.throws(()=>play(s,0,{kind:'fleet',fleet:randomFleet(i)}));
  assert.equal(view(s,1).fleets,undefined);assert.deepEqual(view(s,1).own,s.fleets[1]);
  const invalid=create('ships',2,0,false,false,i);
  const f=randomFleet(i);f[0]=[9,10,11,12,13];
  assert.throws(()=>play(invalid,0,{kind:'fleet',fleet:f}));
  assert.throws(()=>play(invalid,0,{kind:'move',from:-1,to:0}));
 }
});
test('Schiffe: Treffer, Fehlschuss, Zugwechsel und versteckte Positionen',()=>{
 for(const i of [0,1,2]){
  const s=battle(i),enemy=s.fleets[1],j=enemy[0][0];
  go(s,-1,j);assert.equal(s.turn,i===2?1:0);
  assert.equal(s.log[0][1].includes('Flugzeugträger'),i===2);
  assert.deepEqual(view(s,0).hits[0],[j]);assert.deepEqual(view(s,0).sunk[0],[]);
  const water=Array.from({length:100},(_,j)=>j).find(j=>!s.fleets[1-s.turn].flat().includes(j));
  go(s,-1,water);assert.equal(s.turn,i===2?0:1);
  while(s.winner===null){
   const t=s.turn;
   go(s,-1,s.fleets[1-t].flat().find(j=>!s.shots[t].includes(j)));
  }
  const winner=i===2?0:1;
  assert.equal(s.winner,winner);assert.equal(view(s,winner).sunk[winner].length,navies[i].sizes.length);
 }
});
test('Salve: gemeinsam auswerten, Sinken verringert nächste Salve, keine Teilzüge',()=>{
 const s=battle(3),fire=targets=>play(s,s.turn,{kind:'salvo',targets});
 assert.throws(()=>go(s,-1,3));
 for(const bad of [[1,2,3],[0,0,1,2,3],[0,1,2,3,100],[0,1,2,3,4,5]])assert.throws(()=>fire(bad));
 assert.deepEqual(s.shots,[[],[]]);fire(s.fleets[1][0]);
 assert.equal(s.turn,1);assert.equal(shotCount(view(s,1)),4);
 assert.throws(()=>fire(s.fleets[0][0]));
 while(s.winner===null){
  const t=s.turn,available=Array.from({length:100},(_,i)=>i);
  const order=[...new Set([...s.fleets[1-t].flat(),...available])];
  fire(order.filter(j=>!s.shots[t].includes(j)).slice(0,shotCount(view(s,t))));
 }
 assert.equal(s.winner,0);assert.equal(view(s,0).sunk[0].length,5);
});

test('Bretter: Zugpflicht und keine Züge auf belegte eigene Felder',()=>{
 for(const i of maps.keys()){
  const s=create('race',maps[i].seats,i),{total}=trackInfo(s);
  s.board[0]=[0,4,total+2,-1];roll(s,4);
  assert.deepEqual(moves(s),[[1,8]]);assert.throws(()=>go(s,0,4));go(s,1,8);
  assert.equal(s.turn,1);
 }
});
test('Mühle, Dame und Sternhalma: die gegnerische Seite darf keinen Zug ausführen',()=>{
 for(const type of ['mill','draughts','halma']){
  const s=create(type),[from,to]=moves(s)[0],before=structuredClone(s);
  assert.throws(()=>play(s,1,{kind:'move',from,to}));assert.deepEqual(s,before);
  go(s,from,to);assert.equal(s.turn,1);
 }
});

test('Die vier Fantasy-Karten behalten beim Vergrößern Motiv und Figurenzahl',()=>{
 for(const t of [9,12,15,18])for(const n of [4,6,8]){
  const s=create('race',n,t,true),{stations,theme}=trackInfo(s);
  assert.equal(stations,n);assert.equal(theme,maps[t].theme);
  const html=board(s);
  assert.equal(html.match(/class="sentinel"/g).length,4*n);
  assert.equal(html.match(/class="emblem"/g).length,n);
  assert.equal(html.match(/class="spot track [^"]*safe/g).length,n);
  assert.ok(html.includes('class="board race realm '+theme));
  assert.ok(html.includes('<polygon class="route"'));
 }
});

test('Würfel: 42 gleichwertige Bytes je Augenzahl und vier Ablehnungen',()=>{
 const counts=Array(6).fill(0);
 let next=0;
 const source={getRandomValues(a){a[0]=next++}};
 for(let i=0;i<252;i++)counts[fairRoll(source)-1]++;
 assert.deepEqual(counts,[42,42,42,42,42,42]);
 assert.equal(fairRoll(source),1);
 assert.equal(next,257);
});
test('Alle im Haus: drei Versuche, Einsetzen, Nachwurf und korrekter Zugwechsel',()=>{
 for(const [track,{seats}] of maps.entries()){
  const s=create('race',seats,track);
  assert.ok(s.board.flat().every(d=>d===-1));
  assert.throws(()=>roll(s,7)); assert.equal(s.die,0);
  for(const n of [1,2,3]){roll(s,n);assert.deepEqual(moves(s),[])}
  assert.equal(s.turn,1);assert.equal(s.attempt,0);
  roll(s,4);roll(s,5);assert.equal(s.attempt,2);
  roll(s,6);assert.equal(s.attempt,0);assert.equal(moves(s).length,4);
  go(s,3,0);assert.equal(s.turn,1);
  roll(s,1);go(s,3,1);assert.equal(s.turn,2%seats);
  s.board[s.turn][0]=trackInfo(s).total-9;
  roll(s,1);go(s,0,trackInfo(s).total-8);
  assert.equal(s.attempt,0);
 }
});

test('Drei Würfe bei blockiertem Ziel, ein Wurf bei einer Lücke',()=>{
 for(const n of [2,6,8])for(let finished=0;finished<=3;finished++){
  const s=create('race',n),{total}=trackInfo(s);
  for(let i=0;i<finished;i++)s.board[0][i]=total+3-i;
  roll(s,1);roll(s,2);assert.equal(s.turn,0);assert.equal(s.attempt,2);
  roll(s,6);assert.equal(s.die,6);assert.throws(()=>roll(s,1));
  go(s,3,0);roll(s,3);assert.throws(()=>roll(s,1));
  const t=create('race',n);t.board[0]=[total+2,-1,-1,-1];
  roll(t,2);assert.equal(t.turn,1);
  t.board[1]=[total+2,-1,-1,-1];roll(t,1);
  assert.throws(()=>roll(t,6));go(t,0,total+3);assert.equal(t.attempt,0);
 }
});

test('Nach dem Rauswurf der letzten aktiven Figur gibt es wieder drei Versuche',()=>{
 const s=create('race',2),{starts,total}=trackInfo(s);
 s.board[0][0]=starts[1]-1;
 s.board[1]=[0,-1,total+2,total+3];
 roll(s,1);go(s,0,starts[1]);assert.equal(s.board[1][0],-1);
 roll(s,5);roll(s,2);assert.equal(s.turn,1);assert.equal(s.attempt,2);
 roll(s,6);go(s,0,0);assert.equal(s.board[0][0],-1);assert.equal(s.attempt,0);
});

test('Platzierung nach einer Sechs, übersprungene Plätze und Abschluss der Partie',()=>{
 const s=create('race',4),{total}=trackInfo(s);
 const finish=(p,n)=>{
  assert.equal(s.turn,p);
  s.board[p]=[total-n,total+1,total+2,total+3];
  roll(s,n);go(s,0,total);
 };
 finish(0,6);
 assert.equal(s.winner,null);assert.equal(s.turn,1);
 assert.deepEqual(view(s,2).order,[0]);
 assert.throws(()=>play(s,0,{kind:'roll'},()=>6));
 roll(s,1);roll(s,2);roll(s,3);
 finish(2,1);assert.equal(s.winner,null);
 roll(s,2);roll(s,3);roll(s,1);assert.equal(s.turn,1);
 s.board[1][0]=1;roll(s,2);go(s,0,3);assert.equal(s.turn,3);
 finish(3,6);
 assert.deepEqual(s.order,[0,2,3,1]);assert.equal(s.winner,0);
 assert.throws(()=>roll(s,6));
 assert.deepEqual(create('race',4).order,[]);
});


test('Maskottchen folgen dem Weg vom Haus bis ins Ziel auf jedem Brett',()=>{
 for(const [t,{seats}] of maps.entries()){
  const s=create('race',seats,t),{total,starts}=trackInfo(s);
  const {loop,arms}=layout(s),arm=p=>arms.find(a=>a.p===p);
  const move=(n,to)=>{
   roll(s,n);const before=view(s,0);
   go(s,2,to);return racePath(before,view(s,0));
  };
  assert.deepEqual(move(6,0).path,[arm(0).yard[2],loop[starts[0]]]);
  s.board[0][2]=starts[1]-3;s.board[1][3]=0;
  const hit=move(3,starts[1]);
  assert.deepEqual(hit.victim,{key:'1-3',home:arm(1).yard[3]});
  assert.deepEqual(hit.path,loop.slice(starts[1]-3,starts[1]+1));
  assert.equal(s.turn,1);s.board[1][2]=total-2;
  const home=move(5,total+3);
  assert.ok(home.goal);
  assert.deepEqual(home.path,[loop[starts[1]-2],loop[starts[1]-1],...arm(1).lane]);
 }
});
test('Sitzkreis mit festen Plätzen, geschützten Namen und einzelnem Beitritt',()=>{
 assert.equal(new Set(suits).size,8);
 assert.equal(new Set(places.map(String)).size,8);
 for(let self=0;self<8;self++){
  assert.equal(seatFor(self,self),0);
  assert.equal(new Set(places.map((_,i)=>seatFor(i,self))).size,8);
  for(let i=0;i<8;i++)assert.equal((seatFor(i,self)+seatFor(self,0))%8,seatFor(i,0));
 }
 const players=places.map((_,i)=>({name:'<Gast '+i+'>',online:true}));
 for(let n=1;n<=8;n++){
  const circle=camp(players.slice(0,n),null,-1,players.slice(0,n-1).map(p=>p.name));
  assert.equal(circle.match(/class="cushion"/g).length,n);
  assert.equal(circle.match(/ arriving"/g).length,1);
  assert.ok(circle.includes('arriving" data-seat="'+(n-1)+'"'));
  assert.ok(!circle.includes('<Gast'));
 }
});
test('Wer bin ich? Reaktionen folgen bestätigten Antworten, eigene Karte bleibt geheim',()=>{
 const s=create('who',3,1,false,true);
 const players=places.slice(0,3).map((_,i)=>({name:'Gast '+i,online:true}));
 s.identities[0]='GeheimerBegriff';
 assert.ok(!camp(players,view(s,0),0).includes(s.identities[0]));
 for(const [reply,expected] of [['yes','yay'],['no','nay'],['solved','yay']]){
  const before=view(s,0);
  assert.throws(()=>play(s,s.turn,{kind:'reply',reply}));
  assert.deepEqual(view(s,0),before);
  play(s,(s.turn+2)%3,{kind:'reply',reply});
  assert.equal(moveSound(before,view(s,0),0),expected);
 }
 assert.deepEqual(s.order,[1]);
 assert.equal(view(s,0).cards[0],'');
 assert.equal(view(s,1).cards[1],s.identities[1]);
});

test('Schach · Remis vor dem dritten Auftreten nur auf korrekte Ankündigung',()=>{
 const s=create('chess');
 for(const [a,b] of [['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8'],['g1','f3'],['g8','f6'],['f3','g1']])chess(s,a,b);
 const fen=s.fen;
 assert.equal(view(s,1).claims[0].san,'Ng8');
 assert.throws(()=>play(s,1,{kind:'claim',intent:'e5'}));
 play(s,1,{kind:'claim',intent:'Ng8'});assert.equal(s.winner,-1);assert.equal(s.fen,fen);
});
test('Mühle · Remis nach dem zwanzigsten Zug ohne Mühle',()=>{
 const s=create('mill');s.left=[0,0];s.quiet=19;
 for(const i of [0,4,8])s.board[i]=0;
 for(const i of [10,14,20])s.board[i]=1;
 go(s,0,1);assert.equal(s.winner,-1);assert.match(s.reason,/20/);
});
test('Dame · fliegende Dame muss schlagen und darf hinter dem Stein landen',()=>{
 const s=create('draughts');s.board.fill(-1);s.board[56]=2;s.board[35]=1;
 assert.deepEqual(moves(s).map(m=>m[1]),[28,21,14,7]);assert.throws(()=>go(s,56,49));
 go(s,56,7);assert.equal(s.board[35],-1);assert.equal(s.winner,0);
});
test('Halma · freie Zielspitze erlaubt Verlassen ohne erzwungenen Tausch',()=>{
 const s=create('halma',5),end=goal(s,0);s.freeHalma=true;s.board.fill(-1);
 for(const i of end)s.board[i]=0;
 const exit=moves(s).find(([,j])=>!end.includes(j));assert.ok(exit);
 s.freeHalma=false;assert.ok(!moves(s).some(([,j])=>!end.includes(j)));
});
test('Salve · beide Dreierschiffe melden unterschiedliche Klassen',()=>{
 const s=battle(3),f=s.fleets[1];
 play(s,0,{kind:'salvo',targets:[f[2][0],f[3][0],...f[0].slice(0,3)]});
 const report=view(s,0).log.flat().join(' ');assert.match(report,/Kreuzer/);assert.match(report,/U-Boot/);
 assert.equal(view(s,0).fleets,undefined);assert.equal(s.turn,1);
});
