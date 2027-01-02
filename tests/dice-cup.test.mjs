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

import {moveSound} from '../docs/table-sounds.mjs';
test('Fallhöhe, Startpose und Kontaktzeit kommen aus der Simulation',()=>{
 for(const drop of [true,false]){
  const shot=simulateThrow(2,{drop});
  assert.equal(shot.drop,drop);
  assert.ok(shot.frames[0].every(p=>p[2]>(drop?5:2)));
  assert.ok(shot.impacts.length>0);
  assert.ok(shot.impacts.every(p=>p.time>0&&p.time<shot.frames.length/shot.fps&&p.speed>0));
 }
});
test('Setzen, Schlagen und Figurenverlust ergeben je nach Platz einen anderen Ton',()=>{
 const s={type:'race',winner:null,board:[[3],[5]]};
 const next={...s,board:[[4],[-1]]};
 assert.equal(moveSound(s,s,0),'piece');
 assert.equal(moveSound(s,next,0),'capture');
 assert.equal(moveSound(s,next,1),'lost');
 assert.equal(moveSound(s,next,1,true),'capture');
});

test('Handwurf: seitlicher Impuls, Kontaktposition und Ergebnis aus der Endlage',()=>{
 for(const count of [1,2]){
  const {frames,impacts,values,fps}=simulateThrow(count);
  for(let i=0;i<count;i++){
   const x=frames[0][i][0];
   assert.ok(Math.abs(x)>tray.width*.3);
   assert.ok(Math.abs(frames[1][i][0])<Math.abs(x));
   assert.equal(topFace(frames.at(-1)[i].slice(3)),values[i]);
  }
  assert.ok(impacts.length);
  for(const [i,hit] of impacts.entries()){
   assert.ok(Number.isFinite(hit.pan)&&Math.abs(hit.pan)<=1);
   assert.ok(hit.time<frames.length/fps&&hit.speed>0);
   if(i)assert.ok(hit.time>impacts[i-1].time);
  }
 }
});
