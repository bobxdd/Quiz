import {shuffle,range,highest} from './game-kit.mjs';
const deck=['Pizza|Burger','Sonne|Schnee','Frühaufstehen|Lange wach bleiben','Fliegen|Unsichtbar sein','Hunde|Katzen','Zelt|Hotel','Kaffee|Tee','Meer|Berge','Koop|Gegeneinander','Salzig|Süß','Reisen in die Zukunft|Reisen in die Vergangenheit','Controller|Maus und Tastatur','Kino|Streaming','Offene Welt|Lineare Story','Drache|Phönix','Nie wieder Musik|Nie wieder Filme','Spontan|Geplant','Zauberei|Technik','Sommer|Winter','Buch|Hörspiel'];
const triple=['Wüste|Dschungel|Eiswelt','Gitarre|Klavier|Schlagzeug','Magier|Krieger|Schurke','Zug|Schiff|Flugzeug','Gold|Silber|Bronze','Frühling|Sommer|Herbst'];
const open=['Was gehört auf eine Pizza','Welche Farbe hat ein Drache','Was findet man in einer Schatztruhe','Was braucht man beim Campen','Welches Tier wäre ein guter Zauberer','Welche Stadt würdet ihr gerne besuchen'];
export const majority={
 info:['Die Mehrheit gewinnt',[3,4,5,6,7,8],'Wie gut kennt ihr eure Runde?','Zehn geheime Abstimmungen. Entscheidet euch für die Antwort, die wohl die meisten geben. Die größte Gruppe erhält einen Punkt. Bei Gleichstand gehen alle leer aus.'],
 presets:{Mix:['mix'],Duell:[]},rules:{mix:'Auch drei Optionen und Freitext',streak:'Ab dem zweiten Mehrheitstreffer in Folge zwei Punkte'},art:['☀A','◆?','☾B'],
 start(s){s.streak=[];const binary=shuffle([...deck]);s.questions=s.rules.mix?shuffle([...binary.slice(0,4),...shuffle([...triple]).slice(0,3),...shuffle([...open]).slice(0,3)]):binary.slice(0,10);s.answers=[]},
 show(s,p){
  const pair=s.questions[0].split('|'),o=s.turn!==p?[]:s.result?[['next',s.questions.length===1?'Endstand':'Weiter']]:pair.length===1?[['answer','Verdeckt abgeben']]:pair.map((x,i)=>[String(i),x]);
  return {o,inputs:o[0]?.[0]==='answer'?['Antwort']:undefined,caption:'Runde '+(11-s.questions.length)+' · '+pair.join(' oder ')+'?',lines:s.result||[]};
 },
 act(s,p,k,a){
  if(k==='next'){
   if(s.questions.length===1){highest(s,'Mehrheitsrunde beendet');return}
   s.questions.shift();s.answers=[];s.result=null;s.turn=0;return;
  }
  const word=k==='answer'&&typeof a.texts?.[0]==='string'?a.texts[0].normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('de'):'';
  if(k==='answer'&&(!word||word.length>40))throw Error('Bitte eine Antwort mit 1 bis 40 Zeichen eingeben');
  s.answers.push(word||+k);
  if(s.answers.length<s.n){s.turn++;return}
  const pair=s.questions[0].split('|');
  const prev=s.streak;s.streak=[];
  const choices=pair.length===1?[...new Set(s.answers)]:pair;
  const counts=choices.map((word,i)=>s.answers.filter(x=>x===(pair.length===1?word:i)).length);
  const max=Math.max(...counts),tie=counts.filter(c=>c===max).length>1;
  s.result=choices.map((word,i)=>{
   const ids=range(s.n).filter(j=>s.answers[j]===(pair.length===1?word:i));
   if(!tie&&ids.length===max)ids.forEach(j=>{s.points[j]+=s.rules.streak&&prev[j]?2:1;s.streak[j]=true});
   return word+' · '+ids.length+' · '+ids.map(j=>s.names[j]).join(', ');
  });
 }
};