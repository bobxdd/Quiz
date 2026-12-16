/**
 * Optional best-effort host-side latency compensation for buzzer rounds.
 * Never trust client timestamps; measure round trips at the host.
 * No method can determine one-way network latency or true physical click times.
 */
export const FAIRPLAY_WINDOW_MS=170;
export const FAIRPLAY_MAX_CREDIT_MS=120;
const MIN_SAMPLES=3,MAX_RTT_MS=2000,MAX_SAMPLE_AGE_MS=30000;
const median=values=>{
 const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
 return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
};

/** Host-measured samples only; no IP addresses or client-provided timestamps. */
export function summarizeHostLatency(history,now){
 if(!Array.isArray(history)||!Number.isFinite(now))return null;
 const recent=history.filter(sample=>sample&&Number.isFinite(sample.at)&&sample.at<=now&&
  now-sample.at<=MAX_SAMPLE_AGE_MS&&Number.isFinite(sample.rtt)&&
  sample.rtt>=0&&sample.rtt<=MAX_RTT_MS).slice(-8);
 if(!recent.length||now-recent[recent.length-1].at>12000)return null;
 const rtts=recent.map(s=>s.rtt);
 const fluctuation=rtts.length<3?null:median(rtts.slice(1).map((v,i)=>Math.abs(v-rtts[i])));
 return {rttMs:Math.round(median(rtts)),
   fluctuationMs:fluctuation===null?null:Math.round(fluctuation),
   spreadMs:Math.round(Math.max(...rtts)-Math.min(...rtts)),samples:rtts.length};
}
export function calibratedLatency(value){
 return !!value&&Number.isFinite(value.rttMs)&&value.rttMs>=0&&
  value.rttMs<=MAX_RTT_MS&&Number.isInteger(value.samples)&&value.samples>=MIN_SAMPLES&&
  Number.isFinite(value.fluctuationMs)&&value.fluctuationMs<=45&&
  Number.isFinite(value.spreadMs)&&value.spreadMs>=0&&value.spreadMs<=90;
}
/**
 * Compare arrivals on the HOST'S monotonic clock. For missing/unstable
 * calibration, grant THAT participant zero credit without suppressing the others.
 * This is a heuristic, not a proof of click ordering; game host remains authority.
 */
export function chooseFairBuzzer(entries){
 if(!Array.isArray(entries)||!entries.length)return null;
 // Sorting is stable by ECMAScript specification. On identical monotonic
 // timestamps retain host packet processing order, never alphabetical UID.
 const sorted=[...entries].filter(e=>e&&Number.isFinite(e.arrival)&&typeof e.uid==='string')
  .sort((a,b)=>a.arrival-b.arrival);
 if(!sorted.length)return null;
 // IMPORTANT: One deliberately uncalibrated peer must NOT disable latency
 // compensation for every OTHER participant. Each peer receives a credit
 // only when its own RTT is sufficiently calibrated; otherwise zero credit.
 // This is a conservative fallback, not proof of actual click ordering.
 const adjusted=sorted.map(e=>{
  const calibrated=calibratedLatency(e.latency);
  return {...e,effectiveAt:e.arrival-(calibrated?Math.min(FAIRPLAY_MAX_CREDIT_MS,e.latency.rttMs/2):0),calibrated};
 }).sort((a,b)=>a.effectiveAt-b.effectiveAt||a.arrival-b.arrival);
 return {...adjusted[0],method:adjusted.every(e=>e.calibrated)?'bounded-rtt-estimate':'per-peer-fallback'};
}

/** Return ONLY a coarse route label; never retain ICE IPs, URLs or full stats. */
export function iceRouteFromStats(report){
 if(typeof report?.get!=='function'||typeof report?.values!=='function')return 'unknown';
 try{
  const values=[...report.values()];
  // A nominated pair can remain nominated after a handover; prefer the
  // selectedCandidatePairId of the actual transport (W3C WebRTC Stats).
  const transport=values.find(s=>s?.type==='transport'&&s.selectedCandidatePairId);
  const pair=transport?report.get(transport.selectedCandidatePairId):
   values.find(s=>s?.type==='candidate-pair'&&s.state==='succeeded'&&s.selected===true);
  if(!pair||pair.type!=='candidate-pair')return 'unknown';
  const local=report.get(pair.localCandidateId),remote=report.get(pair.remoteCandidateId);
  const known=['host','srflx','prflx','relay'];
  if(!known.includes(local?.candidateType)||!known.includes(remote?.candidateType))return 'unknown';
  return local.candidateType==='relay'||remote.candidateType==='relay'?'relay':'direct';
 }catch{return 'unknown';}
}

/** Optional independent transport RTT diagnostic (seconds in W3C stats).
 * Never used for winner arbitration: STUN RTT may be stale or missing.
 */
export function iceTransportRttMs(report){
 if(typeof report?.get!=='function'||typeof report?.values!=='function')return null;
 try{
  const values=[...report.values()];
  const selected=values.find(s=>s?.type==='transport'&&typeof s.selectedCandidatePairId==='string');
  const pair=selected?report.get(selected.selectedCandidatePairId):
   values.find(s=>s?.type==='candidate-pair'&&s.state==='succeeded'&&s.selected===true);
  const seconds=pair?.currentRoundTripTime;
  return typeof seconds==='number'&&Number.isFinite(seconds)&&seconds>=0&&seconds<=2
   ?Math.round(seconds*1000):null;
 }catch{return null;}
}
