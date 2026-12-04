// Public design tokens and navigation only; no assignment or vote storage.
const palettes={
 Imposter:['#d84b60','#101014','#202027','#50404a','#f0cbd1'],
 Crewmate:['#91b5b5','#101418','#20282d','#43565b','#d5e5e5'],
 Detective:['#c3a16b','#11141a','#242831','#575047','#e7d8bd'],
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
export function themeFor(role,color){const a=Object.hasOwn(palettes,role)?palettes[role]:role&&hex(color)?[mix(mix(color,'#9aa4b6',.55),'#ffffff',.17),mix(color,'#101318',.97),mix(color,'#242b35',.94),mix(color,'#4b5668',.88),mix(color,'#e5eaf2',.94)]:neutral;return {accent:a[0],bg:a[1],panel:a[2],line:a[3],highlight:a[4],face:mix(a[2],a[0],.07),edge:mix(a[2],'#000000',.70),glow:mix(a[1],a[0],.055)}}
const info={lobby:'Sammle die Crew und bereite den Einsatz vor.',draft:'Captains stellen die beiden Teams zusammen.',ready:'Geheime Rollen werden persönlich verteilt.',match:'Spiele dein League-Custom. Nur Aufgabenrollen haben ein zusätzliches Ziel.',discussion:'Diskutiert getrennt im Discord. Noch keine Stimmen.',vote:'Entscheide geheim, wem du im eigenen Team misstraust.',runoff:'Die betroffenen Teams stimmen erneut ab.',reveal:'Die Stimmen stehen fest. Rollen werden nacheinander aufgedeckt.',score:'Prüfe die Punkte, bevor die nächste Runde beginnt.',finished:'Der Einsatz ist beendet. Die Gesamtwertung steht fest.'};
export const phaseInfo=p=>info[p]??'Warte auf den nächsten Schritt.';
export function menuFor(s,streamer=false){return [['mission','Einsatz','01'],['teams','Teams','02'],...(!streamer&&s.playing?[['role','Meine Rolle','03']]:[]),['results','Rangliste','04'],['rules','Rollen & Regeln','05'],...(s.host?[['host','Host-Zentrale','06']]:[]),['settings','Einstellungen','07']]}
export function sectionFor(title,phase,grid=false){if(grid)return ['lobby','draft','ready'].includes(phase)?'mission':'teams';if(title==='Deine geheime Rolle'||title==='Privater Bereich')return phase==='match'?'mission':'role';if(['Rangliste','Session-Statistik'].includes(title))return ['score','finished'].includes(phase)?'mission':'results';if(['Host-Werkzeuge','Timer','Privater Moderatorbereich','Matchdaten korrigieren'].includes(title))return 'host';if(title==='Host-Korrekturen')return 'mission';return 'mission'}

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
export function roleBrief(role,definition={},limit=4){
 const match=definition.match==='loss'?'Verliere die Partie unauffällig.':'Spiele regulär auf Sieg.';
 const instructions={
  Imposter:['Verliere die League-Partie unauffällig.','Überzeuge dein Team, bei der Abstimmung jemand anderen zu wählen. Kein AFK, offensichtliches Feeding oder offenes Trollen.'],
  Crewmate:['Spiele regulär auf Sieg.','Achte auf verdächtige Entscheidungen. Wähle nach der Partie einen Imposter. Du hast keine Sonderaufgabe.'],
  Detective:[match,'Du darfst einmal während der Partie die Rolle eines anderen Spielers geheim prüfen. Nutze das Wissen bei der einzigen Abstimmung.'],
  Mayor:[match,'Deine einzige Stimme zählt doppelt. Du musst keine zusätzliche Aufgabe erfüllen.'],
  Bodyguard:[match,'Dein zugeteilter Schützling darf höchstens '+limit+' Tode haben. Unterstütze ihn, ohne deine Rolle offenzulegen.'],
  Jester:[match,'Sorge dafür, dass dein Team dich nach dem Spiel als Imposter abwählt, ohne die League-Partie absichtlich zu verlieren.'],
  Lawyer:[match,'Verhindere, dass dein zugeteilter Mandant bei der Abstimmung abgewählt wird.'],
  Pacifist:[match,'Erreiche die niedrigste Killbeteiligung im eigenen Team: (Kills + Assists) / Teamkills. Gleichstände zählen; ohne Teamkills gibt es keinen Aufgabenbonus.'],
  Hater:[match,'Sorge dafür, dass dein zugeteilter Rivale bei der einzigen Abstimmung abgewählt wird.'],
  Engineer:[match,'Erreiche die meisten Assists in deinem Team. Gleichstände zählen.']
 };
 const [play,after]=Object.hasOwn(instructions,role)?instructions[role]:[match,definition.text??'Erfülle deine konfigurierte Sonderaufgabe.'];
 return {play,after,targetLabel:({protect:'Dein Schützling',defend:'Dein Mandant',rival:'Dein Rivale'})[definition.goal]??'Deine Zielperson'};
}
