export const range=n=>Array.from({length:n},(_,i)=>i);
export function random(n){
 const u=new Uint32Array(1);
 do{crypto.getRandomValues(u)}while(u[0]>=4294967296-4294967296%n);
 return u[0]%n;
}
export function shuffle(a){
 for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
export const next=(s,p=s.turn)=> (p+(s.dir||1)+s.n)%s.n;
export const note=(s,p,text)=>{s.log.unshift([p,text]);s.log.length=Math.min(s.log.length,16)};
export function finish(s,p,text){s.winner=p;s.reason=text}
export function refill(s){
 if(!s.deck.length&&s.pile.length>1)s.deck=shuffle(s.pile.splice(0,s.pile.length-1));
 return s.deck.length;
}
export function take(s,p,n=1){
 let count=0;
 while(count<n&&refill(s)){s.hands[p].push(s.deck.pop());count++}
 return count;
}
export const suits=['♥','♣','♦','♠'];
export const pack=(ranks=['7','8','9','10','B','D','K','A'])=>suits.flatMap(x=>ranks.map(r=>x+r));
export const rank=c=>c.slice(1);
export function deal(s,deck,n){
 s.deck=shuffle(deck);s.hands=range(s.n).map(()=>s.deck.splice(0,n));s.pile=[];
}

export function highest(s,why){
 const best=Math.max(...s.points),wins=range(s.n).filter(i=>s.points[i]===best);
 finish(s,wins.length===1?wins[0]:-1,why+' · '+best+' Punkte');
}

export function teamEnd(s,ids,why){
 ids.forEach(i=>s.points[i]++);
 finish(s,-1,why+' · '+ids.map(i=>s.names[i]).join(', '));
}
