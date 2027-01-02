import {range,shuffle,highest} from './game-kit.mjs';
export function categories(r={}){
 const fields=r.fields??['Stadt','Land','Fluss',...r.animal?['Tier']:[],...r.job?['Beruf']:[],...r.game?['Videospiel']:[]];
 if(!Array.isArray(fields)||!fields.length||fields.length>24)throw Error('Wähle 1 bis 24 Kategorien.');
 const seen=new Set();
 return fields.map(x=>{
  const label=typeof x==='string'?x.normalize().replace(/\s+/gu,' ').trim():'';
  if(!label||label.length>36||/[\u0000-\u001f\u007f]/.test(label))throw Error('Bitte 1 bis 36 Zeichen pro Kategorie eingeben.');
  const key=label.toLocaleUpperCase('de');
  if(seen.has(key))throw Error('Diese Kategorie ist bereits dabei.');
  seen.add(key);return label;
 });
}
function begin(s){s.round++;s.turn=0;s.letter=s.letters.pop();s.entries={};s.review=false;s.excluded={};s.stop=false}
export const city={
 info:['Stadt Land Fluss',[2,3,4,5,6,7,8],'Fünf Buchstabenrunden','Vor dem Start kannst du Kategorien mit Enter hinzufügen und auch die vorgegebenen entfernen. Online schreiben alle gleichzeitig. Die erste volle Zeile stoppt die Eingaben, bestätigt dann eure Zeile. Lokal nacheinander ohne Stopp. Besprecht die Antworten. Person 1 kann Einträge an- und aberkennen. Gleiche Wörter zählen 5, einzelne 10, die einzige gültige Antwort einer Spalte 20.'],
 art:['☘S','☀L','◆F'],rules:{simple:'Nur 5 und 10 Punkte'},presets:{Klassik:[],Extra:['animal','job','game']},
 start(s){s.round=0;s.letters=shuffle([...'ABCDEFGHIJKLMNOPRSTUVW']);s.fields=categories(s.rules);begin(s)},
 show(s,p){
  const caption='Runde '+s.round+' / 5 · '+s.letter;
  if(!s.review){
   const write=!s.entries[p]&&(!s.local||s.turn===p);
   return {round:s.round,caption,inputs:write?s.fields:null,freeze:s.stop,o:write?[['send',s.stop?'Bestätigen':'Abgeben']]:[],lines:[s.stop?'Stopp!':Object.keys(s.entries).length+' / '+s.n+' abgegeben']};
  }
  const lines=[],o=[];
  s.fields.forEach((f,j)=>range(s.n).forEach(i=>{
   const word=s.entries[i][j],k=i+'-'+j,txt=f+' · '+s.names[i]+' · '+(word||'–');
   if(word&&p===0)o.push([k,(s.excluded[k]?'✗ ':'✓ ')+txt]);else lines.push((s.excluded[k]?'✗ ':'')+txt);
  }));
  if(!p)o.push(['score','Werten']);
  return {caption,lines,o};
 },
 act(s,p,k,a){
  if(k==='send'){
   if(!Array.isArray(a.texts)||a.texts.length!==s.fields.length||a.texts.some(x=>typeof x!=='string'||x.length>40))throw Error('Eingaben prüfen');
   const row=a.texts.map(x=>x.trim().replace(/\s+/g,' ').normalize()).map(x=>x.toUpperCase().startsWith(s.letter)?x:'');
   if(a.texts.some((v,i)=>!s.stop&&v.trim()&&!row[i]))throw Error('Alle Begriffe müssen mit '+s.letter+' beginnen');
   s.entries[p]=row;if(s.local)s.turn=(s.turn+1)%s.n;else if(row.every(Boolean))s.stop=true;
   s.review=Object.keys(s.entries).length===s.n;return;
  }
  if(k!=='score'){s.excluded[k]=!s.excluded[k];return}
  s.fields.forEach((_,j)=>{
   const words=range(s.n).map(i=>s.excluded[i+'-'+j]?'':s.entries[i][j].toUpperCase());
   words.forEach((v,i)=>{if(v)s.points[i]+=!s.rules.simple&&words.filter(Boolean).length===1?20:words.filter(w=>w===v).length===1?10:5});
  });
  if(s.round===5)highest(s,'Fünf Runden');else begin(s);
 }
};