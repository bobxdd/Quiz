import {validImage} from './elimination-media.mjs';
import * as L from './elimination-library.mjs';
import * as R from './elimination-rules.mjs';
import * as N from './elimination-net.mjs';
import * as H from './elimination-ledger.mjs';
import * as F from './elimination-effects.mjs';
(function app(){
 const root=document.getElementById("elimination-app"),params=new URLSearchParams(location.search),presenterToken=params.get("present");
 const e=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let role=presenterToken?"presenter":"landing",room=N.normalize(params.get("room")),name="",credentials=null,net=null,model=null,state=null,previous=null,library=[],status="",error="",busy=false,toolsOpen=false,historyOpen=false,presentation=null,presentationKey="",revision=0;
 let quizzes=[],quizId="",solutionKey=null,solutionEnd=0,solutionTimer=null;
 const invited=N.valid(room)&&!presenterToken;
 const invitationURL=()=>{const url=new URL("./elimination.html",location.href);url.searchParams.set("room",room);return url.href};
 const ledger=H.createLedger();
 const labels={lobby:"Lobby",question:"Fragenphase",review:"Bewertung",vote:"Abstimmung im Discord",tie:"Final-Stichfrage",result:"Rundenergebnis",finished:"Spiel beendet"};
 const btn=(a,t,cls="",disabled=false)=>'<button type="button" data-act="'+a+'" class="'+cls+'" '+(disabled?"disabled":"")+'>'+e(t)+'</button>';
 const action=(a,id,t,cls="")=>'<button type="button" data-act="'+a+'" data-id="'+e(id)+'" class="'+cls+'">'+e(t)+'</button>';
 const find=id=>state?.players.find(p=>p.id===id), me=()=>find(credentials?.id);
 const editorLink=()=>quizId?'<a class="quiz-edit" href="./elimination-editor.html?quiz='+encodeURIComponent(quizId)+'" target="_blank" rel="noopener">Frageneditor öffnen</a>':"";
 function load(){try{quizzes=L.listQuizzes();if(quizId)library=L.loadQuiz(quizId).questions;else library=[]}catch(err){error="Fragenpool: "+err.message}}
 if(role==="landing")load();
 function notify(err){error=String(err?.message||err);render()}
 function receive(next){if(state&&next.rev<state.rev)return;const events=F.changes(state,next);previous=state;state=next;
  const reveal=next.phase==="review"&&!next.paused?next.review?.reveal:null;
  if(!reveal){clearTimeout(solutionTimer);solutionKey=null;solutionEnd=0}
  else if(reveal.key!==solutionKey){clearTimeout(solutionTimer);solutionKey=reveal.key;solutionEnd=performance.now()+Math.max(0,Math.min(4000,reveal.remaining));solutionTimer=setTimeout(()=>render(),Math.max(0,solutionEnd-performance.now())+20)}
  render(events)}
 function showingSolution(){return state?.phase==="review"&&!state.paused&&state.review?.reveal&&performance.now()<solutionEnd}
 function solutionOverlay(){if(!showingSolution())return "";const r=state.review,answer=r.reveal;return '<div class="answer-reveal" role="status" aria-live="polite"><div class="answer-reveal-card"><div class="answer-reveal-header"><span>AUFLÖSUNG</span><span class="'+(r.correct?"status-right":"status-wrong")+'">'+(r.correct?"✓ Richtig":"✕ Falsch")+'</span></div><div class="answer-reveal-body '+(validImage(answer.image)?"has-image":"")+'">'+(validImage(answer.image)?'<img src="'+e(answer.image)+'" alt="Lösungsbild">':"")+'<div><small>RICHTIGE ANTWORT</small><h2>'+e(answer.solution)+'</h2></div></div><div class="answer-reveal-time"><span style="animation-duration:'+Math.max(0,solutionEnd-performance.now())+'ms"></span></div></div></div>'}
 function sync(animate=true){if(!model)return;model.rev=++revision;const next=R.snapshot(model);next.players.forEach(p=>p.online=!!net?.connected(p.id));for(const p of next.players){try{net?.send(p.id,next)}catch{}}try{presentation?.postMessage({t:"state",room,data:next})}catch{}if(animate)receive(next);else{state=next;render()}}
 function transact(label,fn){ledger.run(model,label,fn);sync()}
 async function startHost(id){
  if(busy)return;busy=true;error="";status="Raum wird erstellt …";render();
  try{quizId=id;const record=L.loadQuiz(id);library=record.questions;model=R.create();model.title=record.title;ledger.clear();revision=0;R.refreshDeck(model,library);net=await N.host((id,n)=>R.add(model,id,n),(id,msg)=>{if(msg.t!=="ready"||model.phase!=="lobby"||typeof msg.ready!=="boolean")throw Error("Nur Bereitschaftsmeldungen sind zulässig");R.player(model,id).ready=msg.ready;sync()},()=>sync(),notify);room=net.room;role="host";status="Host verbunden";sync()}
  catch(err){notify(err)}finally{busy=false;render()}
 }
 async function startGuest(){
  if(busy)return;room=N.normalize(room);name=name.trim();if(!N.valid(room)||!name||name.length>28){notify("Gültigen Raumcode und Namen eingeben.");return}
  busy=true;error="";role="guest";status="Verbindung wird aufgebaut …";render();
  try{const key="bq-elimination-identity-"+room;try{credentials=JSON.parse(localStorage.getItem(key)||"null")}catch{}if(!credentials?.id||!credentials?.secret){credentials=N.identity();try{localStorage.setItem(key,JSON.stringify(credentials))}catch{}}
   net=await N.join(room,name,credentials,s=>{error="";receive(s)},s=>{status=s;render()},notify);
  }catch(err){role="landing";notify(err)}finally{busy=false;render()}
 }
 function players(items){
  return '<div class="players">'+items.map(p=>{
   const active=state.current===p.id||state.review?.id===p.id,markers=Array.from({length:state.quota},(_,i)=>{const v=p.answers[i];return '<span class="mark '+(v===true?"correct":v===false?"wrong":"pending")+'" aria-label="Frage '+(i+1)+': '+(v===true?"richtig":v===false?"falsch":"offen")+'"><small>F'+(i+1)+'</small><b>'+(v===true?"✓":v===false?"✕":"–")+'</b></span>'}).join("");
   return '<article data-player="'+e(p.id)+'" class="player '+(active?"current ":"")+(p.shield?"protected ":"")+(p.lives===0?"out":"")+'"><div class="player-title"><strong>'+e(p.name)+(p.id===credentials?.id?" (du)":"")+'</strong><span class="connection '+(p.online?"online":"offline")+'">'+(p.online?"Online":"Offline")+'</span></div>'+(active?'<span class="turn-tag">'+(state.phase==="review"?"BEWERTET":"AM ZUG")+'</span>':'')+(state.final&&p.lives>0?'<div class="final-score">'+p.answers.filter(Boolean).length+' <small>/ 6 richtig</small></div>':'<div class="life" aria-label="'+p.lives+' von 3 Leben">'+Array.from({length:3},(_,i)=>F.pixelIcon("heart",i<p.lives)).join("")+(p.shield?'<span class="shield">'+F.pixelIcon("shield")+' Schild</span>':"")+'</div>')+(state.phase==="lobby"?'<small>'+(p.ready?"Bereit":"Nicht bereit")+'</small>'+(role==="host"?action("remove",p.id,"Entfernen"):""):p.lives>0?'<div class="marks">'+markers+'</div>':'<small>Ausgeschieden · Zuschauer</small>')+'</article>'
  }).join("")+'</div>';
 }
 function stage(){
  const s=state,p=me(),cur=find(s.current);
  if(s.phase==="lobby")return '<h2>Lobby</h2><p>'+s.players.length+' / 6 Spieler</p>'+(role==="host"?btn("begin","Spiel starten","primary",s.players.length<2||s.players.some(x=>!x.online||!x.ready)):role==="guest"?btn("ready",p?.ready?"Nicht mehr bereit":"Bereit","primary",!p):"");
  if(s.paused)return '<h2>Spiel pausiert</h2><p>Der Host setzt die Runde fort.</p>';
  if(s.phase==="question")return '<div class="eyebrow">'+(s.final?"FINALE · ":"")+e(cur?.name)+' · Frage '+((cur?.answers.length||0)+1)+' von '+s.quota+'</div><h2>'+e(s.question?.prompt||"Nächste Frage wird zufällig gezogen")+'</h2><p>'+(s.question?(p?.id===s.current?"Du bist dran. Antworte im Discord.":e(cur?.name)+" antwortet."):"Auch der Host erfährt die Frage erst beim Aufdecken.")+'</p>';
  if(s.phase==="review")return '<div class="eyebrow">'+e(find(s.review.id)?.name)+' · Frage '+s.review.number+' von '+s.quota+'</div><h2>'+e(s.review.prompt)+'</h2><p class="public-review '+(s.review.correct?"status-right":"status-wrong")+'">'+(s.review.correct?"✓ Richtig":"✕ Falsch")+'</p>';
  if(s.phase==="vote")return '<h2>Abstimmung</h2><p>Stimmt mündlich im Discord ab. Schildträger sind geschützt.</p><p>Der Host verkündet das Ergebnis.</p>';
  if(s.phase==="tie")return '<h2>Gleichstand im Finale</h2><p>Eine mündliche Stichfrage entscheidet über den Sieger.</p>';
  if(s.phase==="finished")return '<h2>Gewinner: '+e(find(s.winner)?.name)+'</h2><p>'+Object.entries(s.result?.scores||{}).map(([id,n])=>e(find(id)?.name)+': '+n+' richtige Antworten').join(" · ")+'</p>';
  return '<h2>'+(s.result?.target?e(find(s.result.target)?.name)+" verliert ein Herz":"Alle geschützt – kein Herzverlust")+'</h2>'+(role==="host"?btn("begin",s.players.filter(x=>x.lives>0).length===2?"Finale starten":"Nächste Runde","primary"):"");
 }
 function hostPanel(){
  if(role!=="host")return "";const s=model,q=s.question;let html="";
  if(s.phase==="lobby")html='<h3>Vorbereitung</h3><p>'+s.deck.length+' Fragen im gemischten Pool.</p>'+editorLink()+btn("refresh","Pool aktualisieren");
  else if(s.paused)html='<h3>Partie pausiert</h3>'+btn("pause","Fortsetzen","primary");
  else if(s.phase==="question")html='<h3>'+ (q?"Aktuelle Frage":"Zufallsauswahl")+'</h3>'+(q?'<div class="private-question"><small>Frage</small><strong>'+e(q.prompt)+'</strong></div><div class="solution"><small>Private Lösung</small><p>'+e(q.solution)+'</p>'+(q.notes?'<p>'+e(q.notes)+'</p>':"")+(validImage(q.image)?'<img class="solution-thumb" src="'+e(q.image)+'" alt="Privates Lösungsbild">':"")+'</div><div class="actions">'+btn("correct","✓ Richtig","positive")+btn("wrong","✕ Falsch / keine Antwort","negative")+'</div><div class="actions">'+btn("void","Frage annullieren")+btn("replay","Aufdeckanimation wiederholen")+'</div>':'<div class="private-question"><small>VERDECKTER FRAGENPOOL</small><strong>'+s.deck.length+' ungespielte Fragen</strong><p>'+(s.deck.length?"Die Frage wird erst beim Aufdecken zufällig gezogen.":"Keine Fragen übrig. Ergänze den Fragenpool im Editor und aktualisiere ihn.")+'</p></div><div class="actions">'+btn("reveal","Zufällige Frage aufdecken","primary",!s.deck.length)+btn("refresh","Pool aktualisieren")+editorLink()+'</div>');
  else if(s.phase==="review")html='<h3>Bewertung abschließen</h3><div class="solution"><small>Private Lösung</small><p>'+e(s.review.solution)+'</p>'+(validImage(s.review.image)?'<img class="solution-thumb" src="'+e(s.review.image)+'" alt="Lösungsbild">':"")+'</div><div class="actions">'+btn("correct-review","Bewertung korrigieren")+btn("solution-replay","Lösung erneut zeigen","",showingSolution())+btn("advance","Weiter","primary",showingSolution())+'</div>';
  else if(s.phase==="vote")html='<h3>Discord-Abstimmung erfassen</h3><p>Wähle den mündlich bestimmten Verlierer. Schildträger sind gesperrt.</p><div class="actions">'+R.candidates(s).map(p=>action("loss",p.id,p.name+" −1 Herz","negative")).join("")+'</div>';
  else if(s.phase==="tie")html='<h3>Stichentscheidung</h3><p>Stelle eine mündliche Stichfrage und bestätige den Sieger.</p><div class="actions">'+R.active(s).map(p=>action("winner",p.id,p.name+" gewinnt","primary")).join("")+'</div>';
  else if(s.phase==="result")html='<h3>Rundenergebnis</h3><p>Du kannst Lebenskorrekturen vor dem Start der nächsten Runde vornehmen.</p>';
  else html='<h3>Finale abgeschlossen</h3><p>Das Ergebnis lässt sich bei einer Fehlbewertung rückgängig machen.</p>';
  const correction=s.phase==="vote"&&!s.paused?'<div class="actions">'+R.active(s).map(p=>action("shield",p.id,p.name+(R.shield(s,p)?" · Schild entfernen":" · Schild geben"))).join("")+'</div>':s.phase==="result"&&!s.paused?'<div class="actions">'+s.players.map(p=>action("life-plus",p.id,p.name+" +1")+action("life-minus",p.id,p.name+" −1")).join("")+'</div>':"";
  return '<section class="panel host-controls" aria-label="Private Host-Steuerung"><div class="host-heading"><span class="host-kicker">NUR HOST</span><h2>Spielleitung</h2></div><div class="host-phase">'+html+'</div><div class="host-toolbar">'+btn("undo","↶ "+(ledger.undoLabel||"Rückgängig"),"",!ledger.undoLabel)+btn("redo","↷ "+(ledger.redoLabel||"Wiederholen"),"",!ledger.redoLabel)+btn("pause",s.paused?"Fortsetzen":"Pause","",s.phase==="lobby"||s.phase==="finished")+'</div><details id="tools" '+(toolsOpen?"open":"")+'><summary>Weitere Host-Werkzeuge</summary><p>'+s.deck.length+' Fragen übrig · '+s.used.length+' aufgedeckt / verworfen</p><div class="actions">'+editorLink()+btn("refresh","Pool aktualisieren")+btn("fullscreen","Vollbild")+btn("restart","Runde neu starten","",!["question","review","vote"].includes(s.phase)||s.paused)+'</div>'+correction+'<div class="actions">'+s.players.map(p=>action("rename",p.id,p.name+" umbenennen")).join("")+'</div></details><details id="history" '+(historyOpen?"open":"")+'><summary>Aktionsverlauf · '+ledger.labels.length+'</summary><ol>'+ledger.labels.slice(-30).map(x=>'<li>'+e(x)+'</li>').join("")+'</ol></details></section>';
 }
 function openPresentation(){
  if(typeof BroadcastChannel!=="function")throw Error("Bühnenansicht nicht unterstützt");
  if(!presentation){presentationKey=crypto.randomUUID();presentation=new BroadcastChannel("bq-elimination-stage-"+presentationKey);presentation.onmessage=ev=>{if(ev.data?.t==="request"&&state&&model){const fresh=R.snapshot(model);fresh.players.forEach(p=>p.online=!!net?.connected(p.id));presentation.postMessage({t:"state",room,data:fresh})}}}
  const url=new URL("./elimination.html",location.href);url.searchParams.set("present",presentationKey);window.open(url.href,"_blank","noopener");
 }
 function lobby(){
  const s=state,host=role==="host",guest=role==="guest",p=me(),ready=s.players.filter(x=>x.ready&&x.online).length,canStart=s.players.length>=2&&ready===s.players.length;
  const slots=Array.from({length:6},(_,i)=>{const x=s.players[i];if(!x)return '<article class="lobby-slot vacant"><span class="lobby-avatar empty-avatar">'+String(i+1).padStart(2,"0")+'</span><strong>Freier Platz</strong><small>Wartet auf Teilnehmer</small></article>';return '<article class="lobby-slot '+(x.ready&&x.online?"is-ready":"")+'"><div class="lobby-person"><span class="lobby-avatar">'+e(x.name.slice(0,2).toLocaleUpperCase("de"))+'</span><div><strong>'+e(x.name)+(x.id===credentials?.id?" (du)":"")+'</strong><small class="connection '+(x.online?"online":"offline")+'">'+(x.online?"Verbunden":"Offline")+'</small></div></div><span class="lobby-ready-label '+(x.ready&&x.online?"ready":"")+'">'+(x.ready&&x.online?"✓ Bereit":"Noch nicht bereit")+'</span>'+(host?'<div class="actions">'+action("rename",x.id,"Umbenennen")+action("remove",x.id,"Entfernen","negative")+'</div>':"")+'</article>'}).join("");
  return '<section class="panel lobby-head"><div><small class="host-kicker">SPIELRAUM · EINZELWERTUNG</small><h1>Lobby</h1><p>'+e(s.title||"Der Dümmste fliegt")+'</p></div><div class="lobby-code"><small>RAUMCODE</small><strong>'+e(room)+'</strong>'+(host?btn("invite","Einladung kopieren"):"")+'</div><div class="lobby-count"><strong>'+ready+' / '+s.players.length+'</strong><small>bereit</small></div></section>'+(host?'<section class="panel direct-invite"><div><h3>Direkter Beitrittslink</h3><p>In Discord teilen – der Raumcode wird automatisch übernommen.</p></div><div class="invite-link-row"><input id="invite-url" readonly aria-label="Einladungslink" value="'+e(invitationURL())+'">'+btn("invite","Link kopieren","primary")+'<a class="quiz-edit" href="'+e(invitationURL())+'" target="_blank" rel="noopener">Öffnen</a></div></section>':"")+'<div class="lobby-layout"><section class="panel lobby-main"><div class="panel-heading"><h2>Teilnehmer</h2><span class="role-tag">'+s.players.length+' / 6 Plätze</span></div><div class="lobby-slots">'+slots+'</div><div class="lobby-start"><div><strong>'+(host?canStart?"Alle Teilnehmer sind bereit":s.players.length<2?"Mindestens zwei Teilnehmer benötigt":"Warte auf Bereitschaft":guest?p?.ready?"Du bist bereit":"Bereit für das Quiz?":"Lobby")+'</strong><p>'+(host?"Nur der Host startet das Spiel.":guest?"Der Host startet, sobald alle bereit sind.":"")+'</p></div>'+(host?btn("begin","Spiel starten","primary",!canStart):guest?btn("ready",p?.ready?"Bereit · zurücknehmen":"✓ Ich bin bereit","primary",!p||!p.online):"")+'</div></section><aside class="panel lobby-side"><h2>Spielregeln</h2><div class="lobby-rule"><span>'+F.pixelIcon("heart")+'</span><div><strong>3 Herzen</strong><p>Verlierer der Discord-Abstimmung verliert ein Herz.</p></div></div><div class="lobby-rule"><span>'+F.pixelIcon("shield")+'</span><div><strong>Schildschutz</strong><p>Alle Fragen einer Runde richtig beantworten: geschützt.</p></div></div><div class="lobby-rule"><span class="lobby-rule-number">12</span><div><strong>Finale</strong><p>Sechs Fragen je Finalist. Mehr richtige Antworten gewinnen.</p></div></div>'+(host?'<div class="lobby-pool"><small>FRAGENPOOL</small><strong>'+model.deck.length+' Fragen</strong>'+editorLink()+btn("refresh","Pool aktualisieren")+'</div><div class="actions">'+btn("presentation","Bühnenansicht")+btn("back","Raum schließen","negative")+'</div>':guest?btn("back","Raum verlassen"):"")+'</aside></div>';
 }
 function render(events=[]){
  for(const [id,set] of [["tools",v=>toolsOpen=v],["history",v=>historyOpen=v]]){const old=document.getElementById(id);if(old)set(old.open)}
  const focused=document.activeElement?.id,selection=focused&&["room","name"].includes(focused)?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
  const top='<header class="el-header"><div class="el-brand"><span class="el-logo">B</span><div><strong>BrainQuiz Studio</strong><small>Der Dümmste fliegt · '+(role==="host"?"Host":role==="presenter"?"Bühne":"Spielmodus 02")+'</small></div></div>'+(role==="landing"||role==="presenter"?"":'<span class="role-tag">'+(role==="host"?"HOST":"TEILNEHMER")+'</span>')+'</header>';
  root.dataset.view=role;root.dataset.phase=state?.phase||"landing";
  let body="";
  if(role==="landing"&&invited)body='<section class="panel direct-join"><small class="host-kicker">EINLADUNG · DER DÜMMSTE FLIEGT</small><h1>Spiel beitreten</h1><p>Der Raumcode wurde aus dem Einladungslink übernommen.</p><form id="join-form"><label>Raumcode<input id="room" maxlength="8" required autocomplete="off" value="'+e(room)+'"></label><label>Dein Name<input id="name" maxlength="28" required autocomplete="nickname" value="'+e(name)+'"></label><button type="submit" class="primary">Lobby beitreten</button></form><a class="quiz-edit" href="./elimination.html">Zur Quizübersicht</a></section>';
  else if(role==="landing")body='<nav class="bq-mode-tabs" aria-label="Spielmodus"><a href="./index.html">Klassisches Quiz</a><a href="./elimination.html" aria-current="page">Der Dümmste fliegt</a></nav><div class="landing-heading"><h1>Quiz erstellen oder beitreten</h1><p>Wähle dein Quiz oder tritt einem bestehenden Raum bei.</p></div><div class="landing-grid"><section class="panel"><div class="actions"><h2>Meine Quizze</h2>'+btn("new-quiz","+ Neues Quiz erstellen","primary",busy)+'</div><p>Quiz auswählen oder ein neues erstellen.</p><div class="saved-elimination-list">'+quizzes.map(q=>'<article class="saved-elimination"><div><strong>'+e(q.title)+'</strong><p>'+q.count+' Fragen</p></div><div class="actions"><a class="quiz-edit" href="./elimination-editor.html?quiz='+encodeURIComponent(q.id)+'">Bearbeiten</a>'+action("delete-quiz",q.id,"Löschen","negative")+action("host",q.id,"Lobby hosten","primary")+'</div></article>').join("")+(quizzes.length?"":"<p>Noch kein Quiz gespeichert.</p>")+'</div></section><section class="panel"><h2>Spiel beitreten</h2><form id="join-form"><label>Raumcode<input id="room" maxlength="8" required autocomplete="off" value="'+e(room)+'"></label><label>Name<input id="name" maxlength="28" required autocomplete="nickname" value="'+e(name)+'"></label><button type="submit" class="primary">Beitreten</button></form></section></div><details class="rules-panel"><summary>Spielregeln</summary><p>Zufällige Fragen ohne Wiederholung · 3 Herzen · 2 Fragen pro Person, bei 3 Spielern jeweils 3 · mündliche Abstimmung im Discord · 12 Fragen im Finale.</p></details>';
  else if(!state)body='<section class="panel"><h2>'+e(role==="presenter"?"Warte auf den Host …":"Raum "+room)+'</h2>'+ (role==="presenter"?"":btn("back","Zurück"))+'</section>';
  else if(state.phase==="lobby")body=lobby();
  else {const s=state,all=s.final?s.players.filter(p=>p.lives>0):s.players,mid=Math.ceil(all.length/2),total=s.total;
   body='<div class="bar"><div><small>RAUM</small><strong>'+e(room)+'</strong></div><div><small>PHASE</small><strong>'+e(s.final&&s.phase!=="finished"?"Finale":labels[s.phase])+'</strong></div><div><small>RUNDE</small><strong>'+s.round+'</strong></div><div><small>FRAGEN</small><strong>'+s.turn+' / '+(s.phase==="lobby"?"–":total)+'</strong></div>'+(role==="host"?btn("invite","Einladung kopieren")+btn("presentation","Bühnenansicht"):"")+(role==="presenter"?"":btn("back","Raum verlassen"))+'</div><div class="'+(role==="host"?"host-layout":"public-layout")+'"><div class="show-layout">'+players(all.slice(0,mid))+'<section class="panel show-stage phase-'+e(s.phase)+'" aria-live="polite"><div class="stage-top"><span>RUNDE '+s.round+'</span><span>'+e(s.final?"FINALE":labels[s.phase])+'</span></div><div class="stage-content">'+stage()+'</div>'+(s.total?'<div class="stage-progress" role="progressbar" aria-label="Fragenfortschritt" aria-valuemin="0" aria-valuemax="'+s.total+'" aria-valuenow="'+s.turn+'"><span style="width:'+Math.min(100,s.turn/s.total*100)+'%"></span></div>':"")+'</section>'+players(all.slice(mid))+'</div>'+hostPanel()+'</div>';
  }
  root.innerHTML=top+(status&&role!=="presenter"?'<p class="status" role="status">'+e(status)+'</p>':"")+(error?'<p class="error" role="alert">'+e(error)+'</p>':"")+body+solutionOverlay();
  if(selection){const el=document.getElementById(focused);if(el){el.focus();try{el.setSelectionRange(...selection)}catch{}}}
  if(events.length)F.playEffects(root,events);
 }
 function command(a,id){
  if(role!=="host")return;
  if(a==="undo"||a==="redo"){model=ledger[a](model);sync();return}
  if(a==="refresh"){load();if(model.phase==="lobby"){model.deck=[];R.refreshDeck(model,library);sync()}else transact("Fragenpool ergänzt",s=>{s.deck=[];R.refreshDeck(s,library);});return}
  if(a==="fullscreen"){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.();return}
  if(a==="replay"){if(state.question)F.playEffects(root,[{type:"reveal",id:state.question.revealId}]);return}
  if(a==="remove"){if(model.phase==="lobby"&&confirm("Teilnehmer entfernen?")){model.players=model.players.filter(p=>p.id!==id);net.remove(id);sync()}return}
  if(a==="rename"){const p=R.player(model,id),n=window.prompt("Anzeigename",p?.name||"");if(n===null)return;if(!n.trim()||n.trim().length>28)throw Error("Ungültiger Name");if(model.phase==="lobby"){p.name=n.trim();sync()}else transact("Name korrigiert",s=>{R.player(s,id).name=n.trim()});return}
  if(a==="begin"){if(model.phase==="lobby"&&model.players.some(p=>!p.ready||!net.connected(p.id)))throw Error("Alle Teilnehmer müssen bereit und verbunden sein.");if(model.deck.length<R.active(model).length*R.need(R.active(model).length)&&!confirm("Zu wenige einzigartige Fragen für die gesamte Runde. Trotzdem starten?"))return;transact("Runde begonnen",R.begin);return}
  if(a==="reveal")transact("Frage aufgedeckt",R.reveal);
  else if(a==="void"){if(confirm("Diese Frage ohne Wertung verwerfen? Sie wird nicht erneut gezogen."))transact("Frage annulliert",R.voidQuestion)}
  else if(a==="correct"||a==="wrong")transact(a==="correct"?"Richtig bewertet":"Falsch bewertet",s=>R.grade(s,a==="correct"));
  else if(a==="correct-review")transact("Bewertung korrigiert",R.correctReview);
  else if(a==="advance"){if(model.review?.showUntil>Date.now())throw Error("Die Auflösung läuft noch.");transact("Weitergeschaltet",R.advance)}
  else if(a==="solution-replay"){R.replaySolution(model);sync()}
  else if(a==="pause")transact(model.paused?"Fortgesetzt":"Pausiert",R.pause);
  else if(a==="loss"){if(confirm(R.player(model,id).name+" verliert ein Herz?"))transact("Herzverlust: "+R.player(model,id).name,s=>R.recordLoss(s,id))}
  else if(a==="winner"){if(confirm(R.player(model,id).name+" gewinnt das Finale?"))transact("Stichentscheidung",s=>R.finishTie(s,id))}
  else if(a==="shield")transact("Schild korrigiert",s=>R.setShield(s,id,!R.shield(s,R.player(s,id))));
  else if(a==="life-plus"||a==="life-minus"){if(confirm("Lebensstand korrigieren?"))transact("Lebensstand korrigiert",s=>R.adjustLife(s,id,a==="life-plus"?1:-1))}
  else if(a==="restart"){if(confirm("Runde ohne Wiederholung bereits gezeigter Fragen neu starten?"))transact("Runde neu gestartet",s=>{if(!["question","review","vote"].includes(s.phase)||s.paused)throw Error("Nicht möglich");s.question=null;s.review=null;s.history=s.history.filter(x=>x.round!==s.round);s.turn=0;s.result=null;for(const p of R.active(s)){p.answers=[];p.shieldOverride=null}s.phase="question";})}
 }
 root.addEventListener("input",ev=>{const {id,value}=ev.target;if(id==="room")room=value;if(id==="name")name=value;});
 root.addEventListener("submit",ev=>{ev.preventDefault();if(ev.target.id==="join-form")void startGuest()});
 root.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||b.disabled)return;const a=b.dataset.act;error="";try{
  if(busy&&role==="landing")return;
  if(a==="new-quiz"&&role==="landing"){const title=window.prompt("Name des neuen Quiz");if(!title?.trim())return;const q=L.createQuiz(title);location.href="./elimination-editor.html?quiz="+encodeURIComponent(q.id);return}
  if(a==="delete-quiz"&&role==="landing"){const q=L.loadQuiz(b.dataset.id);if(confirm("Quiz „"+q.title+"“ mit allen Fragen endgültig löschen?")){L.deleteQuiz(q.id,q.revision);load();render()}return}
  if(a==="host"&&role==="landing"){void startHost(b.dataset.id);return}
  if(a==="back"){if(role==="host"&&!confirm("Raum für alle schließen?"))return;net?.close();try{presentation?.postMessage({t:"closed"});presentation?.close()}catch{}presentation=null;net=null;model=null;state=null;previous=null;clearTimeout(solutionTimer);solutionKey=null;solutionEnd=0;role="landing";status="";quizId="";ledger.clear();load();render();return}
  if(a==="invite"&&role==="host"){const copied=()=>{status="Beitrittslink kopiert";render()};const fallback=()=>{const field=document.getElementById("invite-url");if(field){field.focus();field.select();try{if(document.execCommand("copy")){copied();return}}catch{}notify("Link zum manuellen Kopieren auswählen.");document.getElementById("invite-url")?.select()}else notify("Link: "+invitationURL())};if(navigator.clipboard?.writeText)navigator.clipboard.writeText(invitationURL()).then(copied,fallback);else fallback();return}
  if(a==="presentation"){if(role==="host")openPresentation();return}
  if(a==="ready"){net.send({t:"ready",ready:!me()?.ready});return}
  command(a,b.dataset.id);
 }catch(err){notify(err)}});
 window.addEventListener("keydown",ev=>{if(role!=="host"||ev.target?.matches?.("input,textarea,select,[contenteditable]"))return;try{if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="z"){ev.preventDefault();command(ev.shiftKey?"redo":"undo")}else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="y"){ev.preventDefault();command("redo")}}catch(err){notify(err)}});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&state?.phase==="review")render()});
 window.addEventListener("storage",ev=>{if(ev.key===L.KEY&&role==="landing"){load();render()}});
 if(role==="presenter"){if(!/^[a-f0-9-]{36}$/.test(presenterToken)||typeof BroadcastChannel!=="function")error="Bühnenlink ungültig.";else{presentation=new BroadcastChannel("bq-elimination-stage-"+presenterToken);presentation.onmessage=ev=>{if(ev.data?.t==="state"){room=ev.data.room;receive(ev.data.data)}else if(ev.data?.t==="closed"){state=null;error="Raum geschlossen.";render()}};presentation.postMessage({t:"request"})}}
 window.addEventListener("beforeunload",ev=>{if(role==="host"&&state?.phase!=="finished"){ev.preventDefault();ev.returnValue=""}});
 render();
})();
