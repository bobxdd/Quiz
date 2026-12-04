import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoom,join,act,view} from '../docs/imposter-engine.mjs';
test('captains reveal sequentially; public task opinion, confirmation and reversible scoring',()=>{
 const r=newRoom('TEST','Host',{rounds:1,enabled:['Bodyguard'],special:1,autoAdvance:false},false),h=r.players[0];
 for(let i=0;i<10;i++)join(r,'P'+i);
 act(r,h,{type:'random'});act(r,h,{type:'deal'});
 const get=id=>r.players.find(p=>p.id===id);
 act(r,h,{type:'result',winner:'blue'});act(r,h,{type:'voting'});
 for(const p of r.players.filter(p=>p.playing))act(r,p,{type:'vote',id:null});
 act(r,h,{type:'close',evaluate:true});assert.equal(r.phase,'reveal');assert.equal(r.history.length,0);assert.equal(view(r,h).revealed.length,0);
 assert.throws(()=>act(r,h,{type:'evaluate'}));assert.throws(()=>act(r,h,{type:'book'}));assert.throws(()=>act(r,h,{type:'reveal'}));
 let tasks=0;
 for(let i=0;i<10;i++){
  const before=view(r,h).review;act(r,get(before.next.captain),{type:'reveal'});
  const v=view(r,h),a=v.review.active;assert.equal(v.revealed.length,i+1);assert.equal(a.id,v.revealed.at(-1).id);assert.equal(v.history.length,0);
  if(!a.taskApplicable)continue;tasks++;assert.throws(()=>act(r,h,{type:'review-confirm',id:a.id,met:true}));assert.throws(()=>act(r,get(a.id),{type:'review-vote',id:a.id,met:true}));assert.throws(()=>act(r,get(r.captains[a.team]),{type:'reveal'}));
  const voter=r.teams[a.team].find(id=>id!==a.id);act(r,get(voter),{type:'review-vote',id:a.id,met:true});assert.equal(view(r,h).review.active.yes,1);
  assert.ok(!('automatic' in a));assert.ok(!('evidence' in a));assert.equal(r.stats,undefined);
  act(r,get(a.judge),{type:'review-confirm',id:a.id,met:false});assert.equal(view(r,h).review.decisions[a.id].met,false);
  act(r,get(a.judge),{type:'review-undo',id:a.id});assert.equal(view(r,h).review.pending,a.id);act(r,get(a.judge),{type:'review-redo',id:a.id});assert.equal(view(r,h).review.pending,null);
 }
 assert.equal(tasks,2);act(r,h,{type:'book'});assert.equal(r.phase,'finished');assert.equal(r.history[0].scores.filter(x=>x.review).length,2);assert.ok(r.history[0].scores.filter(x=>x.role==='Bodyguard').every(x=>x.goalMet===false&&x.goal===0));assert.ok(r.history[0].scores.filter(x=>!x.taskApplicable).every(x=>x.review===null));act(r,h,{type:'undo-book'});assert.equal(view(r,h).revealed.length,10);act(r,h,{type:'book'});assert.equal(r.history.length,1);
});

test('three games without KDA: manual review, positive and negative verdicts, winner correction and totals',()=>{
 const r=newRoom('TEST','Host',{rounds:3,enabled:['Bodyguard'],special:1,autoAdvance:false,taskRequiresWin:{Bodyguard:true}},true),h=r.players[0];
 for(let i=0;i<9;i++)join(r,'P'+i);
 const get=id=>r.players.find(p=>p.id===id);
 for(let round=1;round<=3;round++){
  act(r,h,{type:'random'});act(r,h,{type:'deal'});assert.throws(()=>act(r,h,{type:'result',winner:'unknown'}));
  act(r,h,{type:'result',winner:'blue'});assert.equal(r.stats,undefined);assert.equal(view(r,r.players[1]).winner,'blue');assert.ok(!('stats' in view(r,h)));
  act(r,h,{type:'voting'});for(const p of r.players){act(r,p,{type:'vote',id:null});assert.equal(view(r,h).revealed.length,0);assert.ok(!('tallies' in view(r,h)))}
  act(r,h,{type:'close',evaluate:true});assert.equal(r.phase,'reveal');
  for(let i=0;i<10;i++){
   const next=view(r,h).review.next;act(r,get(next.captain),{type:'reveal'});
   const task=view(r,h).review.active;if(!task.taskApplicable)continue;
   assert.equal(task.taskPoints,null);assert.ok(!('automatic' in task));assert.ok(!('evidence' in task));
   const judge=get(task.judge),met=round!==2;act(r,judge,{type:'review-confirm',id:task.id,met});
   assert.equal(view(r,h).review.active.taskPoints,met&&task.team==='blue'?2:0);
  }
  act(r,h,{type:'book'});const rec=r.history.at(-1);assert.ok(!('stats' in rec));assert.equal(rec.scores.filter(s=>s.review).length,2);
  assert.ok(rec.scores.filter(s=>s.role==='Bodyguard').every(s=>s.review.met===(round!==2)));
  assert.ok(rec.scores.filter(s=>!s.taskApplicable).every(s=>s.goal===0&&s.review===null));
  const before=JSON.stringify(rec.scores);act(r,h,{type:'correct',winner:'red'});assert.equal(rec.winner,'red');assert.ok(!('stats' in rec));act(r,h,{type:'undo-correct'});assert.equal(JSON.stringify(rec.scores),before);assert.ok(!('stats' in rec));act(r,h,{type:'redo-correct'});assert.equal(rec.winner,'red');act(r,h,{type:'undo-correct'});
  if(round!==3)act(r,h,{type:'next'});
 }
 const v=view(r,h);assert.equal(v.phase,'finished');assert.equal(v.history.length,3);for(const x of v.ranking)assert.equal(x.total,v.history.reduce((n,h)=>n+h.scores.find(s=>s.id===x.id).total,0));
});

test('Jester win gate defaults on and remains explicitly configurable',()=>{assert.equal(newRoom('TEST','Host').settings.taskRequiresWin.Jester,true);assert.equal(newRoom('TEST','Host',{taskRequiresWin:{Jester:false}}).settings.taskRequiresWin.Jester,false)});
