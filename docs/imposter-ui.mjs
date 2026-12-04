// Public design tokens and navigation only; no assignment or vote storage.
const palettes={
 Imposter:['#ff4057','#160e15','#29151e','#55202c','#ff9aa7'],
 Crewmate:['#a7d7d4','#10191c','#1d2b30','#36575b','#e2f5ef'],
 Detective:['#e6b665','#111824','#222b3b','#514333','#ffe4aa'],
 Bodyguard:['#9cbde0','#101720','#202b37','#3a4b60','#e2efff'],
 Jester:['#f28bd8','#1a1125','#30203e','#60315f','#ffd5f4'],
 Lawyer:['#66d1cb','#101b22','#1b3037','#315d63','#d0f9f4'],
 Mayor:['#b9a2ff','#151125','#28213e','#504278','#f0e5ff'],
 Pacifist:['#a6d9ac','#111b18','#21332a','#3e5848','#e5f5d9'],
 Hater:['#d4e66a','#151910','#292f1a','#535b27','#f4ffc0'],
 Engineer:['#ffb16b','#1c1513','#34261e','#63452b','#ffe3bd']
};
const neutral=['#a9b8dc','#10141e','#202736','#3c485e','#e7edff'];
const hex=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
function mix(c,d,t){const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));const a=p(c),b=p(d);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')}
export function themeFor(role,color){const a=Object.hasOwn(palettes,role)?palettes[role]:role&&hex(color)?[mix(color,'#ffffff',.42),mix(color,'#0c101a',.91),mix(color,'#19212e',.86),mix(color,'#34445a',.67),mix(color,'#ffffff',.83)]:neutral;return {accent:a[0],bg:a[1],panel:a[2],line:a[3],highlight:a[4],face:mix(a[2],a[0],.17),edge:mix(a[2],'#000000',.64),glow:mix(a[1],a[0],.18)}}
const info={lobby:'Sammle die Crew und bereite den Einsatz vor.',draft:'Captains stellen die beiden Teams zusammen.',ready:'Geheime Rollen werden persönlich verteilt.',match:'Spiele dein Custom-Match und erfülle deine persönliche Mission.',discussion:'Diskutiert getrennt im Discord. Noch keine Stimmen.',vote:'Entscheide geheim, wem du im eigenen Team misstraust.',runoff:'Die betroffenen Teams stimmen erneut ab.',reveal:'Die Stimmen stehen fest. Rollen werden nacheinander aufgedeckt.',score:'Prüfe die Punkte, bevor die nächste Runde beginnt.',finished:'Der Einsatz ist beendet. Die Gesamtwertung steht fest.'};
export const phaseInfo=p=>info[p]??'Warte auf den nächsten Schritt.';
export function menuFor(s,streamer=false){return [['mission','Einsatz','01'],['teams','Teams','02'],...(!streamer&&s.playing?[['role','Meine Rolle','03']]:[]),['results','Rangliste','04'],['rules','Rollen & Regeln','05'],...(s.host?[['host','Host-Zentrale','06']]:[]),['settings','Einstellungen','07']]}
export function sectionFor(title,phase,grid=false){if(grid)return ['lobby','draft','ready'].includes(phase)?'mission':'teams';if(title==='Deine geheime Rolle'||title==='Privater Bereich')return phase==='match'?'mission':'role';if(['Rangliste','Session-Statistik'].includes(title))return ['score','finished'].includes(phase)?'mission':'results';if(['Host-Werkzeuge','Timer','Privater Moderatorbereich','Matchdaten korrigieren'].includes(title))return 'host';if(title==='Host-Korrekturen')return 'mission';return 'mission'}
