import {cover} from './covers.mjs';
export const shelves={
 Karten:['Kartenspiele',['sparks','mau','president','swim','rummy','durak','peter','stages','moon','stars','farm']],
 Brett:['Brettspiele',['race','maze','backgammon','chess','draughts','mill','ships','halma']],
 Würfel:['Würfelspiele',['yat','tenk','rows']],
 Party:['Party & Wörter',['who','city','gallows','agents','majority','flash']],
 Rollen:['Geheime Rollen',['wolves','council','vault']],
 Casino:['Poker & Blackjack',['holdem','black']]
};
const variant=new Set('sparks stages farm flash yat rows vault maze council agents moon stars'.split(' '));
const names={"sparks":"UNO","mau":"Mau-Mau","president":"Arschloch","swim":"Schwimmen","stages":"Phase 10","rummy":"Rommé","durak":"Durak","peter":"Schwarzer Peter","farm":"Bohnanza","flash":"Taco Katze Ziege Käse Pizza","yat":"Kniffel","tenk":"Zehntausend","holdem":"Poker · Texas Hold’em","black":"Blackjack","rows":"Qwixx","vault":"Tempel des Schreckens","maze":"Das verrückte Labyrinth","wolves":"Werwolf","council":"Secret Hitler","majority":"Die Mehrheit gewinnt","city":"Stadt Land Fluss","agents":"Codenames","gallows":"Galgenmännchen","moon":"Skyjo","stars":"Wizard","backgammon":"Backgammon"};
export const labels=Object.fromEntries(Object.entries(names).map(([id,name])=>[id,name+(variant.has(id)?' · Variante':'')]));
export function gallery(games,countsLabel,preview){
 return Object.entries(shelves).map(([key,[heading,ids]])=>{
  const cards=ids.map(id=>{
   const [title,counts,sub]=games[id];
   return '<button class="card" data-game="'+id+'"><span class="art '+(names[id]?'illustrated':'')+'" aria-hidden="true">'+(names[id]?cover(id):preview(id,id==='race'?9:0,4))+'</span><span class="info"><small>'+countsLabel(counts)+' SPIELER'+(variant.has(id)?' · EIGENE VARIANTE':'')+'</small><strong>'+(names[id]||title)+'</strong><span>'+sub+'</span></span></button>';
  }).join('');
  return '<section class="shelf" data-shelf="'+key+'"><h2>'+heading+' <small>'+ids.length+'</small></h2><div class="cards">'+cards+'</div></section>';
 }).join('');
}
export function gameOptions(games,type,n){
 return Object.values(shelves).map(([heading,ids])=>'<optgroup label="'+heading+'">'+ids.map(id=>'<option value="'+id+'" '+(type===id?'selected':'')+' '+(games[id][1].at(-1)<n?'disabled':'')+'>'+games[id][0]+'</option>').join('')+'</optgroup>').join('');
}
