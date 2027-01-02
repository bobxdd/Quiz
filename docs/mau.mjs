import {next,note,finish,take,deal,pack,rank,suits} from './game-kit.mjs';
export const mau={
 info:['Mau-Mau',[2,3,4,5,6],'Sieben zieht zwei, Acht setzt aus',
 'Fünf Karten pro Person. Bediene Farbe oder Rang. Buben wünschen eine Farbe. Auf Sieben zieht die nächste Person zwei und setzt aus, auf Acht setzt sie aus. Wer nichts legt, zieht eine Karte und darf sie sofort legen. Vor dem Ablegen der vorletzten Karte Mau anklicken, sonst gibt es zwei Strafkarten. Optional muss vor der letzten Karte auch Mau-Mau angesagt werden, sonst ziehst du zwei. Die Startkarte löst keine Sonderaktion aus.'],
 art:['♠8','♥B','♣7'],
 rules:{last:'Auch Mau-Mau ansagen',chain:'Sieben auf Sieben',jack:'Kein Bube auf Bube',reverse:'Neun dreht die Richtung um',call:'Mau ansagen',end:'Kein Bube zum Schluss'},
 presets:{Klassisch:['chain','jack','call'],Einfach:[]},
 start(s){
  deal(s,pack(),5);s.dir=1;s.owed=0;s.drawn=false;s.blocked=0;
  const c=s.deck.pop();s.pile.push(c);s.color=c[0];
 },
 show(s,p){
  const hand=s.hands[p],o=[],r=s.rules,top=s.pile.at(-1);
  if(p===s.turn){
   hand.forEach((c,i)=>{
    const v=rank(c);
    if(s.drawn&&i!==hand.length-1)return;
    if(s.owed?r.chain&&v==='7':v==='B'?!(r.jack&&rank(top)==='B'||r.end&&hand.length===1):c[0]===s.color||rank(top)===v&&rank(top)!=='B')o.push(['c'+i,c]);
   });
   o.push(s.drawn?['pass','Passen']:['draw',s.owed?s.owed+' ziehen':'Ziehen']);
  }
  return {o,hand,top,deck:s.deck.length,caption:s.color+' '+(s.dir>0?'↻':'↺')+(s.owed?' · +'+s.owed:''),call:p===s.turn&&o.length>1?(r.call&&hand.length===2?'Mau!':r.last&&hand.length===1?'Mau-Mau!':''):''};
 },
 choose(s,p,i){if(rank(s.hands[p][i])==='B')return suits},
 act(s,p,k,a){
  if(k==='draw'){
   const n=take(s,p,s.owed||1);
   note(s,p,'Zieht '+n);
   if(!n&&++s.blocked>=s.n)return finish(s,-1,'Keine Karten mehr ziehbar');
   if(n)s.blocked=0;
   if(!s.owed&&n){s.drawn=true;if(mau.show(s,p).o.length>1)return}
   s.owed=0;
  }else if(k!=='pass'){
   const h=s.hands[p],c=h.splice(+k.slice(1),1)[0],v=rank(c);
   s.blocked=0;s.pile.push(c);s.color=v==='B'?suits[a.choice]:c[0];
   note(s,p,c+(v==='B'?' → '+s.color:''));
   if(!h.length&&s.rules.last&&!a.call)note(s,p,'Mau-Mau vergessen · +'+take(s,p,2));
   if(!h.length)return finish(s,p,'Mau-Mau!');
   if(h.length===1&&s.rules.call&&!a.call)note(s,p,'Mau vergessen · +'+take(s,p,2));
   if(v==='7')s.owed+=2;
   if(v==='8')s.turn=next(s);
   if(v==='9'&&s.rules.reverse)s.dir*=-1;
  }
  s.drawn=false;s.turn=next(s);
 }
};