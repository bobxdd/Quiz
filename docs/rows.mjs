import {range,next,highest,note} from './game-kit.mjs';
const ink=['◆','☀','☘','☾'],names=['Rot','Gold','Grün','Blau'];
function choices(s,p){
 const out=[],white=s.stage==='white';
 if(!white&&s.stage!=='color')return out;
 s.rows[p].forEach((row,i)=>{
  if(s.locked[i])return;
  for(const w of new Set(s.dice.slice(0,white?1:2))){
   const n=w+s.dice[white?1:i+2],x=i<2?n:14-n;
   if(x>(row.at(-1)||1)&&(x<12||row.length>=4))out.push(['mark'+i+'-'+x,names[i]+' '+n]);
  }
 });
 return out;
}
export const rows={
 info:['Farbenpfad',[2,3,4,5],'Zahlenreihen und gemeinsam genutzte Würfe',
 'Zwei helle Würfel für alle, danach darf nur der Werfer einen hellen mit einem farbigen kombinieren. Die ersten beiden Reihen steigen, die anderen fallen. Übersprungene Zahlen sind verloren. Vier Markierungen erlauben den Schlussstein auf 12 oder 2. Der zählt doppelt und sperrt die Farbe. Gesperrte Würfel verlassen ab dem Folgewurf das Spiel. Bei Weiß gilt die Sperre erst, wenn alle denselben Wurf genutzt haben. Jede Markierung ist einen Punkt mehr wert als die vorige. Kein Kreuz im eigenen Zug kostet 5 Punkte. Ende nach drei Fehlern oder zwei Sperren.'],
 art:['☀⚄','☘⚁','◆⚂'],public:true,
 start(s){s.rows=range(s.n).map(()=>range(4).map(()=>[]));s.stage='roll';s.errors=s.points.slice();s.locked=[];s.pending=[];s.dice=[]},
 show(s,p){
  const o=p!==s.turn?[]:s.stage==='roll'?[['roll','Würfeln']]:[...choices(s,p),['pass','Verzichten']];
  return {o,center:s.dice.flatMap((v,i)=>v?[(ink[i-2]||'♠')+'⚀⚁⚂⚃⚄⚅'[v-1]]:[]),caption:{roll:'Neuer Wurf',white:'Beide hellen Würfel',color:'Heller + Farbe'}[s.stage],lines:s.rows[p].map((row,i)=>names[i]+' '+range(11).map(j=>row.includes(j+2)?'✓':i<2?j+2:12-j).join(' · ')+(s.locked[i]?' 🔒':'')).concat('Fehler '+s.errors[p]+' / 3')};
 },
 act(s,p,k,a,roll){
  if(k==='roll'){const n=6-s.locked.filter(Boolean).length,rolled=roll(n).slice();
   s.dice=[rolled.shift(),rolled.shift(),...range(4).map(i=>s.locked[i]?null:rolled.shift())];s.owner=p;s.marked=false;s.stage='white';return}
  if(k!=='pass'){
   const [i,v]=k.slice(4).split('-').map(Number),row=s.rows[p][i];
   row.push(v);s.points[p]+=row.length;
   if(p===s.owner)s.marked=true;
   if(v===12){if(s.stage==='white')s.pending.push(i);else s.locked[i]=true;s.points[p]+=row.length+1}
  }
  if(s.stage==='white'){s.turn=next(s);if(s.owner===s.turn){s.stage='color';for(const i of s.pending)s.locked[i]=true;s.pending=[]}}
  else{if(!s.marked){s.errors[p]++;s.points[p]-=5} s.turn=next(s);s.stage='roll'}
  if(s.locked.filter(Boolean).length>=2||s.errors.includes(3))highest(s,'Schlusswertung');
 }
};