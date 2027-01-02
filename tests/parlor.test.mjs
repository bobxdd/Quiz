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
   assert.equal(s.deck.length+s.pile.length+s.hands.flat().length,112-(s.rules.noPortal?4:0)+(s.rules.launcher?6:0));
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
  go(s,'meld0');go(s,'c0');go(s,s.hands[0][0]==='✦⊘'?'skip1':'discard');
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

import {shelves,labels,gallery} from '../docs/gallery.mjs';
import {cover} from '../docs/covers.mjs';
test('Katalog: alle neuen Tische haben eigene Cover und genau einen Platz',()=>{
 const ids=Object.keys(variants),shelf=Object.values(shelves).flatMap(x=>x[1]);
 assert.equal(new Set(shelf).size,33);assert.equal(shelf.length,33);
 assert.equal(new Set(ids.map(cover)).size,26);
 for(const id of ids){assert.ok(labels[id]);assert.ok(shelf.includes(id));assert.ok(!cover(id).includes('undefined'))}
});
test('Farben: 500er-Ziel und Joker zu 50',()=>{
 const s=init('sparks',['A','B'],{score:true,noPortal:true});s.color='☀';s.hands=[['☀1'],['✦✦']];s.points[0]=400;go(s,'c0');
 assert.equal(s.points[0],450);assert.equal(s.winner,null);
 s.color='☀';s.hands=[['☀1'],['✦✦']];go(s,'c0');assert.equal(s.winner,0);
});
test('Werfer: Farbreihe ablegen und Druckzahl kontrollieren',()=>{
 const s=init('sparks',['A','B'],{launcher:true});s.color='◆';s.hands=[['◆Alle','◆5','☀8'],['◆+2','☀1']];
 go(s,'c0');assert.deepEqual(s.hands[0],['☀8']);go(s,'c0');assert.equal(s.owed,2);go(s,'draw');assert.equal(s.turn,1);assert.equal(s.owed,0);
});
test('Letzte Mau-Mau-Ansage',()=>{
 const s=init('mau',['A','B'],{last:true});s.color='♣';s.hands[0]=['♣K'];go(s,'c0');assert.equal(s.hands[0].length,2);
});
test('Präsident kann die Rückgabe frei wählen',()=>{
 const s=init('president',['A','B','C'],{choose:true});s.hands=[['♥7'],['♣8'],['♣7']];go(s,'7-1');go(s,'8-1');
 const initial=s.hands[0].slice(0,2);go(s,'c0');go(s,'c0');assert.ok(initial.every(c=>s.hands[2].includes(c)));assert.equal(s.turn,2);
});
test('Schwimmen: drei Asse optional mit 30,5',()=>{
 const s=init('swim',['A','B'],{noFire:true});s.hands=[['♥A','♠A','♦A'],['♣K','♥10','♦B']];go(s,'keep');assert.match(project(s,0).caption,/30.5/);
});
test('Aussetzen blockiert die Ablage für den Folgezug',()=>{
 const s=init('stages',['A','B','C']);s.deck.push('✦⊘');go(s,'draw');go(s,'c10');go(s,'skip1');assert.equal(s.turn,2);assert.throws(()=>go(s,'open'));
});
test('Rommé: wählbare 31er-Erstmeldung',()=>{
 const s=init('rummy',['A','B'],{low:true});s.hands[0]=['♣A','♣K','♣D'];go(s,'draw');for(const k of ['c0','c1','c2','meld'])go(s,k);assert.equal(s.open[0],true);
});
test('Durak: offene Trumpfkarte und erste Grenze',()=>{
 const s=init('durak',['A','B'],{firstFive:true});assert.equal(s.limit,5);assert.ok(project(s,1).caption.includes(s.deck[0]));
});
test('Kurzer Peter hat höchstens acht Paare',()=>{
 const s=init('peter',['A','B','C'],{short:true});assert.ok(s.hands.flat().length<=17);assert.equal(s.hands.flat().filter(c=>c==='♠P').length,1);
});
test('Bohnen können nur nach beiderseitiger Zustimmung verschenkt werden',()=>{
 const s=init('farm',['A','B','C']);go(s,'plant');go(s,'second');go(s,'c0',{choice:1});go(s,'gift');go(s,'yes');assert.equal(s.hands[1].length,5);assert.equal(s.fields[1].flat().length,1);
});
test('Blitzkarte verlangt zwei Reaktionen',()=>{
 const s=init('flash',['A','B'],{double:true});s.stacks[0].push('Blitz');go(s,'flip');go(s,'hit');assert.deepEqual(s.hits,[]);go(s,'hit');assert.deepEqual(s.hits,[0]);
});
test('Zusätzlicher Pasch und Einstiegsgrenze',()=>{
 const s=init('yat',['A','B'],{joker:true});s.sheet[0][11]=50;s.tries=1;s.dice=[2,2,2,2,2];go(s,'score8');assert.equal(s.points[0],75);
 const t=init('tenk',['A','B'],{entry:true});t.dice=[1,3,6,6,2,4];go(t,'c0');assert.throws(()=>go(t,'bank'));
});
test('Poker: drei verschieden hohe Einsätze mit Hauptpot, Nebenpot, Rückgabe',()=>{
 const s=init('holdem',['A','B','C'],{nl:true});
 Object.assign(s,{points:[20,50,100],price:0,turn:2,bets:[0,0,0],paid:[0,0,0],pot:0,center:['♣2','♦4','♥6','♣8','♦10'],hands:[['♣A','♥A'],['♣K','♦K'],['♣D','♥D']]});
 go(s,'all');go(s,'call');go(s,'call');assert.deepEqual(s.points,[60,60,50]);assert.equal(s.winner,0);
});
test('Poker: kurze Erhöhung eröffnet keine volle Setzrunde',()=>{
 const s=init('holdem',['A','B','C'],{nl:true});const i=s.turn;
 go(s,'raise',{texts:['10']});go(s,'call');s.points[s.turn]=14-s.bets[s.turn];go(s,'all');assert.equal(s.turn,i);assert.throws(()=>go(s,'raise',{texts:['22']}));
});
test('Blackjack: Versicherung gleicht Verlust gegen Bank-Blackjack aus',()=>{
 const s=init('black',['A','B'],{insurance:true});s.deck=['♥A','♠K','♣3','♠4','♥5','♥6'];go(s,'bet10');go(s,'bet10');go(s,'yes');go(s,'no');assert.deepEqual(s.points,[100,90]);
});
test('Beide Plätze dürfen mit derselben weißen Summe schließen',()=>{
 const s=init('rows',['A','B']);s.rows.forEach(r=>r[0]=[2,3,4,5]);apply(s,0,{kind:'table',key:'roll'},()=>[6,6,1,1,1,1]);go(s,'mark0-12');go(s,'mark0-12');assert.ok(s.locked[0]);
});
test('Gruft: geöffnete Tür behält ihre Nummer',()=>{
 const s=init('vault',['A','B','C']);s.hands[1].fill('Staub');go(s,'1-2');go(s,'0-0');assert.throws(()=>go(s,'1-2'));assert.ok(project(s,0).o.some(([k])=>k==='1-4'));
});
test('Labyrinth: Reserve und Heimatziel werden angezeigt',()=>{
 const s=init('maze',['A','B']);s.goals[0]=[];s.tiles[25].symbol='★';assert.match(project(s,0).caption,/oben links.*★/);
});
test('Werwolf: Schutz darf optional nicht wiederholt werden',()=>{
 const s=init('wolves',['A','B','C','D','E']);s.role[0]='Heiler';s.protected=1;assert.throws(()=>go(s,'1'));assert.throws(()=>go(s,'0'));
});
test('Rat: zurückgewiesenes Veto lässt nur noch die Sachentscheidung zu',()=>{
 const s=init('council',['A','B','C','D','E']);s.count.Schatten=3;s.roles[1]='Licht';go(s,'1');for(let i=0;i<5;i++)go(s,'yes');go(s,'0');go(s,'veto');go(s,'no');assert.throws(()=>go(s,'veto'));go(s,'0');assert.equal(s.turn,1);
});
test('Mehrheitsserie und einfache Stadtwertung',()=>{
 const s=init('majority',['a','b','c'],{streak:true});for(const k of ['1','1','0','next','0','1','0'])go(s,k);assert.deepEqual(s.points,[3,1,1]);
 const t=init('city',['a','b'],{simple:true},true);t.letter='B';go(t,'send',{texts:['Berlin','','']});go(t,'send',{texts:['','','']});go(t,'score');assert.equal(t.points[0],10);
});
test('Wortspiele: Nullhinweis und ganze Lösung',()=>{
 const s=init('agents',['A','B','C','D']);go(s,'clue',{texts:['Wolkenlos','0']});assert.equal(s.left,16);
 const t=init('gallows',['A','B']);go(t,'set',{texts:['Rote Karte']});go(t,'guess',{texts:['rote karte']});assert.equal(t.winner,-1);
});
test('Raster: höchste offene Startsumme beginnt',()=>{
 const s=init('moon',['A','B'],{high:true});s.cards[0].fill(1);s.cards[1].fill(7);for(const k of ['m0','m1','m0','m1'])go(s,k);assert.equal(s.turn,1);
});
test('Stichansage sperrt die passende Endsumme ab Runde zwei',()=>{
 const s=init('stars',['A','B','C'],{strict:true});s.round=2;go(s,'b1');go(s,'b1');assert.throws(()=>go(s,'b0'));
});
test('Teilzug zurücknehmen stellt Würfel und Position wieder her',()=>{
 const s=init('backgammon',['A','B'],{undo:true});const b=s.board.slice();apply(s,0,{kind:'table',key:'roll'},()=>[6,1]);const [x,y]=s.moves[0];go(s,'p'+x);go(s,'p'+y);go(s,'undo');assert.deepEqual(s.board,b);assert.deepEqual(s.dice,[6,1]);
});

import {categories} from '../docs/city.mjs';
import {setup} from '../docs/parlor.mjs';
const room=(type,n,rules={})=>init(type,'ABCDEFGH'.slice(0,n).split(''),rules);
const keys=s=>project(s,s.turn).o.map(([k])=>k);
test('Kategorien gelten in jeder Runde, sind eindeutig, begrenzt und maskiert',()=>{
 const rules={fields:[' Kostüm  Idee ','<Tier>']};
 assert.deepEqual(categories(rules),['Kostüm Idee','<Tier>']);
 assert.ok(!setup('city',rules,false).includes('<Tier>'));
 assert.ok(!setup('city',rules,false).includes('data-remove-field'));
 for(const fields of [[],['ä','a\u0308'],['a',' A '],[' '],['a'.repeat(37)],Array.from({length:25},(_,i)=>String(i))])
  assert.throws(()=>room('city',2,{fields}));
 const s=room('city',2,rules);
 for(let round=1;round<=5;round++){
  assert.deepEqual(project(s,1).inputs,['Kostüm Idee','<Tier>']);
  assert.throws(()=>go(s,'send',{texts:['A']}));
  go(s,'send',{texts:[s.letter+'x',s.letter+'y']});
  assert.equal(project(s,1).freeze,true);
  apply(s,1,{kind:'table',key:'send',texts:[s.letter+'x','']});
  go(s,'score');
 }
 assert.deepEqual(s.points,[125,25]);
});
test('Rommé · König-Ass-Zwei, offener Zug und Rücknahme',()=>{
 const s=room('rummy',2,{strict:true});
 s.hands[0]=['♥K','♥A','♠K','♣K','♦K','♠9'];s.pile=['♥2'];
 go(s,'open');go(s,'c0');assert.throws(()=>go(s,'discard'));
 go(s,'c1');go(s,'c6');go(s,'meld0');
 go(s,'c0');go(s,'c1');go(s,'c2');go(s,'meld0');
 assert.equal(s.groups[0].score,23);assert.ok(s.open[0]);
 go(s,'return');assert.equal(s.groups.length,0);assert.equal(s.pile.at(-1),'♥2');assert.equal(s.turn,1);
});
test('Rommé · Positionen, Rücktausch und Minderheit von Jokern',()=>{
 const s=room('rummy',2,{strict:true});
 s.open[0]=true;s.hands[0]=['♥3','✦★','✦★','♥6','♥4','♠9'];go(s,'draw');
 for(const k of ['c0','c1','c2','c3'])go(s,k);
 assert.ok(!keys(s).includes('meld0'));go(s,'c2');go(s,'c4');go(s,'meld0');
 assert.deepEqual(s.groups[0].cards,['♥3','♥4','✦★','♥6']);
 s.hands[0][0]='♥5';go(s,'c0');go(s,'get0');go(s,'c1');assert.ok(!keys(s).includes('discard'));
 go(s,'reset');assert.equal(s.groups.length,0);
});
test('Rommé · Hand-Rommé unter 40, letzter Joker und Wertung',()=>{
 const s=room('rummy',3,{strict:true});
 s.hands=[['♥A','♥2','♥3','♠A','♠2','♠3','♣A','♣2','♣3','♦A','♦2','♦3','♦4'],['♠K'],Array(10).fill('♣A')];
 s.open[1]=true;s.deck.push('✦★');go(s,'draw');
 for(const n of [3,3,3,4]){for(let i=0;i<n;i++)go(s,'c'+i);go(s,'meld0')}
 go(s,'c0');go(s,'discard');assert.deepEqual(s.points,[8,3,-1]);
});
test('Bohnen · exakte Karte, Ernteschutz und weitere Geschäfte',()=>{
 const s=room('farm',3,{trades:true});
 s.stage=1;s.hands[0]=['♥Rot','♣Wald','♥Rot'];s.fields[0]=[['♥Rot'],['♣Wald','♣Wald']];
 assert.throws(()=>go(s,'crop0'));go(s,'c2',{choice:1});go(s,'gift');go(s,'yes');
 assert.deepEqual(s.hands[0],['♥Rot','♣Wald']);assert.equal(s.stage,1);assert.equal(s.turn,0);
});
test('Rat · geheime Vorschau, Amtsgrenzen und drei gescheiterte Wahlen',()=>{
 const s=room('council',6,{scout:true});s.count.Schatten=1;s.deck.fill('Schatten');
 go(s,'2');for(let i=0;i<6;i++)go(s,'yes');
 go(s,'0');go(s,'0');assert.match(project(s,0).lines.join(' '),/Als Nächstes/);
 assert.doesNotMatch(project(s,2).lines.join(' '),/Als Nächstes/);go(s,'continue');
 assert.throws(()=>go(s,'0'));assert.throws(()=>go(s,'2'));
 for(let i=0;i<3;i++){go(s,keys(s)[0]);for(let j=0;j<6;j++)go(s,'no')}
 assert.equal(s.last,null);assert.equal(s.former,null);assert.equal(s.fail,0);assert.equal(s.count.Schatten,3);
});
test('Gruft · vierte Runde endet ohne fünfte Verteilung',()=>{
 const s=room('vault',3);s.size=2;s.opens=2;s.hands[1]=['Staub','Staub'];
 go(s,'1-0');assert.notEqual(s.winner,null);assert.equal(s.size,2);
 assert.match(project(s,0).lines.join(' '),/Runde 4 \/ 4/);
});
test('Mehrheit · freie Antworten bleiben geheim, stärkste Gruppe gewinnt',()=>{
 const s=room('majority',4,{mix:true});s.questions[0]='Welche Farbe';
 assert.throws(()=>go(s,'answer',{texts:[' ']}));
 go(s,'answer',{texts:[' Purpur ']});assert.ok(!JSON.stringify(project(s,1)).includes('purpur'));
 for(const word of ['purpur','rot','grün'])go(s,'answer',{texts:[word]});
 assert.deepEqual(s.points,[1,1,0,0]);
});
test('Werwolf · Stichwahl ist auf Gleichplatzierte beschränkt',()=>{
 const s=room('wolves',5,{runoff:true});s.night=false;
 for(const k of ['1','0','0','1','2'])go(s,k);
 assert.deepEqual(s.runoff,[0,1]);assert.deepEqual(keys(s),['1']);assert.throws(()=>go(s,'2'));
});
test('Schwarzer Peter · alle abgelegten Paare sind sichtbar',()=>{
 const s=room('peter',5);assert.equal(s.hands.flat().length+2*s.pairs.length,31);
 if(s.winner===null)go(s,'pick0');
 assert.equal(s.hands.flat().length+2*s.pairs.length,31);assert.equal(project(s,2).lines[0],project(s,3).lines[0]);
});
test('Durak · erster Angreifer hat Vorrang, Trumpfsechs darf nur einmal getauscht werden',()=>{
 const s=room('durak',4,{six:true});s.turn=s.attack=s.exchange=0;s.def=1;s.trump='♥';
 s.hands[0]=['♥6','♣7'];s.deck[0]='♥K';s.hands[1]=['♣8','♦9'];
 go(s,'swap');assert.equal(s.deck[0],'♥6');assert.throws(()=>go(s,'swap'));
 go(s,'c1');go(s,'c0');assert.equal(s.turn,0);
});
test('Blackjack · Aufgabe gibt die Hälfte zurück und ist nach Split gesperrt',()=>{
 const s=room('black',2,{surrender:true,tens:true});s.deck.splice(0,6,'♣K','♠8','♦D','♥K','♣8','♠8');
 go(s,'bet10');go(s,'bet10');assert.ok(keys(s).includes('split'));go(s,'surrender');
 s.deck.push('♥3','♣3');go(s,'split');assert.throws(()=>go(s,'surrender'));go(s,'stand');go(s,'stand');
 assert.equal(s.points[0],95);
});
test('Backgammon · beide zulässigen Würfel zum Ausspielen wählbar',()=>{
 const s=room('backgammon',2);s.board.fill(0);s.board[0]=2;s.off[0]=13;s.starting=false;
 apply(s,0,{kind:'table',key:'roll'},()=>[2,5]);go(s,'p0');
 assert.ok(keys(s).includes('off2')&&keys(s).includes('off5'));go(s,'off2');assert.deepEqual(s.dice,[5]);
});
test('Wortpfade · freier Hinweis und verbotene Brettwörter',()=>{
 const s=room('agents',4);assert.throws(()=>go(s,'clue',{texts:[s.words[0],'*']}));
 go(s,'clue',{texts:['Wolkenkratzertraum','*']});assert.equal(s.left,16);
});
test('Sternstich · nach Mond und Stern keine Bedienpflicht',()=>{
 const s=room('stars',4);s.bid.fill(0);s.trick=[[1,'☾−'],[2,'✦+'],[3,'♣1']];s.hands[0]=['♣4','♥3'];assert.deepEqual(keys(s),['c0','c1']);
});
test('Waldreflex · die zweite Reaktion eines leeren Platzes gewinnt nicht',()=>{
 const s=room('flash',3);s.match=true;s.center=['Feuer'];s.stacks[1]=[];
 go(s,'hit');apply(s,1,{kind:'table',key:'hit'});assert.equal(s.winner,null);
});
test('Wandelwald · zwölf verschiedene Runen bei jeder Tischgröße',()=>{
 for(const n of [2,3,4]){const s=room('maze',n,{all:true});assert.equal(new Set(s.goals.flat()).size,12);assert.ok(s.goals.every(g=>g.length===12/n))}
});
test('Farbenpfad · gesperrte Würfel entfallen',()=>{
 const s=room('rows',3);s.locked[1]=true;
 apply(s,0,{kind:'table',key:'roll'},n=>{assert.equal(n,5);return [2,3,4,5,6]});assert.deepEqual(s.dice,[2,3,4,null,5,6]);
});
test('Pasch · zweiter Fünferpasch im Bonusmodus',()=>{
 const s=room('yat',2,{maxBonus:true});s.tries=1;s.dice=[1,1,1,1,1];s.sheet[0][11]=50;
 go(s,'score5');assert.equal(s.points[0],80);
});

test('Etappen · bei gleichzeitigem Abschluss entscheiden die Strafpunkte',()=>{
 const s=room('stages',2);s.points=[9,9];s.draw=true;s.penalty=[50,0];
 s.groups=[['♣2'],['♥2']];s.hands=[['♥5'],['✦⊘','✦★','♥3']];
 go(s,'c0');go(s,'discard');assert.equal(s.winner,1);assert.equal(s.penalty[1],43);
});
test('Mondraster · abschließender Platz beginnt die neue Runde',()=>{
 const s=room('moon',2,{high:true,long:true});s.setup=false;s.last=1;s.flip=true;
 s.cards[0]=[1,2,3,4,5,6,7,8,9];s.cards[1]=s.cards[0].slice();
 go(s,'m0');assert.equal(s.round,2);assert.equal(s.turn,1);
 for(let i=0;i<2;i++){go(s,'m0');go(s,'m1')}
 assert.equal(s.turn,1);
});
test('Poker · Heads-up bei kurzem Big Blind ohne offenen Einsatz',()=>{
 const s=room('holdem',2,{nl:true,session:true});s.results=['Ende'];s.turn=0;s.points=[199,1];
 go(s,'new');assert.ok(s.results);assert.equal(s.points[0]+s.points[1],200);assert.equal(s.pot,2);
});
