// Private authoritative meme state. Only publicMeme() may leave the host.
const fail=(ok,message)=>{if(!ok)throw Error(message);};
const cap=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
export function normalizeCaptions(raw){
 fail(Array.isArray(raw)&&raw.length>=1&&raw.length<=4,'Ein bis vier Textfelder erforderlich.');
 const captions=raw.map(x=>{fail(x&&typeof x.text==='string'&&x.text.length<=240,'Ungültiger Memetext.');return {text:x.text.trim(),x:cap(x.x,5,95),y:cap(x.y,5,95),size:cap(x.size,2,12),color:['white','black','yellow','red'].includes(x.color)?x.color:'white',align:['left','center','right'].includes(x.align)?x.align:'center',outline:x.outline!==false};}).filter(x=>x.text);
 fail(captions.length,'Mindestens einen Text eingeben.');return captions;
}
export function createMemeRound(round,roster,points){return {round,phase:'create',participants:Object.fromEntries(Object.entries(roster||{}).map(([id,p])=>[id,{team:p.team}])),points,submissions:{},votes:{},gallery:[],results:null};}
export function submitMeme(s,uid,captions,id){
 fail(s?.phase==='create'&&Object.hasOwn(s.participants,uid),'Diese Meme-Runde ist nicht offen.');
 fail(!Object.hasOwn(s.submissions,uid),'Du hast bereits ein Meme abgegeben.');
 fail(typeof id==='string'&&id.length>=12&&!Object.values(s.submissions).some(x=>x.id===id),'Ungültige Meme-ID.');
 s.submissions[uid]={id,captions:normalizeCaptions(captions)};
}
export function beginMemeVote(s,random=Math.random){
 fail(s?.phase==='create','Meme-Erstellung ist beendet.');
 const gallery=Object.values(s.submissions).map(x=>({id:x.id,captions:x.captions}));
 fail(gallery.length>=2,'Mindestens zwei Memes für eine Abstimmung erforderlich.');
 for(let i=gallery.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[gallery[i],gallery[j]]=[gallery[j],gallery[i]];}
 s.gallery=gallery;s.phase='vote';
}
export function voteMeme(s,uid,id){
 fail(s?.phase==='vote'&&Object.hasOwn(s.participants,uid),'Abstimmung nicht offen.');
 fail(!Object.hasOwn(s.votes,uid),'Du hast bereits abgestimmt.');
 fail(s.gallery.some(x=>x.id===id)&&s.submissions[uid]?.id!==id,'Du kannst nur für ein fremdes Meme stimmen.');
 s.votes[uid]=id;
}
export function finishMemeVote(s,scoreMode){
 fail(s?.phase==='vote','Abstimmung bereits beendet.');
 const counts=Object.fromEntries(s.gallery.map(x=>[x.id,0]));
 for(const id of Object.values(s.votes))counts[id]++;
 const max=Math.max(0,...Object.values(counts));
 const winners=max?s.gallery.filter(x=>counts[x.id]===max).map(x=>x.id):[];
 const units=[...new Set(Object.entries(s.submissions).filter(([,x])=>winners.includes(x.id)).map(([uid])=>scoreMode==='individual'?uid:s.participants[uid].team))].filter(Boolean);
 const awards=units.map(id=>({id,points:s.points/units.length}));
 s.results={counts,winners};s.phase='result';return awards;
}
export function publicMeme(s,uid=''){
 if(!s)return null;
 const eligible=Object.hasOwn(s.participants,uid);
 return {phase:s.phase,total:Object.keys(s.participants).length,submitted:Object.keys(s.submissions).length,voted:Object.keys(s.votes).length,
  gallery:s.phase==='create'?[]:s.gallery.map(x=>({id:x.id,captions:x.captions.map(y=>({...y}))})),
  ...(s.results?{results:{counts:{...s.results.counts},winners:[...s.results.winners]}}:{}),
  ...(eligible?{eligible:true,ownId:s.submissions[uid]?.id||'',hasVoted:Object.hasOwn(s.votes,uid),...(s.phase==='create'&&s.submissions[uid]?{ownCaptions:s.submissions[uid].captions.map(x=>({...x}))}:{})}:{})};
}
