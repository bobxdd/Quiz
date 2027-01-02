import {range,shuffle,teamEnd,note} from './game-kit.mjs';
function resolve(s){
 const night=s.night,L=s.alive,w=L.filter(i=>s.role[i]==='Wolf');
 const votes=L.filter(i=>!night||w.includes(i)).map(i=>s.ballot[i]);
 const score=L.map(i=>votes.filter(x=>x===i).length);
 const top=L.filter((i,j)=>score[j]===Math.max(...score));
 if(!night&&s.rules.runoff&&top.length>1&&!s.runoff){s.runoff=top;s.turn=L[0];s.ballot={};return}
 s.runoff=null;
 const victim=top[0],saved=night&&L.some(i=>s.role[i]==='Heiler'&&s.ballot[i]===victim);
 if(top.length===1&&!saved){
  note(s,victim,'Scheidet aus'+(s.rules.reveal?' · '+s.role[victim]:''));L.splice(L.indexOf(victim),1);
 }else note(s,s.turn,'Niemand scheidet aus');
 const count=L.filter(i=>w.includes(i)).length;
 if(!count||2*count>=L.length)teamEnd(s,range(s.n).filter(i=>(s.role[i]==='Wolf')===!!count),count?'Wölfe siegen':'Dorf siegt');
 if(night)s.protected=s.ballot[s.role.indexOf('Heiler')];
 s.night=!night;s.ballot={};s.turn=L[0];if(!night)s.round++;
}
export const wolves={
 info:['Werwolf',[5,6,7,8],'Dorf, Seher und Wölfe','Nachts wählen alle geheim. Wölfe bestimmen ihr Opfer, der Heiler schützt eine Person, der Seher prüft ein Ziel. Dorfstimmen sind nachts Tarnung. Am Tag erst diskutieren, dann abstimmen. Gleichstand rettet das Ziel. Das Dorf gewinnt ohne Wölfe, die Wölfe ab Gleichzahl.'],
 rules:{runoff:'Bei Gleichstand am Tag einmalige Stichwahl',reveal:'Rolle beim Ausscheiden nennen',self:'Heiler darf sich selbst schützen',repeat:'Heiler darf zweimal dasselbe Ziel schützen'},presets:{Dorf:['runoff','reveal','self','repeat'],Geheim:['self']},art:['☾W','☀S','☘H'],
 start(s){s.alive=range(s.n);s.role=shuffle(range(s.n).map(i=>i===0||i===3&&s.n>=7?'Wolf':i===1?'Seher':i===2?'Heiler':'Dorf'));s.night=true;s.round=1;s.ballot={};s.vision={}},
 show(s,p){
  const role=s.role[p],wolf=role==='Wolf',lines=[role+(wolf?' · Rudel '+s.names.filter((_,i)=>s.role[i]==='Wolf').join(', '):''),s.vision[p]||'', 'Dabei · '+s.alive.map(i=>s.names[i]).join(', ')];
  const o=p!==s.turn?[]:s.alive.filter(i=>{
   if(s.runoff&&!s.runoff.includes(i))return false;
   if(s.night&&wolf)return s.role[i]!=='Wolf';
   if(s.night&&role==='Heiler')return (s.rules.self||p!==i)&&(s.rules.repeat||s.protected!==i);
   return p!==i;
  }).map(i=>[String(i),s.names[i]]);
  if(p===s.turn&&!o.length)o.push(['-1','Aussetzen']);
  if(s.winner!==null)lines.push(...s.names.map((n,i)=>n+' · '+s.role[i]));
  return {o,caption:(s.night?'Nacht ':s.runoff?'Stichwahl ':'Dorfabstimmung ')+s.round,lines:lines.filter(Boolean)};
 },
 act(s,p,k){
  s.ballot[p]=+k;
  if(s.night&&s.role[p]==='Seher')s.vision[p]=s.names[k]+' · '+(s.role[k]==='Wolf'?'Wolf':'Kein Wolf');
  const i=s.alive.indexOf(p)+1;if(i<s.alive.length)s.turn=s.alive[i];else resolve(s);
 }
};