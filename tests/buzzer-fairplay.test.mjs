import test from 'node:test';
import assert from 'node:assert/strict';
import {FAIRPLAY_WINDOW_MS,FAIRPLAY_MAX_CREDIT_MS,summarizeHostLatency,calibratedLatency,chooseFairBuzzer} from '../docs/buzzer-fairplay.mjs';
import {summarizeBuzzerLatency,sanitizeBuzzerLatencyReport,recentBuzzerLatency} from '../docs/buzzer-network-health.mjs';

const metrics=(rttMs,fluctuationMs=2,samples=6)=>({rttMs,fluctuationMs,samples});
const entry=(uid,arrival,latency)=>({uid,arrival,latency});

test('legacy-compatible fallback for uncalibrated guests uses the first HOST arrival',()=>{
 const winner=chooseFairBuzzer([entry('first',100,metrics(20)),entry('second',140,null)]);
 assert.equal(winner.uid,'first');assert.equal(winner.method,'arrival-fallback');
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
 assert.equal(winner.uid,'first');assert.equal(winner.method,'arrival-fallback');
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
