import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../docs/elimination-rules.mjs';
const ids=Array.from({length:6},(_,i)=>String(i+1).repeat(32));
const questions=Array.from({length:120},(_,i)=>({id:'q'+i,prompt:'Question '+i,solution:'Private '+i,notes:'Notes '+i}));
function game(n){const s=R.create();ids.slice(0,n).forEach(id=>R.add(s,id,'P'+id[0]));R.refreshDeck(s,questions,()=>0.25);if(n===2)R.selectFinalOrder(s,ids[0]);R.begin(s);return s}
function round(s,fn){while(s.phase==='question'){const p=R.current(s);R.reveal(s);R.grade(s,fn(p));R.advance(s)}}
test('six player maximum and no late join',()=>{const s=game(6);assert.throws(()=>R.add(s,'a'.repeat(32),'Extra'));assert.equal(s.quota,2);assert.equal(s.order.length,6)});
test('random shuffled private questions, no duplicate draws, alternate players',()=>{const s=game(4),seen=new Set();assert.equal(s.question,null);assert.equal(s.deck.length,120);for(let i=0;i<8;i++){assert.equal(R.current(s).id,s.order[i%4]);assert.equal(R.snapshot(s).question,null);R.reveal(s,()=>0.25);assert.ok(!seen.has(s.question.id));seen.add(s.question.id);const snap=R.snapshot(s);assert.ok(!JSON.stringify(snap).includes('Private'));assert.ok(!Object.hasOwn(snap,'deck'));R.grade(s,false);R.advance(s)}assert.equal(s.phase,'vote');assert.equal(seen.size,8)});
test('three players need three correct answers to shield',()=>{const s=game(3);assert.equal(s.quota,3);round(s,p=>p.id===ids[0]);assert.ok(R.shield(s,s.players[0]));assert.throws(()=>R.recordLoss(s,ids[0]));R.recordLoss(s,ids[1]);assert.equal(s.players[1].lives,2);assert.equal(s.phase,'result')});
test('all shielded automatically skip oral voting',()=>{const s=game(4);round(s,()=>true);assert.equal(s.phase,'result');assert.equal(s.result.reason,'all-shielded');assert.ok(s.players.every(p=>p.lives===3))});
test('one candidate can lose a heart, eliminated participants leave rotation',()=>{const s=game(3);s.players[2].lives=1;round(s,p=>p.id!==ids[2]);assert.deepEqual(R.candidates(s).map(p=>p.id),[ids[2]]);R.recordLoss(s,ids[2]);assert.equal(s.players[2].lives,0);R.selectFinalOrder(s,ids[0]);R.begin(s);assert.equal(s.final,true);assert.equal(s.quota,12);assert.equal(s.order.length,2)});
test('final twenty-four total, twelve each, no shield or lives, higher score wins',()=>{const s=game(2);const initial=s.players.map(p=>p.lives);round(s,p=>p.id===ids[0]);assert.equal(s.turn,24);assert.equal(s.players[0].answers.length,12);assert.equal(s.players[1].answers.length,12);assert.equal(s.phase,'finished');assert.equal(s.winner,ids[0]);assert.deepEqual(s.players.map(p=>p.lives),initial);assert.ok(!R.shield(s,s.players[0]));assert.throws(()=>R.recordLoss(s,ids[1]))});
test('final tie requires explicit winner decision',()=>{const s=game(2);round(s,()=>true);assert.equal(s.phase,'tie');assert.equal(s.winner,null);R.finishTie(s,ids[1]);assert.equal(s.winner,ids[1]);assert.equal(s.phase,'finished')});

test('final runs all twelve questions for A before replaying them for B, with solutions only in second pass',()=>{const s=game(2),first=[];for(let i=0;i<24;i++){assert.equal(R.current(s).id,ids[i<12?0:1]);R.reveal(s,()=>0,1000+i*10000);if(i<12){first.push(s.question.id);assert.equal(R.snapshot(s,1001+i*10000,ids[1]).question,null);assert.equal(R.snapshot(s,1001+i*10000).question,null);assert.equal(R.snapshot(s,1001+i*10000,ids[0]).question.prompt,s.question.prompt);}else assert.equal(s.question.id,first[i-12]);R.grade(s,i<12,2000+i*10000);const snap=R.snapshot(s,2001+i*10000,ids[1]);assert.equal(snap.review.correct,undefined);assert.ok(snap.players.every(p=>p.answers.every(x=>x===null)));if(i<12){assert.equal(snap.review.prompt,'');assert.equal(snap.review.reveal,undefined);assert.throws(()=>R.replaySolution(s));}else{assert.equal(snap.review.reveal.solution,s.review.solution);assert.equal(snap.review.solution,s.review.solution);assert.equal(R.snapshot(s,7000+i*10000).review.solution,s.review.solution);}R.advance(s);}assert.equal(s.used.length,12);assert.equal(new Set(first).size,12);assert.equal(s.deck.length,108);assert.deepEqual(s.history.filter(h=>h.id===ids[0]).map(h=>h.questionId),s.history.filter(h=>h.id===ids[1]).map(h=>h.questionId));assert.equal(s.phase,'finished');assert.equal(R.snapshot(s).result.scores[ids[0]],12);assert.ok(R.snapshot(s).players.every(p=>p.answers.every(x=>x===null)));});
test('final cannot discard a question in the second pass, but first-pass void is allowed',()=>{const s=game(2);R.reveal(s,()=>0);const q=s.question.id;R.voidQuestion(s);R.reveal(s,()=>0);assert.notEqual(s.question.id,q);const first=s.question.id;for(let i=0;i<12;i++){if(i)R.reveal(s,()=>0);R.grade(s,true);R.advance(s);}R.reveal(s,()=>0);assert.equal(s.question.id,first);assert.throws(()=>R.voidQuestion(s));assert.equal(s.used.length,13);});

test('final requires twelve fresh normal questions and does not change state on failure',()=>{const s=R.create();ids.slice(0,2).forEach(id=>R.add(s,id,id[0]));R.refreshDeck(s,questions.slice(0,11));const before=JSON.stringify(s);assert.throws(()=>R.begin(s),/zwölf/);assert.equal(JSON.stringify(s),before);R.refreshDeck(s,questions.slice(11,12));R.selectFinalOrder(s,ids[0]);R.begin(s);R.reveal(s,()=>0);assert.throws(()=>R.voidQuestion(s),/Ersatzfrage/);assert.equal(s.used.length,1);});

test('heart leader can choose either order; host may override; final cannot start without selection',()=>{
 const s=R.create();ids.slice(0,2).forEach(id=>R.add(s,id,id[0]));R.refreshDeck(s,questions.slice(0,12));
 s.phase='result';s.players[1].lives=1;
 let f=R.finalOrder(s);assert.equal(f.chooser,ids[0]);assert.throws(()=>R.begin(s),/Finalreihenfolge/);
 assert.throws(()=>R.selectFinalOrder(s,ids[0],ids[1],f.key));
 assert.throws(()=>R.selectFinalOrder(s,ids[2],ids[0],f.key));
 assert.throws(()=>R.selectFinalOrder(s,ids[0],ids[0],'old'));
 R.selectFinalOrder(s,ids[1],ids[0],f.key);assert.equal(R.snapshot(s).finalOrder.first,ids[1]);
 R.selectFinalOrder(s,ids[0]);assert.equal(R.finalOrder(s).source,'host');
 assert.throws(()=>R.selectFinalOrder(s,ids[1],ids[0],f.key));
 R.selectFinalOrder(s,ids[1]);R.begin(s);assert.deepEqual(s.order,[ids[1],ids[0]]);
 for(let i=0;i<24;i++){assert.equal(R.current(s).id,ids[i<12?1:0]);R.reveal(s,()=>0);if(i<12){assert.equal(R.snapshot(s,Date.now(),ids[0]).question,null);assert.ok(R.snapshot(s,Date.now(),ids[1]).question);}else assert.equal(s.question.id,s.finalQuestions[i-12].id);R.grade(s,i<12);R.advance(s)}
 assert.equal(s.winner,ids[1]);assert.equal(s.used.length,12);assert.equal(R.finalOrder(s),null);
});
test('equal hearts require host decision; heart corrections invalidate earlier choices',()=>{
 const s=R.create();ids.slice(0,2).forEach(id=>R.add(s,id,id[0]));R.refreshDeck(s,questions.slice(0,12));
 s.phase='result';const f=R.finalOrder(s);assert.equal(f.chooser,null);
 assert.throws(()=>R.selectFinalOrder(s,ids[0],ids[0],f.key));
 R.selectFinalOrder(s,ids[1]);assert.equal(R.finalOrder(s).first,ids[1]);
 s.players[1].lives=2;assert.equal(R.finalOrder(s).chooser,ids[0]);assert.equal(R.finalOrder(s).first,null);
 assert.throws(()=>R.begin(s),/Finalreihenfolge/);
 R.selectFinalOrder(s,ids[0],ids[0],R.finalOrder(s).key);R.begin(s);assert.equal(s.order[0],ids[0]);
});
