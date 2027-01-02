import {range,next,shuffle,note,teamEnd} from './game-kit.mjs';
function reset(s){
 s.turn=s.chair=next(s,s.chair);s.phase='Wahlvorschlag';s.votes=[];s.laws=[];s.veto=false;
 if(s.deck.length<3)s.deck=shuffle(s.deck.concat(s.bin.splice(0)));
}
function win(s,bad){teamEnd(s,range(s.n).filter(i=>(s.roles[i]!=='Licht')===bad),bad?'Schatten siegen':'Licht siegt')}
function failed(s){
 if(++s.fail<3)return reset(s);
 s.last=s.former=null;
 if(!s.deck.length)s.deck=shuffle(s.bin.splice(0));
 enact(s,s.deck.pop(),true);
}
function enact(s,law,automatic=false){
 s.fail=0;note(s,s.turn,'Beschluss · '+law);
 if(++s.count[law]>=(law==='Licht'?4:5))return win(s,law==='Schatten');
 if(!automatic&&s.rules.scout&&law==='Schatten'&&[2,4].includes(s.count.Schatten)){
  if(s.deck.length<3)s.deck=shuffle(s.deck.concat(s.bin.splice(0)));
  s.phase='Ausblick';s.turn=s.chair;s.laws=[];return;
 }
 reset(s);
}
export const council={
 info:['Schattenrat',[5,6,7,8],'Geheime Bündnisse im Wald','Das Licht braucht vier Beschlüsse, der Schatten fünf. Der Vorsitz nominiert einen Stellvertreter. Bei mehr als der Hälfte Ja wählt der Vorsitz zwei von drei Vorlagen, der Stellvertreter eine davon. Nach drei gescheiterten Wahlen tritt die oberste Karte in Kraft. Ab drei Schattenbeschlüssen können Vorsitz und Stellvertreter gemeinsam beide verbliebenen Vorlagen zurückweisen. Das erhöht den Zähler gescheiterter Wahlen. Ab drei Schattenbeschlüssen gewinnt der Schatten auch durch Wahl seines Fürsten zum Stellvertreter.'],
 rules:{scout:'Vorsitz sieht nach dem zweiten und vierten regulären Schattenbeschluss die nächsten zwei Vorlagen'},presets:{Rat:['scout'],Kurz:[]},
 art:['☀4','☾5','◆?'],
 start(s){s.roles=shuffle(range(s.n).map(i=>i===0?'Fürst':i<(s.n>=7?3:2)?'Schatten':'Licht'));s.count={Licht:0,Schatten:0};s.deck=shuffle(range(15).map(i=>i<6?'Licht':'Schatten'));s.fail=0;s.chair=s.n-1;s.bin=[];reset(s)},
 show(s,p){
  const role=s.roles[p],lines=[role+(role==='Schatten'||role==='Fürst'&&s.n<7?' · Bund '+s.names.filter((_,i)=>s.roles[i]!=='Licht').join(', '):''),'Vorsitz · '+s.names[s.chair]+(s.phase==='Wahlvorschlag'?'':' / '+s.names[s.second]),'Licht '+s.count.Licht+' / 4 · Schatten '+s.count.Schatten+' / 5 · Ablehnungen '+s.fail];
  const o=s.turn!==p?[]:s.phase==='Wahlvorschlag'?range(s.n).filter(i=>i!==p&&i!==s.last&&(s.n===5||i!==s.former)).map(i=>[String(i),s.names[i]]):s.phase==='Abstimmung'?[['yes','Ja'],['no','Nein']]:s.laws.map((l,i)=>[String(i),l]);
  if(s.ballot)lines.push('Letzte Wahl · '+s.ballot.join(', '));
  if(s.phase==='Ausblick'&&p===s.chair){lines.push('Als Nächstes · '+s.deck.slice(-2).reverse().join(', '));o.push(['continue','Weiter'])}
  if(p===s.turn&&s.laws.length===2&&s.count.Schatten>=3){
   if(s.phase==='Veto bestätigen')o.splice(0,o.length,['yes','Veto bestätigen'],['no','Veto ablehnen']);
   else if(!s.veto)o.push(['veto','Veto vorschlagen']);
  }
  if(s.winner!==null)lines.push(...s.names.map((n,i)=>n+' · '+s.roles[i]));
  return {o,caption:s.phase,lines};
 },
 act(s,p,k){
  if(k==='continue')return reset(s);
  if(k==='veto'){s.phase='Veto bestätigen';s.turn=s.chair;s.veto=true;return}
  if(s.phase==='Veto bestätigen'){
   if(k==='no'){s.phase='Eine Vorlage beschließen';s.turn=s.second;return}
   s.bin.push(...s.laws);note(s,p,'Veto');
   return failed(s);
  }
  if(s.phase==='Wahlvorschlag'){s.second=+k;s.phase='Abstimmung';s.turn=0}
  else if(s.phase==='Abstimmung'){
   s.votes.push(k==='yes');if(s.votes.length<s.n){s.turn++;return}
   s.ballot=s.names.map((n,i)=>n+(s.votes[i]?' Ja':' Nein'));
   const yes=s.votes.filter(Boolean).length;note(s,s.chair,yes+' Ja-Stimmen');
   if(2*yes<=s.n){return failed(s)}
   if(s.count.Schatten>=3&&s.roles[s.second]==='Fürst'){win(s,true);return}
   s.turn=s.chair;s.former=s.chair;s.last=s.second;s.phase='Eine Vorlage abwerfen';s.laws=s.deck.splice(-3);
  }else if(s.laws.length===3){s.bin.push(...s.laws.splice(+k,1));s.turn=s.second;s.phase='Eine Vorlage beschließen'}
  else{s.bin.push(s.laws[1-k]);enact(s,s.laws[k])}
 }
};