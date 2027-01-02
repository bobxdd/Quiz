import {shelves,gallery,gameOptions} from './gallery.mjs';
import {categories} from './city.mjs';
import * as parlor from './parlor.mjs';
import {camp} from './table-camp.mjs';
import {playMotion} from './table-motion.mjs';
import {effect,moveSound,unlockSound,toggleSound,soundOn} from './table-sounds.mjs';
import {simulateThrow,showThrow} from './dice-cup.mjs';
import {createNetwork} from './elimination-net.mjs';
import {games as original,maps,navies,shotCount,planFor,needsSix,firstRoll,create,play,view,moves,trackInfo,goal,shipCells,fits,randomFleet} from './table-rules.mjs';
import {paint,mascot,board,preview,ocean,chessman} from './table-art.mjs';
const games={...original,...Object.fromEntries(Object.entries(parlor.games).reverse())};
const tags={
 sparks:'uno farbkarten',swim:'schwimmen 31',stages:'phase 10',rummy:'romme',farm:'bohnanza bonanza',flash:'taco katze ziege',yat:'kniffel knüffel',tenk:'10000 10.000',holdem:'poker',rows:'qwixx',vault:'tempel des schreckens',maze:'das verrückte labyrinth',council:'secret hitler',agents:'codenames',moon:'skyjo',stars:'wizard'
};
const groups=Object.fromEntries(Object.entries(shelves).map(([k,[,ids]])=>[k,ids]));
function filterGames(){
 const query=$('#searchGame').value.trim().toLowerCase(),group=$('#groupGame').value,seats=+$('#seatsGame').value;
 let count=0;
 for(const el of app.querySelectorAll('[data-game]')){
  const id=el.dataset.game,[title,counts,sub]=games[id];
  el.hidden=!!(group&&!groups[group].includes(id)||seats&&!counts.includes(seats)||!(title+' '+sub+' '+(tags[id]||'')).toLowerCase().includes(query));
  if(!el.hidden)count++;
 }
 for(const shelf of app.querySelectorAll('.shelf')){
  const n=shelf.querySelectorAll('[data-game]:not([hidden])').length;
  shelf.hidden=!n;shelf.querySelector('h2 small').textContent=n;
 }
 $('#noGame').hidden=count>0;
}
const extra=()=>Object.hasOwn(parlor.variants,type);
let options={};
const stateFor=(g,p)=>extra()?parlor.project(g,p):view(g,p);
let categoryDraft='';
function preset(name){
 categoryDraft='';
 if(type==='halma'){options={freeHalma:true};return}
 const v=parlor.variants[type],packs=v?.presets;
 options=Object.fromEntries((packs?.[name??Object.keys(packs)[0]]||[]).map(k=>[k,true]));
}
const N=createNetwork('brainquiz-tables-v1-',['move','fleet','salvo','roll','claim','assign','reply','table']);
const $=q=>document.querySelector(q),app=$('#app'),top=$('#top'),notice=$('#notice'),rules=$('#rules');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(id,label,primary=false,off=false)=>'<button data-act="'+id+'" class="'+(primary?'primary':'')+'" '+(off?'disabled':'')+'>'+label+'</button>';
const tell=err=>notice.textContent=String(err?.message||err||'');
const invited=N.normalize(new URL(location.href).searchParams.get('room'));
let role='home',net=null,room='',people=[],self=0,localCount=2,game=null,s=null;
let type='chess',track=0,safe=false,epoch=0,seq=0,session=0,linkName='',busy=false;
let mode=0,marked=[];
let randomNames=false,draft="";
let source=null,legal=[],fleet=[],vertical=false,covered=false,promo=null;
const seats=()=>people.map((p,i)=>({name:p.name,online:role==='local'||!i||!!net?.connected(p.id)}));
const canPlay=()=>s&&s.winner===null&&s.turn===self;
const cleanName=v=>String(v||'').trim().replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,22);
const url=()=>new URL('./spielesammlung.html?room='+room,location.href).href;
function drawRules(){
 rules.innerHTML='<h2>'+games[type][0]+'</h2><p>'+games[type][3]+'</p>'+
 (extra()&&parlor.variants[type].rules?'<p><b>Aktive Hausregeln</b><br>'+esc(Object.entries(parlor.variants[type].rules).filter(([k])=>options[k]).map(([,label])=>label).join(' · ')||'Keine')+'</p>':'')+
 (type==='ships'?'<p><b>'+navies[mode].name+' · '+navies[mode].sizes.length+' Schiffe</b><br>'+navies[mode].rule+'</p>':'')+
 (type==='race'?'<p>Pfeil am Start · ★ Schutzfeld. Mit Schutz können verschiedene Farben auf demselben Stern stehen. Ohne Schutz ist jedes Streckenfeld angreifbar. In der eigenen Zielreihe bist du immer sicher.</p>':'')+button('close','Verstanden',true);
 rules.showModal();
}
const audioButton=()=>button('sound',soundOn()?'Ton an':'Ton aus');
function halmaSetup(change){
 return '<div class="demo">'+preview('halma')+'</div><label class="safety"><input type="checkbox" data-option="freeHalma" '+(options.freeHalma?'checked ':'')+(change?'':'disabled')+'>Freie Zielspitze · kein Tausch bei Blockade</label>';
}
function home(){
 top.innerHTML=audioButton();$('nav').hidden=false;
 const cards=gallery(games,countsLabel,preview);
 const join='<form id="join" class="panel row"><strong>Tisch beitreten</strong><input aria-label="Dein Name" id="guest" placeholder="Dein Name" maxlength="22" required value="'+esc(linkName)+'"><input aria-label="Raumcode" id="code" placeholder="Raumcode" maxlength="8" value="'+esc(N.valid(invited)?invited:'')+'" required><button class="primary">Beitreten</button></form>';
 app.innerHTML='<div class="title"><div><small>SPIELEABEND</small><h1>Spielesammlung</h1></div>'+mascot(2)+'</div>'+join+
 '<div class="row findgames"><input type="search" id="searchGame" placeholder="Spiel suchen …" aria-label="Spiel suchen"><select id="groupGame" aria-label="Spielart"><option value="">Alle Spielarten</option>'+Object.keys(groups).map(x=>'<option value="'+x+'">'+shelves[x][0]+'</option>').join('')+'</select><select id="seatsGame" aria-label="Gruppengröße"><option value="">Alle Größen</option>'+Array.from({length:7},(_,i)=>'<option value="'+(i+2)+'">'+(i+2)+' Spieler</option>').join('')+'</select></div><p id="noGame" hidden>Diese Kombination passt zu keinem Spiel.</p>'+cards;
 if(N.valid(invited))$('#guest').focus();
}
function countsLabel(counts){return counts.length===1?String(counts[0]):counts.at(-1)-counts[0]+1===counts.length?counts[0]+' – '+counts.at(-1):counts.join(' / ')}
function plans(n,change){
 const current=planFor(n,track),seats=maps[current].seats;
 const tabs=[4,6,8].map(k=>'<button data-size="'+k+'" aria-pressed="'+(k===seats)+'" '+(!change||k<n?'disabled':'')+'>Bis '+k+'</button>').join('');
 return '<div class="row map-tabs"><strong>Spielplan</strong>'+tabs+'</div><div class="tracks">'+['vale','frost','blossom','classic','grove','bay','fort'].map(theme=>{
  const i=maps.findIndex(m=>m.seats===seats&&m.theme===theme);
  return '<button data-track="'+i+'" aria-pressed="'+(current===i)+'" '+(!change?'disabled':'')+'><span class="mini">'+preview('race',i,seats,safe)+'</span>'+maps[i].name+'<small>'+maps[i].step*seats+' Felder</small></button>';
 }).join('')+'</div><label class="safety"><input type="checkbox" id="safe" '+(safe?'checked ':'')+(!change?'disabled':'')+'> ★ Sichere Felder</label><p>'+(safe?'Auf Sternen dürfen mehrere Farben stehen. Dort wird niemand geschlagen.':'Auf der gesamten Laufbahn könnt ihr euch rauswerfen.')+'</p>';
}
function fleetList(sizes,used=[]){
 const gone=used.map(ship=>ship.length);
 return '<div class="fleet-list">'+sizes.map(n=>{
  const index=gone.indexOf(n);if(index>=0)gone.splice(index,1);
  return '<span class="'+(index>=0?'spent':'')+'" aria-label="Länge '+n+(index>=0?' erledigt':'')+'">'+'<i></i>'.repeat(n)+'</span>';
 }).join('')+'</div>';
}
function shipSetup(change){
 const v=navies[mode];
 return '<h3>Regeln · 10 × 10 Felder</h3><div class="navies">'+navies.map(({name,sizes},i)=>
  '<button data-mode="'+i+'" aria-pressed="'+(mode===i)+'" '+(!change?'disabled':'')+'>'+name+'<small>'+sizes.length+' Schiffe</small></button>').join('')+'</div>'+
  fleetList(v.sizes)+'<p>'+v.rule+'</p><small>Reihen A–J · Spalten 1–10</small>';
}
function whoSetup(change,scene){
 return scene+'<h3>Identitäten</h3><div class="row">'+
 ['Selbst vergeben','Zufällig ziehen'].map((name,i)=>'<button data-who="'+i+'" aria-pressed="'+(randomNames===!!i)+'" '+(change?'':'disabled')+'>'+name+'</button>').join('')+'</div><p>'+
 (randomNames?'Aus einem Vorrat von Berufen, Tieren, Dingen und Fantasiewesen.':'Jeder schreibt dem nächsten Spieler einen Namen oder Begriff auf die Karte.')+'</p>';
}
let atFire=[];
function lobbyFire(players){
 const scene=camp(players,null,role==='config'?-1:self,app.querySelector('.identities:not(.playing)')?atFire:[]);
 atFire=players.filter(p=>p.online!==false).map(p=>p.name);
 return scene;
}
function config(){
 $('nav').hidden=true;top.innerHTML=audioButton()+button('home','Zurück');
 const counts=games[type][1];
 app.innerHTML='<section class="setup'+(type==='who'?' camp-setup':'')+'"><div class="panel"><div class="row"><small>'+countsLabel(counts)+' SPIELER</small>'+button('rules','Regeln')+'</div><h1>'+games[type][0]+'</h1>'+
 (extra()?parlor.setup(type,options,true):type==='halma'?halmaSetup(true):type==='race'?plans(localCount,true):type==='ships'?shipSetup(true):type==='who'?whoSetup(true,lobbyFire(Array.from({length:localCount},(_,i)=>({name:'Spieler '+(i+1),online:true})))):'<div class="demo">'+preview(type)+'</div>')+'</div><div class="panel"><h2>Online spielen</h2><p>Du spielst mit und lädst die anderen per Link oder Raumcode ein. Lass den Host-Tab offen.</p><form id="host"><input id="hostName" placeholder="Dein Name" maxlength="22" aria-label="Dein Name" value="'+esc(linkName)+'" required><button class="primary">Tisch erstellen</button></form><hr><h2>Am selben Gerät</h2><p>Ihr zieht abwechselnd auf diesem Bildschirm.</p><div class="row">'+counts.map(n=>'<button data-count="'+n+'" aria-pressed="'+(localCount===n)+'">'+n+'</button>').join('')+'</div>'+button('local','Lokal starten',true)+'</div></section>';
}
function header(){
 $('nav').hidden=true;
 top.innerHTML=(role==='local'?'<small>LOKAL</small>':'<b class="room">'+esc(room)+'</b>'+button('copy','Link kopieren'))+audioButton()+button('rules','Regeln')+button('leave',role==='host'?'Tisch schließen':'Verlassen');
}
function roster(){
 return '<div class="players">'+people.map((p,i)=>{
  let details='';
  if(s){
   if(extra())details=(s.counts?s.counts[i]+' Karten · ':'')+s.points[i]+' Pkt.';
   if(type==='mill')details=s.left[i]+' im Vorrat';
   if(type==='draughts')details=s.board.filter(x=>x>=0&&x%2===i).length+' Steine';
   if(type==='chess')details=i?'Schwarz':'Weiß';
   if(type==='halma')details=goal(s,i).filter(j=>s.board[j]===i).length+'/10 im Ziel';
   if(type==='race'){
    const rank=s.order?.indexOf(i)??-1;
    details=rank>=0?'Platz '+(rank+1):s.board[i].filter(x=>x>=trackInfo(s).total).length+'/4 im Ziel';
   }
   if(type==='who')details=!s.ready.every(Boolean)?s.ready[i]?'Fertig':'Schreibt …':s.order.includes(i)?'Platz '+(1+s.order.indexOf(i)):s.questions[i]+' Fragen';
   if(type==='ships')details=!s.ready.every(Boolean)?s.ready[i]?'Bereit':'Platziert':s.sunk[i].length+' versenkt';
  }
  const active=s&&s.winner===null&&s.turn===i&&(type!=='ships'||s.ready.every(Boolean));
  return '<div class="player '+(active?'active':'')+'" style="--team:'+paint({type},i)+'">'+mascot(i,type==='race'||type==='who')+'<div><strong>'+esc(p.name)+(role!=='local'&&i===self?' (du)':'')+'</strong><small>'+(!p.online&&role!=='local'&&!(type==='race'&&s?.order?.includes(i))?'Offline':(i===0&&role!=='local'?'Host · ':'')+(details||'Bereit'))+'</small>'+
   (type==='who'&&s?.cards[i]?'<div class="card-label">'+esc(s.cards[i])+'</div>':'')+'</div>'+
   (role==='host'&&!s&&i?'<button data-kick="'+i+'" aria-label="Entfernen">×</button>':'')+'</div>';
 }).join('')+'</div>';
}
function lobby(){
 const host=role==='host',valid=games[type][1].includes(people.length),all=people.every(x=>x.online);
 app.innerHTML='<section class="setup'+(type==='who'?' camp-setup':'')+'"><div class="panel"><small>RAUM '+esc(room)+'</small><h1>'+games[type][0]+'</h1>'+
 (host?'<select id="choice" aria-label="Spiel wechseln">'+gameOptions(games,type,people.length)+'</select>':'')+
 (extra()?parlor.setup(type,options,host):type==='halma'?halmaSetup(host):type==='race'?plans(Math.max(2,people.length),host):type==='ships'?shipSetup(host):type==='who'?whoSetup(host,lobbyFire(people)):'<div class="demo">'+preview(type)+'</div>')+'</div><div class="panel"><h2>Am Tisch</h2>'+roster()+
 '<p>'+(!all?'Ein Spieler ist offline.':!valid?'Benötigt werden '+countsLabel(games[type][1])+' Spieler.':host?'Alle verbunden.':'Warte auf den Start durch den Host.')+'</p>'+
 (host?button('begin','Partie starten',true,!valid||!all):'')+'<input readonly aria-label="Einladungslink" value="'+esc(url())+'"></div></section>';
}
function resetChoice(){source=null;promo=null;marked=[]}
let playback=null;
function stopPlayback(){
 playback?.abort();playback=null;app.inert=false;
}
function present(shot,prior=null,changed=true){
 if(!changed&&playback)return;
 // A faster peer may send a second move while this tab still shows the first.
 // Skip the outdated positions instead of animating a stale board.
 if(playback)prior=null;
 stopPlayback();
 const dice=shot&&(s?.type==='race'||extra());
 const sound=prior&&s&&!dice?(extra()&&!['backgammon','maze','yat','tenk','rows'].includes(type)?s.winner!==null?'win':'card':moveSound(prior,s,self,role==='local')):null;
 if(!dice&&!(sound&&['race','who'].includes(s.type))){
  if(sound)effect(sound);
  render();return;
 }
 const controller=playback=new AbortController();
 app.inert=true;
 // A failed roll can already have advanced the authoritative turn.
 const job=dice?showThrow(shot,{signal:controller.signal,color:paint(s,shot.roller??prior?.turn??s.turn)}):
  playMotion(app,prior,s,sound,controller.signal);
 job.catch(tell).finally(()=>{
  if(playback!==controller)return;
  playback=null;app.inert=false;render();
 });
}
function receive(snapshot){
 const prior=s,changed=seq!==snapshot.seq||epoch!==snapshot.epoch;
 const newGame=epoch!==snapshot.epoch||!s;
 const consecutive=!newGame&&snapshot.seq===seq+1;
 if(changed&&rules.open)rules.close();
 if(newGame)draft='';
 ({type,options={},track,safe,randomNames,mode,self,people,seq,epoch,s}=snapshot);
 if(changed)resetChoice();
 if(s&&newGame&&s.type==='ships'){vertical=false;fleet=s.ready[self]?[]:randomFleet(mode)}
 if(!s){fleet=[];vertical=false}

 tell('');present(consecutive?snapshot.shot:null,consecutive?prior:null,changed);
}
function sync(shot=null,acted=false){
 const old=s;
 if(role==='local'){
  const prior=self;
  self=game.type==='ships'&&!game.ready.every(Boolean)?(game.ready[0]?1:0):game.turn;
  covered=(extra()&&!parlor.variants[type].public||['ships','who'].includes(game.type))&&game.winner===null&&self!==prior;
  s=stateFor(game,self);resetChoice();
  present(shot,acted?old:null);return;
 }
 const list=seats();
 const snap=i=>({shot,type,options,track,safe,randomNames,mode,self:i,people:list,epoch,seq,s:game?stateFor(game,i):null});
 for(let i=1;i<people.length;i++)if(list[i].online)net.send(people[i].id,snap(i));
 s=game?stateFor(game,0):null;
 present(shot,acted?old:null);
}
function renameSeats(){if(role==='host')people.forEach((p,i)=>p.online=!i||net.connected(p.id))}
function start(){
 if(role==='host'&&!seats().every(p=>p.online))throw Error('Noch nicht alle verbunden.');
 resetChoice();draft='';game=extra()?parlor.init(type,people.map(p=>p.name),options,role==='local'):create(type,people.length,track,safe,randomNames,mode);
 if(type==='halma')game.freeHalma=!!options.freeHalma;
 if(type==='race')firstRoll(game,()=>simulateThrow().values[0]);
 if(type==='who')game.shared=role==='local';seq=0;epoch++;self=0;covered=false;
 fleet=type==='ships'?randomFleet(mode):[];vertical=false;sync();
 if((extra()&&!parlor.variants[type].public||type==='who')&&role==='local'){covered=true;render()}
}
function commit(i,a){
 const parallel=game?.type==='city'&&a.kind==='table'&&a.key==='send'&&a.round===game.round||game?.type==='flash'&&a.kind==='table'&&a.key==='hit'&&a.round===game.round;
 if(!game||a.epoch!==epoch||!parallel&&!['fleet','assign'].includes(a.kind)&&a.seq!==seq)throw Error('Spielstand hat sich geändert.');
 // Only the authority simulates a throw. Guests send a request, never a face.
 // The rules call this callback only after validating the player and turn.
 let shot=null;
 const dice=()=>{shot=simulateThrow();shot.roller=i;return shot.values[0]};
 if(extra())parlor.apply(game,i,a,n=>{shot=simulateThrow(n);shot.roller=i;return shot.values});else play(game,i,a,dice);seq++;resetChoice();sync(shot,true);
}
function action(data){
 const a={...data,t:data.kind,epoch,seq};
 if(role==='guest'){net.send(a);return}
 commit(self,a);
}
async function connect(host){
 if(busy)return;
 const name=cleanName($(host?'#hostName':'#guest').value);
 const code=host?'':N.normalize($('#code').value);
 if(!name||!host&&!N.valid(code))throw Error('Bitte Namen und gültigen Raumcode angeben.');
 linkName=name;busy=true;app.inert=true;tell('Verbindung wird aufgebaut …');
 const id=++session,guard=fn=>(...args)=>{if(session===id)return fn(...args)};
 try{
  if(host){
   people=[{name,id:'host',online:true}];self=0;
   const channel=await N.host(guard((uid,n)=>{
    const label=cleanName(n);
    if(game||people.length>=games[type][1].at(-1))throw Error('Tisch voll oder Partie läuft.');
    if(!label||people.some(p=>p.name.toLowerCase()===label.toLowerCase()))throw Error('Bitte einen anderen Namen wählen.');
    people.push({id:uid,name:label});
   }),guard((uid,msg)=>{
    if(msg.kind!==msg.t)throw Error('Ungültiger Zug.');
    commit(people.findIndex(x=>x.id===uid),msg);
   }),guard(()=>{if(net){renameSeats();sync()}}),guard(tell));
   if(session!==id){channel.close();return}
   net=channel;room=net.room;role='host';tell('');sync();
  }else{
   const key='bq-table-seat-'+code;
   let creds=N.identity();
   try{
    const old=JSON.parse(sessionStorage.getItem(key));
    if(old&&/^[a-f0-9]{32}$/.test(old.id)&&/^[a-f0-9]{32}$/.test(old.secret))creds={id:old.id,secret:old.secret};
    sessionStorage.setItem(key,JSON.stringify(creds));
   }catch{}
   const channel=await N.join(code,name,creds,guard(receive),guard(tell),guard(tell));
   if(session!==id){channel.close();return}
   role='guest';room=code;net=channel;people=[];render();
  }
 }finally{busy=false;app.inert=false}
}
function leave(){
 if(role!=='config'&&!confirm(role==='host'?'Diesen Tisch für alle schließen?':'Tisch verlassen?'))return;
 stopPlayback();session++;net?.close();net=null;role='home';game=s=null;self=seq=epoch=0;people=[];covered=false;fleet=[];resetChoice();tell('');home();
}
function status(){
 if(s.winner!==null)return s.winner<0?(extra()?'Spielende':'Remis'):esc(people[s.winner].name)+' gewinnt!';
 if(type==='city'&&s.round&&role!=='local')return s.freeze?'Stopp':'Alle schreiben';
 if(extra())return esc(people[s.turn].name)+' · Am Zug';
 if(type==='who'&&!s.ready.every(Boolean))return 'Karten vergeben · '+s.ready.filter(Boolean).length+' / '+s.n;
 if(type==='who')return canPlay()&&role!=='local'?'Du fragst':esc(people[s.turn].name)+' fragt';
 if(type==='ships'&&!s.ready.every(Boolean))return s.ready[self]?'Warte auf die andere Flotte':'Flotte aufstellen';
 const who=canPlay()&&role!=='local'?'Du':esc(people[s.turn].name);
 const task=type==='race'?(s.die?'Figur wählen':'Würfeln'):type==='mill'?(s.take?'Stein entfernen':s.left[s.turn]?'Stein setzen':s.board.filter(x=>x===s.turn).length===3?'Springen':'Ziehen'):type==='ships'?'Ziel wählen':s.chain!=null?'Weiterschlagen':s.check?'Schach!':type==='draughts'&&moves(s)[0]?.[3]!=null?'Schlagen':'Am Zug';
 return who+' · '+task;
}
function who(){
 if(!s.ready.every(Boolean)){
  if(s.ready[self])return '<div class="pass"><h2>Karte vergeben</h2><p>Warte auf die anderen Spieler.</p></div>';
  const i=(self+1)%s.n;
  return '<form id="assign" class="pass">'+mascot(i,true)+'<h2>Karte für '+esc(people[i].name)+'</h2><input id="word" aria-label="Geheime Identität" placeholder="Name oder Begriff" maxlength="52" required autocomplete="off" value="'+esc(draft)+'"><button class="primary">Verdeckt abgeben</button></form>';
 }
 const judge=(s.turn+s.n-1)%s.n;
 const canJudge=role==='local'||self===judge||self===0&&s.turn!==0;
 const cards=camp(people,s,self);
 const text=role==='local'?'Stell eine Ja-Nein-Frage und trage die Antwort der Gruppe ein.':canPlay()?'Frag über Discord. '+esc(people[judge].name)+' bestätigt die Antwort.':canJudge?'Beantworte die Frage über Discord und bestätige das Ergebnis.':'Die Gruppe antwortet über Discord.';
 return cards+(s.winner!==null?'':'<p>'+text+'</p><div class="row">'+
 (canJudge?button('yes','Ja · weiterfragen')+button('no','Nein · wechseln')+button('solved','Erraten',true):canPlay()?button('pass','Zug abgeben'):'')+'</div>');
}
function nextSize(sizes,placed){
 const left=[...sizes];
 for(const ship of placed)left.splice(left.indexOf(ship.length),1);
 return left[0];
}
function ships(){
 const p=self,other=1-p,v=navies[s.mode],sizes=v.sizes;
 if(!s.ready.every(Boolean)){
  if(s.ready[p])return '<div class="fleet">'+ocean(s.own)+'</div>';
  const full=fleet.length===sizes.length;
  return '<div class="fleet">'+ocean(fleet,[],[],[],'place')+fleetList(sizes,fleet)+
   '<div class="row">'+button('random','Zufällig')+button('clear','Leeren')+button('undo','Zurück',false,!fleet.length)+button('rotate',vertical?'Senkrecht ↓':'Waagerecht →',false,full)+'</div><p>'+
   (full?'Flotte bereit. Klicke ein Schiff an, um es zu versetzen.':'Start für '+nextSize(sizes,fleet)+' Felder wählen. '+v.rule)+'</p>'+button('ready','Flotte bestätigen',true,!full)+'</div>';
 }
 const salvo=v.salvo&&canPlay(),remaining=salvo?shotCount(s):0;
 return '<div class="waters"><div><h3>Zielraster</h3>'+ocean([],s.shots[p],s.hits[p],s.sunk[p],canPlay()?'fire':'',marked)+
  fleetList(sizes,s.sunk[p])+(salvo?'<div class="row">'+button('sendSalvo','Salve abfeuern · '+marked.length+'/'+remaining,true,marked.length!==remaining)+button('unmark','Abwählen',false,!marked.length)+'</div>':'')+
  '</div><div><h3>Eigene Flotte</h3>'+ocean(s.own,s.shots[other],s.hits[other],s.sunk[other])+fleetList(sizes,s.sunk[other])+'</div></div><p>'+v.name+' · × Treffer · • Wasser · Rot = versenkt</p>';
}
function updateFields(remove){
 if(type!=='city'||s||!['host','config'].includes(role))return;
 const fields=categories(options);
 if(remove==null)fields.push($('#newCategory').value);
 else fields.splice(remove,1);
 options.fields=categories({fields});
 if(remove==null)categoryDraft='';
 if(role==='config')linkName=$('#hostName').value;
 if(role==='host')sync();else render();
 $('#newCategory')?.focus();
}
function render(){
 const draft=app.querySelector('[data-draft]'),values=[...app.querySelectorAll('[data-answer]')].map(x=>x.value);
 renderScreen();
 if($('#newCategory'))$('#newCategory').value=categoryDraft;
 const key=[epoch,type,self,s?.round,s?.turn].join('/');
 if(!covered&&s?.inputs){
  if(draft?.dataset.draft===key)app.querySelectorAll('[data-answer]').forEach((el,i)=>el.value=values[i]||'');
  const area=app.querySelector('.felt');if(area)area.dataset.draft=key;
  if(s.freeze)app.querySelectorAll('[data-answer]').forEach(el=>el.readOnly=true);
 }
}
function renderScreen(){
 if(role==='home')return home();
 if(role==='config')return config();
 const writing=document.activeElement?.id==="word";
 header();renameSeats();
 if(!people.length){app.innerHTML='<h2>Verbindung zum Tisch …</h2>';return}
 if(!s)return lobby();
 if(covered){app.innerHTML='<div class="panel pass">'+mascot(self,type==='who')+'<h2>Weitergeben an '+esc(people[self].name)+'</h2>'+button('uncover','Bereit',true)+'</div>';return}
 legal=!extra()&&canPlay()?moves(s):[];
 if(s.chain!=null)source=s.chain;
 else if(legal[0]?.[0]===-1)source=-1;
 const race=type==='race';
 const previousTurn=race?app.querySelector('.race-layout')?.dataset.turn:null;
 const controls=race?'<div class="panel"><strong>'+maps[s.track].name+' · '+trackInfo(s).total+' Felder</strong><p>'+(safe?'★ Sichere Felder':'Ohne Schutzfelder')+'</p>'+
 (needsSix(s)&&!s.die?'<p class="attempts" role="status">Sechs zum Einsetzen · Versuch '+(s.attempt+1)+' von 3</p>':'')+
 (s.die&&!canPlay()?'<p>Figur wird gewählt …</p>':s.die?'<div class="row">'+legal.map(([i])=>button('run'+i,'Figur '+(i+1),true)).join('')+'</div>':'')+
 (!s.die?button('roll',needsSix(s)?'Würfeln · '+(s.attempt+1)+'/3':'Würfeln',true,!canPlay()):'')+'</div>':'';
 const ranking=race&&s.winner!==null&&s.order?'<ol>'+s.order.map(i=>'<li>'+esc(people[i].name)+'</li>').join('')+'</ol>':'';
 const result=s.winner!==null?'<div class="panel"><h2>'+status()+'</h2><p>'+esc(s.reason)+'</p>'+ranking+(role==='guest'?'<p>Warte auf den Host.</p>':button('rematch','Noch einmal',true))+'</div>':'';
 const promote=promo?'<div class="promote"><b>Umwandeln</b>'+['q','r','b','n'].map((v,i)=>'<button data-promo="'+v+'" aria-label="'+['Dame','Turm','Läufer','Springer'][i]+'">'+chessman(v,self===1)+'</button>').join('')+button('cancel','Zurück')+'</div>':'';
 app.innerHTML='<div class="layout '+type+'-layout"><section class="surface"><div class="bar"><h2>'+games[type][0]+'</h2><strong style="--team:'+paint(s,s.turn)+'">'+status()+'</strong></div>'+
 (extra()?parlor.table(s,self,people):type==='who'?who():type==='ships'?ships():'<div class="play">'+board(s,{legal,source,flip:role!=='local'&&self===1})+promote+'</div>')+'</section><aside>'+result+
 (s.winner===null?controls:'')+(type==='chess'&&canPlay()&&s.claim?button('claim','Remis beanspruchen · '+s.claim):'')+
 (type==='chess'&&canPlay()&&s.claims?.length?'<div class="panel"><label>Remis vor dem Zug<select id="claimMove">'+s.claims.map(x=>'<option value="'+esc(x.san)+'">'+esc(x.san+' · '+x.reason)+'</option>').join('')+'</select></label>'+button('intend','Zug ankündigen und Remis beanspruchen')+'</div>':'')+roster()+
 (s.log.length?'<div class="panel log"><small>LETZTE ZÜGE</small>'+s.log.slice(0,type==='ships'&&navies[mode].salvo?5:4).map(([p,label])=>'<div><b>'+esc(people[p].name)+'</b><span>'+esc(label)+'</span></div>').join('')+'</div>':'')+
 (role==='host'?button('lobby','Zurück zur Lobby'):role==='local'?button('lobby','Spielauswahl'):'')+'</aside></div>';
 if(race&&s.winner===null){
  // The host and spectators see the same cue even if they have no legal moves.
  const layout=app.querySelector('.race-layout');
  layout.dataset.turn=s.turn;
  layout.style.setProperty('--turn',paint(s,s.turn));
  layout.classList.toggle('turn-start',previousTurn!==String(s.turn));
  layout.querySelector('.player.active')?.setAttribute('aria-current','true');
  layout.querySelectorAll('[data-pawn^="'+s.turn+'-"]').forEach((pawn,i)=>{
   pawn.classList.add('current-pawn');
   pawn.style.setProperty('--stagger',i*75+'ms');
  });
 }
 if(writing&&$('#word'))$('#word').focus();
}
function move(i,j,promotion=''){action({kind:'move',from:i,to:j,promotion})}
function run(idx){const m=legal.find(([i])=>i===idx);if(m)move(...m)}
function choose(i){
 if(!canPlay()||type==='race'||promo)return;
 const options=legal.filter(m=>m[0]===source&&m[1]===i);
 if(options.length>1){promo=[source,i];render();return}
 if(options.length){move(source,i);return}
 source=legal.some(m=>m[0]===i)&&source!==i?i:null;render();
}
async function handle(b){
 const d=b.dataset,a=d.act;
 if(d.removeField!=null){updateFields(+d.removeField);return}
 if(a==='close'){rules.close();return}
 if(a==='rules'){drawRules();return}
 if(a==='leave'||a==='home'){leave();return}
 if(a==='copy'){
  try{await navigator.clipboard.writeText(url());tell('Einladungslink kopiert.')}catch{prompt('Einladungslink kopieren',url())}
  return;
 }
 if(d.pack&&extra()&&!s&&role!=='guest'){
  if(role==='config')linkName=$('#hostName').value;
  preset(d.pack);if(role==='host')sync();else render();return;
 }
 if(d.table!=null&&extra()&&s&&!covered){
  if(s.choices[d.table]&&d.pick==null){
   rules.innerHTML='<h2>Wähle aus</h2><div class="row">'+parlor.choose(s,d.table)+button('close','Abbrechen')+'</div>';
   rules.showModal();return;
  }
  if(rules.open)rules.close();
  action({kind:'table',key:d.table,round:s.round,choice:d.pick==null?null:+d.pick,call:!!$('#announce')?.checked,texts:[...app.querySelectorAll('[data-answer]')].map(el=>el.value)});return;
 }
 if(d.who!=null){
  if(role==='config')linkName=$('#hostName').value;
  randomNames=d.who==='1';if(role==='host')sync();else render();return;
 }
 if(['yes','no','solved','pass'].includes(a)){action({kind:'reply',reply:a});return}
 if(d.game){role='config';type=d.game;preset();localCount=games[type][1][0];track=type==='race'?9:0;mode=0;render();return}
 if(d.count||d.track!=null||d.size||d.mode!=null){
  if((role!=='config'&&role!=='host')||s)return;
  if(role==='config')linkName=$('#hostName').value;
  if(d.count){
   localCount=+d.count;
   const seats=localCount<=4?4:localCount<=6?6:8;
   track=maps.findIndex(m=>m.seats===seats&&m.theme===maps[track].theme);
  }
  else if(d.size)track=maps.findIndex(m=>m.seats===+d.size&&m.theme===maps[track].theme);
  else if(d.mode!=null)mode=+d.mode;
  else track=+d.track;
  if(role==='host')sync();else render();return;
 }
 if(a==='local'&&role==='config'){
  role='local';people=Array.from({length:localCount},(_,i)=>({name:'Spieler '+(i+1),online:true}));start();return;
 }
 if((a==='begin'||a==='rematch')&&role!=='guest'){start();return}
 if(a==='lobby'&&role!=='guest'){
  if(s.winner===null&&!confirm('Partie beenden?'))return;
  game=s=null;resetChoice();fleet=[];covered=false;seq=0;epoch++;
  if(role==='local'){role='home';self=0;home()}else sync();
  return;
 }
 if(d.kick&&role==='host'&&!s){
  const [p]=people.splice(+d.kick,1);
  net.remove(p.id);sync();return;
 }
 if(d.cell!=null){choose(+d.cell);return}
 if(d.promo&&promo){move(...promo,d.promo);return}
 if(a==='cancel'){promo=null;render();return}
 if(d.run!=null){run(+d.run);return}
 if(a?.startsWith('run')){run(+a.slice(3));return}
 if(a==='intend'){action({kind:'claim',intent:$('#claimMove').value});return}
 if(a==='roll'||a==='claim'){action({kind:a});return}
 if(a==='uncover'){covered=false;render();return}
 if(a==='random')fleet=randomFleet(mode);
 if(a==='undo')fleet.pop();
 if(a==='clear')fleet=[];
 if(a==='rotate')vertical=!vertical;
 if(d.place!=null){
  const idx=fleet.findIndex(ship=>ship.includes(+d.place)),v=navies[mode];
  if(idx>=0){
   fleet.splice(idx,1);render();return;
  }
  const size=nextSize(v.sizes,fleet);
  if(!size)return tell('Wähle ein Schiff aus, um es zu versetzen.');
  const ship=shipCells(+d.place,size,vertical);
  if(!ship.length)throw Error('Das Schiff würde über den Rand ragen.');
  if(!fits(fleet,ship,mode))throw Error(['Ein Feld Abstand halten, auch diagonal.','Nur diagonale Berührung ist erlaubt.','Die Schiffe überlappen sich.'][mode]||'Die Schiffe überlappen sich.');
  fleet.push(ship);
 }
 if(a==='ready'){
  action({kind:'fleet',fleet:[...fleet].sort((a,b)=>b.length-a.length)});
  if(role==='local')fleet=covered&&!game.ready.every(Boolean)?randomFleet(mode):[];
  return;
 }
 if(a==='unmark')marked=[];
 if(a==='sendSalvo'){action({kind:'salvo',targets:[...marked]});return}
 if(d.fire!=null){
  if(!navies[mode].salvo){move(-1,+d.fire);return}
  const i=+d.fire;
  if(marked.includes(i))marked=marked.filter(x=>x!==i);
  else if(marked.length<shotCount(s))marked.push(i);
  else return tell('Erst ein Ziel abwählen oder die Salve abfeuern.');
 }
 if(role!=='home')render();
}
document.addEventListener('pointerdown',unlockSound,{passive:true});
document.addEventListener('keydown',unlockSound);
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');
 if(!b||b.disabled||b.type==='submit'&&b.form||busy)return;
 const d=b.dataset;
 if(d.act==='sound'){
  b.textContent=toggleSound()?'Ton an':'Ton aus';return;
 }
 if(d.place!=null||d.act==='random')effect('piece');
 else if(d.act==='uncover'||d.act==='begin'||d.act==='local')effect('card');
 else if(d.table==null&&d.run==null&&!d.act?.startsWith('run')&&!['roll','ready','yes','no','pass','solved','sendSalvo'].includes(d.act)&&
   (d.cell==null||!b.classList.contains('target'))&&(d.fire==null||navies[mode].salvo))effect('tap');
 tell('');handle(b).catch(tell);
});
function clearHint(){
 for(const el of app.querySelectorAll('.sea.legal,.sea.illegal'))el.classList.remove('legal','illegal');
}
function showPlacement(ev){
 const tile=ev.target.closest('[data-place]');
 if(!tile)return;
 clearHint();
 const start=+tile.dataset.place,existing=fleet.find(ship=>ship.includes(start));
 if(existing)return;
 const length=nextSize(navies[mode].sizes,fleet);
 if(!length)return;
 const cells=shipCells(start,length,vertical);
 const hint=fits(fleet,cells,mode)?'legal':'illegal';
 for(const id of cells.length?cells:[start])$('[data-place="'+id+'"]').classList.add(hint);
}
for(const event of ['pointerover','focusin'])app.addEventListener(event,showPlacement);
for(const event of ['pointerout','focusout'])app.addEventListener(event,ev=>{
 if(ev.target.closest('[data-place]'))clearHint();
});
app.addEventListener('change',ev=>{
 effect('tap');
 if(ev.target.dataset.option&&(extra()||type==='halma')&&!s&&role!=='guest'){
  if(role==='config')linkName=$('#hostName').value;
  const k=ev.target.dataset.option;
  options[k]=ev.target.checked;
  if(type==='rummy'&&options[k])options[k==='strict'?'low':'strict']=false;
  if(type==='yat'&&options[k])options[k==='joker'?'maxBonus':'joker']=false;
  if(k==='launcher'&&options.launcher){options.bluff=false;options.until=false;options.stack=false;options.mixed=false}
  if(['bluff','until','stack','mixed'].includes(k)&&options[k])options.launcher=false;
  if(k==='mixed'&&options.mixed)options.stack=true;
  if(k==='stack'&&!options.stack)options.mixed=false;
 }else if(ev.target.id==='safe'){
  if(role==='config')linkName=$('#hostName').value;
  safe=ev.target.checked;
 }else if(ev.target.id==='choice'&&role==='host'){type=ev.target.value;preset()}
 else return;
 if(role==='host')sync();else render();
});
app.addEventListener('input',ev=>{if(ev.target.closest('.findgames'))filterGames();if(ev.target.id==='newCategory')categoryDraft=ev.target.value;if(ev.target.id==='word')draft=ev.target.value});
app.addEventListener('submit',ev=>{
 ev.preventDefault();
 if(ev.target.id==='categoryForm'){
  tell('');try{updateFields()}catch(e){tell(e)}return;
 }
 if(ev.target.id==='assign'){
  try{tell('');action({kind:'assign',text:$('#word').value});draft=''}catch(e){tell(e)}
  return;
 }
 connect(ev.target.id==='host').catch(tell);
});
window.addEventListener('beforeunload',ev=>{if(role==='host'){ev.preventDefault();ev.returnValue=''}});
home();
