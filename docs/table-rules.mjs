import {Chess,SQUARES} from './chess-engine.mjs';

export const games={
 chess:['Schach',[2],'Schachmatt durch kluge Züge','Weiß beginnt. Wähle Figur und Ziel. Rochade über das Zielfeld des Königs, en passant und freie Umwandlung sind möglich. Bei dreifacher Stellung oder nach 50 Zügen je Seite ohne Bauernzug oder Schlag kannst du Remis beanspruchen, auch vor einem angekündigten Zug. Automatisch bei fünffacher Stellung, 75 solchen Zügen, Patt oder unzureichendem Material.'],
 draughts:['Dame',[2],'Schlagen, springen, krönen','Weiß beginnt. Ziehe und schlage diagonal vorwärts. Schlagen ist Pflicht, auch bei Folgesprüngen. Am Rand endet der Zug und der Stein wird zur Dame. Damen ziehen diagonal beliebig weit, auch rückwärts. Remis bei dreifacher Stellung oder nach 40 Zügen je Seite ohne Schlag oder Bewegung eines einfachen Steins.'],
 mill:['Mühle',[2],'Drei in einer Reihe','Setzt abwechselnd je neun Steine. Verschiebt danach entlang der Linien. Mit drei Steinen darfst du springen. 20 Züge ohne neue Mühle ergeben ein Remis. Auch eine Doppelmühle erlaubt nur eine Entnahme. Eine geschlossene Mühle erlaubt eine Entnahme. Steine in Mühlen sind geschützt, solange andere verfügbar sind. Weniger als drei Steine oder kein Zug mehr bedeutet die Niederlage. Bei dreifacher Stellung gilt Remis.'],
 race:['Wie „Mensch ärgere dich nicht“',[2,3,4,5,6,7,8],'21 Spielpläne · Schutzfelder optional','Alle vier Figuren starten im Haus. Der Startwurf bestimmt nur, wer beginnt. Warten Figuren im Haus und kann keine andere Figur auch nur einen Schritt ziehen, hast du bis zu drei Versuche auf eine Sechs. Das gilt auch bei vollständig nach hinten aufgerückten Zielfiguren. Mit einer Sechs setzt du eine Figur auf A. Ziehe im Uhrzeigersinn um die volle Augenzahl, wenn möglich. Landest du auf einer fremden Figur, wirfst du sie raus. Auf eigenen Figuren darfst du nicht landen. Solange Figuren im Haus warten, musst du den eigenen Start bei der ersten Gelegenheit räumen. Ist er frei oder von einem Gegner besetzt, musst du mit einer Sechs eine Figur einsetzen. Nach jeder Sechs würfelst du erneut. Nach einer vollen Runde geht es über das Feld vor deinem Start in die eigene Zielreihe. Überspringen ist erlaubt, über das Ende hinausziehen nicht. Wer alle vier Figuren ins Ziel bringt, erhält seinen Platz und setzt aus. Die anderen spielen weiter, bis nur noch ein Platz übrig ist.'],
 ships:['Schiffe versenken',[2],'Zwei Raster · vier Regelvarianten','Stellt eure Schiffe verdeckt auf dem eigenen 10 × 10-Raster auf. Nur waagerecht oder senkrecht, ohne Überlappung. Nach der Bestätigung bleibt die Flotte stehen. Spieler 1 beginnt. Wählt im Zielraster eine Koordinate, z. B. B7. Ein Schiff sinkt erst, wenn alle seine Felder getroffen sind. Wer die gegnerische Flotte zuerst versenkt, gewinnt.'],
 halma:['Sternhalma',[2,3,4,5,6],'Mit Sprungketten übers Sternbrett','Bringe deine zehn Steine in die gegenüberliegende Spitze. Gehe ein Feld oder springe über eigene und fremde Steine. Auch das Ende einer ganzen Sprungkette ist direkt anwählbar. Zu fünft bleibt die Zielspitze von Platz eins frei. Bei freier Zielspitze darf man das Ziel verlassen. Mit Blockadeschutz bleiben Zielsteine im Ziel. Nur dann gilt folgende Regel. Ist die Zielspitze voll, kannst du von außen mit einem fremden Stein dort den Platz tauschen. Erst zehn eigene Steine im Ziel gewinnen.'],
 who:['Wer bin ich?',[2,3,4,5,6,7,8],'Mit Ja und Nein zur eigenen Identität','Schreibt einander verdeckt eine Identität zu oder lasst das Spiel Begriffe ziehen. Alle sehen die Karten der anderen. Frag über Discord, wer du bist. Bei Ja fragst du weiter, bei Nein geht es reihum. Wer deinen Begriff vergeben hat, bestätigt deine Lösung. Gelöste Plätze werden übersprungen. Die erste richtige Lösung gewinnt, die anderen spielen bis zur letzten Auflösung weiter. Teile deinen Bildschirm nicht, solange andere noch raten.']
};
// The first four IDs remain compatible with existing room selections.
export const maps=[
 ['Kreuz',4,10,'classic'],['6er-Stern',6,10,'classic'],['8er-Stern',8,10,'classic'],
 ['Feuerwall XL',8,10,'fort'],['Piratenbucht',4,10,'bay'],['Korallenriff',6,10,'bay'],
 ['Inselmeer',8,10,'bay'],['Bergfeste',4,12,'fort'],['Zitadelle',6,10,'fort'],
 ...[['Summoner’s Rift','vale'],['Dornwald','grove'],['Howling Abyss','frost'],['Koeshin’s Crossing','blossom']].flatMap(([name,theme])=>
  [4,6,8].map(n=>[name,n,10,theme]))
].map(([name,seats,step,theme])=>({name,seats,step,theme}));
export const planFor=(n,i)=>maps[i].seats>=n?i:maps.findIndex(m=>m.theme===maps[i].theme&&m.seats===(n<=6?6:8));
const range=n=>Array.from({length:n},(_,i)=>i);
const fill=(n,v=-1)=>Array(n).fill(v);
const check=(ok,message='Dieser Zug ist nicht möglich.')=>{if(!ok)throw Error(message)};
export const lineups={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[2,3,4,0,1],6:[0,1,2,3,4,5]};
export const millLines=[...range(3).flatMap(r=>[0,2,4,6].map(i=>[0,1,2].map(d=>r*8+(d+i)%8))),...[1,3,5,7].map(i=>[i,i+8,i+16])];
const millAt=(b,i)=>millLines.some(line=>line.includes(i)&&line.every(j=>b[j]===b[i]));
const adj=range(24).map(i=>[...new Set(millLines.flatMap(l=>l.includes(i)?l.filter(j=>Math.abs(l.indexOf(i)-l.indexOf(j))===1):[]))]);
const count=(a,v)=>a.filter(x=>x===v).length;
const mod=(n,m)=>(n%m+m)%m;
const cell=i=>String.fromCharCode(65+Math.floor(i/10))+(1+i%10);
export const coord=cell;
const smallFleet=[5,4,3,3,2];
export const navies=[
 {name:'Papier',sizes:[5,4,4,3,3,3,2,2,2,2],gap:2,repeat:true,rule:'Ein Feld Abstand, auch diagonal. Nach jedem Treffer schießt du erneut.'},
 {name:'Spielblock',sizes:[5,4,3,3,3,2,2,2],gap:1,repeat:true,rule:'Schiffe dürfen sich nur an den Ecken berühren. Nach jedem Treffer schießt du erneut.'},
 {name:'Steckbrett',sizes:smallFleet,gap:0,rule:'Schiffe dürfen direkt nebeneinander liegen. Ein Schuss pro Zug, auch bei einem Treffer. Treffer nennen die Schiffsklasse.'},
 {name:'Salve',sizes:smallFleet,gap:0,salvo:true,rule:'Schiffe dürfen sich berühren. Markiere je eigenem schwimmenden Schiff ein Ziel. Erst nach dem Abfeuern erfährst du alle Treffer. Danach wechselt der Zug.'}
];
const classes=['Flugzeugträger','Schlachtschiff','Kreuzer','U-Boot','Zerstörer'];
export function shotCount(s){
 const p=s.turn,shots=s.shots[1-p],own=s.fleets?s.fleets[p]:s.own;
 return Math.min(100-s.shots[p].length,own.filter(ship=>ship.some(x=>!shots.includes(x))).length);
}
export function shipCells(start,size,vertical){
 if(!Number.isInteger(start)||start<0||start>=100||(vertical?Math.floor(start/10):start%10)+size>10)return [];
 return range(size).map(i=>start+i*(vertical?10:1));
}
export function fits(fleet,ship,mode=0){
 const gap=navies[mode].gap,other=fleet.flat();
 return ship.length>0&&ship.every(i=>other.every(j=>{
  const dx=Math.abs(i%10-j%10),dy=Math.abs(Math.floor(i/10)-Math.floor(j/10));
  return gap===2?Math.max(dx,dy)>1:dx+dy>gap;
 }));
}
function validFleet(f,mode){
 const {sizes}=navies[mode];
 if(!Array.isArray(f)||f.length!==sizes.length)return false;
 return sizes.every((size,i)=>{
  const ship=f[i];
  return Array.isArray(ship)&&ship.length===size&&[true,false].some(v=>{
   const cells=shipCells(ship[0],size,v);
   return cells.length===size&&cells.every((x,j)=>x===ship[j]);
  })&&fits(f.slice(0,i),ship,mode);
 });
}
export function randomFleet(mode=0){
 const f=[];
 for(const n of navies[mode].sizes){
  const options=range(200).map(i=>shipCells(i%100,n,i>=100)).filter(a=>fits(f,a,mode));
  if(!options.length)return randomFleet(mode);
  f.push(options[Math.floor(Math.random()*options.length)]);
 }
 return f;
}
// Axial coordinates. The central hexagon is surrounded by six triangles.
export const star=[];
export const tips=range(6).map(()=>[]);
for(let r=-8;r<=8;r++)for(let q=-8;q<=8;q++){
 const a=[-r,q,q+r,r,-q,-q-r],outside=a.filter(n=>n>4);
 if(outside.length>1)continue;
 if(outside.length)tips[a.findIndex(n=>n>4)].push(star.length);
 star.push([q,r]);
}
const neighbors=star.map(([q,r])=>[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]].map(([x,y])=>
 [1,2].map(d=>star.findIndex(([a,b])=>a===q+d*x&&b===r+d*y))));
export const goal=(s,p)=>tips[(lineups[s.n][p]+3)%6];
function jumps(s,i){
 const end=goal(s,s.turn),seen=new Set([i]),queue=[i],out=[];
 const full=end.every(x=>s.board[x]>=0);
 const swap=x=>!s.freeHalma&&full&&!end.includes(i)&&end.includes(x)&&s.board[x]!==s.turn;
 for(const a of queue){
  for(const [b,c] of neighbors[a]){
   if(a===i&&(s.board[b]===-1||swap(b))&&(s.freeHalma||!end.includes(a)||end.includes(b)))out.push(b);
   if(b>=0&&b!==i&&s.board[b]>=0&&(s.board[c]===-1||swap(c))&&!seen.has(c)&&(s.freeHalma||!end.includes(a)||end.includes(c))){
    seen.add(c);if(!swap(c))queue.push(c);out.push(c);
   }
  }
 }
 return [...new Set(out)];
}
export function trackInfo(s){
 const {seats:stations,step,theme}=maps[s.track];
 const starts=range(s.n).map(i=>Math.floor(i*stations/s.n)*step);
 return {step,stations,total:stations*step,starts,theme};
}
export function trackCell(s,p,d){
 const {total,starts}=trackInfo(s);
 return d<0?-1:d>=total?d+p*4:(starts[p]+d)%total;
}
export function safeCell(s,i){
 const {step,total}=trackInfo(s);
 return s.safe&&i>=0&&i<total&&i%step===step/2;
}
// A reserve piece can enter only with a six. A gap in the goal lane
// still permits a normal move, even when the main track is empty.
export function needsSix(s){
 const team=s.board[s.turn],end=trackInfo(s).total+3;
 return team.includes(-1)&&team.every(d=>d===-1||d===end||team.includes(d+1));
}
function nextRunner(s){
 do{s.turn=(s.turn+1)%s.n}while(s.order.includes(s.turn));
}
function runners(s){
 const p=s.turn,team=s.board[p],{total}=trackInfo(s);
 if(s.die===6&&team.includes(-1)&&!team.includes(0))return team.flatMap((d,i)=>d===-1?[[i,0]]:[]);
 const options=team.flatMap((d,i)=>{
  const dest=d+s.die;
  if(d<0||dest>=total+4||team.includes(dest))return [];
  return [[i,dest]];
 });
 const start=options.filter(([i])=>team[i]===0);
 return team.includes(-1)&&start.length?start:options;
}
function checks(s){
 const simple=[],captures=[],p=s.turn,b=s.board;
 for(let i=0;i<64;i++){
  if(b[i]<0||b[i]%2!==p||(s.chain!=null&&i!==s.chain))continue;
  const x=i%8,y=i>>3;
  for(const dx of [-1,1])for(const dy of b[i]>1?[-1,1]:[p?1:-1]){
   const at=k=>x+k*dx>=0&&x+k*dx<8&&y+k*dy>=0&&y+k*dy<8?i+k*(dx+dy*8):-1;
   let k=1;
   while(b[at(k)]===-1){
    simple.push([i,at(k)]);
    if(b[i]<2)break;
    k++;
   }
   const victim=at(k);
   if(b[victim]>=0&&b[victim]%2!==p){
    while(b[at(++k)]===-1){
     captures.push([i,at(k),null,victim]);
     if(b[i]<2)break;
    }
   }
  }
 }
 return captures.length||s.chain!=null?captures:simple;
}
export function moves(s){
 if(s.winner!==null)return [];
 const b=s.board,p=s.turn;
 switch(s.type){
 case 'who':return [];
 case 'chess':return new Chess(s.fen).moves({verbose:true}).map(m=>[SQUARES.indexOf(m.from),SQUARES.indexOf(m.to),m.promotion||'']);
 case 'draughts':return checks(s);
 case 'mill':{
  const open=range(24).filter(i=>b[i]===-1);
  if(s.take){
   const all=range(24).filter(i=>b[i]===1-p),free=all.filter(i=>!millAt(b,i));
   return (free.length?free:all).map(i=>[-1,i]);
  }
  if(s.left[p])return open.map(i=>[-1,i]);
  return b.flatMap((v,i)=>v===p?(count(b,p)===3?open:adj[i].filter(j=>b[j]===-1)).map(j=>[i,j]):[]);
 }
 case 'halma':return b.flatMap((v,i)=>v===p?jumps(s,i).map(j=>[i,j]):[]);
 case 'race':return s.die?runners(s):[];
 case 'ships':return s.ready.every(Boolean)?range(100).filter(i=>!s.shots[p].includes(i)).map(i=>[-1,i]):[];
 }
}
function key(s){
 if(s.type==='chess'){
  const parts=s.fen.split(' ').slice(0,4);
  if(parts[3]!=='-'&&!new Chess(s.fen).moves({verbose:true}).some(m=>m.flags.includes('e')))parts[3]='-';
  return parts.join(' ');
 }
 return [s.turn,s.board,s.left].join('/');
}
function prospectiveClaims(s){
 if(s.winner!==null||s.claim||Number(s.fen.split(' ')[4])<99&&!Object.values(s.seen).some(n=>n>=2))return [];
 const c=new Chess(s.fen),result=[];
 for(const m of c.moves({verbose:true})){
  c.move({from:m.from,to:m.to,promotion:m.promotion});
  const fen=c.fen(),reason=s.seen[key({type:'chess',fen})]>=2?'Dreifache Stellung':Number(fen.split(' ')[4])>=100?'50-Züge-Regel':'';
  if(reason)result.push({san:m.san,reason});
  c.undo();
 }
 return result;
}
function repetition(s){
 const k=key(s);
 s.seen[k]=(s.seen[k]||0)+1;
 if(s.type==='chess'){
  const half=Number(s.fen.split(' ')[4]);
  s.claim=s.seen[k]>=3?'Dreifache Stellung':half>=100?'50-Züge-Regel':'';
  if(s.winner===null&&(s.seen[k]>=5||half>=150)){
   s.winner=-1;s.reason=s.seen[k]>=5?'Fünffache Stellung':'75-Züge-Regel';
  }
  return;
 }
 if(s.seen[k]>=3&&s.winner===null){s.winner=-1;s.reason='Dreifache Stellung'}
}
export function create(type,n=2,track=0,safe=false,randomNames=false,mode=0){
 check(Object.hasOwn(games,type)&&games[type][1].includes(n)&&Number.isInteger(track)&&maps[track]&&Number.isInteger(mode)&&navies[mode],'Spielerzahl oder Spielplan passt nicht.');
 const s={type,n,turn:0,winner:null,track,board:[],log:[],last:[],seen:{},reason:''};
 if(type==='chess'){s.fen=new Chess().fen();s.check=false}
 if(type==='mill'){s.board=fill(24);s.left=[9,9];s.take=false;s.quiet=0}
 if(type==='draughts'){s.board=range(64).map(i=>(i%8+(i>>3))%2?(i<24?1:i>=40?0:-1):-1);s.chain=null;s.quiet=0}
 if(type==='halma'){
  s.board=fill(star.length);
  lineups[n].forEach((a,p)=>tips[a].forEach(i=>s.board[i]=p));
 }
 if(type==='race'){s.order=[];s.track=planFor(n,track);s.board=range(n).map(()=>fill(4));s.attempt=0;s.safe=!!safe;s.die=0;s.rolled=0}
 if(type==='who'){
  s.identities=fill(n,'');s.ready=fill(n,false);s.order=[];s.questions=fill(n,0);
  if(randomNames){
   const pool=['Pirat','Zauberer','Detektiv','Koch','Astronaut','Feuerwehrmann','Bäcker','Ritter','Gärtner','Pilot','Lehrerin','Fußballprofi','Clown','Pinguin','Eisbär','Waschbär','Schildkröte','Fledermaus','Delfin','Krokodil','Eichhörnchen','Biene','Eule','Känguru','Drache','Vampir','Werwolf','Einhorn','Roboter','Meerjungfrau','Geist','Schneemann','Kaktus','Vulkan','Leuchtturm','Wecker','Kühlschrank','Tastatur','Controller','Kopfhörer','Schatztruhe','Fallschirm','Regenschirm','Rucksack','Spiegel','Gitarre'];
   for(let i=0;i<n;i++){
    s.identities[i]=pool.splice(Math.floor(Math.random()*pool.length),1)[0];s.ready[i]=true;
   }
  }
 }
 if(type==='ships'){s.mode=mode;s.fleets=[[],[]];s.shots=[[],[]];s.ready=[false,false]}
 if(['chess','mill','draughts'].includes(type))repetition(s);
 return s;
}
function record(s,p,text){s.log.unshift([p,text]);s.log.length=Math.min(10,s.log.length)}
// Each face gets exactly 42 byte values. Discard 252..255 before reducing.
export function roll(random=crypto){
 const u=new Uint8Array(1);
 do{random.getRandomValues(u)}while(u[0]>=252);
 return 1+u[0]%6;
}
export function firstRoll(s,dice=roll){
 let tied=range(s.n);
 while(tied.length>1){
  const values=tied.map(()=>dice()),best=Math.max(...values);
  tied=tied.filter((p,i)=>values[i]===best);
  if(tied.length===1)record(s,tied[0],'Startwurf · '+best);
 }
 s.turn=tied[0];
}
const sq=i=>SQUARES[i];
export function play(s,p,a,dice=roll){
 check(s.winner===null&&Number.isInteger(p)&&p>=0&&p<s.n&&a&&typeof a==='object');
 if(s.type==='who'){
  if(a.kind==='assign'){
   check(!s.ready[p]&&typeof a.text==='string');
   const name=a.text.trim().replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').trim();
   check(name.length>0&&name.length<=52,'Gib eine Identität mit bis zu 52 Zeichen ein.');
   s.identities[(p+1)%s.n]=name;s.ready[p]=true;
   s.turn=Math.max(0,s.ready.indexOf(false));return;
  }
  check(s.ready.every(Boolean)&&a.kind==='reply');
  const current=s.turn,author=mod(current-1,s.n);
  check(['yes','no','solved','pass'].includes(a.reply));
  check(a.reply==='pass'?p===current:p===author||p===0&&p!==current||p===current&&s.shared===true);
  s.lastReply=a.reply;
  if(a.reply!=='pass')s.questions[current]++;
  record(s,current,{yes:'Ja',no:'Nein',solved:'Gelöst',pass:'Weiter'}[a.reply]);
  if(a.reply==='yes')return;
  if(a.reply==='solved'){
   s.order.push(current);
   if(s.order.length===s.n){s.winner=s.order[0];s.reason='Alle Identitäten erraten';return}
  }
  do{s.turn=(s.turn+1)%s.n}while(s.order.includes(s.turn));
  return;
 }
 if(s.type==='ships'&&a.kind==='fleet'){
  check(!s.ready[p]&&validFleet(a.fleet,s.mode),'Flotte unvollständig oder zu dicht.');
  s.fleets[p]=a.fleet.map(x=>[...x]);s.ready[p]=true;
  return;
 }
 check(p===s.turn,'Du bist gerade nicht am Zug.');
 if(s.type==='chess'&&a.kind==='claim'){
  const intent=a.intent==null?null:prospectiveClaims(s).find(x=>x.san===a.intent);
  check(a.intent==null?s.claim:intent,'Dieser Zug begründet kein Remis.');
  s.winner=-1;s.reason=intent?intent.reason+' nach angekündigtem '+intent.san:s.claim;return;
 }
 const next=()=>s.turn=(p+1)%s.n;
 const b=s.board;
 if(s.type==='race'&&a.kind==='roll'){
  check(!s.die);
  const value=dice();
  check(Number.isInteger(value)&&value>=1&&value<=6,'Ungültiger Würfelwurf.');
  s.die=s.rolled=value;
  const retry=needsSix(s)&&value!==6&&s.attempt<2;
  s.attempt=retry?s.attempt+1:0;
  if(!runners(s).length){
   const again=retry||s.die===6;
   record(s,p,s.die+(again?' · Noch ein Wurf':' · Kein Zug'));
   if(!again)nextRunner(s);
   s.die=0;
  }
  return;
 }
 if(s.type==='ships'){
  const rules=navies[s.mode],targets=rules.salvo?a.targets:[a.to];
  check(s.ready.every(Boolean)&&(rules.salvo?a.kind==='salvo':a.kind==='move'&&a.from===-1));
  const quota=rules.salvo?shotCount(s):1;
  check(Array.isArray(targets)&&targets.length===quota&&new Set(targets).size===quota);
  const shots=s.shots[p],enemy=s.fleets[1-p];
  for(const j of targets)check(Number.isInteger(j)&&j>=0&&j<100&&!shots.includes(j));
  const sunk=ship=>ship.every(k=>shots.includes(k));
  let hit=false;
  for(const j of targets){
   shots.push(j);
   const id=enemy.findIndex(ship=>ship.includes(j));
   hit=id>=0;
   const result=!hit?'Wasser':(sunk(enemy[id])?'Versenkt':'Treffer')+(rules.gap===0?' · '+classes[id]:'');
   record(s,p,cell(j)+' · '+result);
  }
  s.last=[...targets];
  if(enemy.every(sunk)){s.winner=p;s.reason='Flotte versenkt'}
  else if(!hit||!rules.repeat)next();
  return;
 }
 const [i,j,promo]=[a.from,a.to,a.promotion||''];
 const chosen=moves(s).find(m=>m[0]===i&&m[1]===j&&(m[2]||'')===promo);
 check(a.kind==='move'&&chosen);
 s.last=[i,j];
 if(s.type==='chess'){
  const c=new Chess(s.fen),m=c.move({from:sq(i),to:sq(j),promotion:promo||undefined});
  s.fen=c.fen();s.check=c.in_check();record(s,p,m.san);next();
  if(c.in_checkmate()){s.winner=p;s.reason='Schachmatt'}
  else if(c.in_stalemate()||c.insufficient_material()){s.winner=-1;s.reason=c.in_stalemate()?'Patt':'Material reicht nicht zum Matt'}
  repetition(s);return;
 }
 if(s.type==='draughts'){
  const jumped=chosen[3]!=null,king=b[i]>=2,crown=!king&&(j<8||j>=56);
  b[j]=crown?p+2:b[i];b[i]=-1;s.chain=null;
  record(s,p,sq(i)+(jumped?' × ':' – ')+sq(j)+(crown?' · Dame':''));
  if(jumped){
   b[chosen[3]]=-1;
   if(!crown){s.chain=j;if(checks(s).length){s.quiet=0;return}s.chain=null}
  }
  s.quiet=jumped||!king?0:s.quiet+1;
  next();
  if(!checks(s).length){s.winner=p;s.reason='Kein Gegenzug'}
  else if(s.quiet>=80){s.winner=-1;s.reason='40 Züge je Seite ohne Fortschritt'}
  repetition(s);return;
 }
 if(s.type==='mill'){
  if(s.take){b[j]=-1;s.take=false;record(s,p,'Stein entfernt')}
  else{
   if(i<0)s.left[p]--;else b[i]=-1;
   b[j]=p;
   const made=millAt(b,j);
   s.quiet=made?0:(s.quiet||0)+1;
   s.take=made&&b.includes(1-p);
   record(s,p,(i<0?'Gesetzt':'Gezogen')+(s.take?' · Mühle':''));
   if(s.take)return;
  }
  next();
  if(count(b,s.turn)+s.left[s.turn]<3||!moves(s).length){s.winner=p;s.reason='Zu wenige Steine oder blockiert'}
  else if(s.quiet>=20){s.winner=-1;s.reason='20 Züge ohne Mühle'}
  repetition(s);return;
 }
 if(s.type==='halma'){
  b[i]=b[j];b[j]=p;
  const end=goal(s,p);
  record(s,p,'Ziel '+end.filter(x=>b[x]===p).length+'/10');
  if(end.every(x=>b[x]===p)){s.winner=p;s.reason='Zielspitze besetzt';return}
  do{next()}while(!moves(s).length&&s.turn!==p);
  if(!moves(s).length)s.winner=-1;
  return;
 }
 if(s.type==='race'){
  const {total}=trackInfo(s),dst=trackCell(s,p,j);
  let hit=false;
  b.forEach((team,k)=>{if(k!==p)team.forEach((d,t)=>{if(!safeCell(s,dst)&&trackCell(s,k,d)===dst){team[t]=-1;hit=true}})});
  b[p][i]=j;
  const finished=b[p].every(d=>d>=total);
  if(finished)s.order.push(p);
  record(s,p,s.die+' · Figur '+(i+1)+(hit?' schlägt':j>=total?' im Ziel':'')+(finished?' · Platz '+s.order.length:''));
  // A finishing six cannot grant another turn. Rank the sole remaining player automatically.
  if(finished||s.die!==6)nextRunner(s);
  if(s.order.length===s.n-1){
   s.order.push(s.turn);
   s.winner=s.order[0];s.reason='Alle Plätze vergeben';
  }
  s.attempt=0;s.die=0;return;
 }

}
export function view(s,p){
 const {seen,fleets,identities,...pub}=s;
 if(s.type==='chess'&&s.turn===p)pub.claims=prospectiveClaims(s);
 if(identities)pub.cards=identities.map((text,i)=>s.ready.every(Boolean)&&(i!==p||s.order.includes(i))?text:'');
 if(fleets){
  pub.own=fleets[p];
  pub.hits=s.shots.map((list,n)=>list.filter(i=>fleets[1-n].some(ship=>ship.includes(i))));
  pub.sunk=s.shots.map((list,n)=>fleets[1-n].filter(ship=>ship.every(i=>list.includes(i))));
 }
 return structuredClone(pub);
}
