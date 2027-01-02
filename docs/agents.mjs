import {shuffle,range,teamEnd} from './game-kit.mjs';
const words='Hafen Turm Brücke Schloss Welle Blatt Glas Mond Maus Tanne Wald Bank Stern Bogen Karte Feder Buch Tasse Zug Wolke Fels Kerze Gift Schnee Auge Flügel Fluss Licht Schlüssel Kathedrale Lampe Käfer Zahn Krone Ball Spinne Ring Kreuz Leiter Sand See Pferd Nacht Geist Apfel Herz Rose Meer Burg Hand Wurm Wüste Sternbild Band Schale Baum Erde Quelle Pfeil Tor Eis Klang Fisch Tiger Lichtung Spiegel Regen Rad Würfel Sonne Fuchs Boot Honig Wind Bohne Sanduhr Eisberg Arm Schuh Riese Zauber'.split(' ');
const names=['Sonne','Mond','Nebel','Falle'];
function win(s,t){teamEnd(s,range(s.n).filter(i=>i%2===t),names[t]+' gewinnt')}
function swap(s){s.side=1-s.side;s.turn=s.side;s.clue='';s.left=0}
export const agents={
 info:['Wortpfade',[4,5,6,7,8],'Zwei Teams und eine versteckte Falle','Abwechselnde Plätze bilden die Teams Sonne und Mond. Platz 1 und 2 geben je ein Wort und eine Zahl als Hinweis. Nur sie sehen die Farben. Ein Stern (*) steht für beliebig viele Versuche ohne Angabe einer Anzahl. Bei Zahl 0 sollen die genannten Assoziationen vermieden werden und die Zahl der Versuche ist frei. Das Team darf sonst bis zu einen Zusatztreffer versuchen. Fehler wechseln das Team, die Falle verliert sofort. Findet eure Wörter zuerst.'],
 art:['☀6','☾5','◆!'],
 start(s){s.words=shuffle([...words]).slice(0,16);s.map=shuffle([0,0,0,0,0,0,1,1,1,1,1,2,2,2,2,3]);s.open=[];s.side=0;s.clue='';s.left=0;s.r=0},
 show(s,p){
  const o=[],lines=names.slice(0,2).map((name,i)=>name+' · '+s.names.filter((_,j)=>j%2===i).join(', ')+' · offen '+s.map.filter((t,j)=>t===i&&!s.open.includes(j)).length);
  const grid=s.words.map((word,i)=>{
   const open=s.open.includes(i),see=open||p<2||s.winner!==null;
   if(s.turn===p&&p>=2&&!open)o.push([String(i),word]);
   return [String(i),(open?'✓ ':'')+word+(see?' · '+names[s.map[i]]:''),see?['sun','moon','grey','hazard'][s.map[i]]:''];
  });
  const give=s.turn===p&&p<2;
  if(give)o.push(['clue','Hinweis geben']);
  if(p===s.turn&&s.used&&p>=2)o.push(['pass','Aufhören']);
  return {grid,columns:4,lines,o,inputs:give?['Hinweis','Zahl 0–6 oder *']:null,caption:names[s.side]+' · '+(s.clue?s.clue+' · noch '+s.left+' Versuche':'Hinweis gesucht')};
 },
 act(s,p,k,a){
  if(k==='clue'){
   const v=a.texts,word=typeof v?.[0]==='string'?v[0].trim():'';
   if(!/^[a-zäöüß]+(?:-[a-zäöüß]+)*$/i.test(word)||word.length>30||s.words.some((w,j)=>!s.open.includes(j)&&w.toLowerCase()===word.toLowerCase())||typeof v[1]!=='string'||!/^([0-6]|\*)$/.test(v[1]))throw Error('Ein neues Wort und eine Zahl von 0 bis 6 oder * eingeben');
   s.clue=word+' · '+v[1];s.left=+v[1]?+v[1]+1:16;s.used=false;
   const ids=range(s.n).filter(i=>i>1&&i%2===s.side);s.turn=ids[Math.floor(s.r++/2)%ids.length];return;
  }
  if(k==='pass'){swap(s);return}
  const t=s.map[k];s.open.push(+k);s.used=true;s.left--;
  if(t===3)win(s,1-s.side);else if(t<2&&!s.map.some((x,i)=>x===t&&!s.open.includes(i)))win(s,t);
  else if(t!==s.side||!s.left)swap(s);
 }
};