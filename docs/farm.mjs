import {range,next,deal,note,highest} from './game-kit.mjs';
const beans=['♥Rot','♣Wald','♠Nacht','♦Glut','☀Gold','☾Eis'];
const protectedField=(pair,i)=>pair[i].length===1&&pair.some(f=>f.length>1);
function harvest(s,p,i){
 const f=s.fields[p][i];if(f.length)s.points[p]+=Math.floor(f.length/(beans.indexOf(f[0])<3?2:3));f.length=0;
}
function plant(s,p,c){
 const pair=s.fields[p],i=pair.findIndex(f=>f[0]===c);
 const idx=i>=0?i:protectedField(pair,0)?1:protectedField(pair,1)?0:pair[0].length<=pair[1].length?0:1;
 if(i<0)harvest(s,p,idx);
 pair[idx].push(c);
}
export const farm={
 info:['Bohnenbasar',[3,4,5,6],'Anbauen, tauschen und ernten',
 'Die erste Handkarte muss angebaut werden. Danach darfst du eine zweite vordere Karte anbauen. Ein Angebot kann auch als Geschenk angenommen werden. Danach kannst du eine beliebige Bohne einem Mitspieler anbieten. Er bestimmt die Gegenleistung, du bestätigst. Getauschte Karten werden sofort gepflanzt. Je zwei rote, Wald- oder Nachtbohnen oder je drei andere bringen ein Gold. Bei Platzmangel wird das kürzere Feld geerntet, bei Gleichstand das linke. Einzelne Bohnen bleiben dabei geschützt, solange das andere Feld mehrere trägt. Am Zugende ziehst du zwei. Ist der Vorrat leer, folgt die Schlussernte.'],
 rules:{trades:'Mehrere Geschäfte pro Zug bis zum Beenden'},presets:{Basar:['trades'],Kurz:[]},
 art:beans.slice(0,3),
 start(s){deal(s,beans.flatMap(c=>Array(12).fill(c)),5);s.fields=range(s.n).map(()=>[[],[]]);s.stage=0},
 show(s,p){
  const o=[],hand=s.hands[p];
  if(s.turn===p){
   if(s.stage<2)s.fields[p].forEach((f,i)=>{if(f.length&&!protectedField(s.fields[p],i))o.push(['crop'+i,'Feld '+(i+1)+' ernten'])});
   if(!s.stage)o.push(['plant','Erste pflanzen']);
   else if(s.stage===3)o.push(['yes','Tausch bestätigen'],['no','Ablehnen']);
   else{
    if(s.stage===1&&hand.length&&!s.second)o.push(['second','Zweite pflanzen']);
    if(s.stage===2)o.push(['gift','Als Geschenk anfragen']);
    if(s.stage===2||s.hands.some((h,i)=>p!==i&&h.length>=2))hand.forEach((c,i)=>o.push(['c'+i,c]));
    o.push(s.stage===1?['end','Zwei ziehen und beenden']:['no','Ablehnen']);
   }
  }
  return {o,hand,caption:['Pflanzen','Biete eine Handkarte an','Angebot · '+s.offer,'Tausch · '+s.offer+' gegen '+(s.ask||'Geschenk')][s.stage],lines:s.fields.map((pair,j)=>s.names[j]+' · '+pair.map(f=>f.length?f.length+'× '+f[0]:'frei').join(' / '))};
 },
 choose(s,p){if(s.stage===1)return s.names.map((n,j)=>j===p||s.hands[j].length<2?null:n)},
 act(s,p,k,a){
  if(k.startsWith('crop'))return harvest(s,p,+k.at(-1));
  if(k==='plant'){plant(s,p,s.hands[p].shift());s.second=false;s.stage=1;return}
  if(k==='second'){plant(s,p,s.hands[p].shift());s.second=true;return}
  if(k==='gift'){s.to=p;s.ask=null;s.turn=s.from;s.stage=3;return}
  if(k[0]==='c'){
   const i=+k.slice(1);
   if(s.stage===1){s.from=p;s.offerIndex=i;s.offer=s.hands[p][i];s.turn=a.choice;s.stage=2}
   else{s.to=p;s.askIndex=i;s.ask=s.hands[p][i];s.turn=s.from;s.stage=3}
   return;
  }
  if(k==='no'){s.turn=s.from;s.stage=1;return}
  if(k==='yes'){
   const h=s.hands[p],other=s.hands[s.to];
   h.splice(s.offerIndex,1);if(s.ask){other.splice(s.askIndex,1);plant(s,p,s.ask)}
   plant(s,s.to,s.offer);note(s,p,'Tausch abgeschlossen');if(s.rules.trades){s.second=true;s.stage=1;return}
  }
  s.hands[p].push(...s.deck.splice(0,2));s.turn=next(s);s.stage=0;
  if(!s.deck.length){s.fields.forEach((_,j)=>{harvest(s,j,0);harvest(s,j,1)});highest(s,'Schlussernte')}
 }
};