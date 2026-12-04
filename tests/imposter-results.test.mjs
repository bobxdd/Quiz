import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoom as createRoom,join,act,view} from '../docs/imposter-engine.mjs';
const newRoom=(code,name,settings={},playing=true)=>createRoom(code,name,{captainReview:false,...settings},playing);
import {verdictFor,sessionRows} from '../docs/imposter-ui.mjs';
test('three games: sealed ballots, direct scoring, tie, mirrored roles, correction and final totals',()=>{
 const r=newRoom('TEST','Host',{rounds:3,enabled:['Bodyguard'],special:1,imposters:{blue:2,red:2},autoAdvance:false},true),h=r.players[0];
 for(let i=0;i<9;i++)join(r,'P'+i);
 for(let round=1;round<=3;round++){
  act(r,h,{type:'random'});act(r,h,{type:'deal'});const mix=t=>r.teams[t].map(id=>r.roles[id].role).sort();assert.deepEqual(mix('blue'),mix('red'));
  const stats=Object.fromEntries(r.players.map(p=>[p.id,[1,1,1]]));
  act(r,h,{type:'result',winner:'blue',stats});act(r,h,{type:'voting'});
  for(const t of ['blue','red']){
   const team=r.teams[t],imp=team.find(id=>r.roles[id].role==='Imposter');
   for(let i=0;i<team.length;i++){
    const p=r.players.find(p=>p.id===team[i]);let id=round===2?(i===0?team[1]:i===1?team[0]:null):p.id===imp?null:imp;
    act(r,p,{type:'vote',id});
    const v=view(r,h);assert.equal(v.tallies,undefined);assert.equal(v.out,undefined);assert.equal(v.revealed.length,0);assert.equal(v.history.length,round-1);
   }
  }
  act(r,h,{type:'close',evaluate:true});
  assert.equal(r.history.length,round);assert.equal(r.phase,round===3?'finished':'score');
  const rec=r.history.at(-1),v=verdictFor(rec,'blue');assert.equal(v.rows.length,5);assert.equal(v.imposters.length,2);assert.equal(v.participation.submitted,5);assert.equal(v.reason,round===2?'tie':'unique');assert.equal(v.found,round!==2);
  assert.ok(!('firstVotes' in rec));assert.ok(!('votes' in rec));
  const before=JSON.stringify(rec.scores);act(r,h,{type:'correct',winner:'red',stats});assert.equal(rec.winner,'red');act(r,h,{type:'undo-correct'});assert.equal(rec.winner,'blue');assert.equal(JSON.stringify(rec.scores),before);act(r,h,{type:'redo-correct'});assert.equal(rec.winner,'red');act(r,h,{type:'undo-correct'});
  if(round===3){act(r,h,{type:'undo-book'});assert.equal(r.history.length,2);assert.equal(view(r,h).revealed.length,10);act(r,h,{type:'evaluate'});assert.equal(r.history.length,3)}
  act(r,h,{type:'adjust',id:h.id,delta:round,reason:'Test'});
  if(round!==3)act(r,h,{type:'next'});
 }
 const v=view(r,h),rows=sessionRows(v.history,v.ranking,v.adjustments);assert.equal(rows.length,10);
 for(const p of rows){assert.equal(p.games.length,3);assert.equal(p.total,p.games.reduce((n,g)=>n+(g.total??0),0));assert.equal(p.played,3)}
 assert.equal(rows.find(x=>x.id===h.id).adjustment,6);
});
test('report distinguishes no votes, tie, weighted plurality and shared rank',()=>{
 const h={teams:{blue:['a','b','c']},names:{a:'A',b:'B',c:'C'},tallies:{blue:{a:0,b:0,c:0}},out:{blue:null},scores:[{id:'a',role:'Imposter'}]};
 assert.equal(verdictFor(h,'blue').reason,'empty');h.tallies.blue={a:2,b:2,c:0};assert.equal(verdictFor(h,'blue').reason,'tie');h.tallies.blue.a=3;h.out.blue='a';assert.equal(verdictFor(h,'blue').found,true);
 assert.deepEqual(sessionRows([], [{id:'a',total:4},{id:'b',total:4},{id:'c',total:2}]).map(x=>x.rank),[1,1,3]);
});
