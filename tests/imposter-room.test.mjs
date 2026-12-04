import test from 'node:test';
import assert from 'node:assert/strict';
import {coordinator} from '../docs/imposter-room.mjs';
test('browser host coordinator: private single vote, two imposters, restore and undo',()=>{
 let saved=null;let room=coordinator(null,r=>saved=structuredClone(r));
 const h=room.create({name:'Host',playing:true,settings:{rounds:1,imposters:{blue:2,red:2},enabled:[],autoAdvance:false}});
 const players=[h,...Array.from({length:9},(_,i)=>room.request(h.code+'/join',{name:'P'+i}))];
 const a=(body,who=h)=>room.request(h.code+'/act',body,who.token),v=(who=h)=>room.request(h.code+'/view',undefined,who.token);
 a({type:'random'});a({type:'deal'});const projections=players.map(v);
 assert.equal(projections.filter(x=>x.own.role==='Imposter').length,4);
 for(const p of projections){assert.equal(p.revealed.length,0);assert.equal(p.moderation,undefined);assert.ok(!('tokens' in p));assert.ok(!JSON.stringify(p).includes(h.token))}
 assert.throws(()=>room.request(h.code+'/view',undefined,'bad'));
 room=coordinator(saved,r=>saved=structuredClone(r));assert.deepEqual(v().own,projections[0].own);
 a({type:'result',winner:'blue',stats:Object.fromEntries(projections.map(p=>[p.me,[1,1,1]]))});a({type:'voting'});
 for(let i=0;i<players.length;i++){const p=projections[i],target=projections.find(x=>x.team===p.team&&x.me!==p.me&&x.own.role==='Imposter');assert.throws(()=>a({type:'vote',id:[target.me,p.me]},players[i]));a({type:'vote',id:target.me},players[i]);assert.throws(()=>a({type:'vote',id:target.me},players[i]))}
 assert.ok(!('votes' in v()));a({type:'close'});assert.equal(v().phase,'reveal');a({type:'evaluate'});assert.equal(v().phase,'finished');assert.equal(v().history[0].scores.length,10);assert.equal(v().revealed.length,10);a({type:'undo-book'});assert.equal(v().history.length,0);a({type:'evaluate'});assert.equal(v().history.length,1);
});
