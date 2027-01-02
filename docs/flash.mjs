import {range,next,shuffle,note,finish} from './game-kit.mjs';
const cycle=['Fuchs','Mond','Pilz','Stern','Klee'];
export const flash={
 info:['Waldreflex',[2,3,4,5,6,7,8],'Rufen, aufdecken, reagieren',
 'Decke reihum auf und sprich das angezeigte Wort. Stimmen Wort und Karte überein oder erscheint Feuer, müssen alle drücken. Wer zuletzt drückt oder falsch reagiert, bekommt die Ablage. Hast du keine Karten und reagierst rechtzeitig, gewinnst du. Online zählt der Eingang beim Host. Lokal tippt jeder auf seinen Namen.'],
 art:['♣♣','☀★','☾☾'],public:true,
 start(s){
  const cards=shuffle([...range(s.n*7).map(i=>cycle[i%5]),...Array(s.n).fill('Feuer')]);
  s.stacks=range(s.n).map(()=>cards.splice(0,8));s.center=[];s.hits=[];s.round=0;
 },
 show(s,p){
  const o=[];
  if(s.turn===p&&!s.match)o.push(['flip','Aufdecken']);
  if(s.center.length){
   if(s.local)s.names.forEach((name,j)=>{if(!s.hits.includes(j))o.push(['hit'+j,name])});
   else if(!s.hits.includes(p))o.push(['hit','Zuschlagen']);
  }
  return {o,round:s.round,caption:s.center.length?'Ruf „'+cycle[(s.round-1)%5]+'“ · Karte „'+s.center.at(-1)+'“':'Bereit zum Aufdecken',lines:s.names.map((name,i)=>name+' · '+s.stacks[i].length+(s.hits.includes(i)?' ✓':''))};
 },
 act(s,p,k){
  if(k==='flip'){
   const c=s.stacks[p].pop();s.center.push(c);s.match=c===cycle[s.round++%5]||c==='Feuer';
   if(!s.match){
    if(s.stacks.every(h=>!h.length))s.match=true;
    else do{s.turn=next(s)}while(!s.stacks[s.turn].length);
   }
   return;
  }
  const i=s.local?+k.slice(3):p;
  if(s.match){
   s.hits.push(i);
   if(s.hits.length<s.n)return;
   const winner=s.hits.find(j=>j!==i&&!s.stacks[j].length);
   if(winner!=null)return finish(s,winner,'Schnell und keine Karten mehr');
  }
  note(s,i,s.match?'Zu langsam':'Fehlgriff');
  s.stacks[i].unshift(...s.center);s.center=[];s.match=false;s.hits=[];s.turn=i;
 }
};