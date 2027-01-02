import {backgammon} from './backgammon.mjs';
import {stars} from './stars.mjs';
import {moon} from './moon.mjs';
import {gallows} from './gallows.mjs';
import {agents} from './agents.mjs';
import {city,categories} from './city.mjs';
import {majority} from './majority.mjs';
import {council} from './council.mjs';
import {wolves} from './wolves.mjs';
import {labels} from './gallery.mjs';
import {cover} from './covers.mjs';
import {maze} from './maze.mjs';
import {vault} from './vault.mjs';
import {rows} from './rows.mjs';
import {black} from './black.mjs';
import {holdem} from './holdem.mjs';
import {tenk} from './tenk.mjs';
import {yat} from './yat.mjs';
import {flash} from './flash.mjs';
import {farm} from './farm.mjs';
import {peter} from './peter.mjs';
import {durak} from './durak.mjs';
import {rummy} from './rummy.mjs';
import {stages} from './stages.mjs';
import {swim} from './swim.mjs';
import {president} from './president.mjs';
import {mau} from './mau.mjs';
import {sparks} from './sparks.mjs';
import {range} from './game-kit.mjs';
import {mascot} from './table-mascots.mjs';
export const variants={backgammon,stars,moon,gallows,agents,city,majority,council,wolves,maze,vault,rows,black,holdem,tenk,yat,flash,farm,peter,durak,rummy,stages,swim,president,mau,sparks};
export const games=Object.fromEntries(Object.entries(variants).map(([k,v])=>[k,[labels[k],...v.info.slice(1)]]));
export function init(type,names,rules,local=false){
 const n=names.length,g=variants[type];
 if(!g.info[1].includes(n))throw Error('Spielerzahl passt nicht');
 const s={type,n,names,local,rules:{...rules},turn:0,winner:null,reason:'',log:[],points:range(n).map(()=>0)};
 g.start(s);return s;
}
export function project(s,p){
 const {type,n,winner,reason,turn,points,log,rules}=s,g=variants[type];
 const v=g.show(s,p);
 if(winner!==null){v.o=[];delete v.inputs}
 const choices={};
 for(const [k] of v.o)if(/^c\d+$/.test(k)){
  const list=g.choose?.(s,p,+k.slice(1));if(list)choices[k]=list;
 }
 return structuredClone({type,n,winner,reason,turn,points,log,rules,...v,choices,counts:s.hands?.map(h=>h.length)});
}
export function apply(s,p,a,roll){
 if(s.winner!==null||p<0||p>=s.n||a.kind!=='table'||typeof a.key!=='string')throw Error('Ungültiger Zug');
 const g=variants[s.type],v=project(s,p),k=a.key;
 if(!v.o.some(([key])=>key===k))throw Error('Aktion nicht verfügbar');
 if(v.choices[k]&&(!Number.isInteger(a.choice)||!v.choices[k][a.choice]))throw Error('Bitte auswählen');
 g.act(s,p,k,a,roll);
}
const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function card(c){
 const [sign,...rest]=c||'';
 const tint='☀☘◆☾✦♥♣♦♠'.indexOf(sign);
 return '<span class="papercard ink'+tint+'">'+(c?'<small>'+e(sign)+'</small><b class="'+(rest.length>2?'longface':'')+'">'+e(rest.join(''))+'</b><small>'+e(sign)+'</small>':mascot(0,true))+'</span>';
}
export function fan(type){return '<span class="cardfan">'+variants[type].art.map(card).join('')+'</span>'}
function categoryEditor(r,change){
 const fields=categories(r);
 const chips=fields.map((f,i)=>'<span>'+e(f)+(change?'<button type="button" aria-label="'+e(f)+' entfernen" data-remove-field="'+i+'">×</button>':'')+'</span>').join('');
 return '<section class="categoryEditor"><h3>Kategorien · '+fields.length+'</h3><div class="fieldChips">'+chips+'</div>'+
 (change?'<form id="categoryForm" class="row"><input aria-label="Neue Kategorie" id="newCategory" placeholder="z. B. Serienfigur" autocomplete="off" maxlength="36" required><button class="primary">Hinzufügen</button></form>':'')+'</section>';
}
export function setup(type,r,change){
 const game=variants[type],off=change?'':' disabled';
 return '<div class="fanbox illustrated">'+cover(type)+'</div><p>'+game.info[2]+'</p><div class="row">'+Object.keys(game.presets||{}).map(k=>'<button data-pack="'+e(k)+'"'+off+'>'+e(k)+'</button>').join('')+'</div>'+(type==='city'?categoryEditor(r,change):'')+'<div class="houserules">'+Object.entries(game.rules||{}).map(([k,v])=>'<label><input type="checkbox" data-option="'+k+'" '+(r[k]?'checked':'')+off+'>'+e(v)+'</label>').join('')+'</div>';
}
export const command=(k,t,main=false)=>'<button data-table="'+e(k)+'" class="'+(main?'primary':'')+'">'+e(t)+'</button>';
export function table(s,p,people){
 const cmd=k=>s.o.find(([key])=>key===k);
 const opponents=range(s.n-1).map(j=>(p+j+1)%s.n).map(i=>'<div class="foe '+(s.turn===i?'now':'')+'">'+mascot(i,true)+'<span>'+e(people[i].name)+'</span><b>'+e(s.counts?.[i]??s.points[i])+'</b></div>').join('');
 const tile=label=>{
  if(s.type!=='backgammon')return e(label);
  const [num,...stack]=label.split('\n'),overflow=stack.at(-1)?.startsWith('×');
  const n=stack.length-Number(overflow);
  return e(num)+range(n).map(j=>'<i>'+(overflow&&j===n-1?'<b>'+e(stack.at(-1))+'</b>':'')+'</i>').join('');
 };
 const grid=s.grid?'<div class="tilegrid" style="--columns:'+s.columns+'">'+s.grid.map(([key,label,style])=>'<button class="'+e(style||'')+'" data-table="'+e(key)+'" '+(cmd(key)?'':'disabled')+'>'+tile(label)+'</button>').join('')+'</div>':'';
 const middle=grid+'<div class="piles">'+(s.center||[]).map(card).join('')+(s.deck!=null?'<button data-table="draw" '+(cmd('draw')?'':'disabled')+'>'+card('')+'<span>Ziehstapel · '+s.deck+'</span></button>':'')+(s.top?'<div>'+card(s.top)+'<span>Ablage</span></div>':'')+'</div>';
 return '<div class="felt"><div class="foes">'+opponents+'</div>'+middle+'<strong class="situation">'+e(s.caption||'')+'</strong>'+(s.lines||[]).map(x=>'<div class="tableline">'+e(x)+'</div>').join('')+'</div>'+
 (s.inputs||[]).map((label,i)=>'<label class="tableinput">'+e(label)+'<input autocomplete="off" data-answer id="answer'+i+'" maxlength="40"></label>').join('')+
 '<div class="row">'+(s.call?'<label><input type="checkbox" id="announce"> '+e(s.call)+'</label>':'')+
 s.o.filter(([k])=>!s.grid?.some(([id])=>id===k)&&!/^c\d+$/.test(k)).map(([k,t])=>command(k,t,true)).join('')+'</div>'+
 '<div class="hand">'+(s.hand||[]).map((c,i)=>'<button data-table="c'+i+'" aria-pressed="'+!!s.selected?.includes(i)+'" '+(cmd('c'+i)?'':'disabled')+'>'+card(c)+'</button>').join('')+'</div>';
}
export function choose(s,k){
 return s.choices[k].map((x,i)=>x?'<button data-table="'+e(k)+'" data-pick="'+i+'">'+e(x)+'</button>':'').join('');
}
