import {shuffle,range,highest} from './game-kit.mjs';
const deck=['Pizza|Burger','Sonne|Schnee','Frühaufstehen|Lange wach bleiben','Fliegen|Unsichtbar sein','Hunde|Katzen','Zelt|Hotel','Kaffee|Tee','Meer|Berge','Koop|Gegeneinander','Salzig|Süß','Reisen in die Zukunft|Reisen in die Vergangenheit','Controller|Maus und Tastatur','Kino|Streaming','Offene Welt|Lineare Story','Drache|Phönix','Nie wieder Musik|Nie wieder Filme','Spontan|Geplant','Zauberei|Technik','Sommer|Winter','Buch|Hörspiel'];
export const majority={
 info:['Die Mehrheit gewinnt',[3,4,5,6,7,8],'Wie gut kennt ihr eure Runde?','Zehn geheime Abstimmungen. Entscheidet euch für die Antwort, die wohl die meisten geben. Die Mehrheit erhält einen Punkt. Bei Gleichstand gehen alle leer aus.'],
 rules:{streak:'Ab dem zweiten Mehrheitstreffer in Folge zwei Punkte'},art:['☀A','◆?','☾B'],
 start(s){s.streak=[];s.questions=shuffle([...deck]).slice(0,10);s.answers=[]},
 show(s,p){
  const pair=s.questions[0].split('|'),o=s.turn!==p?[]:s.result?[['next',s.questions.length===1?'Endstand':'Weiter']]:pair.map((x,i)=>[String(i),x]);
  return {o,caption:'Runde '+(11-s.questions.length)+' · '+pair.join(' oder ')+'?',lines:s.result||[]};
 },
 act(s,p,k){
  if(k==='next'){
   if(s.questions.length===1){highest(s,'Mehrheitsrunde beendet');return}
   s.questions.shift();s.answers=[];s.result=null;s.turn=0;return;
  }
  s.answers.push(+k);
  if(s.answers.length<s.n){s.turn++;return}
  const pair=s.questions[0].split('|');
  const prev=s.streak;s.streak=[];
  s.result=pair.map((word,i)=>{
   const ids=range(s.n).filter(j=>s.answers[j]===i);
   if(ids.length>s.n/2)ids.forEach(j=>{s.points[j]+=s.rules.streak&&prev[j]?2:1;s.streak[j]=true});
   return word+' · '+ids.length+' · '+ids.map(j=>s.names[j]).join(', ');
  });
 }
};