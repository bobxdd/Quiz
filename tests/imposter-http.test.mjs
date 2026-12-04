import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import net from 'node:net';
import {once} from 'node:events';
async function port(){const s=net.createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;await new Promise(r=>s.close(r));return p}
test('real HTTP: private views, ten clients, restart, voting and persistence', {timeout:30000}, async()=>{
 const dir=await mkdtemp(join(tmpdir(),'brainquiz-imposter-'));const p=await port(),base='http://127.0.0.1:'+p;
 let proc;const stop=async()=>{if(proc&&proc.exitCode===null&&proc.signalCode===null){proc.kill();await once(proc,'exit')}};
 async function start(){proc=spawn(process.execPath,['imposter-server/server.mjs'],{env:{...process.env,PORT:String(p),IMPOSTER_DATA:join(dir,'rooms.json')},stdio:'ignore'});for(let i=0;i<80;i++){try{if((await fetch(base+'/api/health')).ok)return}catch{}await new Promise(r=>setTimeout(r,50))}throw Error('server unavailable')}
 async function req(path,body,token,expected=200){const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const j=await r.json();assert.equal(r.status,expected,JSON.stringify(j));return j}
 try{
 await start();const h=await req('create',{name:'Host',playing:false,settings:{rounds:1,autoAdvance:false}});const path=h.code;const ps=[];for(let i=0;i<10;i++)ps.push(await req(path+'/join',{name:'P'+i}));const o=await req(path+'/spectate',{name:'Observer'});
 const action=(a,t=h.token,e=200)=>req(path+'/act',a,t,e),get=t=>req(path+'/view',undefined,t);
 await req(path+'/view',undefined,'bad',400);await action({type:'random'});await action({type:'deal'});
 const before=await Promise.all(ps.map(x=>get(x.token)));assert.equal(before.filter(x=>x.own.role==='Imposter').length,2);assert.equal((await get(h.token)).own,null);assert.equal((await get(o.token)).own,null);await action({type:'reset'},o.token,400);
 for(const v of before){assert.ok(!('tokens' in v));assert.equal(v.revealed.length,0);assert.ok(!JSON.stringify(v).includes(h.token))}
 await stop();await start();const after=await Promise.all(ps.map(x=>get(x.token)));assert.deepEqual(after.map(v=>v.own),before.map(v=>v.own));
 const stats=Object.fromEntries(before.map(v=>[v.me,[1,1,1]]));await action({type:'result',winner:'blue',stats});await action({type:'voting'});
 for(let i=0;i<ps.length;i++){const v=before[i],imp=before.find(x=>x.team===v.team&&x.own.role==='Imposter');await action({type:'vote',id:v.me===imp.me?null:imp.me},ps[i].token)}
 assert.equal((await get(h.token)).myVote,null);assert.equal((await get(h.token)).voted.length,10);await action({type:'close'});const tokens=Object.fromEntries(before.map((v,i)=>[v.me,ps[i].token]));await action({type:'reveal'},h.token,400);for(let i=0;i<10;i++){const review=(await get(h.token)).review;await action({type:'reveal'},tokens[review.next.captain]);const x=(await get(h.token)).review.active;if(x.taskApplicable){await action({type:'review-confirm',id:x.id,met:x.automatic},h.token,400);await action({type:'review-confirm',id:x.id,met:x.automatic},tokens[x.judge]);}}await action({type:'book'});await action({type:'book'},h.token,400);
 const final=await get(h.token);assert.equal(final.phase,'finished');assert.equal(final.history.length,1);assert.equal(final.ranking.length,10);
 await stop();await start();assert.equal((await get(h.token)).history.length,1);
 const asset=await fetch(base+'/imposter-assets/imposter.png');assert.equal(asset.status,200);assert.equal(asset.headers.get('content-type'),'image/png');const bytes=Buffer.from(await asset.arrayBuffer());assert.equal(bytes.readUInt32BE(16),64);assert.equal(bytes.readUInt32BE(20),64);
 }finally{await stop();await rm(dir,{recursive:true,force:true})}
});
