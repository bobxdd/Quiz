export function randomInt(n){if(!Number.isInteger(n)||n<1||n>0x100000000)throw Error('Ungültiger Zufallsbereich');const a=new Uint32Array(1),limit=Math.floor(0x100000000/n)*n;do{globalThis.crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
export const randomHex=n=>Array.from(globalThis.crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
export function roleRules(s,enabled,special){
 const imposters={},copies={},guaranteed={};
 for(const r of enabled){const n=s.copies?.[r]??1;if(!Number.isInteger(n)||n<1||n>3)throw Error('Rollenlimit 1–3');copies[r]=n}
 for(const t of ['blue','red']){const n=s.imposters?.[t]??1;if(![1,2].includes(n))throw Error('1–2 Imposter pro Team');imposters[t]=n;guaranteed[t]={};let total=0;for(const r of enabled){const v=s.guaranteed?.[t]?.[r]??0;if(!Number.isInteger(v)||v<0||v>copies[r])throw Error('Ungültige feste Rollenanzahl');if(v){guaranteed[t][r]=v;total+=v}}if(total>Math.min(special,4-n))throw Error('Zu viele feste Spezialrollen für '+t)}
 return {imposters,copies,guaranteed};
}