// Public design tokens and navigation only; no assignment or vote storage.
const palettes={
 Imposter:['#d84b60','#101014','#202027','#50404a','#f0cbd1'],
 Crewmate:['#91b5b5','#101418','#20282d','#43565b','#d5e5e5'],
 Spy:['#c3a16b','#11141a','#242831','#575047','#e7d8bd'],
 Bodyguard:['#8da9c5','#10141b','#222a34','#44576a','#dae4ef'],
 Jester:['#c18ab8','#141118','#292330','#57485b','#ead8e8'],
 Lawyer:['#82b2ad','#101519','#202b30','#425b5a','#d7e8e4'],
 Mayor:['#ac9acb','#13121a','#262432','#514960','#e4dff0'],
 Pacifist:['#9ab59a','#111613','#232d28','#485c4d','#dce9dc'],
 Hater:['#b6ba78','#141610','#292d25','#53583e','#e6e8ce'],
 Engineer:['#cf9b75','#151312','#2e2825','#605044','#ebdbcd']
};
const neutral=['#a1adc4','#101318','#242b35','#4b5668','#e5eaf2'];
const hex=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
function mix(c,d,t){const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));const a=p(c),b=p(d);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')}
export function themeFor(role,color){if(role==='Detective')role='Spy';const a=Object.hasOwn(palettes,role)?palettes[role]:role&&hex(color)?[mix(mix(color,'#9aa4b6',.55),'#ffffff',.17),mix(color,'#101318',.97),mix(color,'#242b35',.94),mix(color,'#4b5668',.88),mix(color,'#e5eaf2',.94)]:neutral;return {accent:a[0],bg:a[1],panel:a[2],line:a[3],highlight:a[4],face:mix(a[2],a[0],.07),edge:mix(a[2],'#000000',.70),glow:mix(a[1],a[0],.055)}}
const info={lobby:'Sammle die Crew und bereite den Einsatz vor.',draft:'Captains stellen die beiden Teams zusammen.',ready:'Geheime Rollen werden persönlich verteilt.',match:'Spiele dein League-Custom. Nur Aufgabenrollen haben ein zusätzliches Ziel.',discussion:'Diskutiert getrennt im Discord. Noch keine Stimmen.',vote:'Entscheide geheim, wem du im eigenen Team misstraust.',runoff:'Die betroffenen Teams stimmen erneut ab.',reveal:'Die Stimmen stehen fest. Die Kapitäne decken Rollen auf und bewerten Sonderaufgaben.',score:'Prüfe die Punkte, bevor die nächste Runde beginnt.',finished:'Der Einsatz ist beendet. Die Gesamtwertung steht fest.'};
export const phaseInfo=p=>info[p]??'Warte auf den nächsten Schritt.';
export function menuFor(s,streamer=false){return [['mission','Einsatz','01'],['teams','Teams','02'],...(!streamer&&s.playing?[['role','Meine Rolle','03']]:[]),['results','Rangliste','04'],['rules','Rollen & Regeln','05'],...(s.host?[['host','Host-Zentrale','06']]:[]),['settings','Einstellungen','07']]}
export function sectionFor(title,phase,grid=false){if(grid)return ['lobby','draft','ready'].includes(phase)?'mission':'teams';if(title==='Deine geheime Rolle'||title==='Privater Bereich')return phase==='match'?'mission':'role';if(['Rangliste','Session-Statistik','Rundenarchiv'].includes(title))return 'results';if(['Host-Werkzeuge','Timer','Privater Moderatorbereich','Matchdaten korrigieren'].includes(title))return 'host';if(title==='Host-Korrekturen')return 'host';return 'mission'}

export function parseKda(text,players){
 const rows=String(text).trim().split(/\r?\n/).filter(x=>x.trim());
 if(rows.length!==players.length)throw Error('Genau '+players.length+' Zeilen erforderlich.');
 const out={};
 for(let i=0;i<rows.length;i++){
  const m=rows[i].trim().match(/^(?:(.*?)\s+)?(\d{1,3})\s*[\/,;\t ]\s*(\d{1,3})\s*[\/,;\t ]\s*(\d{1,3})$/);
  if(!m)throw Error('Zeile '+(i+1)+': Name (optional) und K/D/A erwartet.');
  const p=m[1]?players.find(x=>x.name.toLowerCase()===m[1].trim().toLowerCase()):players[i];
  if(!p||Object.hasOwn(out,p.id))throw Error('Zeile '+(i+1)+': unbekannter oder doppelter Spieler.');
  out[p.id]=m.slice(2).map(Number);
 }
 return out;
}

 // Personal briefing: public role rules only, never inspect other assignments.
export function roleBrief(role,definition={},limit=4){if(role==='Detective')role='Spy';
 const match=definition.match==='loss'?'Verliere die Partie unauffällig.':'Spiele regulär auf Sieg.';
 const instructions={
  Imposter:['Verliere die League-Partie unauffällig.','Überzeuge dein Team, bei der Abstimmung jemand anderen zu wählen. Kein AFK, offensichtliches Feeding oder offenes Trollen.'],
  Crewmate:['Spiele regulär auf Sieg.','Achte auf verdächtige Entscheidungen. Wähle nach der Partie einen Imposter. Du hast keine Sonderaufgabe.'],
  Spy:[match,'Du darfst einmal während der Partie die Rolle eines anderen Spielers geheim prüfen. Nutze das Wissen bei der einzigen Abstimmung.'],
  Mayor:[match,'Deine einzige Stimme zählt doppelt. Du musst keine zusätzliche Aufgabe erfüllen.'],
  Bodyguard:[match,'Dein zugeteilter Schützling darf höchstens '+limit+' Tode haben. Unterstütze ihn, ohne deine Rolle offenzulegen.'],
  Jester:[match,'Sorge dafür, dass dein Team dich nach dem Spiel als Imposter abwählt, ohne die League-Partie absichtlich zu verlieren.'],
  Lawyer:[match,'Verhindere, dass dein zugeteilter Mandant bei der Abstimmung abgewählt wird.'],
  Pacifist:[match,'Erreiche die niedrigste Killbeteiligung im eigenen Team: (Kills + Assists) / Teamkills. Kein absichtliches Nichtstun; Gleichstände und Null-Teamkills nach Hausregel bewerten.'],
  Hater:[match,'Sorge dafür, dass dein zugeteilter Rivale bei der einzigen Abstimmung abgewählt wird.'],
  Engineer:[match,'Erreiche die meisten Assists in deinem Team. Gleichstände zählen.']
 };
 const [play,after]=Object.hasOwn(instructions,role)?instructions[role]:[match,definition.text??'Erfülle deine konfigurierte Sonderaufgabe.'];
 return {play,after,targetLabel:({protect:'Dein Schützling',defend:'Dein Mandant',rival:'Dein Rivale'})[definition.goal]??'Deine Zielperson'};
}

/* Read-only presentation models; never expose raw ballots or recalculate awards in the UI. */
export function verdictFor(h,t){
 const ids=h.teams?.[t]??[],counts=h.tallies?.[t]??{},scores=h.scores??[];
 const rows=ids.map(id=>({id,name:h.names?.[id]??id,votes:counts[id]??0})).sort((a,b)=>b.votes-a.votes||a.name.localeCompare(b.name));
 const total=rows.reduce((n,x)=>n+x.votes,0),top=rows[0]?.votes??0,leaders=rows.filter(x=>top>0&&x.votes===top);
 const out=h.out?.[t]??null,imposters=scores.filter(x=>ids.includes(x.id)&&x.role==='Imposter').map(x=>x.id);
 return {rows,total,out,imposters,found:imposters.includes(out),reason:out?'unique':total===0?'empty':leaders.length>1?'tie':'unresolved',participation:h.participation?.[t]??null};
}
export function sessionRows(history,ranking,adjustments=[]){
 let previous=null,rank=0;
 return ranking.map((p,i)=>{
  if(previous!==p.total)rank=i+1;previous=p.total;
  const games=history.map(h=>{const s=h.scores.find(x=>x.id===p.id);const delta=adjustments.filter(a=>a.round===h.round&&a.id===p.id).reduce((n,a)=>n+a.delta,0);return {round:h.round,score:s??null,delta,total:s?s.total+delta:delta||null}});
  const played=games.map(g=>g.score).filter(Boolean),tasks=played.filter(s=>s.taskApplicable===true||s.taskApplicable===undefined&&s.goalMet!==null),votes=played.filter(s=>s.role!=='Imposter'&&s.ballot!==false),escapes=played.filter(s=>s.role==='Imposter');
  return {...p,rank,games,played:played.length,won:played.filter(s=>s.won).length,tasks:[tasks.filter(s=>s.goalMet??s.goal>0).length,tasks.length],votes:[votes.filter(s=>s.voteMet).length,votes.length],escapes:[escapes.filter(s=>s.voteMet).length,escapes.length],adjustment:games.reduce((n,g)=>n+g.delta,0)};
 });
}

export function roleOrigin(role){const origins={Imposter:'Kiboster-Grundprinzip · Punkte Hausregel',Crewmate:'Kiboster-Grundrolle · Punkte Hausregel',Spy:'Spion · Scan-Fähigkeit nicht originalverifiziert',Detective:'Spion (ältere Session) · Scan-Fähigkeit nicht originalverifiziert',Bodyguard:'Originalrolle · Todeslimit Hausregel, nicht verifiziert',Jester:'Kiboster · selbst gewählt werden und gewinnen; Punkte Hausregel',Lawyer:'Originalrolle (Anwalt) · genaue Bedingung nicht verifiziert',Mayor:'Originalrolle (Bürgermeister) · Stimmgewicht nicht verifiziert',Pacifist:'Kiboster · niedrigste Killbeteiligung, Details Hausregel',Hater:'Originalrolle · geheimer Rivale; genaue Wertung nicht verifiziert',Engineer:'Eigene BrainQuiz-Zusatzrolle · kein Kiboster-Original'};return Object.hasOwn(origins,role)?origins[role]:'Eigene Rolle'}
