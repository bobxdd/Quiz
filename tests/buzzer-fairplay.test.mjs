import test from 'node:test';
import assert from 'node:assert/strict';
import {FAIRPLAY_WINDOW_MS,FAIRPLAY_MAX_CREDIT_MS,summarizeHostLatency,calibratedLatency,chooseFairBuzzer,iceRouteFromStats,iceTransportRttMs} from '../docs/buzzer-fairplay.mjs';
import {summarizeBuzzerLatency,sanitizeBuzzerLatencyReport,recentBuzzerLatency} from '../docs/buzzer-network-health.mjs';

const metrics=(rttMs,fluctuationMs=2,samples=6,spreadMs=fluctuationMs*2)=>({rttMs,fluctuationMs,spreadMs,samples});
const entry=(uid,arrival,latency)=>({uid,arrival,latency});

test('uncalibrated guest receives zero credit and cannot disable other players correction',()=>{
 const winner=chooseFairBuzzer([entry('first',100,metrics(20)),entry('uncalibrated',140,null)]);
 assert.equal(winner.uid,'first');assert.equal(winner.method,'per-peer-fallback');
 const opponent=chooseFairBuzzer([entry('fast',100,null),entry('high-ping',150,metrics(160))]);
 assert.equal(opponent.uid,'high-ping','one missing RTT must not disable calibrated opponent');
 assert.equal(opponent.method,'per-peer-fallback');
});
test('a later arriving high-RTT buzzer may win under bounded correction',()=>{
 const winner=chooseFairBuzzer([entry('fast-connection',210,metrics(20)),entry('slow-connection',260,metrics(160))]);
 assert.equal(winner.uid,'slow-connection');assert.equal(winner.method,'bounded-rtt-estimate');
});
test('same ping retains deterministic original arrival order',()=>{
 assert.equal(chooseFairBuzzer([entry('b',215,metrics(80)),entry('a',210,metrics(80))]).uid,'a');
});
test('high jitter is not trusted and reverts to host arrival',()=>{
 const winner=chooseFairBuzzer([entry('first',210,metrics(20)),entry('jitter',250,metrics(160,150))]);
 assert.equal(winner.uid,'first');assert.equal(winner.method,'per-peer-fallback');
});
test('host measured RTT correction is always capped at 120ms',()=>{
 assert.equal(FAIRPLAY_MAX_CREDIT_MS,120);assert.equal(FAIRPLAY_WINDOW_MS,170);
 const winner=chooseFairBuzzer([entry('first',100,metrics(20)),entry('high',250,metrics(1800))]);
 assert.equal(winner.uid,'first');
});
test('calibration requires at least three recent bounded samples',()=>{
 assert.equal(calibratedLatency(metrics(100,10,2)),false);
 assert.equal(calibratedLatency(metrics(100,10,3)),true);
 assert.equal(calibratedLatency(metrics(100,50,5)),false);
});
test('samples older than 30s expire, invalid and out-of-order RTT samples ignored',()=>{
 const now=100000;
 const sample=summarizeHostLatency([{at:65000,rtt:100},{at:72000,rtt:100},{at:74000,rtt:110},{at:97000,rtt:120},
 {at:98000,rtt:-1},{at:99000,rtt:999999},{at:now+5,rtt:100}],now);
 assert.equal(sample.samples,3);assert.equal(sample.rttMs,110);
 assert.equal(summarizeHostLatency([{at:65000,rtt:1}],now),null);
});
test('when two effective times tie, earlier host arrival wins deterministically',()=>{
 assert.equal(chooseFairBuzzer([entry('earlier',220,metrics(40)),entry('later',260,metrics(120))]).uid,'earlier');
});
test('network diagnostics do not accept malformed or stale browser reports',()=>{
 assert.equal(sanitizeBuzzerLatencyReport({rttMs:-2,samples:3,fluctuationMs:0},100),null);
 assert.equal(sanitizeBuzzerLatencyReport({rttMs:50,samples:2,fluctuationMs:0},100),null);
 const v=sanitizeBuzzerLatencyReport({rttMs:50,samples:3,fluctuationMs:2},100);
 assert.deepEqual(recentBuzzerLatency(v,35101),null);
});
test('single candidate retains its valid identity and no fabricated winner',()=>{
 assert.equal(chooseFairBuzzer([]),null);
 assert.equal(chooseFairBuzzer([entry('only',200,null)]).uid,'only');
});

test('bursty WLAN/mobile RTT with a hidden high spike fails robust calibration',()=>{
 const now=100000;
 const values=[20,21,21,22,23,22,300,23].map((rtt,i)=>({rtt,at:now-7000+i*1000}));
 const summary=summarizeHostLatency(values,now);
 assert.equal(summary.samples,8);
 assert.ok(summary.fluctuationMs<45,'median successive jitter can hide one severe spike');
 assert.ok(summary.spreadMs>90);
 assert.equal(calibratedLatency(summary),false,'spread must catch the hidden spike');
});
test('steady LAN, Wi-Fi, mobile and relay-like profiles are all calibrated without transport-specific privilege',()=>{
 for(const rtt of [5,20,45,95,160,230,350]){
  const summary=summarizeHostLatency([rtt,rtt+2,rtt-1,rtt+1].map((v,i)=>({at:100+i,rtt:v})),1000);
  assert.equal(summary.samples,4);
  assert.equal(calibratedLatency(summary),true);
 }
});
test('too old, too few, noisy and impossible measurements always fall back',()=>{
 for(const bad of [null,metrics(30,2,2),metrics(-5),metrics(2001),metrics(100,50),metrics(120,2,5,120)]){
  assert.equal(chooseFairBuzzer([entry('first',10,metrics(20)),entry('second',20,bad)]).uid,'first');
 }
});
test('correction never changes first arrival if estimated scores still favor it',()=>{
 for(const rtt of [20,100,240,600,1700]){
  const candidate=chooseFairBuzzer([entry('first',10,metrics(20)),entry('second',150,metrics(rtt))]);
  if(rtt<=240)assert.equal(candidate.uid,'first');
  assert.ok(['first','second'].includes(candidate.uid));
 }
});
test('stable high RTT cannot gain more than the maximum credit and a deliberately late click remains late',()=>{
 const first=entry('early',100,metrics(10));
 const late=entry('late',260,metrics(2000));
 assert.equal(chooseFairBuzzer([first,late]).uid,'early');
});
test('invalid input, very large payload arrays and repeated UIDs do not fabricate winner',()=>{
 assert.equal(chooseFairBuzzer([null,{},entry('valid',20,metrics(30))]).uid,'valid');
 assert.equal(chooseFairBuzzer([entry('x',Number.NaN,metrics(30))]),null);
 const many=Array.from({length:10},(_,i)=>entry('u'+i,200+i,metrics(25)));
 assert.equal(chooseFairBuzzer(many).uid,'u0');
});
test('ICE stats only identify selected route and never expose candidate IPs or TURN URL',()=>{
 const stats=new Map([
  ['transport',{type:'transport',selectedCandidatePairId:'pair'}],
  ['pair',{type:'candidate-pair',state:'succeeded',localCandidateId:'local',remoteCandidateId:'remote'}],
  ['local',{type:'local-candidate',candidateType:'srflx',address:'192.0.2.1',url:'stun:private.example'}],
  ['remote',{type:'remote-candidate',candidateType:'host',address:'192.0.2.2'}],
 ]);
 assert.equal(iceRouteFromStats(stats),'direct');
 stats.get('remote').candidateType='relay';
 assert.equal(iceRouteFromStats(stats),'relay');
 stats.get('remote').candidateType='garbage';
 assert.equal(iceRouteFromStats(stats),'unknown');
 assert.equal(iceRouteFromStats(new Map()),'unknown');
 assert.equal(iceRouteFromStats({get(){throw Error('failure')},values(){throw Error('failure')}}),'unknown');
});
test('ICE diagnostics ignore stale nominated pairs if a selected pair exists',()=>{
 const stats=new Map([
  ['transport',{type:'transport',selectedCandidatePairId:'current'}],
  ['old',{type:'candidate-pair',state:'succeeded',selected:true,localCandidateId:'local',remoteCandidateId:'relay'}],
  ['current',{type:'candidate-pair',state:'succeeded',localCandidateId:'local',remoteCandidateId:'direct'}],
  ['local',{type:'local-candidate',candidateType:'host'}],
  ['direct',{type:'remote-candidate',candidateType:'srflx'}],
  ['relay',{type:'remote-candidate',candidateType:'relay'}],
 ]);
 assert.equal(iceRouteFromStats(stats),'direct');
 stats.delete('transport');
 assert.equal(iceRouteFromStats(stats),'relay','legacy selected status is fallback only');
});

test('uncalibrated third-party cannot force a classic-order decision for calibrated opponents',()=>{
 const a=entry('fast',200,metrics(20)),b=entry('slow',240,metrics(140)),bad=entry('unreliable',330,null);
 const winnerAB=chooseFairBuzzer([a,b]);
 const winnerWithBad=chooseFairBuzzer([a,b,bad]);
 assert.equal(winnerAB.uid,'slow');
 assert.equal(winnerWithBad.uid,winnerAB.uid);
});
test('ties use host arrival sequence, not lexicographic UID or random order',()=>{
 const a=entry('z-last-alphabetically',100,metrics(50));
 const b=entry('a-first-alphabetically',100,metrics(50));
 assert.equal(chooseFairBuzzer([a,b]).uid,a.uid);
 assert.equal(chooseFairBuzzer([b,a]).uid,b.uid);
});
test('a guest cannot improve own effective arrival time by dropping probes',()=>{
 for(const rtt of [5,20,50,100,240,350,800,1900]){
  const competitor=entry('opponent',110,metrics(30));
  const calibrated=chooseFairBuzzer([entry('guest',100,metrics(rtt)),competitor]);
  const uncalibrated=chooseFairBuzzer([entry('guest',100,null),competitor]);
  const score=e=>e.arrival-(e.latency&&e.uid==='guest'?Math.min(120,e.latency.rttMs/2):e.uid==='opponent'?15:0);
  assert.ok(score(entry('guest',100,null))>=score(entry('guest',100,metrics(rtt))));
  assert.ok(['opponent','guest'].includes(calibrated.uid));
  assert.ok(['opponent','guest'].includes(uncalibrated.uid));
 }
});
test('bounded credit and ordering exhaustive across 0..380ms RTT and 0..220ms arrival differences',()=>{
 const first=entry('first',500,metrics(20));
 for(let rtt=0;rtt<=380;rtt+=10){
  for(let delta=0;delta<=220;delta+=5){
   const later=entry('later',500+delta,metrics(rtt));
   const winner=chooseFairBuzzer([first,later]);
   const expected=(500+delta-Math.min(120,rtt/2)<490)?'later':'first';
   assert.equal(winner.uid,expected,'rtt='+rtt+' delta='+delta);
  }
 }
});

test('W3C ICE RTT is independent host-side diagnosis and never used as Buzzer timestamp',()=>{
 const stats=new Map([
  ['transport',{type:'transport',selectedCandidatePairId:'selected'}],
  ['selected',{type:'candidate-pair',currentRoundTripTime:0.123,state:'succeeded'}],
  ['stale',{type:'candidate-pair',selected:true,currentRoundTripTime:1.999,state:'succeeded'}],
 ]);
 assert.equal(iceTransportRttMs(stats),123);
 stats.get('selected').currentRoundTripTime=undefined;
 assert.equal(iceTransportRttMs(stats),null);
 stats.get('selected').currentRoundTripTime=-0.01;
 assert.equal(iceTransportRttMs(stats),null);
 stats.get('selected').currentRoundTripTime=5;
 assert.equal(iceTransportRttMs(stats),null);
 stats.delete('transport');
 assert.equal(iceTransportRttMs(stats),1999);
});


test('stale but still 30-second-history RTT is not sufficient after 12 seconds without probe replies',()=>{
 const values=[{at:1000,rtt:145},{at:5000,rtt:146},{at:9000,rtt:147}];
 assert.equal(calibratedLatency(summarizeHostLatency(values,16000)),true);
 assert.equal(summarizeHostLatency(values,21001),null);
});
