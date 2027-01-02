import {next,range,random,shuffle,finish} from './game-kit.mjs';
const paths=['','╵','╶','└','╷','│','┌','├','╴','┘','─','┴','┐','┤','┬','┼'];
const entry=[0,24,4,20],glyphs='★✿♣♦♠♥☀☾☂⚑♛♞';
const directions=['↓','←','↑','→'];
function possible(s){
 const seen=new Set([s.pos[s.turn]]);
 for(const i of seen)for(let d=0;d<4;d++){
  const j=i+[-5,1,5,-1][d];
  if(j<0||j>=25||d%2&&Math.floor(i/5)!==Math.floor(j/5))continue;
  if(s.tiles[i].mask&1<<d&&s.tiles[j].mask&1<<((d+2)%4))seen.add(j);
 }
 return [...seen];
}
export const maze={
 info:['Wandelwald',[2,3,4],'Wege verschieben und Runen finden',
 'Drehe das freie Wegstück, schiebe es in eine der beweglichen Reihen oder Spalten. Direkt zurückschieben ist verboten. Wähle ein grünes, verbundenes Ziel. Wer hinausgeschoben wird, kommt gegenüber wieder herein. Sammle deine zugeteilten Runen in Reihenfolge und kehre zum Start zurück.'],
 presets:{Alle:['all'],Kurz:[]},rules:{all:'Alle zwölf Runen gleichmäßig verteilen'},art:['☘┤','☀┘','◆★'],
 start(s){
  const pool=shuffle(Array.from(glyphs));
  const amount=s.rules.all?12/s.n:3;
  s.goals=range(s.n).map(i=>pool.slice(i*amount,(i+1)*amount));s.pos=entry.slice(0,s.n);
  s.tiles=range(26).map(i=>({mask:({0:6,4:12,20:3,24:9})[i]||[3,6,9,12,10,5,7,11,13,14][random(10)],symbol:i%2&&i<25?pool.pop():''}));
 },
 show(s,p){
  const move=s.moved?possible(s):[],o=[],goal=s.goals[p][0]||['Start oben links','Start unten rechts','Start oben rechts','Start unten links'][p];
  if(p===s.turn){
   if(s.moved)move.forEach(i=>o.push(['m'+i,'Ziehen']));
   else{
    o.push(['rotate','Drehen '+paths[s.tiles[25].mask]]);
    directions.forEach((v,d)=>[1,3].forEach(i=>{if(s.block!==d+'-'+i)o.push([d+'-'+i,(d%2?'Zeile ':'Spalte ')+(i+1)+' '+v])}));
   }
  }
  return {o,caption:'Noch '+s.goals[p].length+' · Dein Ziel · '+goal+' · Reserve '+paths[s.tiles[25].mask]+' '+s.tiles[25].symbol,
   grid:s.tiles.slice(0,25).map(({mask,symbol},i)=>['m'+i,paths[mask]+' '+(symbol||(['①','②','③','④'][entry.indexOf(i)]||''))+'\n'+s.pos.map((v,j)=>v===i?'●'+(j+1):'').join(''),'route'+(symbol&&symbol===goal||!s.goals[p].length&&i===entry[p]?' treasure':'')]),columns:5};
 },
 act(s,p,k){
  if(k==='rotate'){const t=s.tiles[25];t.mask=(t.mask<<1&15)|(t.mask>>3);return}
  if(!s.moved){
   const [d,i]=k.split('-').map(Number),line=range(5).map(j=>d%2?i*5+j:j*5+i);
   if(d===1||d===2)line.reverse();
   s.pos=s.pos.map(x=>line.includes(x)?line[(line.indexOf(x)+1)%5]:x);
   for(const j of line)[s.tiles[j],s.tiles[25]]=[s.tiles[25],s.tiles[j]];
   s.block=(d+2)%4+'-'+i;s.moved=true;return;
  }
  const i=+k.slice(1);s.pos[p]=i;
  if(s.goals[p][0]===s.tiles[i].symbol){s.goals[p].shift();s.points[p]++}
  if(!s.goals[p].length&&i===entry[p])finish(s,p,'Alle Runen heimgebracht');
  s.moved=false;s.turn=next(s);
 }
};