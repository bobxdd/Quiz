import {randomInt,randomHex,roleRules} from './imposter-rules.mjs';
export const roles={
 Imposter:{color:'#ff334e',goal:'escape',match:'loss',text:'Verliere das Match, ohne abgewählt zu werden.'},
 Crewmate:{color:'#a7d7d4',goal:'catch',text:'Gewinne und enttarne den Imposter.'},
 Spy:{color:'#8da7ff',goal:'catch',ability:'inspect',text:'Überprüfe einmal geheim einen anderen Spieler.'},
 Bodyguard:{color:'#e4bc75',goal:'protect',target:true,text:'Dein Schützling darf das Todeslimit nicht überschreiten.'},
 Jester:{color:'#ed64cb',goal:'self',text:'Gewinne, aber lass dich als Imposter abwählen.'},
 Lawyer:{color:'#54bcb9',goal:'defend',target:true,text:'Verhindere die Abwahl deines Mandanten.'},
 Mayor:{color:'#b68cf5',goal:'catch',weight:2,text:'Deine Stimme zählt doppelt.'},
 Pacifist:{color:'#98c58a',goal:'lowkp',text:'Erreiche die niedrigste Killbeteiligung im Team.'},
 Hater:{color:'#ed8867',goal:'rival',target:true,text:'Dein Rivale muss abgewählt werden.'},
 Engineer:{color:'#f9a44e',goal:'assists',text:'Erreiche die meisten Assists deines Teams. Eigene optionale Rolle.'}
};
const lanes=['Top','Jungle','Mid','ADC','Support'];
const specialties=Object.keys(roles).filter(r=>!['Imposter','Crewmate'].includes(r));
const goalNames={catch:'Team enttarnt Imposter',protect:'Todeslimit des Zielspielers',self:'Selbst abgewählt',defend:'Zielspieler nicht abgewählt',rival:'Zielspieler abgewählt',lowkp:'Niedrigste Killbeteiligung',assists:'Meiste Assists'};
const catalog=r=>r.catalog??roles;
function buildCatalog(settings){
 const out=structuredClone(roles),custom=settings.custom??[];
 for(const role of ['Crewmate','Imposter','Spy','Mayor']){out[role].goal=null;out[role].kind=['Crewmate','Imposter'].includes(role)?'base':'ability'}
 for(const role of Object.keys(out))out[role].kind??='task';
 assert(Array.isArray(custom)&&custom.length<=12,'Maximal 12 eigene Rollen');
 for(const item of custom){
  const n=String(item.name??'').trim(),goal=item.goal;
  assert(/^[A-Za-z][A-Za-z0-9 _-]{1,23}$/.test(n)&&!Object.keys(out).some(x=>x.toLowerCase()===n.toLowerCase())&&!['spokesman','detective'].includes(n.toLowerCase()),'Ungültiger oder bereits verwendeter Rollenname');
  assert(Object.hasOwn(goalNames,goal)&&['win','loss'].includes(item.match),'Ungültiges Rollenziel');
  assert(/^#[0-9a-f]{6}$/i.test(item.color)&&integer(item.weight??1,1,2),'Ungültige Darstellung oder Stimme');
  const target=['protect','defend','rival'].includes(goal);
  out[n]={color:item.color,goal,match:item.match,weight:item.weight??1,target,ability:item.scan===true?'inspect':null,text:String(item.text??'').trim().slice(0,200)||goalNames[goal],custom:true,kind:'task'};
 }
 return out;
}
const token=()=>randomHex(32);
const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
const pick=a=>a[randomInt(a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
// Accept old Detective presets without renaming roles already dealt in saved games.
function normalizeRoleSettings(settings){
 const s={...settings},rename=x=>x==='Detective'?'Spy':x,keys=o=>Object.fromEntries(Object.entries(o??{}).map(([k,v])=>[rename(k),v]));
 if(Array.isArray(s.enabled))s.enabled=s.enabled.map(rename);
 for(const k of ['points','outcomes','failures','taskRequiresWin','weights','copies'])if(s[k])s[k]=keys(s[k]);
 if(s.guaranteed)s.guaranteed={blue:keys(s.guaranteed.blue),red:keys(s.guaranteed.red)};
 return s;
}
export function newRoom(code,name,settings={},playing=true){
 const p={id:token().slice(0,16),token:token(),name:cleanName(name),playing:!!playing};
 settings=normalizeRoleSettings(settings);
 const definitions=buildCatalog(settings),selectable=Object.keys(definitions).filter(r=>!['Imposter','Crewmate'].includes(r));
 const maxRounds=settings.rounds??3,limit=settings.limit??4,special=settings.special??3;
 const discussion=settings.discussion??180,voting=settings.voting??60;assert(integer(discussion,15,3600)&&integer(voting,15,3600),'Ungültige Zeit');
 const weights={};for(const role of Object.keys(definitions)){const w=settings.weights?.[role]??1;assert(integer(w,1,100),'Ungültiges Rollengewicht');weights[role]=w}
 assert(integer(maxRounds,1,20)&&integer(limit,1,20)&&integer(special,0,3),'Ungültige Einstellungen');
 const enabled=(settings.enabled??selectable.filter(r=>r!=='Engineer')).filter(r=>selectable.includes(r));
 const composition=roleRules(settings,enabled,special);
 const points={},outcomes={},failures={},taskRequiresWin={};for(const r of Object.keys(definitions)){const task=definitions[r].kind==='task',v=settings.points?.[r]??(r==='Imposter'?[2,0,3]:[2,task?2:0,1]);assert(Array.isArray(v)&&v.length===3&&v.every(x=>integer(x,-20,20)),'Ungültige Punkte');points[r]=[v[0],task?v[1]:0,v[2]];const o=settings.outcomes?.[r]??(definitions[r].match==='loss'?[0,v[0]]:[v[0],0]);assert(Array.isArray(o)&&o.length===2&&o.every(x=>integer(x,-20,20)),'Ungültige Sieg-/Niederlagenpunkte');outcomes[r]=o;const f=settings.failures?.[r]??[0,0];assert(Array.isArray(f)&&f.length===2&&f.every(x=>integer(x,-20,0)),'Ungültige Minuspunkte');failures[r]=[task?f[0]:0,f[1]];taskRequiresWin[r]=task&&(settings.taskRequiresWin?.[r]??(r==='Jester'))===true}
 return {code,host:p.id,players:[p],round:1,phase:'lobby',settings:{rounds:maxRounds,limit,special,...composition,singleVote:true,captainReview:settings.captainReview!==false,enabled:[...new Set(enabled)],scoreVersion:2,points,outcomes,failures,taskRequiresWin,weights,discussion,voting,autoAdvance:settings.autoAdvance!==false,jungleRule:settings.jungleRule===true,moderator:!playing&&settings.moderator===true},revision:0,attempt:1,catalog:definitions,archive:[],audit:[],paused:false,undone:[],teams:{blue:[],red:[]},captains:{},lanes:{},acknowledged:{},history:[],adjustments:[],roles:{},votes:{},firstVotes:{},reveal:0};
}
function cleanName(s){s=String(s??'').trim();assert(s.length>=1&&s.length<=28,'Name muss 1–28 Zeichen haben');return s}
export function join(r,name){
 assert(r.phase==='lobby','Beitritt nur in der Lobby');assert(r.players.filter(p=>p.playing).length<10,'Lobby voll');
 name=cleanName(name);assert(!r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()),'Name bereits vergeben');
 const p={id:token().slice(0,16),token:token(),name,playing:true};r.players.push(p);return p;
}
export function spectator(r,name){assert(r.players.filter(p=>p.spectator).length<20,'Zuschauerlimit erreicht');const p={id:token().slice(0,16),token:token(),name:cleanName(name),playing:false,spectator:true};r.players.push(p);return p}
export function actor(r,t){const p=r.players.find(p=>p.token===t);assert(p,'Ungültiger Zugang');return p}
const ids=r=>r.players.filter(p=>p.playing).map(p=>p.id);
const teamOf=(r,id)=>['blue','red'].find(t=>r.teams[t].includes(id));
const host=(r,p)=>assert(p.id===r.host,'Nur Host');
const phase=(r,...p)=>assert(p.includes(r.phase),'Aktion in dieser Phase nicht erlaubt');
const currentTurn=r=>r.teams.blue.length<=r.teams.red.length?'blue':'red';
function setTeams(r,blue,red){
 const all=[...blue,...red];assert(blue.length===5&&red.length===5&&new Set(all).size===10&&all.every(x=>ids(r).includes(x)),'Zwei vollständige Teams nötig');
 r.teams={blue,red};r.captains={blue:blue[0],red:red[0]};r.phase='ready'
}
function deal(r){
 for(const t of ['blue','red'])if(!r.teams[t].includes(r.captains[t]))r.captains[t]=r.teams[t][0];
 const config=roleRules(r.settings,r.settings.enabled,r.settings.special);
 const slots=config.imposters.blue,pool=[],available=[...new Set(r.settings.enabled)];
 for(const role of available)for(let i=0;i<(config.guaranteed.blue[role]??0);i++)pool.push(role);
 const target=Math.min(r.settings.special,4-slots);
 while(pool.length<target){const candidates=available.filter(x=>pool.filter(y=>y===x).length<(config.copies[x]??1));if(!candidates.length)break;pool.push(weighted(candidates,x=>r.settings.weights?.[x]??1))}
 const shared=[...Array(slots).fill('Imposter'),...pool];
 for(const team of ['blue','red']){
  const members=shuffle(r.teams[team]),others=[...members];
  for(const role of shared){const id=weighted(others,x=>1/(1+3*r.history.filter(h=>h.scores.some(s=>s.id===x&&s.role===role)).length));others.splice(others.indexOf(id),1);r.roles[id]={role,...(catalog(r)[role].target?{target:pick(members.filter(x=>x!==id))}:{})}}
  for(const id of others)r.roles[id]={role:'Crewmate'};
 }r.phase='match';
}
function weighted(a,w){const entries=a.map(x=>[x,w(x)]);let n=randomInt(1000000)/1000000*entries.reduce((s,x)=>s+x[1],0);for(const [x,v] of entries){n-=v;if(n<0)return x}return a.at(-1)}
function tally(r,team,votes,candidates){
 const count=Object.fromEntries(candidates.map(id=>[id,0]));
 for(const id of r.teams[team]){const v=votes[id];if(v!==null&&Object.hasOwn(count,v))count[v]+=catalog(r)[r.roles[id].role].weight??1}
 const max=Math.max(0,...Object.values(count));return {count,leaders:max?Object.keys(count).filter(id=>count[id]===max):[]}
}
function closeVotes(r){
 const runoff=r.phase==='runoff';if(!runoff){r.firstVotes={...r.votes};r.firstTallies={};r.runoff={};r.out={};}
 for(const t of ['blue','red']){
  if(runoff&&!r.runoff[t])continue;
  const x=tally(r,t,r.votes,runoff?r.runoff[t]:r.teams[t]);
  if(!runoff){r.firstTallies[t]=x.count;if(x.leaders.length>1&&!r.settings.singleVote)r.runoff[t]=x.leaders;else r.out[t]=x.leaders.length===1?x.leaders[0]:null}
  else {r.runoffTallies??={};r.runoffTallies[t]=x.count;r.out[t]=x.leaders.length===1?x.leaders[0]:null}
 }
 if(!runoff&&Object.keys(r.runoff).length){r.phase='runoff';r.votes={};return}
 r.phase='reveal';r.deadline=null;r.reveal=0;r.taskReviews={};r.reviewVotes={};r.reviewUndo=[];r.reviewRedo=[];r.revealOrder=['blue','red'].flatMap(t=>[...r.teams[t]].sort((a,b)=>Number(b===r.out[t])-Number(a===r.out[t])));
}
function needsReview(r,id){return catalog(r)[r.roles[id]?.role]?.kind==='task'}
function reviewPending(r){return (r.revealOrder??[]).slice(0,r.reveal).find(id=>needsReview(r,id)&&!Object.hasOwn(r.taskReviews??{},id))??null}
function reviewJudge(r,id){const t=teamOf(r,id),captain=r.captains[t];return captain===id?r.teams[t].find(x=>x!==id):captain}
function reviewProjection(r,p){if(!r.settings.captainReview||r.phase!=='reveal')return null;const pending=reviewPending(r),shown=(r.revealOrder??[]).slice(0,r.reveal),id=pending??shown.at(-1),next=r.revealOrder?.[r.reveal],scores=score(r);const s=scores.find(x=>x.id===id),votes=Object.values(r.reviewVotes?.[id]??{}),last=r.reviewUndo?.at(-1),redo=r.reviewRedo?.at(-1)?.id;return {next:next?{id:next,team:teamOf(r,next),captain:r.captains[teamOf(r,next)]}:null,pending,active:id?{id,role:s.role,target:s.target,team:teamOf(r,id),taskApplicable:s.taskApplicable,condition:catalog(r)[s.role].text,taskAward:s.awards.goal,taskFailure:s.awards.taskFail,taskPoints:s.goalMet===null?null:s.goal,requiresWin:!!r.settings.taskRequiresWin?.[s.role],won:s.won,decision:s.review,judge:reviewJudge(r,id),yes:votes.filter(x=>x).length,no:votes.filter(x=>!x).length,myOpinion:r.reviewVotes?.[id]?.[p.id]??null,canVote:pending===id&&p.id!==id&&teamOf(r,p.id)===teamOf(r,id),canConfirm:pending===id&&reviewJudge(r,id)===p.id}:null,decisions:Object.fromEntries(shown.filter(x=>r.taskReviews?.[x]).map(x=>[x,r.taskReviews[x]])),undo:last&&reviewJudge(r,last)===p.id?last:null,redo:redo&&reviewJudge(r,redo)===p.id&&pending===redo?redo:null,canBook:r.reveal===10&&!pending&&(p.id===r.host||Object.values(r.captains).includes(p.id))}}
function score(r){
 return ids(r).map(id=>{
 const a=r.roles[id],role=a.role,d=catalog(r)[role],t=teamOf(r,id),members=r.teams[t],imposters=members.filter(x=>r.roles[x].role==='Imposter'),out=r.out[t];
 const stats=!r.settings.captainReview?r.stats:null,own=stats?.[id],sum=stats?members.reduce((s,x)=>s+stats[x][0],0):0;
 const goals={escape:out!==id,catch:imposters.includes(out),protect:stats?stats[a.target]?.[1]<=r.settings.limit:null,self:out===id,defend:out!==a.target,rival:out===a.target,lowkp:stats?sum>0&&members.every(x=>own[0]+own[2]<=stats[x][0]+stats[x][2]):null,assists:stats?members.every(x=>own[2]>=stats[x][2]):null};
 const weights=r.settings.points[role],won=r.winner===t,modern=r.settings.scoreVersion===2,taskApplicable=!modern||d.kind==='task',automaticCondition=taskApplicable&&!r.settings.captainReview?!!goals[d.goal]:null,review=r.settings.captainReview?r.taskReviews?.[id]:null,taskCondition=review?review.met:automaticCondition,goalMet=taskApplicable&&taskCondition!==null?taskCondition&&(!modern||!r.settings.taskRequiresWin?.[role]||won):null,voteMet=role==='Imposter'?out!==id:imposters.includes(r.firstVotes[id]);
 const outcome=r.settings.outcomes?.[role]??(d.match==='loss'?[0,weights[0]]:[weights[0],0]),failure=modern?(r.settings.failures?.[role]??[0,0]):[0,0],ballot=role==='Imposter'||r.firstVotes[id]!=null;
 const m=outcome[won?0:1],g=taskApplicable&&goalMet!==null?(goalMet?weights[1]:failure[0]):0,v=voteMet?weights[2]:ballot?failure[1]:0;
 const evidence=modern&&taskApplicable&&stats?({protect:{deaths:stats[a.target]?.[1],limit:r.settings.limit},lowkp:{participation:sum?Math.round((own[0]+own[2])/sum*1000)/10:null,minimum:sum?Math.round(Math.min(...members.map(x=>stats[x][0]+stats[x][2]))/sum*1000)/10:null},assists:{assists:own[2],maximum:Math.max(...members.map(x=>stats[x][2]))}}[d.goal]??null):null;
 return {id,role,target:a.target??null,won,goalMet,voteMet,taskApplicable,taskCondition,automaticCondition,review:review?structuredClone(review):null,ballot,match:m,goal:g,vote:v,total:m+g+v,max:Math.max(...outcome)+(taskApplicable?Math.max(weights[1],failure[0]):0)+Math.max(weights[2],failure[1],0),awards:{win:outcome[0],loss:outcome[1],goal:weights[1],vote:weights[2],taskFail:failure[0],voteFail:failure[1]},evidence};
 })
}
function book(r){if(r.settings.captainReview){assert(r.reveal===10,'Alle Rollen zuerst aufdecken');assert(ids(r).every(id=>!needsReview(r,id)||Object.hasOwn(r.taskReviews??{},id)),'Alle Sonderaufgaben zuerst bewerten')}assert(!r.history.some(h=>h.round===r.round),'Runde bereits gebucht');r.history.push({round:r.round,winner:r.winner,names:Object.fromEntries(r.players.map(p=>[p.id,p.name])),scores:score(r),out:{...r.out},teams:structuredClone(r.teams),lanes:structuredClone(r.lanes??{}),...(!r.settings.captainReview&&r.stats?{stats:structuredClone(r.stats)}:{}),tallies:structuredClone(r.firstTallies),participation:Object.fromEntries(['blue','red'].map(t=>[t,{submitted:r.teams[t].filter(id=>Object.hasOwn(r.firstVotes,id)).length,abstained:r.teams[t].filter(id=>Object.hasOwn(r.firstVotes,id)&&r.firstVotes[id]===null).length,missing:r.teams[t].filter(id=>!Object.hasOwn(r.firstVotes,id)).length}])),runoffTallies:structuredClone(r.runoffTallies??{})});r.phase=r.round===r.settings.rounds?'finished':'score'}
function reset(r){delete r.redoPick;delete r.taskReviews;delete r.reviewVotes;delete r.reviewUndo;delete r.reviewRedo;r.attempt=(r.attempt??1)+1;r.paused=false;r.remaining=null;r.undone=[];r.correctionUndo=[];r.correctionRedo=[];r.phase='lobby';r.teams={blue:[],red:[]};r.captains={};r.lanes={};r.acknowledged={};r.roles={};r.votes={};r.firstVotes={};r.reveal=0;for(const k of ['winner','stats','out','runoff','firstTallies','runoffTallies','revealOrder','deadline'])delete r[k]}
function readStats(r,a){assert(['blue','red'].includes(a.winner),'Sieger fehlt');if(r.settings.captainReview){r.winner=a.winner;delete r.stats;return}assert(ids(r).every(id=>Array.isArray(a.stats?.[id])&&a.stats[id].length===3&&a.stats[id].every(x=>integer(x,0,999))),'KDA für alle Spieler erforderlich');for(const t of ['blue','red']){const team=r.teams[t],other=r.teams[t==='blue'?'red':'blue'],kills=team.reduce((n,id)=>n+a.stats[id][0],0),otherDeaths=other.reduce((n,id)=>n+a.stats[id][1],0);assert(kills<=otherDeaths,'Teamkills überschreiten gegnerische Tode');assert(team.every(id=>a.stats[id][0]+a.stats[id][2]<=kills),'Kills + Assists eines Spielers überschreiten die Teamkills')}
 r.winner=a.winner;r.stats=Object.fromEntries(ids(r).map(id=>[id,a.stats[id]]))}
export function act(r,p,a){
 assert(a&&typeof a.type==='string','Ungültige Aktion');
 assert(!p.spectator,'Zuschauer können nicht eingreifen');assert(!r.paused||['resume','reset'].includes(a.type),'Runde pausiert');
 if(a.round!==undefined)assert(a.round===r.round&&a.attempt===(r.attempt??1)&&a.phase===r.phase,'Runde oder Phase geändert – erneut versuchen');
 if(a.revision!==undefined&&!['vote','inspect','close','ack-role','lane','review-vote','review-confirm'].includes(a.type)&&!(a.type==='result'&&r.phase==='match'))assert(a.revision===r.revision,'Stand geändert – bitte erneut versuchen');
 switch(a.type){
 case 'configure':host(r,p);phase(r,'lobby');{const all=Object.keys(catalog(r)).filter(x=>!['Imposter','Crewmate'].includes(x));assert(Array.isArray(a.enabled)&&a.enabled.every(x=>all.includes(x)),'Ungültige Rollenwahl');assert(integer(a.special,0,3),'Ungültige Anzahl Spezialrollen');const composition=roleRules({...r.settings,...a},a.enabled,a.special);const playing=a.playing===true;assert(!playing||ids(r).filter(id=>id!==p.id).length<10,'Kein Platz für den Host frei');if(a.awards!==undefined){assert(r.round===1&&(r.attempt??1)===1&&!r.history.length,'Punkte nach dem ersten Start gesperrt');const nextPoints={},nextOutcomes={},nextFailures={},nextGates={};for(const role of Object.keys(catalog(r))){const v=a.awards[role],modern=r.settings.scoreVersion===2,task=!modern||catalog(r)[role].kind==='task';assert(Array.isArray(v)&&(v.length===4||modern&&v.length===6)&&v.slice(0,4).every(x=>integer(x,modern?-20:0,20))&&v.slice(4).every(x=>integer(x,-20,0)),'Ungültige Punkte');nextPoints[role]=[Math.max(v[0],v[1]),task?v[2]:0,v[3]];nextOutcomes[role]=v.slice(0,2);nextFailures[role]=[task?(v[4]??0):0,v[5]??0];nextGates[role]=task&&a.taskRequiresWin?.[role]===true}r.settings.points=nextPoints;r.settings.outcomes=nextOutcomes;if(r.settings.scoreVersion===2){r.settings.failures=nextFailures;r.settings.taskRequiresWin=nextGates;}}p.playing=playing;r.settings.moderator=!playing&&a.moderator===true;r.settings.enabled=[...new Set(a.enabled)];r.settings.special=a.special;Object.assign(r.settings,composition);if(a.jungleRule!==undefined)r.settings.jungleRule=a.jungleRule===true;}break;
 case 'kick':host(r,p);phase(r,'lobby');assert(a.id!==r.host,'Host kann nicht entfernt werden');{const x=r.players.find(x=>x.id===a.id);assert(x,'Spieler nicht gefunden');r.archive??=[];r.archive.push({id:x.id,name:x.name,playing:false,retired:true});r.players=r.players.filter(x=>x.id!==a.id)}break;
 case 'pause':host(r,p);phase(r,'draft','ready','match','discussion','vote','runoff','reveal');r.paused=true;r.remaining=r.deadline?Math.max(0,r.deadline-Date.now()):null;r.deadline=null;break;
 case 'resume':host(r,p);assert(r.paused,'Nicht pausiert');r.paused=false;r.deadline=r.remaining===null?null:Date.now()+r.remaining;r.remaining=null;break;
 case 'undo-pick':host(r,p);phase(r,'draft','ready');{assert(r.captains.blue&&r.captains.red,'Kein Captain-Draft');const t=r.teams.blue.length===r.teams.red.length?'red':'blue';assert(r.teams[t].length>1,'Keine Wahl rückgängig');r.redoPick={team:t,id:r.teams[t].pop()};r.phase='draft'}break;
 case 'back':host(r,p);phase(r,'discussion','vote');assert(!Object.keys(r.votes).length,'Abstimmung läuft bereits');r.phase=r.phase==='discussion'?'match':'discussion';r.deadline=r.phase==='discussion'?Date.now()+(r.settings.discussion??180)*1000:null;break;
 case 'draft':host(r,p);phase(r,'lobby');assert(ids(r).length===10,'Genau zehn Spieler nötig');{const [blue,red]=shuffle(ids(r));r.captains={blue,red};r.teams={blue:[blue],red:[red]};r.phase='draft'}break;
 case 'redo-pick':host(r,p);phase(r,'draft');{const x=r.redoPick;assert(x&&currentTurn(r)===x.team&&!teamOf(r,x.id),'Keine Wahl wiederherstellbar');r.teams[x.team].push(x.id);delete r.redoPick;if(r.teams.blue.length===5&&r.teams.red.length===5)r.phase='ready'}break;
 case 'pick':phase(r,'draft');{const t=currentTurn(r);assert(r.captains[t]===p.id||p.id===r.host,'Nicht an der Reihe');assert(ids(r).includes(a.id)&&!teamOf(r,a.id),'Spieler nicht verfügbar');delete r.redoPick;r.teams[t].push(a.id);if(r.teams.blue.length===5&&r.teams.red.length===5)r.phase='ready'}break;
 case 'random':host(r,p);phase(r,'lobby');{const x=shuffle(ids(r));setTeams(r,x.slice(0,5),x.slice(5))}break;
 case 'manual':host(r,p);phase(r,'lobby');setTeams(r,a.blue??[],ids(r).filter(x=>!(a.blue??[]).includes(x)));break;
 case 'deal':host(r,p);phase(r,'ready');deal(r);break;
 case 'ack-role':phase(r,'match');assert(p.playing&&r.roles[p.id],'Keine eigene Rolle');r.acknowledged??={};r.acknowledged[p.id]=true;break;
 case 'lane':phase(r,'ready','match');{const t=teamOf(r,p.id);assert(p.playing&&t,'Kein Team');assert(a.lane===null||lanes.includes(a.lane),'Ungültige League-Position');r.lanes??={};assert(a.lane===null||!r.teams[t].some(id=>id!==p.id&&r.lanes[id]===a.lane),'Position bereits vergeben');if(a.lane===null)delete r.lanes[p.id];else r.lanes[p.id]=a.lane;}break;
 case 'inspect':phase(r,'match');assert(r.roles[p.id]&&catalog(r)[r.roles[p.id].role].ability==='inspect'&&!r.roles[p.id].inspection,'Keine Rollenabfrage verfügbar');assert(a.id!==p.id&&ids(r).includes(a.id),'Ungültiges Ziel');r.roles[p.id].inspection={id:a.id,role:r.roles[a.id].role};break;
 case 'result':host(r,p);phase(r,'match','discussion');readStats(r,a);if(r.phase==='match'){r.phase='discussion';r.deadline=Date.now()+(r.settings.discussion??180)*1000}break;
 case 'timer':host(r,p);phase(r,'discussion','vote','runoff');assert(!p.playing||r.phase==='discussion','Mitspielender Host kann laufende Abstimmung nicht verkürzen');assert(integer(a.seconds,0,3600),'Ungültiger Timer');r.deadline=Date.now()+a.seconds*1000;break;
 case 'voting':host(r,p);phase(r,'discussion');r.phase='vote';r.deadline=Date.now()+(r.settings.voting??60)*1000;break;
 case 'vote':phase(r,'vote','runoff');{const t=teamOf(r,p.id);assert(t&&r.roles[p.id],'Kein Teilnehmer');const candidates=r.phase==='runoff'?r.runoff[t]:r.teams[t];assert(candidates&&(a.id===null||a.id!==p.id&&candidates.includes(a.id)),'Ungültiger Vote');assert(!Object.hasOwn(r.votes,p.id),'Stimme bereits abgegeben');r.votes[p.id]=a.id}break;
 case 'close':host(r,p);phase(r,'vote','runoff');{const eligible=ids(r).filter(id=>r.phase==='vote'||r.runoff[teamOf(r,id)]);assert(a.expired===true&&r.settings.autoAdvance!==false&&r.deadline&&Date.now()>=r.deadline||eligible.every(id=>Object.hasOwn(r.votes,id))||a.force===true&&!p.playing,'Noch nicht alle Stimmen abgegeben');}closeVotes(r);if(r.phase==='runoff')r.deadline=Date.now()+(r.settings.voting??60)*1000;else if(!r.settings.captainReview&&r.settings.singleVote&&a.evaluate===true){r.reveal=10;book(r)}break;
 case 'evaluate':host(r,p);phase(r,'reveal');assert(!r.settings.captainReview,'Kapitäne müssen die Rollen einzeln aufdecken und bewerten');r.reveal=10;book(r);break;
 case 'undo-book':host(r,p);phase(r,'score','finished');assert(!r.adjustments.some(x=>x.round===r.round),'Zuerst Punkteänderungen rückgängig machen');assert(r.history.at(-1)?.round===r.round,'Keine Buchung');r.history.pop();r.phase='reveal';break;
 case 'undo-reveal':host(r,p);phase(r,'reveal');assert(!r.settings.captainReview,'Bekannte Rollen können nicht wieder geheim werden');assert(r.reveal>0,'Nichts zum Zurückgehen');r.reveal--;break;
 case 'reveal':phase(r,'reveal');if(r.settings.captainReview){assert(!reviewPending(r),'Aktuelle Sonderaufgabe zuerst bewerten');const next=r.revealOrder[r.reveal];assert(next&&r.captains[teamOf(r,next)]===p.id,'Der jeweilige Kapitän deckt auf');if(a.id)assert(a.id===next,'Auflösung hat sich geändert – erneut versuchen')}else host(r,p);assert(r.reveal<10,'Alle Rollen aufgedeckt');r.reveal++;break;
 case 'book':phase(r,'reveal');if(r.settings.captainReview)assert(p.id===r.host||Object.values(r.captains).includes(p.id),'Nur Kapitän oder Host');else host(r,p);assert(r.reveal===10,'Zuerst alle Rollen aufdecken');book(r);break;
 case 'review-vote':phase(r,'reveal');{assert(r.settings.captainReview,'Keine Kapitänswertung');const id=reviewPending(r);assert(id&&a.id===id&&p.id!==id&&teamOf(r,p.id)===teamOf(r,id),'Nur Mitspieler des aufgedeckten Spielers');assert(typeof a.met==='boolean','Ja oder Nein erforderlich');r.reviewVotes??={};r.reviewVotes[id]??={};r.reviewVotes[id][p.id]=a.met;}break;
 case 'review-confirm':phase(r,'reveal');{assert(r.settings.captainReview,'Keine Kapitänswertung');const id=reviewPending(r);assert(id&&a.id===id&&reviewJudge(r,id)===p.id,'Nur zuständiger Kapitän oder Stellvertreter');assert(typeof a.met==='boolean','Erfüllt oder nicht erfüllt wählen');const reason=String(a.reason??'').trim().slice(0,200);r.taskReviews??={};const votes=Object.values(r.reviewVotes?.[id]??{});r.taskReviews[id]={met:a.met,by:p.id,reason,yes:votes.filter(x=>x).length,no:votes.filter(x=>!x).length};r.reviewUndo??=[];r.reviewUndo.push(id);r.reviewRedo=[];}break;
 case 'review-undo':phase(r,'reveal');{assert(r.settings.captainReview,'Keine Kapitänswertung');const id=r.reviewUndo?.at(-1);assert(id&&a.id===id&&reviewJudge(r,id)===p.id,'Nur zuständige Bewertungsleitung');r.reviewRedo??=[];r.reviewRedo.push({id,decision:r.taskReviews[id]});r.reviewUndo.pop();delete r.taskReviews[id];}break;
 case 'review-redo':phase(r,'reveal');{const x=r.reviewRedo?.at(-1);assert(r.settings.captainReview&&x&&a.id===x.id&&reviewPending(r)===x.id&&reviewJudge(r,x.id)===p.id,'Keine Bewertung wiederherstellbar');r.taskReviews[x.id]=x.decision;r.reviewRedo.pop();r.reviewUndo.push(x.id);}break;
 case 'captain-transfer':host(r,p);phase(r,'ready','reveal');{const t=teamOf(r,a.id);assert(t&&r.teams[t].includes(a.id),'Ersatzkapitän muss im Team sein');r.captains[t]=a.id;}break;
 case 'adjust':host(r,p);phase(r,'score','finished');assert(r.players.some(x=>x.id===a.id)&&integer(a.delta,-100,100)&&String(a.reason??'').trim(),'Punkteänderung benötigt Begründung');r.adjustments.push({id:a.id,delta:a.delta,reason:String(a.reason).slice(0,200),round:r.round});r.undone=[];break;
 case 'undo-adjust':host(r,p);phase(r,'score','finished');{const x=r.adjustments.at(-1);assert(x?.round===r.round,'Keine aktuelle Änderung');r.undone??=[];r.undone.push(r.adjustments.pop())}break;
 case 'redo-adjust':host(r,p);phase(r,'score','finished');assert(r.undone?.length,'Keine Änderung wiederherstellbar');r.adjustments.push(r.undone.pop());break;
 case 'correct':host(r,p);phase(r,'score','finished');{const before={winner:r.winner,stats:structuredClone(r.stats)};readStats(r,a);r.correctionUndo??=[];r.correctionUndo.push(before);r.correctionRedo=[];const h=r.history.at(-1);h.scores=score(r);h.winner=r.winner;if(r.stats)h.stats=structuredClone(r.stats);else delete h.stats}break;
 case 'undo-correct':case 'redo-correct':host(r,p);phase(r,'score','finished');{const from=a.type==='undo-correct'?'correctionUndo':'correctionRedo',to=a.type==='undo-correct'?'correctionRedo':'correctionUndo';assert(r[from]?.length,'Keine Ergebniskorrektur verfügbar');r[to]??=[];r[to].push({winner:r.winner,stats:structuredClone(r.stats)});const previous=r[from].pop();readStats(r,previous);const h=r.history.at(-1);h.scores=score(r);h.winner=r.winner;if(r.stats)h.stats=structuredClone(r.stats);else delete h.stats}break;
 case 'next':host(r,p);phase(r,'score');r.round++;reset(r);break;
 case 'reset':host(r,p);phase(r,'draft','ready','match','discussion','vote','runoff');if(Object.keys(r.roles).length){r.audit??=[];r.audit.push({round:r.round,action:'remake-after-deal',at:Date.now()})}reset(r);break;
 default:throw new Error('Unbekannte Aktion');
 }
 r.revision=(r.revision??0)+1;r.audit??=[];if(p.id===r.host&&!['vote','inspect'].includes(a.type))r.audit.push({round:r.round,action:a.type,at:Date.now()});
}
export function expire(r,now=Date.now()){if(r.settings.autoAdvance===false||r.paused||!r.deadline||now<r.deadline)return false;const action=r.phase==='discussion'?'voting':['vote','runoff'].includes(r.phase)?'close':null;if(!action)return false;act(r,r.players.find(x=>x.id===r.host),{type:action,expired:true,evaluate:r.settings.singleVote===true});return true}
export function view(r,p){
 const own=r.roles[p.id],team=teamOf(r,p.id),revealing=['reveal','score','finished'].includes(r.phase);
 const published=revealing?(r.revealOrder??[]).slice(0,r.reveal).map(id=>({id,role:r.roles[id].role,target:r.roles[id].target??null})):[];
 const ranking=[...r.players,...(r.archive??[])].filter(x=>x.playing||r.history.some(h=>h.scores.some(s=>s.id===x.id))).map(x=>({id:x.id,name:x.name,total:r.history.reduce((s,h)=>s+(h.scores.find(y=>y.id===x.id)?.total??0),0)+r.adjustments.filter(a=>a.id===x.id).reduce((s,a)=>s+a.delta,0)})).sort((a,b)=>b.total-a.total);
 return {code:r.code,host:p.id===r.host,me:p.id,playing:p.playing,spectator:!!p.spectator,paused:!!r.paused,revision:r.revision??0,phase:r.phase,round:r.round,attempt:r.attempt??1,settings:r.settings,players:[...r.players,...(r.archive??[])].map(({id,name,playing,spectator,retired})=>({id,name,playing,spectator:!!spectator,retired:!!retired})),teams:r.teams,captains:r.captains,lanes:r.lanes??{},ackCount:ids(r).filter(id=>r.acknowledged?.[id]).length,roleAcknowledged:!!r.acknowledged?.[p.id],turn:r.phase==='draft'?currentTurn(r):null,team,own:own??null,roles:catalog(r),deadline:r.deadline??null,
 voted:Object.keys(r.votes),eligibleVotes:revealing?0:ids(r).filter(id=>r.phase==='vote'||r.phase==='runoff'&&r.runoff[teamOf(r,id)]).length,myVote:r.votes[p.id]??null,hasVoted:Object.hasOwn(r.votes,p.id),canRedoPick:!!r.redoPick,candidates:r.phase==='runoff'?(r.runoff[team]??[]):(r.teams[team]??[]),revealed:published,reveal:r.reveal,...(r.settings.captainReview&&r.phase==='reveal'?{review:reviewProjection(r,p)}:{}),
 ...(revealing?{out:r.out,tallies:r.firstTallies,runoffTallies:r.runoffTallies,winner:r.winner,...(!r.settings.captainReview&&r.stats?{stats:r.stats}:{})}:{}),
 ...(['discussion','vote','runoff'].includes(r.phase)&&r.winner?{winner:r.winner,...(!r.settings.captainReview&&r.stats?{stats:r.stats}:{})}:{}),
 ...(p.id===r.host&&!p.playing&&r.settings.moderator?{moderation:Object.fromEntries(Object.entries(r.roles).map(([id,a])=>[id,{role:a.role,target:a.target??null}]))}:{}),
 ...(p.id===r.host&&r.winner?{winner:r.winner,...(!r.settings.captainReview&&r.stats?{stats:r.stats}:{})}:{}),ranking,history:r.history,adjustments:r.adjustments,...(p.id===r.host?{audit:r.audit??[],canRedo:!!r.undone?.length,canUndoCorrection:!!r.correctionUndo?.length,canRedoCorrection:!!r.correctionRedo?.length}: {})}
}
