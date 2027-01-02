import {range,next,shuffle,note,finish} from './game-kit.mjs';
const cycle=['Fuchs','Mond','Pilz','Stern','Klee'];
export const flash={
 info:['Waldreflex',[2,3,4,5,6,7,8],'Rufen, aufdecken, reagieren',
 'Decke reihum auf und sprich das angezeigte Wort. Stimmen Wort und Karte überein oder erscheint Feuer, müssen alle drücken. Wer zuletzt drückt oder falsch reagiert, bekommt die Ablage. Hast du keine Karten und reagierst als Erste oder Erster, gewinnst du. Online zählt der Eingang beim Host. Lokal tippt jeder auf seinen Namen. Bei aktivierter Blitzregel gilt auch ein Blitz als Treffer. Dann zweimal tippen.'],
 rules:{double:'Blitzkarte · zweimal tippen'},art:['♣♣','☀★','☾☾'],public:true,
 start(s){
  const cards=shuffle([...range(s.n*7).map(i=>cycle[i%5]),...range(s.n).map(i=>s.rules.double&&i%2?'Blitz':'Feuer')]);
  s.stacks=range(s.n).map(()=>cards.splice(0,8));s.center=[];s.hits=[];s.first=[];s.round=0;
 },
 show(s,p){
  const o=[];
  if(s.turn===p&&!s.match)o.push(['flip','Aufdecken']);
  if(s.center.length){
   if(s.local)s.names.forEach((name,j)=>{if(!s.hits.includes(j))o.push(['hit'+j,name])});
   else if(!s.hits.includes(p))o.push(['hit','Zuschlagen']);
  }
  return {o,round:s.round,caption:s.center.length?(s.stacks.every(h=>!h.length)?'Finale · sofort reagieren! · ':'')+'Ruf „'+cycle[(s.round-1)%5]+'“ · Karte „'+s.center.at(-1)+'“':'Bereit zum Aufdecken',lines:s.names.map((name,i)=>name+' · '+s.stacks[i].length+(s.hits.includes(i)?' ✓':s.first.includes(i)?' · noch einmal':''))};
 },
 act(s,p,k){
  if(k==='flip'){
   const c=s.stacks[p].pop();s.center.push(c);s.match=c===cycle[s.round++%5]||c==='Feuer'||c==='Blitz';
   if(!s.match){
    if(s.stacks.every(h=>!h.length))s.match=true;
    else do{s.turn=next(s)}while(!s.stacks[s.turn].length);
   }
   return;
  }
  const i=s.local?+k.slice(3):p;
  if(s.match){
   if(s.center.at(-1)==='Blitz'&&!s.first.includes(i)){s.first.push(i);return}
   if(!s.hits.length&&!s.stacks[i].length)return finish(s,i,'Erste Reaktion und keine Karten mehr');
   s.hits.push(i);
   if(s.hits.length<s.n)return;
  }
  note(s,i,s.match?'Zu langsam':'Fehlgriff');
  s.stacks[i].unshift(...s.center);s.center=[];s.match=false;s.hits=[];s.first=[];s.turn=i;
 }
};