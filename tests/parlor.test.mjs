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
