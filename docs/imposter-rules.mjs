export function randomInt(n){if(!Number.isInteger(n)||n<1||n>0x100000000)throw Error('Ungültiger Zufallsbereich');const a=new Uint32Array(1),limit=Math.floor(0x100000000/n)*n;do{globalThis.crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
export const randomHex=n=>Array.from(globalThis.crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
export function roleRules(s,enabled,special){
 const blue=s.imposters?.blue??1,red=s.imposters?.red??1;
 if(![1,2].includes(blue)||blue!==red)throw Error('Beide Teams benötigen gleich viele Imposter (1 oder 2).');
 const copies={},fixed={};let total=0;
 for(const r of new Set(enabled)){const n=s.copies?.[r]??1;if(!Number.isInteger(n)||n<1||n>3)throw Error('Rollenlimit 1–3');copies[r]=n;
 const a=s.guaranteed?.blue?.[r]??0,b=s.guaranteed?.red?.[r]??0;
 if(!Number.isInteger(a)||a<0||a>n||a!==b)throw Error('Feste Rollen müssen in beiden Teams identisch sein.');
 if(a){fixed[r]=a;total+=a}}
 if(total>Math.min(special,4-blue))throw Error('Zu viele feste Spezialrollen für fünf Plätze pro Team.');
 return {imposters:{blue,red},copies,guaranteed:{blue:{...fixed},red:{...fixed}}};
}
