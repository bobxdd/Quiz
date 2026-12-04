import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoom,join,act,view} from '../docs/imposter-engine.mjs';
test('captains reveal sequentially; public task opinion, confirmation and reversible scoring',()=>{
 const r=newRoom('TEST','Host',{rounds:1,enabled:['Bodyguard'],special:1,autoAdvance:false},false),h=r.players[0];
 for(let i=0;i<10;i++)join(r,'P'+i);
 act(r,h,{type:'random'});act(r,h,{type:'deal'});
 const get=id=>r.players.find(p=>p.id===id);
 act(r,h,{type:'result',winner:'blue',stats:Object.fromEntries(r.players.filter(p=>p.playing).map(p=>[p.id,[1,1,1]]))});act(r,h,{type:'voting'});
 for(const p of r.players.filter(p=>p.playing))act(r,p,{type:'vote',id:null});
 act(r,h,{type:'close',evaluate:true});assert.equal(r.phase,'reveal');assert.equal(r.history.length,0);assert.equal(view(r,h).revealed.length,0);
 assert.throws(()=>act(r,h,{type:'evaluate'}));assert.throws(()=>act(r,h,{type:'book'}));assert.throws(()=>act(r,h,{type:'reveal'}));
 let tasks=0;
 for(let i=0;i<10;i++){
  const before=view(r,h).review;act(r,get(before.next.captain),{type:'reveal'});
  const v=view(r,h),a=v.review.active;assert.equal(v.revealed.length,i+1);assert.equal(a.id,v.revealed.at(-1).id);assert.equal(v.history.length,0);
  if(!a.taskApplicable)continue;tasks++;assert.throws(()=>act(r,h,{type:'review-confirm',id:a.id,met:true}));assert.throws(()=>act(r,get(a.id),{type:'review-vote',id:a.id,met:true}));assert.throws(()=>act(r,get(r.captains[a.team]),{type:'reveal'}));
  const voter=r.teams[a.team].find(id=>id!==a.id);act(r,get(voter),{type:'review-vote',id:a.id,met:true});assert.equal(view(r,h).review.active.yes,1);
  assert.throws(()=>act(r,get(a.judge),{type:'review-confirm',id:a.id,met:!a.automatic}));
  act(r,get(a.judge),{type:'review-confirm',id:a.id,met:!a.automatic,reason:'Testabweichung'});assert.equal(view(r,h).review.decisions[a.id].met,!a.automatic);
  act(r,get(a.judge),{type:'review-undo',id:a.id});assert.equal(view(r,h).review.pending,a.id);act(r,get(a.judge),{type:'review-redo',id:a.id});assert.equal(view(r,h).review.pending,null);
 }
 assert.equal(tasks,2);act(r,h,{type:'book'});assert.equal(r.phase,'finished');assert.equal(r.history[0].scores.filter(x=>x.review).length,2);assert.ok(r.history[0].scores.filter(x=>x.role==='Bodyguard').every(x=>x.goalMet===false&&x.goal===0));assert.ok(r.history[0].scores.filter(x=>!x.taskApplicable).every(x=>x.review===null));act(r,h,{type:'undo-book'});assert.equal(view(r,h).revealed.length,10);act(r,h,{type:'book'});assert.equal(r.history.length,1);
});
