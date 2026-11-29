/* Independent, host-authoritative rules; no board-quiz state. */
const rules = (function rules(){
 const need=n=>n<=3?3:2;
 const active=s=>s.players.filter(p=>p.lives>0);
 const player=(s,id)=>s.players.find(p=>p.id===id);
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 const create=()=>({phase:"lobby",round:0,players:[],turn:0,order:[],quota:2,votes:{},ties:[],result:null,question:null,history:[],rev:0});
 function add(s,id,name,lives=3){require(s.phase==="lobby","Spiel bereits gestartet");require(s.players.length<6,"Lobby voll");require(/^[a-f0-9]{32}$/.test(id)&&typeof name==="string"&&name.trim().length&&name.trim().length<=28&&!player(s,id),"Ungültiger Teilnehmer");s.players.push({id,name:name.trim(),lives,answers:[],ready:false});}
 function begin(s){require(["lobby","result"].includes(s.phase),"Runde läuft");const a=active(s);require(a.length>=2,"Mindestens zwei Spieler nötig");s.round++;s.quota=need(a.length);s.order=a.map(p=>p.id);const shift=(s.round-1)%a.length;s.order.push(...s.order.splice(0,shift));s.turn=0;s.votes={};s.ties=[];s.result=null;s.question=null;a.forEach(p=>p.answers=[]);s.phase="question";}
 const current=s=>s.phase==="question"?player(s,s.order[s.turn%s.order.length]):null;
 const shield=(s,p)=>p.lives>0&&p.answers.length===s.quota&&p.answers.every(Boolean);
 function ask(s,prompt,solution){require(s.phase==="question"&&!s.question&&current(s),"Keine freie Frage");require(typeof prompt==="string"&&prompt.trim()&&prompt.length<=1000&&typeof solution==="string"&&solution.trim()&&solution.length<=1000,"Frage und Lösung erforderlich");s.question={prompt:prompt.trim(),solution:solution.trim()};}
 function grade(s,correct){require(s.phase==="question"&&s.question&&typeof correct==="boolean","Keine offene Frage");const p=current(s);p.answers.push(correct);s.history.push({round:s.round,id:p.id,number:p.answers.length,correct});s.question=null;s.turn++;if(s.turn===s.order.length*s.quota){if(active(s).every(p=>shield(s,p))){s.phase="result";s.result={reason:"all-shielded",target:null,counts:{}};}else{s.phase="vote";if(!active(s).some(p=>targets(s,p.id).length))resolve(s);}}}
 const targets=(s,id)=>{if(s.phase!=="vote"&&s.phase!=="runoff")return [];if(!player(s,id)?.lives)return [];return active(s).filter(p=>p.id!==id&&!shield(s,p)&&(s.phase!=="runoff"||s.ties.includes(p.id))).map(p=>p.id)};
 const eligible=s=>active(s).filter(p=>targets(s,p.id).length);
 function vote(s,id,target){require(targets(s,id).includes(target)&&!Object.hasOwn(s.votes,id),"Stimme nicht zulässig");s.votes[id]=target;if(eligible(s).every(p=>Object.hasOwn(s.votes,p.id)))resolve(s);}
 function lose(s,id,counts,reason){const p=player(s,id);require(p&&p.lives>0&&!shield(s,p),"Nicht wählbar");p.lives--;s.result={target:id,counts,reason};s.votes={};s.ties=[];s.phase=active(s).length===1?"finished":"result";}
 function resolve(s){require(s.phase==="vote"||s.phase==="runoff","Keine Abstimmung");const ids=active(s).filter(p=>!shield(s,p)&&(s.phase!=="runoff"||s.ties.includes(p.id))).map(p=>p.id);require(ids.length,"Keine Kandidaten");const counts=Object.fromEntries(ids.map(id=>[id,0]));for(const id of Object.values(s.votes))if(Object.hasOwn(counts,id))counts[id]++;const max=Math.max(...Object.values(counts));const tied=ids.filter(id=>counts[id]===max);if(tied.length===1){lose(s,tied[0],counts,"vote");return;}if(s.phase==="vote"){s.phase="runoff";s.ties=tied;s.votes={};s.result={target:null,counts,reason:"runoff"};}else{s.phase="tie";s.ties=tied;s.votes={};s.result={target:null,counts,reason:"tie"};}}
 function tiebreak(s,id){require(s.phase==="tie"&&s.ties.includes(id),"Keine gültige Stichentscheidung");lose(s,id,s.result.counts,"tiebreak");}
 function snapshot(s,id){return {phase:s.phase,round:s.round,quota:s.quota,turn:s.turn,players:s.players.map(p=>({id:p.id,name:p.name,lives:p.lives,answers:[...p.answers],ready:p.ready,shield:shield(s,p)})),current:current(s)?.id||null,question:s.question?{prompt:s.question.prompt}:null,history:s.history.slice(),result:s.result,ties:s.ties.slice(),eligible:eligible(s).length,voted:Object.keys(s.votes).length,myVote:s.votes[id]||null,targets:targets(s,id),rev:s.rev};}
 return {need,active,player,create,add,begin,current,shield,ask,grade,targets,eligible,vote,resolve,tiebreak,snapshot};
})();
export const {need,active,player,create,add,begin,current,shield,ask,grade,targets,eligible,vote,resolve,tiebreak,snapshot} = rules;
