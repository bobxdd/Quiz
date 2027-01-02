import {range,next,shuffle,note,teamEnd} from './game-kit.mjs';
function mix(s,cards){
 shuffle(cards);s.hands=range(s.n).map(()=>shuffle(cards.splice(0,s.size)));
 s.opens=0;s.closed=range(s.n).map(()=>[]);
}
export const vault={
 info:['Die versiegelte Gruft',[3,4,5,6,7,8],'Schätze bergen oder den Fluch wecken',
 'Merke dir deine Räume. Die Reihenfolge ist geheim. Besprecht über Discord, bei wem der Schlüsselträger öffnen soll. Wer aufgedeckt wurde, erhält den Schlüssel. Nach insgesamt so vielen Öffnungen wie Teilnehmern werden die restlichen Räume neu verteilt. Bergt alle Relikte vor der letzten Verteilung. Zwei Flüche oder Zeitablauf lassen die Wächter gewinnen.'],
 art:['☀★','☾☠','◆✧'],
 start(s){
  s.guards=shuffle(range(s.n)).slice(0,Math.floor(s.n/3));s.gold=0;s.curse=0;s.size=5;
  mix(s,[...Array(s.n).fill('Relikt'),...Array(3).fill('Fluch'),...Array(4*s.n-3).fill('Staub')]);
 },
 show(s,p){
  const o=[];
  if(s.turn===p)s.hands.forEach((h,i)=>{if(i!==p||s.hands.every((g,j)=>j===p||!g.length))range(s.size).forEach(j=>{if(!s.closed[i].includes(j))o.push([i+'-'+j,s.names[i]+' · Tür '+(j+1)])})});
  return {o,caption:(s.guards.includes(p)?'Wächter':'Forscher')+' · '+s.gold+'/'+s.n+' Relikte · '+s.curse+'/2 Flüche',lines:['Runde '+(6-s.size)+' / 4','Bei dir · '+s.hands[p].slice().sort().join(', '),...(s.winner===null?[]:s.names.map((n,i)=>n+' · '+(s.guards.includes(i)?'Wächter':'Forscher')))]};
 },
 act(s,p,k){
  const [i,j]=k.split('-').map(Number),room=s.hands[i].splice(j-s.closed[i].filter(x=>x<j).length,1)[0];s.closed[i].push(j);
  note(s,p,s.names[i]+' · Tür '+(j+1)+' · '+room);s.turn=i;s.opens++;s.gold+=Number(room==='Relikt');s.curse+=Number(room==='Fluch');
  if(s.gold===s.n)return teamEnd(s,range(s.n).filter(j=>!s.guards.includes(j)),'Forscher gewinnen');
  if(s.curse===2||s.opens===s.n&&s.size===2)return teamEnd(s,s.guards,'Wächter gewinnen');
  if(s.opens===s.n){s.size--;mix(s,s.hands.flat())}
 }
};