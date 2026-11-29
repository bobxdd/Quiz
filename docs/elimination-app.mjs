import * as L from './elimination-library.mjs';
import * as R from './elimination-rules.mjs';
import * as N from './elimination-net.mjs';
(function app(){
 const root=document.getElementById("elimination-app"),params=new URLSearchParams(location.search);
 const e=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let library=[],used=new Set(),chosen="",poolCategory="",poolDifficulty="",privateNotes="";
 const reloadLibrary=()=>{try{library=L.loadLibrary()}catch(err){error="Fragenpool: "+err.message}};
 const presenterToken=params.get("present");
 let presentation=null,presentationKey="",presentationState=null;
 let role=presenterToken?"presenter":"landing",room=N.normalize(params.get("room")),name="",credentials=null,net=null,model=null,state=null,status="",error="",busy=false,prompt="",solution="",estimatePrompt="",estimateValue="",estimateAnswer="";
 if(role!=="presenter")reloadLibrary();
 const label={lobby:"Lobby",question:"Fragenphase",review:"Bewertung",discussion:"Diskussion",vote:"Abstimmung",runoff:"Stichwahl",tie:"Stichentscheidung",result:"Rundenergebnis",finished:"Spiel beendet"};
 const btn=(action,text,cls="",disabled=false)=>'<button type="button" data-act="'+action+'" class="'+cls+'" '+(disabled?"disabled":"")+'>'+e(text)+'</button>';
 const find=id=>state?.players.find(p=>p.id===id);
 const me=()=>find(credentials?.id);
 const notify=m=>{error=String(m?.message||m);render()};
 const available=()=>L.filterQuestions(library,{category:poolCategory,difficulty:poolDifficulty,used:[...used]});
 function sync(){
  if(!model)return;model.rev++;state=R.snapshot(model,null);
  state.players.forEach(p=>net?.send(p.id,{...R.snapshot(model,p.id),players:state.players.map(x=>({...x,online:net.connected(x.id)}))}));
  state.players.forEach(p=>p.online=!!net?.connected(p.id));presentationState=state;try{presentation?.postMessage({t:"state",room,data:state})}catch{}render();
 }
 async function startHost(){
  if(busy)return;busy=true;error="";status="Raum wird erstellt …";render();
  try{model=R.create({interactive:true});used.clear();chosen="";reloadLibrary();net=await N.host((id,n)=>R.add(model,id,n),(id,msg)=>{
   if(msg.t==="ready"){if(model.phase!=="lobby"||typeof msg.ready!=="boolean")throw Error("Bereits gestartet");R.player(model,id).ready=msg.ready}
   else if(msg.t==="vote"){if(msg.round!==model.round||msg.phase!==model.phase)throw Error("Abstimmung nicht mehr aktuell");R.vote(model,id,msg.target)}
   else if(msg.t==="estimate"){if(msg.round!==model.round||model.phase!=="tie"||msg.prompt!==model.estimate?.prompt)throw Error("Stichfrage nicht mehr aktuell");R.submitEstimate(model,id,msg.value)}
   sync();
  },sync,notify);room=net.room;role="host";status="Host verbunden";sync()}
  catch(err){notify(err)}finally{busy=false;render()}
 }
 async function startGuest(){
  if(busy)return;room=N.normalize(room);name=name.trim();if(!N.valid(room)||!name||name.length>28){notify("Gültigen Raumcode und Namen eingeben.");return}
  busy=true;error="";role="guest";status="Verbindung wird aufgebaut …";render();
  try{
   const key="bq-elimination-identity-"+room;
   try{credentials=JSON.parse(localStorage.getItem(key)||"null")}catch{}
   if(!credentials?.id||!credentials?.secret){credentials=N.identity();try{localStorage.setItem(key,JSON.stringify(credentials))}catch{}}
   net=await N.join(room,name,credentials,s=>{state=s;error="";render()},s=>{status=s;render()},notify);
  }catch(err){role="landing";notify(err)}finally{busy=false;render()}
 }
 function playerCards(items=state.players){
  return '<div class="players">'+items.map(p=>{
   const markers=Array.from({length:state.quota},(_,i)=>{const v=p.answers[i];return '<span class="mark '+(v===true?"correct":v===false?"wrong":"pending")+'" aria-label="Frage '+(i+1)+': '+(v===true?"richtig":v===false?"falsch":"offen")+'"><small>F'+(i+1)+'</small><b>'+(v===true?"✓":v===false?"✕":"–")+'</b></span>'}).join("");
   return '<article class="player '+((state.current===p.id||state.review?.id===p.id)?"current ":"")+(p.lives===0?"out":"")+'"><div class="player-title"><strong>'+e(p.name)+(p.id===credentials?.id?" (du)":"")+'</strong><span class="connection">'+(p.online?"Online":"Offline")+'</span></div><div class="life" aria-label="'+p.lives+' von 3 Leben">'+Array.from({length:3},(_,i)=>'<span class="'+(i<p.lives?"full":"empty")+'">♥</span>').join("")+(p.shield?'<span class="shield">⬟ Schild</span>':"")+'</div>'+(state.phase==="lobby"?'<small>'+(p.ready?"Bereit":"Nicht bereit")+'</small>'+(role==="host"?'<button data-remove="'+e(p.id)+'">Entfernen</button>':""):'<div class="marks">'+markers+'</div>')+(p.lives===0?'<small>Ausgeschieden · Zuschauer</small>':"")+'</article>'
  }).join("")+'</div>';
 }
 function openPresentation(){
  if(typeof BroadcastChannel!=="function")throw Error("Bühnenansicht wird in diesem Browser nicht unterstützt");
  if(!presentation){presentationKey=crypto.randomUUID();presentation=new BroadcastChannel("bq-elimination-stage-"+presentationKey);presentation.onmessage=event=>{if(event.data?.t==="request"&&presentationState)presentation.postMessage({t:"state",room,data:presentationState})}}
  const url=new URL("./elimination.html",location.href);url.searchParams.delete("room");url.searchParams.set("present",presentationKey);window.open(url.href,"_blank","noopener");
 }
 function editorLink(){return '<a href="./elimination-editor.html" target="_blank" rel="noopener">Frageneditor öffnen</a>'}
 function hostControls(){
  if(role!=="host")return "";
  const s=state,q=model.question;
  if(s.phase==="lobby")return '<section class="panel host-controls"><h3>Vorbereitung</h3><p>'+library.length+' Fragen im privaten Pool. Für die erste Runde werden '+(s.players.length*Math.max(2,s.players.length<=3?3:2))+' Fragen benötigt.</p>'+editorLink()+btn("reload-pool","Fragenpool aktualisieren")+'</section>';
  if(s.phase==="question"&&!q){
   const avail=available(),opts=(values,value,all)=>'<option value="">'+all+'</option>'+values.map(x=>'<option value="'+e(x)+'" '+(x===value?"selected":"")+'>'+e(x)+'</option>').join("");
   return '<section class="panel host-controls"><h3>Host · nächste Frage vorbereiten</h3><div class="actions">'+editorLink()+btn("reload-pool","Pool aktualisieren")+'<small>'+avail.length+' verfügbare Fragen · '+used.size+' gespielt</small></div><div class="landing-grid"><label>Kategorie<select id="pool-category">'+opts([...new Set(library.map(x=>x.category))].sort(),poolCategory,"Alle")+'</select></label><label>Schwierigkeit<select id="pool-difficulty">'+opts(["leicht","mittel","schwer"],poolDifficulty,"Alle")+'</select></label></div><label>Frage aus dem Pool<select id="pool-select"><option value="">Manuelle Frage / auswählen</option>'+avail.map(x=>'<option value="'+e(x.id)+'" '+(x.id===chosen?"selected":"")+'>'+e(x.prompt.slice(0,120))+'</option>').join("")+'</select></label><div class="actions">'+btn("pool-next","Nächste ungespielte Frage","",!avail.length)+'</div><label>Frage<textarea id="prompt" rows="3" maxlength="1000">'+e(prompt)+'</textarea></label><label>Lösung<textarea id="solution" rows="2" maxlength="1000">'+e(solution)+'</textarea></label>'+(privateNotes?'<p>Host-Notiz: '+e(privateNotes)+'</p>':"")+btn("ask","Frage für alle aufdecken","primary")+'</section>';
  }
  if(s.phase==="question"&&q)return '<section class="panel host-controls"><h3>Nur Host · Lösung & Bewertung</h3><div class="solution">'+e(q.solution)+(privateNotes?'<p>'+e(privateNotes)+'</p>':"")+'</div><div class="actions">'+btn("correct","✓ Richtig","positive")+btn("wrong","✕ Falsch","negative")+'</div></section>';
  if(s.phase==="review")return '<section class="panel host-controls"><h3>Bewertung abschließen</h3><div class="actions">'+btn("correct-review","Bewertung korrigieren")+btn("advance","Weiter","primary")+'</div></section>';
  if(s.phase==="discussion")return '<section class="panel host-controls"><h3>Diskussion beenden</h3>'+btn("open-vote",s.players.filter(p=>p.lives>0).length===2?"Duell auswerten":"Abstimmung freigeben","primary")+'</section>';
  if(s.phase==="vote"||s.phase==="runoff")return '<section class="panel host-controls"><h3>Abstimmung auswerten</h3>'+btn("resolve",s.voted===s.eligible?"Ergebnis aufdecken":"Vorzeitig beenden","primary")+'</section>';
  if(s.phase==="tie")return '<section class="panel host-controls"><h3>Private Stichfragensteuerung</h3>'+(s.estimate?'<p>Geheimer Zielwert: '+e(model.estimate.value)+'</p>'+btn("estimate-resolve","Schätzungen auswerten","primary",s.estimate.submitted!==s.ties.length):'<label>Schätzfrage<textarea id="estimate-prompt" maxlength="1000" rows="2">'+e(estimatePrompt)+'</textarea></label><label>Korrekter Zahlenwert<input id="estimate-value" type="text" inputmode="decimal" value="'+e(estimateValue)+'"></label>'+btn("estimate-start","Stichfrage aufdecken","primary"))+'<details><summary>Manuelle Stichentscheidung (z. B. bei Verbindungsproblemen)</summary><div class="actions">'+s.ties.map(id=>'<button class="negative" data-tie="'+e(id)+'">'+e(find(id)?.name)+' verliert ein Leben</button>').join("")+'</div></details></section>';
  return "";
 }
 function phase(){
  const isHost=role==="host",p=me(),s=state;
  if(s.phase==="lobby")return '<h2>Lobby</h2><p>'+s.players.length+' / 6 Spieler · Mindestens zwei erforderlich.</p>'+(isHost?btn("begin","Spiel starten","primary",s.players.length<2||s.players.some(p=>!p.online||!p.ready)):role==="presenter"?"":btn("ready",p?.ready?"Nicht mehr bereit":"Bereit","primary",!p));
  if(s.phase==="question"){
   const q=s.question,cur=find(s.current),number=(cur?.answers.length||0)+1;
   return '<div class="eyebrow">'+e(cur?.name)+' · Frage '+number+' von '+s.quota+'</div>'+(q&&q.category?'<p class="stage-meta">'+e(q.category)+' · '+e(q.difficulty)+'</p>':"")+'<h2>'+ (q?e(q.prompt):"Nächste Frage wird vorbereitet")+'</h2><p>'+ (q?(p?.id===s.current?"Du bist dran. Antworte mündlich.":e(cur?.name)+" antwortet."):"Der Host deckt die Frage auf.")+'</p>';
  }
  if(s.phase==="review"){const r=s.review;return '<div class="eyebrow">'+e(find(r.id)?.name)+' · Frage '+r.number+' von '+s.quota+'</div><h2>'+e(r.prompt)+'</h2><p class="public-review '+(r.correct?"status-right":"status-wrong")+'">'+(r.correct?"✓ Richtig":"✕ Falsch")+'</p>'}
  if(s.phase==="discussion"){const duel=s.players.filter(p=>p.lives>0).length===2;return '<h2>'+(duel?"Finalduell · Fragen beendet":"Diskussionsphase")+'</h2><p>'+(duel?"Die Anzahl richtiger Antworten entscheidet über den Lebensverlust. Bei Gleichstand folgt eine Stichentscheidung.":"Wer soll ein Leben verlieren? Schildträger sind geschützt.")+'</p>'}
  if(s.phase==="vote"||s.phase==="runoff")return '<h2>'+label[s.phase]+'</h2><p>'+s.voted+' / '+s.eligible+' Stimmen abgegeben.</p>'+(role==="presenter"?"":isHost?'<p>Die Stimmen sind geheim, bis du das Ergebnis aufdeckst.</p>':p?.lives===0?"<p>Du schaust zu.</p>":s.myVote?"<p>Stimme abgegeben.</p>":s.targets.length?'<div class="actions">'+s.targets.map(id=>'<button class="primary" data-vote="'+e(id)+'">'+e(find(id)?.name)+'</button>').join("")+'</div>':"<p>Du hast keine zulässige Stimme.</p>");
  if(s.phase==="tie"){const t=s.estimate;return '<div class="eyebrow">Stichfrage · '+s.ties.map(id=>e(find(id)?.name)).join(" / ")+'</div><h2>'+(t?e(t.prompt):"Gleichstand")+'</h2>'+(t?'<p>'+t.submitted+' / '+s.ties.length+' Schätzungen abgegeben</p>'+(!isHost&&s.ties.includes(p?.id)?t.own!==null?'<p>Schätzung abgegeben.</p>':'<form id="estimate-form"><label>Deine geheime Schätzung<input id="estimate-answer" inputmode="decimal" required value="'+e(estimateAnswer)+'"></label><button type="submit" class="primary">Abgeben</button></form>':""):'<p>Der Host bereitet eine Schätzfrage vor.</p>')}
  if(s.phase==="finished")return '<h2>Gewinner: '+e(s.players.find(p=>p.lives>0)?.name)+'</h2><p>Das Spiel ist beendet.</p>';
  return '<h2>'+(s.result?.target?e(find(s.result.target)?.name)+" verliert ein Leben":"Alle geschützt – kein Lebensverlust")+'</h2>'+ (s.result?.counts?'<div class="actions">'+Object.entries(s.result.counts).map(([id,n])=>'<span>'+e(find(id)?.name)+': '+n+(s.result.reason==="duel"?" richtige Antworten":s.result.reason==="estimate"?" Abweichung":" Stimmen")+'</span>').join("")+'</div>':"")+(isHost?btn("begin","Nächste Runde","primary"):"");
 }
 function stage(){const players=state.players,mid=Math.ceil(players.length/2),total=Math.max(1,state.players.filter(p=>p.lives>0).length*state.quota),pct=Math.min(100,state.turn/total*100);return '<div class="show-layout">'+playerCards(players.slice(0,mid))+'<section class="panel show-stage" aria-live="polite">'+phase()+'</section>'+playerCards(players.slice(mid))+'</div>'+(state.round?'<div class="round-progress" role="progressbar" aria-label="Fragenfortschritt" aria-valuenow="'+Math.round(pct)+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div>':"")+hostControls()}
 function pick(q){if(!q)return;chosen=q.id;prompt=q.prompt;solution=q.solution;privateNotes=q.notes||""}
 function render(){
  
  const focused=document.activeElement?.id;const selection=focused&&["prompt","solution","room","name","estimate-prompt","estimate-value","estimate-answer"].includes(focused)?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
  const top='<header><div><small>BRAINQUIZ STUDIO · SPIELMODUS 02</small><h1>Der Dümmste fliegt</h1></div>'+(role==="presenter"?"":'<a href="./index.html">Zum Board-Quiz</a>')+'</header>';
  let body="";
  if(role==="landing")body='<div class="landing-grid"><section class="panel"><h2>Spiel hosten</h2><p>Eigener Raum für zwei bis sechs Einzelspieler.</p>'+btn("host","Raum erstellen","primary",busy)+editorLink()+'</section><section class="panel"><h2>Spiel beitreten</h2><form id="join-form"><label>Raumcode<input id="room" maxlength="8" required autocomplete="off" value="'+e(room)+'"></label><label>Name<input id="name" maxlength="28" required autocomplete="nickname" value="'+e(name)+'"></label><button class="primary" '+(busy?"disabled":"")+' type="submit">Beitreten</button></form></section></div><section class="panel rules"><h2>Regeln</h2><p>3 Leben · 2 Fragen pro Runde · ab 3 verbleibenden Spielern 3 Fragen · alle richtig = Schild · geheime Abstimmung.</p></section>';
  else if(role==="presenter"&&!state)body='<section class="panel"><h2>Warte auf den Host …</h2></section>';
  else if(!state)body='<section class="panel"><h2>Raum '+e(room)+'</h2><p>'+e(status)+'</p>'+btn("back","Zurück")+'</section>';
  else body='<div class="bar"><div><small>RAUM</small><strong>'+e(room)+'</strong></div><div><small>STATUS</small><strong>'+e(label[state.phase])+'</strong></div><div><small>RUNDE</small><strong>'+state.round+'</strong></div><div><small>AKTIV</small><strong>'+state.players.filter(p=>p.lives>0).length+' / '+state.players.length+'</strong></div>'+(role==="host"?btn("invite","Einladung kopieren")+btn("presentation","Bühnenansicht öffnen"):"")+(role==="presenter"?"":btn("back","Raum verlassen"))+'</div>'+stage();
  root.innerHTML=top+(status?'<p class="status" role="status">'+e(status)+'</p>':"")+(error?'<p class="error" role="alert">'+e(error)+'</p>':"")+body;
  if(selection){const el=document.getElementById(focused);if(el){el.focus();try{el.setSelectionRange(...selection)}catch{}}}
 }
 root.addEventListener("input",event=>{const {id,value}=event.target;if(id==="room")room=value;if(id==="name")name=value;if(id==="prompt")prompt=value;if(id==="solution")solution=value;if(id==="estimate-prompt")estimatePrompt=value;if(id==="estimate-value")estimateValue=value;if(id==="estimate-answer")estimateAnswer=value;});
 root.addEventListener("change",event=>{if(role!=="host")return;const {id,value}=event.target;if(id==="pool-category"){poolCategory=value;render()}else if(id==="pool-difficulty"){poolDifficulty=value;render()}else if(id==="pool-select"){if(value)pick(library.find(q=>q.id===value));else{chosen="";prompt="";solution="";privateNotes=""}render()}});
 window.addEventListener("storage",event=>{if(event.key===L.KEY&&role!=="guest"){reloadLibrary();render()}});
 root.addEventListener("submit",event=>{event.preventDefault();if(event.target.id==="join-form")void startGuest();else if(event.target.id==="estimate-form"){try{const raw=estimateAnswer.trim().replace(",",".");if(!raw||!Number.isFinite(Number(raw)))throw Error("Gültige Zahl eingeben");net.send({t:"estimate",round:state.round,prompt:state.estimate.prompt,value:Number(raw)});estimateAnswer=""}catch(err){notify(err)}}});
 root.addEventListener("click",event=>{
  const b=event.target.closest("button");if(!b||b.disabled)return;const action=b.dataset.act;error="";
  try{
   if(b.dataset.vote){net.send({t:"vote",target:b.dataset.vote,round:state.round,phase:state.phase});return}
   if(b.dataset.remove){if(role==="host"&&model.phase==="lobby"&&confirm("Teilnehmer aus der Lobby entfernen?")){const id=b.dataset.remove;model.players=model.players.filter(p=>p.id!==id);net.remove(id);sync()}return}
   if(b.dataset.tie){if(confirm("Lebensverlust für diesen Spieler bestätigen?")){R.tiebreak(model,b.dataset.tie);sync()}return}
   if(action==="host"){void startHost();return}
   if(action==="presentation"){if(role==="host")openPresentation();return}
   if(action==="back"){if(role==="host"&&!confirm("Der laufende Raum wird für alle geschlossen. Fortfahren?"))return;net?.close();try{presentation?.postMessage({t:"closed"});presentation?.close()}catch{}presentation=null;presentationState=null;net=null;state=null;model=null;role="landing";status="";used.clear();chosen="";prompt="";solution="";privateNotes="";render();return}
   if(action==="invite"){const url=new URL("./elimination.html",location.href);url.searchParams.set("room",room);navigator.clipboard.writeText(url.href).then(()=>{status="Einladung kopiert";render()},()=>notify("Kopieren fehlgeschlagen. Raumcode manuell teilen."));return}
   if(action==="ready"){net.send({t:"ready",ready:!me()?.ready});return}
   if(role!=="host")return;
   if(action==="begin"){if(model.phase==="lobby"&&model.players.some(p=>!p.ready||!net.connected(p.id)))throw Error("Alle Spieler müssen bereit und verbunden sein.");R.begin(model)}
   else if(action==="ask"){const q=library.find(x=>x.id===chosen);if(chosen&&used.has(chosen))throw Error("Frage bereits gespielt");R.ask(model,prompt,solution,q||{});if(chosen)used.add(chosen);prompt="";solution="";chosen=""}
   else if(action==="correct"||action==="wrong")R.grade(model,action==="correct");
   else if(action==="resolve"){if(state.voted<state.eligible&&!confirm("Fehlende Stimmen gelten als Enthaltung. Abstimmung beenden?"))return;R.resolve(model)}
   else if(action==="advance"){R.advanceQuestion(model);privateNotes=""}
   else if(action==="correct-review")R.undoReview(model);
   else if(action==="open-vote")R.openVote(model);
   else if(action==="estimate-start"){const raw=estimateValue.trim().replace(",",".");if(!raw||!Number.isFinite(Number(raw)))throw Error("Gültigen Zielwert eingeben");R.startEstimate(model,estimatePrompt,Number(raw));estimatePrompt="";estimateValue=""}
   else if(action==="estimate-resolve")R.resolveEstimate(model);
   else if(action==="pool-next"){pick(available()[0]);render();return}
   else if(action==="reload-pool"){reloadLibrary();render();return}
   else return;
   sync();
  }catch(err){notify(err)}
 });
 if(role==="presenter"){if(!/^[a-f0-9-]{36}$/.test(presenterToken)||typeof BroadcastChannel!=="function"){error="Bühnenlink ist ungültig oder nicht unterstützt."}else{presentation=new BroadcastChannel("bq-elimination-stage-"+presenterToken);presentation.onmessage=event=>{if(event.data?.t==="state"){state=event.data.data;room=event.data.room;render()}else if(event.data?.t==="closed"){state=null;error="Der Host hat den Raum geschlossen.";render()}};presentation.postMessage({t:"request"})}}
 window.addEventListener("beforeunload",event=>{if(role==="host"&&state?.phase!=="finished"){event.preventDefault();event.returnValue=""}});
 render();
})();
