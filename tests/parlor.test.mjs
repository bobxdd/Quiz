import test from 'node:test';
import assert from 'node:assert/strict';
import {init,project,apply,variants} from '../docs/parlor.mjs';
const go=(s,key,extra={})=>apply(s,s.turn,{kind:'table',key,...extra});
test('private hands and rejected moves',()=>{
 const s=init('sparks',['A','B'],{});
 const v=project(s,0);
 assert.equal(v.hand.length,7);assert.equal(v.hands,undefined);assert.equal(typeof v.deck,'number');
 const before=structuredClone(s);
 assert.throws(()=>apply(s,1,{kind:'table',key:'draw'}));assert.throws(()=>go(s,'c99'));
 assert.deepEqual(s,before);
});
test('stack and challenge',()=>{
 const s=init('sparks',['A','B','C'],{stack:true,mixed:true,bluff:true});
 s.hands=[['◆+2','☀3'],['✦+4','◆2'],['☾2']];s.color='◆';
 go(s,'c0');assert.equal(s.owed,2);go(s,'c0',{choice:1});assert.equal(s.owed,6);
 go(s,'doubt');assert.equal(s.hands[1].length,5);assert.equal(s.owed,2);go(s,'draw');assert.equal(s.hands[2].length,3);
});
test('no deck leaks or lost cards across reshuffles',()=>{
 for(const r of Object.values(variants.sparks.presets)){
  const s=init('sparks',['A','B','C','D'],Object.fromEntries(r.map(x=>[x,true])));
  for(let i=0;i<2000&&s.winner===null;i++){
   const v=project(s,s.turn),key=v.o[0][0];
   go(s,key,{choice:v.choices[key]?.findIndex(Boolean),call:true});
   assert.equal(s.deck.length+s.pile.length+s.hands.flat().length,112);
  }
  assert.notEqual(s.winner,null);
 }
});

test('Mau-Mau: 32 Karten, Kette, Farbwahl und Strafkarten',()=>{
 const s=init('mau',['A','B','C'],{chain:true,call:true});
 assert.equal(s.deck.length,16);
 s.hands=[['♥7','♣B','♣9'],['♠7','♠B'],['♥10']];s.color='♥';
 go(s,'c0');go(s,'c0',{call:true});go(s,'draw');assert.equal(s.hands[2].length,5);
 go(s,'c0',{choice:2});assert.equal(s.color,'♦');assert.equal(s.hands[0].length,3);
});

test('Präsident: Paarzwang und neues Aufspiel',()=>{
 const s=init('president',['a','b','c']);s.hands=[['♥7','♣7','♠9'],['♥8','♠8','♣9'],['♣K']];
 go(s,'7-2');assert.throws(()=>go(s,'8-1'));go(s,'8-2');go(s,'pass');go(s,'pass');
 assert.equal(s.turn,1);assert.deepEqual(s.center,[]);
});

test('31 beendet sofort und kostet ein Leben',()=>{
 const s=init('swim',['A','B']);s.hands=[['♥A','♥K','♥10'],['♣7','♥9','♠8']];go(s,'keep');
 assert.deepEqual(s.points,[3,2]);assert.equal(s.results.length,2);
});

import {valid} from '../docs/stages.mjs';
test('Etappen: Joker schließen Lücken',()=>{
 assert.ok(valid(['♥1','♥2','✦★','♠4'],'F4'));
 assert.ok(!valid(['♥1','♥2','✦★','♠7'],'F4'));
});

import {meld} from '../docs/rummy.mjs';
test('Rommé: Ass hoch und tief, kein Rundlauf',()=>{
 assert.equal(meld(['♥A','♥2','♥3']),6);assert.equal(meld(['♥A','♥K','♥D']),31);
 assert.equal(meld(['♥A','♥K','♥2']),0);assert.equal(meld(['♥K','♣K','♠K','♦K']),40);
});

test('Durak: Trumpf schlägt Farbe und Nachziehen',()=>{
 const s=init('durak',['A','B']);s.turn=0;s.def=1;s.attack=0;s.trump='♥';s.hands=[['♣K','♠6'],['♥6','♣9']];
 go(s,'c0');assert.throws(()=>go(s,'c1'));go(s,'c0');go(s,'pass');assert.equal(s.turn,1);assert.equal(s.hands[1].length,6);
});

test('Peter: letztes Paar und Verlust',()=>{
 const s=init('peter',['A','B']);s.winner=null;s.turn=0;s.hands=[['♥K'],['♥K','♠P']];
 go(s,'pick0');assert.equal(s.winner,-1);assert.match(s.reason,/B hat/);
});

test('Bohnen: Tauschen braucht Zustimmung',()=>{
 const s=init('farm',['a','b','c']);go(s,'plant');go(s,'c0',{choice:1});go(s,'c1');go(s,'yes');
 assert.equal(s.hands[1].length,4);assert.equal(s.turn,1);
});

test('Reaktion: Treffer nur einmal',()=>{
 const s=init('flash',['A','B']);s.stacks[0].push('Feuer');go(s,'flip');go(s,'hit');assert.throws(()=>go(s,'hit'));
 apply(s,1,{kind:'table',key:'hit'});assert.equal(s.turn,1);
});

import {scores} from '../docs/yat.mjs';
test('Pasch und Straßen',()=>{
 assert.equal(scores([3,3,3,4,4])[8],25);assert.equal(scores([1,2,3,4,5])[10],40);assert.equal(scores([5,5,5,5,5])[11],50);
});

import {worth} from '../docs/tenk.mjs';
test('Zehntausend: nur wertbare Auswahl',()=>{assert.equal(worth([1,1,1,5]),1050);assert.equal(worth([1,3]),0);assert.equal(worth([1,2,3,4,5,6]),1500)});

import {evaluate} from '../docs/holdem.mjs';
test('Holdem: Wheel, Straight Flush, Chipbilanz',()=>{
 assert.ok(evaluate(['♥A','♥2','♥3','♥4','♥5'])>evaluate(['♥K','♣K','♠K','♦K','♠7']));
 const s=init('holdem',['A','B']);for(let i=0;i<8;i++)go(s,'call');
 assert.notEqual(s.winner,null);assert.equal(s.points[0]+s.points[1],200);
});

import {total} from '../docs/black.mjs';
test('Blackjack: flexible Asse',()=>{assert.equal(total(['♥A','♠A','♣9']),21);assert.equal(total(['♥A','♠A','♣K']),12)});

test('Farbenpfad: alle nutzen den Wurf, nur Werfer verliert Punkte',()=>{
 const s=init('rows',['A','B']);apply(s,0,{kind:'table',key:'roll'},()=>[1,2,3,4,5,6]);go(s,'pass');go(s,'mark0-3');go(s,'pass');assert.deepEqual(s.points,[-5,1]);
});

test('Gruft: Rollen und Türen verdeckt',()=>{
 const s=init('vault',['A','B','C']);assert.equal(project(s,1).guards,undefined);assert.throws(()=>go(s,'0-0'));go(s,'2-0');assert.equal(s.turn,2);
});

test('Wandelwald: Rückschub verboten',()=>{
 const s=init('maze',['A','B']);go(s,'0-1');go(s,'m0');assert.throws(()=>go(s,'2-1'));assert.equal(s.tiles.length,26);
});

test('Werwolf: Schutz und verdeckte Sicht',()=>{
 const s=init('wolves',['A','B','C','D','E']);s.role=['Wolf','Heiler','Seher','Dorf','Dorf'];
 for(const i of [3,3,0,1,1])go(s,String(i));
 assert.equal(s.alive.length,5);assert.ok(project(s,2).lines.includes('A · Wolf'));assert.ok(!project(s,3).lines.includes('A · Wolf'));
 for(const i of [1,0,0,0,0])go(s,String(i));assert.equal(s.winner,-1);
});

test('Schattenrat: Pattmechanik',()=>{
 const s=init('council',['A','B','C','D','E']);
 for(let i=0;i<3;i++){go(s,'4');for(let j=0;j<5;j++)go(s,'no')}
 assert.equal(s.deck.length,14);assert.equal(s.fail,0);
});

test('Mehrheit: verdeckt bis zur Auflösung',()=>{
 const s=init('majority',['a','b','c']);go(s,'1');go(s,'0');assert.deepEqual(project(s,2).lines,[]);go(s,'1');assert.deepEqual(s.points,[1,0,1]);
});

test('Stadt Land Fluss: Stopp und Wertung',()=>{
 const s=init('city',['A','B']);s.letter='B';
 go(s,'send',{texts:['Bonn','Brasilien','Bode']});assert.equal(project(s,1).freeze,true);
 apply(s,1,{kind:'table',key:'send',texts:['Berlin','Brasilien','']});go(s,'score');assert.deepEqual(s.points,[35,15]);
});

test('Wortpfade: Rollenansicht und Falle',()=>{
 const s=init('agents',['A','B','C','D']);assert.ok(project(s,2).grid.every(x=>!x[2]));
 go(s,'clue',{texts:['Feuerstein','2']});assert.equal(s.turn,2);go(s,String(s.map.indexOf(3)));assert.deepEqual(s.points,[0,1,0,1]);
});

test('Galgenmännchen: private Eingabe',()=>{
 const s=init('gallows',['A','B']);go(s,'set',{texts:['Ärger']});assert.equal(project(s,1).caption,'_ _ _ _ _');
 for(const k of 'ÄRGE')go(s,k);assert.equal(s.winner,-1);
});

test('Mondraster: verdeckte Werte und Abwurf',()=>{
 const s=init('moon',['A','B']);for(const k of ['m0','m1','m0','m1','draw'])go(s,k);
 assert.equal(project(s,1).center.length,0);go(s,'drop');assert.throws(()=>go(s,'m1'));go(s,'m2');assert.equal(s.turn,1);
});

test('Sternstich: alle Runden bis zum Schluss',()=>{
 const s=init('stars',['A','B','C','D']);
 for(let i=0;i<500&&s.winner===null;i++)go(s,project(s,s.turn).o[0][0]);
 assert.notEqual(s.winner,null);assert.equal(s.round,14);
});

import {legalSteps} from '../docs/backgammon.mjs';
test('Backgammon: Einsetzen, höherer Würfel und Ausspielen',()=>{
 const s=init('backgammon',['A','B']);s.board.fill(0);s.board[0]=1;s.off[0]=14;s.dice=[2,4];
 assert.deepEqual(legalSteps(s),[[0,25,4]]);
 s.bar[0]=1;s.board[22]=-2;assert.deepEqual(legalSteps(s),[[24,20,4]]);
});
test('Backgammon: Eröffnung',()=>{
 const s=init('backgammon',['A','B']);apply(s,0,{kind:'table',key:'roll'},()=>[1,6]);assert.equal(s.turn,1);go(s,'p0');go(s,'p6');assert.equal(s.board[6],-1);
});

test('Alle Tischgrößen starten mit gültiger und privater Ansicht',()=>{
 for(const [id,g] of Object.entries(variants))for(const n of g.info[1]){
  const s=init(id,Array.from({length:n},(_,i)=>'Platz '+i),{},true);
  assert.ok(s.winner!==null||project(s,s.turn).o.length,id);
  for(let i=0;i<n;i++){
   const v=project(s,i);
   for(const field of ['hands','roles','map','ballot','entries','word','cards','laws'])assert.equal(v[field],undefined,id+' '+field);
   assert.ok(!Array.isArray(v.deck));
  }
 }
});
test('Funkenflug: optionales Blatt und erzwungene gezogene Karte',()=>{
 const s=init('sparks',['A','B'],{force:true,noPortal:true});
 assert.equal(s.deck.length,93);s.color='☀';s.pile=['☀4'];s.hands[0]=['◆2'];s.deck.push('☀8');
 go(s,'draw');assert.throws(()=>go(s,'pass'));go(s,'c1');assert.equal(s.turn,1);
});
test('Rommé: zwei Vormerkungen, Joker und Schlussabwurf',()=>{
 const s=init('rummy',['A','B']);s.hands[0]=['♥7','♥8','♥9','♣K','♠K','✦★'];s.deck.push('♠7');go(s,'draw');
 for(const k of ['c0','c1','c2','meld'])go(s,k);
 assert.throws(()=>go(s,'discard'));
 for(const k of ['c0','c1','c2','meld','c0','discard'])go(s,k);
 assert.equal(s.winner,0);assert.equal(s.groups.length,2);
});
test('Runenpfad: zehn abgeschlossene Etappen',()=>{
 const s=init('stages',['A','B']);
 for(let i=0;i<10;i++){
  const cards=[3,4,5,4,5,6,5,6,7,8][i];s.turn=0;
  s.hands[0]=Array.from({length:cards},(_,j)=>[0,3,6].includes(i)?'♥8':'♥'+(j+1));
  go(s,'draw');for(let j=0;j<cards;j++)go(s,'c'+j);
  go(s,'meld0');go(s,'c0');go(s,'discard');
 }
 assert.equal(s.winner,0);assert.equal(project(s,0).o.length,0);
});
test('Zehntausend: Fehlwurf und letzte Gegenrunde',()=>{
 const s=init('tenk',['A','B']);s.points[0]=9900;
 apply(s,0,{kind:'table',key:'roll'},()=>[1,2,2,3,4,6]);go(s,'c0');go(s,'bank');
 assert.equal(s.winner,null);apply(s,1,{kind:'table',key:'roll'},()=>[2,2,3,4,6,6]);assert.equal(s.winner,0);
});
test('Backgammon: jeder mögliche erste Wurf erlaubt zwei Teilzüge',()=>{
 const s=init('backgammon',['A','B']);
 for(let x=1;x<=6;x++)for(let y=1;y<x;y++){
  const g=structuredClone(s);apply(g,0,{kind:'table',key:'roll'},()=>[x,y]);
  const m=g.moves[0];go(g,'p'+m[0]);go(g,'p'+m[1]);assert.ok(g.moves.length);assert.equal(g.turn,0);
 }
});
