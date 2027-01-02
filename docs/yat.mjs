import {range,next,highest,note} from './game-kit.mjs';
const cats=['Einsen','Zweien','Dreien','Vieren','Fünfen','Sechsen','Dreierpasch','Viererpasch','Full House','Kleine Straße','Große Straße','Fünferpasch','Chance'];
export function scores(d){
 const counts=range(6).map(i=>d.filter(x=>x===i+1).length),max=Math.max(...counts),sum=d.reduce((a,b)=>a+b,0);
 const run=counts.map(n=>n?'x':'-').join('');
 return [...counts.map((n,i)=>n*(i+1)),max>=3?sum:0,max>=4?sum:0,max===3&&counts.includes(2)?25:0,run.includes('xxxx')?30:0,run.includes('xxxxx')?40:0,max===5?50:0,sum];
}
function options(s,p){
 const v=scores(s.dice);
 if(s.rules.maxBonus&&v[11]&&s.sheet[p][11]===50)return [5,10,15,20,25,30,30,30,25,30,40,50,30];
 if(s.rules.joker&&v[11]&&s.sheet[p][11]===50){v[8]=25;v[9]=30;v[10]=40}
 return v;
}
export const yat={
 info:['Fünferpasch',[2,3,4,5,6,7,8],'Fünf Würfel und 13 Wertungen',
 'Bis zu drei Würfe. Tippe auf Würfel zum Halten. Wähle eine freie Zeile zum Eintragen oder Streichen. Ab 63 Augen oben gibt es 35 Bonuspunkte. Weitere Fünferpasche nach eingetragenen 50 bringen je 50 Bonus. Im Bonusmodus darfst du zusätzlich den Höchstwert einer freien Zeile eintragen, im strengen Modus nur den passenden Wurf. Die Jokeroption erlaubt zusätzlich Straßen und Full House.'],
 presets:{Bonus:['maxBonus'],Streng:[],Joker:['joker']},rules:{maxBonus:'Folgepasch erlaubt Höchstwert in einer freien Zeile',joker:'Wiederholter Fünferpasch als Joker'},public:true,art:['☀⚂','☾⚄','◆⚅'],
 start(s){s.sheet=range(s.n).map(()=>Array(13).fill(null));s.dice=[];s.hold=[];s.tries=0},
 show(s,p){
  const o=[],hand=s.dice.map(d=>'☀'+'⚀⚁⚂⚃⚄⚅'[d-1]);
  if(p===s.turn){
   if(s.tries<3&&s.hold.length<5)o.push(['roll','Würfeln']);
   if(s.tries){
    if(s.tries<3)hand.forEach((_,i)=>o.push(['c'+i,'Halten']));
    options(s,p).forEach((v,i)=>{if(s.sheet[p][i]===null)o.push(['score'+i,cats[i]+' · '+v])});
   }
  }
  return {o,hand,selected:s.hold,caption:'Wurf '+s.tries+' / 3 · Würfel zum Halten auswählen',lines:s.sheet.map((a,i)=>s.names[i]+' · Oben '+a.slice(0,6).reduce((x,y)=>x+y,0)+' / 63 · '+a.map((v,j)=>v===null?'':cats[j]+' '+v).filter(Boolean).join(' · '))};
 },
 act(s,p,k,a,roll){
  if(k==='roll'){
   const d=roll(5-s.hold.length).slice();
   s.dice=range(5).map(i=>s.hold.includes(i)?s.dice[i]:d.shift());s.tries++;return;
  }
  if(k[0]==='c'){const i=+k.slice(1);s.hold=s.hold.includes(i)?s.hold.filter(x=>x!==i):s.hold.concat(i);return}
  const i=+k.slice(5),v=options(s,p),sheet=s.sheet[p],upper=()=>sheet.slice(0,6).reduce((a,b)=>a+b,0);
  const old=upper();
  if(v[11]&&sheet[11]===50)s.points[p]+=50;
  s.points[p]+=sheet[i]=v[i];if(old<63&&upper()>=63)s.points[p]+=35;
  note(s,p,cats[i]+' · '+v[i]);
  s.dice=[];s.hold=[];s.tries=0;s.turn=next(s);
  if(!s.sheet.flat().includes(null))highest(s,'Alle Felder belegt');
 }
};