import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateThrow} from '../docs/dice-cup.mjs';
import {topFace,tray} from '../docs/dice-physics.mjs';
test('Würfel: gegenüberliegende Seiten, Kanten und alle sechs Ruhelagen',()=>{
 const h=Math.SQRT1_2;
 const dice=[[0,0,0,1],[0,-h,0,h],[h,0,0,h],[-h,0,0,h],[0,h,0,h],[1,0,0,0]];
 assert.deepEqual(dice.map(topFace),[1,2,3,4,5,6]);
 assert.equal(topFace([Math.sin(Math.PI/8),0,0,Math.cos(Math.PI/8)]),null);
});
test('Würfel: Die Endlage auf dem Tisch liefert das Ergebnis für 1–6 Würfel',()=>{
 for(const bad of [0,1.5,7,NaN])assert.throws(()=>simulateThrow(bad),RangeError);
 for(let n=1;n<=6;n++){
  const {frames,values,fps}=simulateThrow(n);
  assert.equal(values.length,n);assert.ok(frames.length>fps*.2);
  assert.deepEqual(frames.at(-1).map(p=>topFace(p.slice(3))),values);
  for(const [i,p] of frames.at(-1).entries()){
   const [x,y,z]=p;
   assert.ok(frames[0][i][2]>2);
   assert.ok(Math.abs(x)<tray.width/2&&Math.abs(y)<tray.height/2&&Math.abs(z-.5)<=.03);
   assert.ok(values[i]>=1&&values[i]<=6);
  }
 }
});
