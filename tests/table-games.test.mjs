import test from 'node:test';
import assert from 'node:assert/strict';
import {create,play,view,moves,trackInfo,trackCell,safeCell,randomFleet,goal,star,tips} from '../docs/table-rules.mjs';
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
 assert.equal(rpt.winner,-1);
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
 for(const safe of [true,false])for(const n of [2,3,4,5,6,7,8])for(const track of [0,1,2,3]){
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
 roll(s,2);roll(s,2);roll(s,3);assert.equal(s.turn,1);
 roll(s,6);assert.throws(()=>roll(s,6));go(s,0,0);assert.equal(s.turn,1);
 roll(s,1);go(s,0,1);assert.equal(s.turn,0);
 s.board[0]=[total-1,total+1,total+2,total+3];
 roll(s,1);go(s,0,total);assert.equal(s.winner,0);
});
test('tisch: Halma Stern, Sprungketten und Sieg',()=>{
 assert.equal(star.length,121);assert.deepEqual(tips.map(a=>a.length),[10,10,10,10,10,10]);
 assert.throws(()=>create('halma',5));
 for(const n of [2,3,4,6]){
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
  const s=create('race',n,3,true);assert.equal(trackInfo(s).total,n*14);
  assert.equal(s.board.flat().length,4*n);
 }
});
