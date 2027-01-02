import {range,next,note,finish,random,take,deal,rank} from './game-kit.mjs';
const colors=['☀','☘','◆','☾'],names=['Sonne · Gold','Klee · Grün','Kristall · Rot','Mond · Blau'];
export const sparks={
 info:['Funkenflug',[2,3,4,5,6,7,8],'Farben ablegen, UNO rufen oder den Werfer starten',
 'Sieben Handkarten. Lege passend zu Farbe, Zahl oder Zeichen. Beim Ziehen ist nur die neue Karte spielbar. ↺ kehrt um, zu zweit wie ⊘ aussetzen. +2 und +4 lassen ziehen und aussetzen. ✦ wünscht eine Farbe. +4 ist ohne passende Farbe erlaubt. Wer einen Bluff erkennt, kann ihn anzweifeln. Bei Erfolg zieht der Werfer vier, sonst der Zweifler sechs. Vor der vorletzten Karte UNO aktivieren, sonst kann die Gruppe bis zur nächsten Aktion zwei Strafkarten verlangen. Ohne Portale entfällt der Handtausch ⇄. Im Punktespiel zählen Zahlen ihren Wert, Aktionen 20 und Joker 50. Im eigenen Extrem-Modus löst Ziehen einen Zufallsauswurf aus. +2 und +4 zählen als Tastendrücke. »Alle« legt die ganze Farbe ab. Bei Sturm drücken alle anderen einmal.'],
  rules:{launcher:'Extrem · Zufallswerfer',noPortal:'Ohne Tauschportale',stack:'Gleiche Pluskarten stapeln',mixed:'Auch +2 und +4 mischen',until:'Ziehen bis etwas passt',force:'Passende Karte muss gelegt werden',jump:'Identische Karte dazwischenwerfen (online)',seven:'7 tauscht die Hand',zero:'0 reicht alle Hände weiter',call:'Letzte Karte ansagen',bluff:'+4 anzweifeln erlauben',number:'Nur mit Zahl beenden',score:'Mehrere Runden bis 500 Punkte'},
 presets:{'Einzelrunde':['noPortal','call','bluff'],'500 Punkte':['noPortal','call','bluff','score'],'Extrem':['noPortal','call','launcher'],'Stapelrunde':['stack','call','until'],'Wild':['stack','mixed','jump','seven','zero','call','bluff']},
 art:['☀7','☾↺','◆+2'],
 start(s){
  const cards=colors.flatMap(c=>['0',...Array(2).fill(['1','2','3','4','5','6','7','8','9','+2','↺','⊘']).flat(), '⇄'].map(r=>c+r).concat(['✦✦','✦+4']));
  if(s.rules.launcher)cards.push(...colors.map(c=>c+'Alle'),'✦Sturm','✦Sturm');
  deal(s,s.rules.noPortal?cards.filter(c=>rank(c)!=='⇄'):cards,7);
  const card=s.deck.splice(s.deck.findIndex(c=>isNumber(c)),1)[0];
  Object.assign(s,{pile:[card],color:card[0],dir:1,owed:0,drawn:null,miss:null,doubt:null,passes:0});
 },
 show(s,p){
  const hand=s.hands[p],o=[],r=s.rules,top=s.pile.at(-1),mine=p===s.turn;
  const v={hand,o,top,deck:s.deck.length,caption:names[colors.indexOf(s.color)]+' '+(s.dir===1?'↻':'↺')+(s.owed?' · +'+s.owed:'')};
  if(s.miss!=null&&p!==s.miss)o.push(['catch','Nicht angesagt! +2']);
  if(!mine&&(!r.jump||s.local||s.drawn!==null||s.owed))return v;
  hand.forEach((c,i)=>{
   if(!mine&&c!==top)return;
   if(legal(s,p,i))o.push(['c'+i,c]);
  });
  if(o.some(([k])=>/^c\d/.test(k))&&(hand.length===2||hand.some(c=>rank(c)==='Alle'))&&r.call)v.call='UNO!';
  if(!mine)return v;
  if(r.launcher){
   if(s.owed||!r.force||!o.some(([k])=>/^c\d/.test(k)))o.push(['draw','Werfer · '+(s.owed||1)+'× drücken']);
   v.caption='Extrem · '+v.caption;return v;
  }
  if(s.doubt)o.push(['doubt','+4 anzweifeln']);
  if(s.owed)o.push(['draw',s.owed+' ziehen']);
  else if(s.drawn!==null){if(!r.force)o.push(['pass','Passen'])}
  else if(!r.force||!o.some(([k])=>/^c\d/.test(k)))o.push(['draw','Ziehen']);
  return v;
 },
 choose(s,p,i){
  const c=s.hands[p][i];
  if(c[0]==='✦')return names;
  if(s.hands[p].length>1&&(rank(c)==='⇄'||s.rules.seven&&rank(c)==='7'))return range(s.n).map(j=>p===j?null:s.names[j]);
 },
 act(s,p,k,a){
  const h=s.hands[p],r=s.rules;
  if(k==='catch'){
   note(s,s.miss,'Ansage vergessen · +'+take(s,s.miss,2));s.miss=null;return;
  }
  s.miss=null;
  if(k==='doubt'){
   const {who,illegal}=s.doubt;
   if(illegal){
    take(s,who,4);s.owed-=4;s.doubt=null;
    note(s,who,'Bluff entdeckt · +4');return;
   }
   s.owed+=2;note(s,p,'Zu Unrecht angezweifelt');
  }
  s.doubt=null;
  if(r.launcher&&k==='draw'){
   const n=launch(s,p,s.owed||1);s.owed=0;s.turn=next(s);
   s.passes=n||s.deck.length||s.pile.length>1?0:s.passes+1;
   if(s.passes>=s.n)return finish(s,-1,'Keine Karten mehr ziehbar');
   return roundEnd(s);
  }
  if(k==='draw'||k==='doubt'){
   if(s.owed){
    note(s,p,'Zieht '+take(s,p,s.owed));s.owed=0;s.turn=next(s);return roundEnd(s);
   }
   let n=0;
   do{
    if(!take(s,p))break;
    n++;s.drawn=h.length-1;
    if(legal(s,p,s.drawn)){note(s,p,'Zieht '+n);s.passes=0;return}
   }while(r.until);
   note(s,p,n?'Zieht '+n+' und passt':'Stapel leer');
   s.passes=n?0:s.passes+1;
   if(s.passes>=s.n)return finish(s,-1,'Keine Züge mehr möglich');
  }else if(k==='pass')note(s,p,'Passt');
  else{
   const i=+k.slice(1),[c]=h.splice(i,1),v=rank(c);
   s.turn=p;s.passes=0;
   if(v==='Alle')for(let j=h.length-1;j>=0;j--)if(h[j][0]===c[0])s.pile.push(...h.splice(j,1));
   s.pile.push(c);
   if(v==='Sturm')for(let j=1;j<s.n;j++)launch(s,(p+j)%s.n,1);
   if(v==='+4'&&r.bluff)s.doubt={who:p,illegal:h.some(b=>b[0]===s.color)};
   s.color=c[0]==='✦'?colors[a.choice]:c[0];
   note(s,p,c+(c[0]==='✦'?' → '+s.color:''));
   if(v==='↺')s.dir*=-1;
   if(v==='⊘'||v==='↺'&&s.n===2)s.turn=next(s);
   if(v==='+2'||v==='+4')s.owed+=Number(v);
   if(h.length){
    if(v==='⇄'||r.seven&&v==='7')[s.hands[p],s.hands[a.choice]]=[s.hands[a.choice],h];
    if(r.zero&&v==='0')s.hands=s.hands.map((_,j)=>s.hands[(j-s.dir+s.n)%s.n]);
    if(r.call&&h.length===1&&s.hands[p]===h&&!a.call)s.miss=p;
   }
   if(!h.length&&s.owed&&!s.doubt){(r.launcher?launch:take)(s,next(s),s.owed);s.owed=0}
  }
  s.drawn=null;s.turn=next(s);roundEnd(s);
 }
};
function launch(s,p,n){
 let cards=0;
 for(let j=0;j<n;j++)cards+=[0,0,0,1,2,2,3,4,6][random(9)];
 const count=take(s,p,cards);note(s,p,'Werfer · '+n+'× gedrückt · '+count+' Karten');return count;
}
const isNumber=c=>/^\d$/.test(rank(c));
function legal(s,p,i){
 const c=s.hands[p][i],v=rank(c),r=s.rules;
 if(s.drawn!==null&&i!==s.drawn||r.number&&s.hands[p].length===1&&!isNumber(c))return false;
 if(s.owed&&(!r.stack||!['+2','+4'].includes(v)||!r.mixed&&rank(s.pile.at(-1))!==v||s.hands.some(h=>!h.length)))return false;
 if(v==='+4'&&!r.bluff&&s.hands[p].some(b=>b[0]===s.color))return false;
 return !!s.owed||c[0]==='✦'||s.color===c[0]||v===rank(s.pile.at(-1));
}
function roundEnd(s){
 const win=s.hands.findIndex(h=>!h.length);
 if(win<0||s.owed)return;
 const score=s.hands.flat().reduce((n,c)=>n+(isNumber(c)?Number(rank(c)):c[0]==='✦'?50:20),0);
 s.points[win]+=score;
 if(!s.rules.score||s.points[win]>=500)return finish(s,win,'Hand leer · '+s.points[win]+' Punkte');
 note(s,win,'Rundensieg · +'+score);sparks.start(s);s.turn=win;
}
