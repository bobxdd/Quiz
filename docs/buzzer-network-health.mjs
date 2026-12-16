/**
 * Passive, diagnostic-only RTC latency sampling.
 * These guest-reported measurements MUST NEVER decide or compensate a buzzer.
 * They are deliberately bounded and contain no addresses, ICE candidates,
 * room secrets, timestamps of clicks, or other player-visible state.
 */
const MAX_RTT_MS = 2000;
const MAX_SAMPLES = 8;
const WINDOW_MS = 65000;
const REPORT_TTL_MS = 35000;

const validRtt = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_RTT_MS;
const median = values => {
 const sorted = [...values].sort((a,b) => a-b), n=sorted.length;
 return n % 2 ? sorted[(n-1)/2] : (sorted[n/2-1] + sorted[n/2])/2;
};

/** Based exclusively on monotonic local RTT samples; no clock offset inferred. */
export function summarizeBuzzerLatency(history, at) {
 if(!Array.isArray(history) || !Number.isFinite(at))return null;
 const samples = history.filter(s=>s && validRtt(s.rtt) &&
  Number.isFinite(s.received) && s.received<=at && at-s.received<=WINDOW_MS).slice(-MAX_SAMPLES);
 if(!samples.length)return null;
 const rtts=samples.map(s=>s.rtt);
 const fluctuation=samples.length<3?null:
  Math.round(rtts.slice(1).reduce((total,ms,i)=>total+Math.abs(ms-rtts[i]),0)/(rtts.length-1));
 return {rttMs:Math.round(median(rtts)),fluctuationMs:fluctuation,samples:samples.length};
}

/** Treat the client's report as untrusted display information, never authority. */
export function sanitizeBuzzerLatencyReport(value,receivedAt) {
 if(!value || typeof value!=='object' || Array.isArray(value) || !Number.isFinite(receivedAt))return null;
 const {rttMs,fluctuationMs,samples}=value;
 if(!Number.isInteger(rttMs) || !validRtt(rttMs) ||
    !Number.isInteger(samples) || samples<1 || samples>MAX_SAMPLES ||
    !(fluctuationMs===null || (Number.isInteger(fluctuationMs) && validRtt(fluctuationMs))))return null;
 // "Fluctuation" requires at least three consecutive measurements.
 if(samples<3 && fluctuationMs!==null)return null;
 return {rttMs,fluctuationMs,samples,receivedAt};
}

export function recentBuzzerLatency(value,now) {
 if(!value || !Number.isFinite(now) || !Number.isFinite(value.receivedAt) ||
    now<value.receivedAt || now-value.receivedAt>REPORT_TTL_MS)return null;
 return {rttMs:value.rttMs,fluctuationMs:value.fluctuationMs,samples:value.samples};
}
